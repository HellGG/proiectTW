import mysql from 'mysql2/promise'

export const pool = mysql.createPool({
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER ?? 'horeca_app',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'horeca_cost_controller',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
})

export async function ensurePricingSchema() {
  await pool.query(
    `ALTER TABLE recipes
     ADD COLUMN IF NOT EXISTS portion_cost DECIMAL(10, 2) NULL AFTER name`
  )
}
