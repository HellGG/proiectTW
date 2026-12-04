export const TARGET_FOOD_COST_PERCENT = 30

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
