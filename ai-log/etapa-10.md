# AI usage log — Stage 10

## Project

Horeca Cost Controller: an Express API and React frontend backed by MariaDB in Docker.

## AI assistance

- Copilot read the Stage 10 course guide and adapted the database schema, API, and UI requirements to the recipe model.
- No shareable conversation URL was provided for this Copilot session.

## Copilot requests and results

1. **Request:** Read the Stage 10 PDF and implement its persistence and complete CRUD requirements.
   **Result:** Added the MariaDB schema, Docker Compose service, database connection pool, category lookup route, parameterized recipe CRUD, and database connection check at API startup.
2. **Request:** Keep the existing recipe frontend working with relational menu categories.
   **Result:** Loaded categories from the API, reused the recipe form for editing, and added detail-page edit and delete actions.
3. **Request:** Run the database in Docker and verify the feature end to end.
   **Result:** Started an isolated MariaDB container, verified schema, CRUD, constraints, SQL parameterization, browser behavior, and persistence across server and container restarts.
4. **Request:** Update the Stage 10 project documentation.
   **Result:** Updated the README setup instructions, status, verification table, and this log.

## Scope and decisions

- The database has `users`, `categories`, and `recipes` tables. A fixed demo user is used until the authentication stage.
- Recipe responses retain the existing frontend fields and include `category_id`, joined `menuCategory`, and `created_at`.
- Categories come from `/categories`; nullable category relationships are supported.
- Database credentials are in ignored local `.env` files. The app connects as `horeca_app`, never as root.
- Another MariaDB project already occupied port 3306, so this machine's ignored local environment uses port 3307 for this project's container. The checked-in examples retain 3306 as the default for clean setups.

## Verification

- `npm ci` succeeded in both `backend/` and `frontend/`; frontend lint and production build succeeded.
- Docker Compose started MariaDB 11.4 and reported the container healthy.
- Verified the three tables, both foreign keys, `ON DELETE CASCADE`, and `ON DELETE SET NULL`.
- Verified category listing and recipe CRUD, joined category names, invalid category errors, blank-name validation, SQL-looking recipe names, and SQL-like IDs.
- Browser-tested add, toggle, edit, category change, and delete with no JavaScript or CORS errors.
- Confirmed a recipe survived both an API-server restart and a MariaDB-container restart; removed the temporary test recipe afterward.
- Confirmed the API exits with an explicit connection error when MariaDB is unreachable.
