import { Router } from 'express'
import { pool } from '../db.js'
import {
  calculateGrossMarginPercent,
  calculateRecommendedPrice,
  TARGET_FOOD_COST_PERCENT,
} from '../pricing.js'
import { parseId, validateRecipe } from '../validation.js'

const router = Router()
const DEMO_USER_ID = 1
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

function mapRecipe(row) {
  const portionCost = row.portionCost === null ? null : Number(row.portionCost)
  const recommendedPrice = calculateRecommendedPrice(portionCost)

  return {
    ...row,
    id: Number(row.id),
    available: Boolean(row.available),
    category_id: row.category_id === null ? null : Number(row.category_id),
    portionCost,
    recommendedPrice,
    targetFoodCostPercent: TARGET_FOOD_COST_PERCENT,
    grossMarginPercent: calculateGrossMarginPercent(portionCost, recommendedPrice),
  }
}

async function getRecipe(id, userId) {
  const [rows] = await pool.execute(
    `${SELECT_RECIPE} WHERE r.id = ? AND r.user_id = ?`,
    [id, userId]
  )
  return rows.length > 0 ? mapRecipe(rows[0]) : null
}

async function loadRecipe(req, res) {
  const id = parseId(req.params.id)
  if (id === null) {
    res.status(400).json({ error: 'Recipe id must be a positive integer.' })
    return null
  }

  const recipe = await getRecipe(id, DEMO_USER_ID)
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
    [DEMO_USER_ID]
  )
  res.json(rows.map(mapRecipe))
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

  const [result] = await pool.execute(
    `INSERT INTO recipes
       (user_id, category_id, name, available, course_type, portion_cost)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      DEMO_USER_ID,
      data.category_id,
      data.name,
      data.available,
      data.courseType,
      data.portionCost,
    ]
  )
  res.status(201).json(await getRecipe(result.insertId, DEMO_USER_ID))
})

router.patch('/:id', async (req, res) => {
  const recipe = await loadRecipe(req, res)
  if (!recipe) return

  const { errors, data } = validateRecipe(req.body ?? {}, { partial: true })
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(' ') })
  }

  const fields = Object.keys(data)
  if (fields.length === 0) {
    return res.status(400).json({ error: 'No recipe fields to update.' })
  }

  const assignments = fields.map((field) => `${UPDATE_COLUMNS[field]} = ?`)
  await pool.execute(
    `UPDATE recipes SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`,
    [...fields.map((field) => data[field]), recipe.id, DEMO_USER_ID]
  )
  res.json(await getRecipe(recipe.id, DEMO_USER_ID))
})

router.delete('/:id', async (req, res) => {
  const recipe = await loadRecipe(req, res)
  if (!recipe) return

  await pool.execute('DELETE FROM recipes WHERE id = ? AND user_id = ?', [
    recipe.id,
    DEMO_USER_ID,
  ])
  res.status(204).end()
})

export default router
