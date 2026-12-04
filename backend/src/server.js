import 'dotenv/config'
import app from './app.js'
import { ensurePricingSchema, pool } from './db.js'

const PORT = Number(process.env.PORT ?? 3001)

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.')
}

try {
  await pool.query('SELECT 1')
  await ensurePricingSchema()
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
