export const COURSE_TYPES = ['Main', 'Dessert', 'Drink']

const NAME_MAX_LENGTH = 100
const MAX_ID = 4294967295
const MAX_PORTION_COST = 99999999.99
const MAX_INGREDIENT_QUANTITY = 999999999

export function validateRecipe(body, { partial = false } = {}) {
  const errors = []
  const data = {}

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object.'], data }
  }

  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      errors.push('name is required.')
    } else if (body.name.trim().length > NAME_MAX_LENGTH) {
      errors.push(`name must be at most ${NAME_MAX_LENGTH} characters.`)
    } else {
      data.name = body.name.trim()
    }
  }

  if (!partial || body.courseType !== undefined) {
    const courseType = body.courseType === undefined ? 'Main' : body.courseType
    if (!COURSE_TYPES.includes(courseType)) {
      errors.push(`courseType must be one of: ${COURSE_TYPES.join(', ')}.`)
    } else {
      data.courseType = courseType
    }
  }

  if (body.available === undefined) {
    if (!partial) data.available = false
  } else if (typeof body.available !== 'boolean') {
    errors.push('available must be true or false.')
  } else {
    data.available = body.available
  }

  if (!partial || body.portionCost !== undefined) {
    const portionCost = body.portionCost ?? null
    if (
      portionCost !== null &&
      (
        typeof portionCost !== 'number' ||
        !Number.isFinite(portionCost) ||
        portionCost <= 0 ||
        portionCost > MAX_PORTION_COST ||
        Number(portionCost.toFixed(2)) !== portionCost
      )
    ) {
      errors.push('portionCost must be a positive amount with at most 2 decimal places, or null.')
    } else {
      data.portionCost = portionCost
    }
  }

  if (!partial || body.category_id !== undefined) {
    const categoryId = body.category_id ?? null
    if (
      categoryId !== null &&
      (!Number.isSafeInteger(categoryId) || categoryId <= 0 || categoryId > MAX_ID)
    ) {
      errors.push('category_id must be a positive integer or null.')
    } else {
      data.category_id = categoryId
    }
  }

  if (body.ingredients !== undefined) {
    if (!Array.isArray(body.ingredients) || body.ingredients.length === 0) {
      errors.push('ingredients must contain at least one ingredient.')
    } else {
      const seenIngredientIds = new Set()
      const ingredients = []

      for (const ingredient of body.ingredients) {
        const ingredientId = ingredient?.ingredientId
        const quantity = ingredient?.quantity
        if (
          !Number.isSafeInteger(ingredientId) ||
          ingredientId <= 0 ||
          ingredientId > MAX_ID
        ) {
          errors.push('Each ingredient must have a valid ingredientId.')
          continue
        }
        if (seenIngredientIds.has(ingredientId)) {
          errors.push('An ingredient may only be listed once per recipe.')
          continue
        }
        if (
          typeof quantity !== 'number' ||
          !Number.isFinite(quantity) ||
          quantity <= 0 ||
          quantity > MAX_INGREDIENT_QUANTITY ||
          Number(quantity.toFixed(3)) !== quantity
        ) {
          errors.push('Each ingredient quantity must be positive with at most 3 decimal places.')
          continue
        }

        seenIngredientIds.add(ingredientId)
        ingredients.push({ ingredientId, quantity })
      }

      if (ingredients.length === body.ingredients.length) {
        data.ingredients = ingredients
      }
    }
  }

  return { errors, data }
}

export function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null

  const id = Number(value)
  return Number.isSafeInteger(id) && id <= MAX_ID ? id : null
}
