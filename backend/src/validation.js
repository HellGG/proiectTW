export const COURSE_TYPES = ['Main', 'Dessert', 'Drink']
export const MENU_CATEGORIES = ['Pasta', 'Grill', 'Bar', 'Dessert', 'Starters']

const NAME_MAX_LENGTH = 100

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

  if (!partial || body.menuCategory !== undefined) {
    const menuCategory = body.menuCategory === undefined ? 'Pasta' : body.menuCategory
    if (!MENU_CATEGORIES.includes(menuCategory)) {
      errors.push(`menuCategory must be one of: ${MENU_CATEGORIES.join(', ')}.`)
    } else {
      data.menuCategory = menuCategory
    }
  }

  if (body.available === undefined) {
    if (!partial) data.available = false
  } else if (typeof body.available !== 'boolean') {
    errors.push('available must be true or false.')
  } else {
    data.available = body.available
  }

  return { errors, data }
}

export function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null

  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}
