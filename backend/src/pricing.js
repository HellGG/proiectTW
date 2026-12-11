export const TARGET_FOOD_COST_PERCENT = 30

const CATEGORY_COST_ESTIMATES = new Map([
  ['pasta', 12.5],
  ['grill', 22],
  ['bar', 6.5],
  ['dessert', 8.5],
  ['starters', 7],
])

const COURSE_COST_ESTIMATES = new Map([
  ['Main', 15],
  ['Dessert', 9],
  ['Drink', 7],
])

export const INGREDIENT_UNITS = {
  mass: { quantityUnit: 'g', purchaseUnit: 'kg', divisor: 1000 },
  volume: { quantityUnit: 'ml', purchaseUnit: 'L', divisor: 1000 },
  piece: { quantityUnit: 'buc', purchaseUnit: 'buc', divisor: 1 },
}

export function estimatePortionCost(categoryName, courseType) {
  const categoryKey = typeof categoryName === 'string'
    ? categoryName.trim().toLowerCase()
    : ''
  return CATEGORY_COST_ESTIMATES.get(categoryKey) ?? COURSE_COST_ESTIMATES.get(courseType) ?? 20
}

export function calculateIngredientCost(quantity, purchasePrice, measureType) {
  if (
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    !Number.isFinite(purchasePrice) ||
    purchasePrice <= 0
  ) {
    throw new RangeError('Ingredient quantity and purchase price must be positive finite numbers.')
  }

  const units = INGREDIENT_UNITS[measureType]
  if (!units) {
    throw new RangeError('Ingredient measureType must be mass, volume, or piece.')
  }

  return Math.round((quantity * purchasePrice * 100) / units.divisor) / 100
}

export function calculateRecipeCost(ingredients) {
  const total = ingredients.reduce(
    (sum, ingredient) =>
      sum + calculateIngredientCost(
        ingredient.quantity,
        ingredient.purchasePrice,
        ingredient.measureType
      ),
    0
  )
  return Math.round(total * 100) / 100
}

export function calculateRecommendedPrice(portionCost) {
  if (portionCost === null) return null
  if (!Number.isFinite(portionCost) || portionCost <= 0) {
    throw new RangeError('portionCost must be a positive finite number or null.')
  }

  const costCents = Math.round(portionCost * 100)
  const priceCents = Math.round((costCents * 100) / TARGET_FOOD_COST_PERCENT)
  return priceCents / 100
}

export function calculateGrossMarginPercent(portionCost, recommendedPrice) {
  if (recommendedPrice === null) return null
  return Math.round((1 - portionCost / recommendedPrice) * 1000) / 10
}
