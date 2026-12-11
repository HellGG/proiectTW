-- MariaDB Docker selects MARIADB_DATABASE before executing this init script.
SET NAMES utf8mb4;

DROP TABLE IF EXISTS recipe_ingredients;
DROP TABLE IF EXISTS ingredients;
DROP TABLE IF EXISTS recipes;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ingredients (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  measure_type ENUM('mass', 'volume', 'piece') NOT NULL,
  purchase_price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE recipes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NULL,
  name VARCHAR(100) NOT NULL,
  portion_cost DECIMAL(10, 2) NULL,
  available BOOLEAN NOT NULL DEFAULT FALSE,
  course_type ENUM('Main', 'Dessert', 'Drink') NOT NULL DEFAULT 'Main',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recipes_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_recipes_category
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
  INDEX idx_recipes_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE recipe_ingredients (
  recipe_id INT UNSIGNED NOT NULL,
  ingredient_id INT UNSIGNED NOT NULL,
  quantity DECIMAL(10, 3) NOT NULL,
  PRIMARY KEY (recipe_id, ingredient_id),
  CONSTRAINT fk_recipe_ingredients_recipe
    FOREIGN KEY (recipe_id) REFERENCES recipes (id) ON DELETE CASCADE,
  CONSTRAINT fk_recipe_ingredients_ingredient
    FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (id, name, email, password_hash)
VALUES
  (1, 'Ana Demo', 'ana@horeca.local',
   '$2b$10$.UwhsV8clG54Y4UXgRueRO3mFm27PuLwCl49o1d6XlVGzDIQR395u'),
  (2, 'Bogdan Demo', 'bogdan@horeca.local',
   '$2b$10$.UwhsV8clG54Y4UXgRueRO3mFm27PuLwCl49o1d6XlVGzDIQR395u');

INSERT INTO categories (id, name) VALUES
  (1, 'Pasta'),
  (2, 'Grill'),
  (3, 'Bar'),
  (4, 'Dessert'),
  (5, 'Starters');

INSERT INTO ingredients (id, name, measure_type, purchase_price) VALUES
  (1, 'Dry pasta', 'mass', 12.00),
  (2, 'Egg', 'piece', 1.20),
  (3, 'Pancetta', 'mass', 90.00),
  (4, 'Parmesan', 'mass', 110.00),
  (5, 'Black pepper', 'mass', 100.00),
  (6, 'Olive oil', 'volume', 45.00),
  (7, 'Halibut fillet', 'mass', 150.00),
  (8, 'Potato', 'mass', 8.00),
  (9, 'Butter', 'mass', 45.00),
  (10, 'Lemon', 'piece', 1.20),
  (11, 'Parsley', 'mass', 40.00),
  (12, 'Asparagus', 'mass', 35.00),
  (13, 'Dry white wine', 'volume', 35.00),
  (14, 'Shallot', 'mass', 25.00),
  (15, 'Lamb ribs', 'mass', 100.00),
  (16, 'Honey', 'mass', 35.00),
  (17, 'Craft IPA', 'piece', 6.50);

INSERT INTO recipes (user_id, category_id, name, available, course_type) VALUES
  (1, 1, 'Carbonara Pasta', TRUE, 'Main'),
  (2, 2, 'Lamb Ribs with Citrus Glaze', FALSE, 'Main'),
  (1, 3, 'Craft IPA Beer', TRUE, 'Drink');

INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity) VALUES
  (1, 1, 100),
  (1, 2, 1),
  (1, 3, 50),
  (1, 4, 20),
  (1, 5, 1),
  (1, 6, 5),
  (2, 5, 1),
  (2, 6, 5),
  (2, 10, 0.5),
  (2, 15, 250),
  (2, 16, 15),
  (3, 17, 1);
