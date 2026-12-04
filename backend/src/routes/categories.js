import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

router.get('/', async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, name FROM categories ORDER BY name'
  )
  res.json(rows.map((row) => ({ ...row, id: Number(row.id) })))
})

export default router
