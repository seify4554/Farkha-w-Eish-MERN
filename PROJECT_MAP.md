# Project Map

## Backend

- `server/.env` – local runtime environment values (Atlas URI, JWT, port and DNS); ignored by Git.
- `server/.env.example` – safe environment template for GitHub/documentation.
- `server/config.js` – validates/exports environment configuration.
- `server/index.js` – Express setup, forced DNS workaround, Mongoose connection, health check and route registration.
- `server/models/models.js` – Mongoose models: User, Category, MenuItem, Inventory, Recipe, Order and Attendance.
- `server/middleware/auth.js` – token authentication and role authorization.
- `server/utils/security.js` – scrypt password hashing and HMAC-signed JWT implementation.
- `server/utils/orderCost.js` – stock deductions, COGS snapshots, legacy finance repair and stock restoration.
- `server/routes/auth.js` – signup, login and current-user endpoints.
- `server/routes/users.js` – Admin employee CRUD.
- `server/routes/menu.js` – menu CRUD and direct stock links.
- `server/routes/inventory.js` – stock CRUD including cost per inventory unit.
- `server/routes/recipes.js` – recipe CRUD.
- `server/routes/orders.js` – cashier orders, enforced kitchen/pickup workflow, cooking timestamps, inventory deduction and financial snapshot.
- `server/routes/finance.js` – Admin-only sales, COGS, gross-profit, margin and 7-day analytics.
- `server/routes/attendance.js` – GPS clock-in/out and distance calculation.
- `server/seed.js` – optional complete demo-data reset using the same `.env` and forced DNS settings.

## Frontend

- `client/.env` / `.env.example` – React API base URL configuration.
- `client/src/App.js` – public and protected routes.
- `client/src/context/AuthContext.js` – persistent staff session.
- `client/src/context/LanguageContext.js` – English/Arabic translations, RTL/LTR and saved language.
- `client/src/components/ProtectedRoute.js` – role-based route protection.
- `client/src/components/Layout.js` – role-aware navigation, Pickup/Finance links, language switch and logout.
- `client/src/components/Modal.js` – closable modal (X, Cancel, Escape and backdrop click).
- `client/src/components/CrudTable.js` – reusable searchable CRUD table.
- `client/src/pages/Dashboard.js` – role-specific dashboard including Admin sales/profit cards.
- `client/src/pages/Finance.js` – Admin financial analytics.
- `client/src/pages/Attendance.js` – GPS attendance.
- `client/src/pages/Pickup.js` – Ready-order customer handover queue for Admin/Cashier/Employee.
- `client/src/utils/time.js` – cooking/waiting duration helpers.
- Other pages implement Cashier, Kitchen, Stock, Menu, Orders, Employees, Recipes and authentication.
