import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calculateIngredientCost,
  calculateGrossMarginPercent,
  calculateRecipeCost,
  calculateRecommendedPrice,
  estimatePortionCost,
  TARGET_FOOD_COST_PERCENT,
} from '../src/pricing.js'
import { validateRecipe } from '../src/validation.js'

test('calculates a suggested price at the target food-cost ratio', () => {
  assert.equal(TARGET_FOOD_COST_PERCENT, 30)
  assert.equal(calculateRecommendedPrice(18.5), 61.67)
  assert.equal(calculateGrossMarginPercent(18.5, 61.67), 70)
})

test('price calculation requires a resolved positive portion cost', () => {
  assert.equal(calculateRecommendedPrice(null), null)
  assert.equal(calculateGrossMarginPercent(null, null), null)
})

test('estimates portion cost from category, then falls back to course type', () => {
  assert.equal(estimatePortionCost('Pasta', 'Main'), 12.5)
  assert.equal(estimatePortionCost('grill', 'Main'), 22)
  assert.equal(estimatePortionCost('Unknown', 'Drink'), 7)
  assert.equal(estimatePortionCost(null, 'Main'), 15)
  assert.equal(calculateRecommendedPrice(estimatePortionCost('Pasta', 'Main')), 41.67)
})

test('calculates raw-material cost from grams, milliliters, and pieces', () => {
  assert.equal(calculateIngredientCost(180, 150, 'mass'), 27)
  assert.equal(calculateIngredientCost(5, 45, 'volume'), 0.23)
  assert.equal(calculateIngredientCost(1, 1.2, 'piece'), 1.2)
  assert.equal(calculateRecipeCost([
    { quantity: 180, purchasePrice: 150, measureType: 'mass' },
    { quantity: 5, purchasePrice: 45, measureType: 'volume' },
  ]), 27.23)
})

test('accepts a nullable portion cost and validates positive RON amounts', () => {
  const baseRecipe = { name: 'Pasta' }
  assert.deepEqual(validateRecipe(baseRecipe).errors, [])
  assert.equal(validateRecipe({ ...baseRecipe, portionCost: null }).data.portionCost, null)
  assert.equal(validateRecipe({ ...baseRecipe, portionCost: 12.5 }).data.portionCost, 12.5)
  assert.notDeepEqual(
    validateRecipe({ ...baseRecipe, portionCost: 0 }).errors,
    []
  )
  assert.notDeepEqual(
    validateRecipe({ ...baseRecipe, portionCost: 1.234 }).errors,
    []
  )
})

test('partial updates preserve portion cost unless it is explicitly supplied', () => {
  assert.deepEqual(validateRecipe({ available: false }, { partial: true }).data, {
    available: false,
  })
  assert.equal(
    validateRecipe({ portionCost: null }, { partial: true }).data.portionCost,
    null
  )
})
