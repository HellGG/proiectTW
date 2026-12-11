import 'dotenv/config'
import app from './app.js'
import {
  ensureAuthSchema,
  ensureIngredientSchema,
  ensurePricingSchema,
  pool,
} from './db.js'

const PORT = Number(process.env.PORT ?? 3001)

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.')
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is missing or too short (minimum 32 characters).')
  process.exit(1)
}

try {
  await pool.query('SELECT 1')
  await ensurePricingSchema()
  await ensureAuthSchema()
  await ensureIngredientSchema()
  console.log('Connected to MariaDB.')
  app.listen(PORT, () => {
    console.log(`API running at http://localhost:${PORT}`)
  })
} catch (error) {
  const reason = error.message || error.code || 'Unknown connection error.'
  console.error(`Database startup failed: ${reason}`)
  await pool.end()
  process.exitCode = 1
}
