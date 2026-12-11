import { Router } from 'express'
import { pool } from '../db.js'
import {
  calculateIngredientCost,
  calculateRecipeCost,
  calculateGrossMarginPercent,
  calculateRecommendedPrice,
  estimatePortionCost,
  INGREDIENT_UNITS,
  TARGET_FOOD_COST_PERCENT,
} from '../pricing.js'
import { parseId, validateRecipe } from '../validation.js'

const router = Router()
// Recipe ownership always comes from the authenticated token, never the request.
const SELECT_RECIPE = `
  SELECT r.id, r.name, r.available, r.course_type AS courseType,
         r.category_id, c.name AS menuCategory,
         r.portion_cost AS portionCost, r.created_at
  FROM recipes r
  LEFT JOIN categories c ON c.id = r.category_id
`
const UPDATE_COLUMNS = {
  name: 'name',
  available: 'available',
  courseType: 'course_type',
  category_id: 'category_id',
  portionCost: 'portion_cost',
}

function mapRecipe(row, ingredients = []) {
  const portionCost = row.portionCost === null ? null : Number(row.portionCost)
  const usesIngredientCost = ingredients.length > 0
  const estimatedPortionCost = usesIngredientCost
    ? calculateRecipeCost(ingredients)
    : estimatePortionCost(row.menuCategory, row.courseType)
  const recommendedPrice = calculateRecommendedPrice(estimatedPortionCost)

  return {
    ...row,
    id: Number(row.id),
    available: Boolean(row.available),
    category_id: row.category_id === null ? null : Number(row.category_id),
    portionCost,
    ingredients,
    pricingMethod: usesIngredientCost ? 'ingredients' : 'category-fallback',
    estimatedPortionCost,
    isPriceEstimated: true,
    recommendedPrice,
    targetFoodCostPercent: TARGET_FOOD_COST_PERCENT,
    grossMarginPercent: calculateGrossMarginPercent(estimatedPortionCost, recommendedPrice),
  }
}

function mapRecipeIngredient(row) {
  const units = INGREDIENT_UNITS[row.measureType]
  return {
    ingredientId: Number(row.ingredientId),
    name: row.name,
    measureType: row.measureType,
    quantityUnit: units.quantityUnit,
    purchaseUnit: units.purchaseUnit,
    quantity: Number(row.quantity),
    purchasePrice: Number(row.purchasePrice),
    lineCost: calculateIngredientCost(
      Number(row.quantity),
      Number(row.purchasePrice),
      row.measureType
    ),
  }
}

async function getRecipeIngredientGroups(recipeIds) {
  const groups = new Map(recipeIds.map((id) => [Number(id), []]))
  if (recipeIds.length === 0) return groups

  const placeholders = recipeIds.map(() => '?').join(', ')
  const [rows] = await pool.execute(
    `SELECT ri.recipe_id AS recipeId, ri.ingredient_id AS ingredientId,
            ri.quantity, i.name, i.measure_type AS measureType,
            i.purchase_price AS purchasePrice
     FROM recipe_ingredients ri
     JOIN ingredients i ON i.id = ri.ingredient_id
     WHERE ri.recipe_id IN (${placeholders})
     ORDER BY i.name`,
    recipeIds
  )

  for (const row of rows) {
    groups.get(Number(row.recipeId)).push(mapRecipeIngredient(row))
  }
  return groups
}

async function replaceRecipeIngredients(connection, recipeId, ingredients) {
  await connection.execute(
    'DELETE FROM recipe_ingredients WHERE recipe_id = ?',
    [recipeId]
  )
  for (const ingredient of ingredients) {
    await connection.execute(
      `INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity)
       VALUES (?, ?, ?)`,
      [recipeId, ingredient.ingredientId, ingredient.quantity]
    )
  }
}

