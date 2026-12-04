-- MariaDB Docker selects MARIADB_DATABASE before executing this init script.
SET NAMES utf8mb4;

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

INSERT INTO users (id, name, email, password_hash)
VALUES (1, 'Demo User', 'demo@horeca.local', 'not-used-until-auth-stage');

INSERT INTO categories (id, name) VALUES
  (1, 'Pasta'),
  (2, 'Grill'),
  (3, 'Bar'),
  (4, 'Dessert'),
  (5, 'Starters');

INSERT INTO recipes (user_id, category_id, name, available, course_type) VALUES
  (1, 1, 'Carbonara Pasta', TRUE, 'Main'),
  (1, 2, 'Lamb Ribs with Citrus Glaze', FALSE, 'Main'),
  (1, 3, 'Craft IPA Beer', TRUE, 'Drink');
