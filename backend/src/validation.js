export const COURSE_TYPES = ['Main', 'Dessert', 'Drink']

const NAME_MAX_LENGTH = 100
const MAX_ID = 4294967295
const MAX_PORTION_COST = 99999999.99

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

  return { errors, data }
}

export function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null

  const id = Number(value)
  return Number.isSafeInteger(id) && id <= MAX_ID ? id : null
}
