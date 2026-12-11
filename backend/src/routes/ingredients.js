import { Router } from 'express'
import { pool } from '../db.js'
import { INGREDIENT_UNITS } from '../pricing.js'
import { parseId } from '../validation.js'

const router = Router()
const MEASURE_TYPES = Object.keys(INGREDIENT_UNITS)
const MAX_PURCHASE_PRICE = 99999999.99

function mapIngredient(row) {
  const units = INGREDIENT_UNITS[row.measureType]
  return {
    id: Number(row.id),
    name: row.name,
    measureType: row.measureType,
    quantityUnit: units.quantityUnit,
    purchaseUnit: units.purchaseUnit,
    purchasePrice: Number(row.purchasePrice),
  }
}

function validatePurchasePrice(value) {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= MAX_PURCHASE_PRICE &&
    Number(value.toFixed(2)) === value
  )
}

router.get('/', async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, name, measure_type AS measureType,
            purchase_price AS purchasePrice
     FROM ingredients
     ORDER BY name`
  )
  res.json(rows.map(mapIngredient))
})

router.post('/', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
  const { measureType, purchasePrice } = req.body ?? {}
  if (!name || name.length > 100) {
    return res.status(400).json({ error: 'Ingredient name is required and must be at most 100 characters.' })
  }
  if (!MEASURE_TYPES.includes(measureType)) {
    return res.status(400).json({ error: 'measureType must be mass, volume, or piece.' })
  }
  if (!validatePurchasePrice(purchasePrice)) {
    return res.status(400).json({ error: 'purchasePrice must be a positive amount with at most 2 decimal places.' })
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO ingredients (name, measure_type, purchase_price) VALUES (?, ?, ?)',
      [name, measureType, purchasePrice]
    )
    const [rows] = await pool.execute(
      `SELECT id, name, measure_type AS measureType,
              purchase_price AS purchasePrice
       FROM ingredients WHERE id = ?`,
      [result.insertId]
    )
    res.status(201).json(mapIngredient(rows[0]))
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An ingredient with this name already exists.' })
    }
    throw error
  }
})

router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) {
    return res.status(400).json({ error: 'Ingredient id must be a positive integer.' })
  }
  if (!validatePurchasePrice(req.body?.purchasePrice)) {
    return res.status(400).json({ error: 'purchasePrice must be a positive amount with at most 2 decimal places.' })
  }

  const [result] = await pool.execute(
    'UPDATE ingredients SET purchase_price = ? WHERE id = ?',
    [req.body.purchasePrice, id]
  )
  if (result.affectedRows === 0) {
    const [rows] = await pool.execute('SELECT id FROM ingredients WHERE id = ?', [id])
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ingredient not found.' })
    }
  }

  const [rows] = await pool.execute(
    `SELECT id, name, measure_type AS measureType,
            purchase_price AS purchasePrice
     FROM ingredients WHERE id = ?`,
    [id]
  )
  res.json(mapIngredient(rows[0]))
})

export default router
