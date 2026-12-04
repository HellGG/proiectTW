import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calculateGrossMarginPercent,
  calculateRecommendedPrice,
  TARGET_FOOD_COST_PERCENT,
} from '../src/pricing.js'
import { validateRecipe } from '../src/validation.js'

test('calculates a suggested price at the target food-cost ratio', () => {
  assert.equal(TARGET_FOOD_COST_PERCENT, 30)
  assert.equal(calculateRecommendedPrice(18.5), 61.67)
  assert.equal(calculateGrossMarginPercent(18.5, 61.67), 70)
})

test('does not estimate a price when no portion cost was entered', () => {
  assert.equal(calculateRecommendedPrice(null), null)
  assert.equal(calculateGrossMarginPercent(null, null), null)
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