async function hasMissingIngredients(ingredients) {
  const placeholders = ingredients.map(() => '?').join(', ')
  const [rows] = await pool.execute(
    `SELECT id FROM ingredients WHERE id IN (${placeholders})`,
    ingredients.map((ingredient) => ingredient.ingredientId)
  )
  return rows.length !== ingredients.length
}

async function getRecipe(id, userId) {
  const [rows] = await pool.execute(
    `${SELECT_RECIPE} WHERE r.id = ? AND r.user_id = ?`,
    [id, userId]
  )
  if (rows.length === 0) return null
  const ingredientGroups = await getRecipeIngredientGroups([id])
  return mapRecipe(rows[0], ingredientGroups.get(Number(id)))
}

async function loadRecipe(req, res) {
  const id = parseId(req.params.id)
  if (id === null) {
    res.status(400).json({ error: 'Recipe id must be a positive integer.' })
    return null
  }

  const recipe = await getRecipe(id, req.user.id)
  if (!recipe) {
    res.status(404).json({ error: 'Recipe not found.' })
    return null
  }
  return recipe
}

router.get('/', async (req, res) => {
  const [rows] = await pool.execute(
    `${SELECT_RECIPE}
     WHERE r.user_id = ?
     ORDER BY r.available DESC, r.created_at DESC, r.id DESC`,
    [req.user.id]
  )
  const ingredientGroups = await getRecipeIngredientGroups(rows.map((row) => Number(row.id)))
  res.json(rows.map((row) =>
    mapRecipe(row, ingredientGroups.get(Number(row.id)))
  ))
})

router.get('/:id', async (req, res) => {
  const recipe = await loadRecipe(req, res)
  if (recipe) res.json(recipe)
})

router.post('/', async (req, res) => {
  const { errors, data } = validateRecipe(req.body ?? {})
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(' ') })
  }
  if (!data.ingredients) {
    return res.status(400).json({ error: 'A new recipe must include at least one ingredient.' })
  }
  if (await hasMissingIngredients(data.ingredients)) {
    return res.status(400).json({ error: 'One or more selected ingredients do not exist.' })
  }

  const connection = await pool.getConnection()
  let recipeId
  try {
    await connection.beginTransaction()
    const [result] = await connection.execute(
      `INSERT INTO recipes
         (user_id, category_id, name, available, course_type, portion_cost)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        data.category_id,
        data.name,
        data.available,
        data.courseType,
        data.portionCost,
      ]
    )
    recipeId = result.insertId
    if (data.ingredients) {
      await replaceRecipeIngredients(connection, recipeId, data.ingredients)
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  res.status(201).json(await getRecipe(recipeId, req.user.id))
})

router.patch('/:id', async (req, res) => {
  const recipe = await loadRecipe(req, res)
  if (!recipe) return

  const { errors, data } = validateRecipe(req.body ?? {}, { partial: true })
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(' ') })
  }

  const fields = Object.keys(data).filter((field) => field !== 'ingredients')
  const hasIngredientChanges = data.ingredients !== undefined
  if (fields.length === 0 && !hasIngredientChanges) {
    return res.status(400).json({ error: 'No recipe fields to update.' })
  }
  if (hasIngredientChanges && await hasMissingIngredients(data.ingredients)) {
    return res.status(400).json({ error: 'One or more selected ingredients do not exist.' })
  }

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    if (fields.length > 0) {
      const assignments = fields.map((field) => `${UPDATE_COLUMNS[field]} = ?`)
      await connection.execute(
        `UPDATE recipes SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`,
        [...fields.map((field) => data[field]), recipe.id, req.user.id]
      )
    }
    if (hasIngredientChanges) {
      await replaceRecipeIngredients(connection, recipe.id, data.ingredients)
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  res.json(await getRecipe(recipe.id, req.user.id))
})

router.delete('/:id', async (req, res) => {
  const recipe = await loadRecipe(req, res)
  if (!recipe) return

  await pool.execute('DELETE FROM recipes WHERE id = ? AND user_id = ?', [
    recipe.id,
    req.user.id,
  ])
  res.status(204).end()
})

export default router
