import mysql from 'mysql2/promise'

const DEMO_PASSWORD_HASH = '$2b$10$.UwhsV8clG54Y4UXgRueRO3mFm27PuLwCl49o1d6XlVGzDIQR395u'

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

export async function ensureAuthSchema() {
  const [legacyUsers] = await pool.execute(
    `SELECT id FROM users
     WHERE email = 'demo@horeca.local'
       AND password_hash = 'not-used-until-auth-stage'`
  )

  if (legacyUsers.length > 0) {
    await pool.execute(
      `UPDATE users
       SET name = 'Ana Demo', email = 'ana@horeca.local', password_hash = ?
       WHERE id = ?`,
      [DEMO_PASSWORD_HASH, legacyUsers[0].id]
    )
  }

  await pool.execute(
    `INSERT INTO users (name, email, password_hash)
     SELECT 'Bogdan Demo', 'bogdan@horeca.local', ?
     WHERE NOT EXISTS (
       SELECT 1 FROM users WHERE email = 'bogdan@horeca.local'
     )`,
    [DEMO_PASSWORD_HASH]
  )

  if (legacyUsers.length > 0) {
    await pool.execute(
      `UPDATE recipes
       SET user_id = (
         SELECT id FROM users WHERE email = 'bogdan@horeca.local'
       )
       WHERE name = 'Lamb Ribs with Citrus Glaze'
         AND user_id = ?`,
      [legacyUsers[0].id]
    )
  }
}

export async function ensureIngredientSchema() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS ingredients (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL UNIQUE,
      measure_type ENUM('mass', 'volume', 'piece') NOT NULL,
      purchase_price DECIMAL(10, 2) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  )
  await pool.query(
    `CREATE TABLE IF NOT EXISTS recipe_ingredients (
      recipe_id INT UNSIGNED NOT NULL,
      ingredient_id INT UNSIGNED NOT NULL,
      quantity DECIMAL(10, 3) NOT NULL,
      PRIMARY KEY (recipe_id, ingredient_id),
      CONSTRAINT fk_recipe_ingredients_recipe
        FOREIGN KEY (recipe_id) REFERENCES recipes (id) ON DELETE CASCADE,
      CONSTRAINT fk_recipe_ingredients_ingredient
        FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  )

  await pool.query(
    `INSERT IGNORE INTO ingredients (name, measure_type, purchase_price) VALUES
      ('Dry pasta', 'mass', 12.00),
      ('Egg', 'piece', 1.20),
      ('Pancetta', 'mass', 90.00),
      ('Parmesan', 'mass', 110.00),
      ('Black pepper', 'mass', 100.00),
      ('Olive oil', 'volume', 45.00),
      ('Halibut fillet', 'mass', 150.00),
      ('Potato', 'mass', 8.00),
      ('Butter', 'mass', 45.00),
      ('Lemon', 'piece', 1.20),
      ('Parsley', 'mass', 40.00),
      ('Asparagus', 'mass', 35.00),
      ('Dry white wine', 'volume', 35.00),
      ('Shallot', 'mass', 25.00),
      ('Lamb ribs', 'mass', 100.00),
      ('Honey', 'mass', 35.00),
      ('Craft IPA', 'piece', 6.50)`
  )

  const demoRecipeIngredients = [
    ['ana@horeca.local', 'Carbonara Pasta', 'Dry pasta', 100],
    ['ana@horeca.local', 'Carbonara Pasta', 'Egg', 1],
    ['ana@horeca.local', 'Carbonara Pasta', 'Pancetta', 50],
    ['ana@horeca.local', 'Carbonara Pasta', 'Parmesan', 20],
    ['ana@horeca.local', 'Carbonara Pasta', 'Black pepper', 1],
    ['ana@horeca.local', 'Carbonara Pasta', 'Olive oil', 5],
    ['ana@horeca.local', 'Halibut with bourblan souce and asparagus', 'Halibut fillet', 180],
    ['ana@horeca.local', 'Halibut with bourblan souce and asparagus', 'Asparagus', 100],
    ['ana@horeca.local', 'Halibut with bourblan souce and asparagus', 'Butter', 20],
    ['ana@horeca.local', 'Halibut with bourblan souce and asparagus', 'Lemon', 0.25],
    ['ana@horeca.local', 'Halibut with bourblan souce and asparagus', 'Dry white wine', 50],
    ['ana@horeca.local', 'Halibut with bourblan souce and asparagus', 'Shallot', 15],
    ['bogdan@horeca.local', 'Lamb Ribs with Citrus Glaze', 'Lamb ribs', 250],
    ['bogdan@horeca.local', 'Lamb Ribs with Citrus Glaze', 'Honey', 15],
    ['bogdan@horeca.local', 'Lamb Ribs with Citrus Glaze', 'Lemon', 0.5],
    ['bogdan@horeca.local', 'Lamb Ribs with Citrus Glaze', 'Olive oil', 5],
    ['bogdan@horeca.local', 'Lamb Ribs with Citrus Glaze', 'Black pepper', 1],
    ['ana@horeca.local', 'Craft IPA Beer', 'Craft IPA', 1],
  ]
  const seedSelects = demoRecipeIngredients
    .map(() => 'SELECT ? AS email, ? AS recipe_name, ? AS ingredient_name, ? AS quantity')
    .join(' UNION ALL ')
  await pool.execute(
    `INSERT IGNORE INTO recipe_ingredients (recipe_id, ingredient_id, quantity)
     SELECT r.id, i.id, seed.quantity
     FROM (${seedSelects}) AS seed
     JOIN users u ON u.email = seed.email
     JOIN recipes r ON r.user_id = u.id AND r.name = seed.recipe_name
     JOIN ingredients i ON i.name = seed.ingredient_name
     WHERE NOT EXISTS (
       SELECT 1 FROM recipe_ingredients existing WHERE existing.recipe_id = r.id
     )`,
    demoRecipeIngredients.flat()
  )
}
