# AI usage log — Stage 11

## Project

Horeca Cost Controller: an Express API and React frontend backed by MariaDB in Docker.

## AI assistance

- Copilot read the Stage 11 JWT assignment and adapted its task ownership examples to recipes and menu categories.
- No shareable conversation URL was provided for this Copilot session.

## Copilot requests and results

1. **Request:** Read the Stage 11 PDF and implement its authentication and authorization requirements.
   **Result:** Added bcrypt registration/login, JWT issuance and verification, authenticated API routes, and per-user recipe ownership.
2. **Request:** Add the authentication flow to the existing React application.
   **Result:** Added login and registration pages, an auth context, protected menu/detail routes, token persistence, automatic logout on unauthorized API responses, and a user/logout header.
3. **Request:** Preserve the existing Docker database while adding demo accounts.
   **Result:** Added two demo accounts and split the sample recipes between them in the fresh-install schema. Added an idempotent startup migration for the previous Stage 10 demo account and its sample data, without resetting the existing database volume.
4. **Request:** Update Stage 11 documentation and verify the implementation.
   **Result:** Updated the README setup instructions, status, API examples, verification table, and this log.
5. **Request:** Generate a suggested price automatically without asking for a manually entered cost.
   **Result:** First added category/course reference-cost estimates and removed the manual cost field. This was later replaced for new and demo recipes by ingredient-level costing.
6. **Request:** Make the estimates more realistic for every existing and future product, including ingredients such as halibut.
   **Result:** Added a purchase-price ingredient catalog, per-portion ingredient quantities and costs, an ingredient editor, live recipe-form estimates, and recipe detail breakdowns. New recipes require at least one ingredient. Existing demo recipes receive seeded ingredient quantities; older recipes without a breakdown continue to use an explicitly described category/course fallback until edited.

## Scope and decisions

- The API follows the assignment's `nume`, `email`, and `parola` request fields while keeping the existing database's `name` and `password_hash` columns.
- Recipe reads, writes, updates, and deletes use `req.user.id`; the client cannot select an owner by sending `user_id`.
- Menu categories are also authenticated because they are only used by the private recipe pages.
- Demo accounts are `ana@horeca.local` and `bogdan@horeca.local`; both use `parola123`. The password is stored as a bcrypt hash.
- JWT secrets are required at server startup and must be generated privately in the ignored `backend/.env`.
- Tokens are stored in `localStorage` for this coursework implementation; the README notes the XSS tradeoff and the production preference for `httpOnly` cookies.
- Recipe costs use ingredient quantities and the purchase prices in the editable catalog when the recipe has ingredient associations. The initial catalog values are reference estimates, not verified live supplier quotes. Older recipes without ingredient associations retain a category/course fallback for compatibility until their ingredient quantities are entered.
- Purchase units are kilograms, liters, or pieces; recipe quantities are grams, milliliters, or pieces. Suggested menu prices use a 30% target food-cost ratio and exclude VAT and operating costs.

## Verification

- Earlier Stage 11 verification: backend `npm test` passed all seven tests, including JWT middleware and estimate checks; frontend lint/build passed.

## Ingredient-pricing follow-up verification

- Backend `npm test` passes all eight tests; frontend lint and production build pass.
- The API applied the ingredient migration to the existing MariaDB volume without resetting it.
- Live API checks confirmed Carbonara at 9.43 RON per portion, the saved halibut recipe at 33.83 RON, and 180 g of halibut alone at 27 RON with a 90 RON suggested price. Editing that test recipe to 200 g recalculated its cost to 30 RON; the temporary recipe was deleted afterward.
- New recipe requests without ingredients and requests containing unknown ingredient IDs return 400.
- Browser checks confirmed the ingredient catalog page, the live form estimate, recipe cards, and the halibut ingredient-cost breakdown.
- API end-to-end checks passed: anonymous and invalid tokens return 401; wrong password and unknown email return the same 401 message; registration stores a `$2b$10$` hash and does not return it; two accounts see separate recipes; another user's recipe returns 404 on GET, PATCH, and DELETE; and a submitted `user_id` does not change ownership.
- Browser-tested registration, login, refresh persistence, logout, and redirecting an unauthenticated detail-page visitor to login.
- Temporary API/browser test accounts and the temporary test recipe were removed.
- Verified that recipe cards/details display estimated portion costs and suggested prices, and that creating/editing recipes no longer requires a cost or price input.
