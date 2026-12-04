# AI usage log — Stage 9

## Project

Horeca Cost Controller: a React frontend backed by a custom Express API.

## AI assistance

- Copilot read the Stage 9 course guide and adapted its Node.js/Express requirements to the recipe model.
- No shareable conversation URL was provided for this Copilot session.

## Copilot requests and results

1. **Request:** Read the Stage 9 PDF carefully and start implementing the requirements.
   **Result:** Replaced `json-server` with an Express API, added REST routes for recipe CRUD, server-side validation, CORS, centralized error responses, and a health endpoint.
2. **Request:** Keep the existing React application working against the custom API.
   **Result:** Kept the existing `/recipes` API contract and taught the frontend API helper to display the server's `{ error }` messages.
3. **Request:** Document how to run and verify the stage.
   **Result:** Updated the README run instructions, Stage 9 overview, status, and verification table.

## Scope and decisions

- The API exposes `GET /recipes`, `GET /recipes/:id`, `POST /recipes`, `PATCH /recipes/:id`, and `DELETE /recipes/:id`.
- Valid recipe types and categories match `frontend/src/constants.js`.
- Recipe data is held in server memory and resets on restart, as required before the MariaDB stage.
- The server listens on port 3001 by default and allows the Vite origin `http://localhost:5173`; both can be configured through environment variables.

## Verification

- `npm ci` succeeded in both `frontend/` and `backend/`.
- `npm run lint` and `npm run build` succeeded in `frontend/`.
- Started the API with `npm start`; health, CORS, all five CRUD routes, invalid IDs, unknown routes, and invalid POST payloads returned the expected status codes.
- In the browser, the app loaded all three recipes, created one, toggled its availability, confirmed the change survived a refresh, and deleted it. An unknown recipe displayed the API's `Recipe not found.` message.
- No CORS or JavaScript errors occurred during the successful menu and CRUD checks.
