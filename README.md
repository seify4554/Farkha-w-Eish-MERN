# Farkha w Eish Restaurant Management System

A MERN restaurant management project built with React, Express, MongoDB and Mongoose. The current version includes secure staff login, public employee signup, role-based access, CRUD management, cashier/kitchen flow, automatic inventory consumption, admin profit analytics, searchable tables, bilingual Arabic/English UI and GPS attendance.

## Main roles

- **Admin**: dashboard, finance/profit analytics, stock, menu, orders, employees, attendance, recipes, cashier and kitchen.
- **Cashier**: cashier, orders, attendance and role-specific dashboard.
- **Chef**: kitchen, orders, attendance and role-specific dashboard.
- **Employee**: attendance and personal dashboard only.

Role permissions are enforced in both React and the Express API.

## Quick start

**Recommended:** Node.js 20.6+ (the project uses Node's native `--env-file` support).


### 1. Server

```bash
cd server
npm install
npm start
```

Server: `http://localhost:5000`

The server loads configuration from `server/.env` using Node's native `--env-file` support. The submission ZIP contains a working local demo `.env`; `.env.example` is the safe template for GitHub. MongoDB Atlas configuration, JWT secret, port and forced DNS resolvers are environment variables.

### 2. Client

Open a second terminal:

```bash
cd client
npm install
npm start
```

Client: `http://localhost:3000`

### 3. Optional fresh demo data

```bash
cd server
npm run seed
```

**Warning:** the seed command clears the project collections before creating demo data.

## Demo users

After running the seed script:

- Admin: `admin@farkha.local` / `Admin123!`
- Cashier: `cashier@farkha.local` / `Cashier123!`
- Chef: `chef@farkha.local` / `Chef123!`
- Employee: `employee@farkha.local` / `Employee123!`

The login endpoint also supports the old demo database one time: a correct legacy plain-text password is automatically upgraded to a scrypt password hash after login.

## GPS attendance

The demo branch is configured at MSA University, 6th October City, Egypt. GPS does **not** block attendance. Every clock-in records:

- employee identity from the login token (no manual MongoDB ID)
- latitude and longitude
- browser-reported GPS accuracy
- calculated distance from the store
- location label: On site / Nearby / Remote
- clock-in and clock-out time
- hours worked

For production hosting, use HTTPS so browser geolocation works reliably. Localhost is normally treated as a secure context by modern browsers.

## MongoDB collections

The project uses seven collections/models:

1. Users
2. Categories
3. Menu Items
4. Inventory
5. Recipes
6. Orders
7. Attendance

## Project files

- `DOCUMENTATION.md` – full college documentation.
- `GRADING_CHECKLIST.md` – rubric-by-rubric implementation review.
- `PROJECT_MAP.md` – source-code map.
- `docs/screenshots/` – GUI preview screenshots for documentation.

## Environment variables / GitHub

`server/.env` and `client/.env` are used for runtime configuration and are ignored by Git. Commit the `.env.example` files instead. The submission ZIP includes local `.env` files only so the classroom demo runs immediately. Never push real Atlas credentials or JWT secrets to a public repository.

## Login / Network Error troubleshooting

This revision fixes the common Axios `Network Error` caused when React starts on port 3001/3002 while the backend only allowed port 3000.

### Easiest Windows start

Double-click:

```text
START_PROJECT.bat
```

It opens a backend terminal and a frontend terminal. Do not close the backend terminal while using the website.

### Check the backend before logging in

Open this URL in your browser:

```text
http://localhost:5000/api/health
```

Healthy result:

```json
{"api":"ok","database":"connected","port":5000,"dnsServers":["8.8.8.8","8.8.4.4"]}
```

If it says `database: disconnected`, inspect the backend terminal and check:

1. `MONGO_URI` in `server/.env` is valid.
2. MongoDB Atlas -> Network Access allows your current IP (for a classroom demo, `0.0.0.0/0` is the simplest temporary option; restrict it again later).
3. MongoDB Atlas Database Access username/password match the URI.
4. The server forces the DNS resolvers listed in `DNS_SERVERS` before Mongoose connects, which prevents the Windows/ISP `querySrv ECONNREFUSED` issue seen during testing.
5. Restart `npm start` inside `server` after changing `.env`.

If `/api/health` cannot open at all, the Express backend is not running.

### Demo login accounts

Run this once if the database does not already contain the demo accounts:

```bash
cd server
npm run seed
```

Then use:

- Admin: `admin@farkha.local` / `Admin123!`
- Cashier: `cashier@farkha.local` / `Cashier123!`
- Chef: `chef@farkha.local` / `Chef123!`
- Employee: `employee@farkha.local` / `Employee123!`


## Reliable demo login
When the server connects to MongoDB, it automatically repairs/creates only the four demo login accounts. It does **not** delete menu, stock, orders, attendance, or other application data.

- Admin: `admin@farkha.local` / `Admin123!`
- Cashier: `cashier@farkha.local` / `Cashier123!`
- Chef: `chef@farkha.local` / `Chef123!`
- Employee: `employee@farkha.local` / `Employee123!`

You no longer need to run `npm run seed` just to make login work. The seed command still resets demo data, so use it only when you intentionally want a full reset.

## Final stock-control fix

Inventory is now consumed in two ways:

1. **Recipe items / meals**: every ingredient in the Recipe is deducted when the order first reaches `Ready` or `Completed`.
2. **Standalone items**: a Menu Item can have a **Direct Stock Item** plus **Quantity Used Per Sale**. This is used when the menu item has no Recipe.

The project automatically repairs the existing demo data on startup without deleting anything:

- Fries -> 200 g from `Fries` stock per standalone sale
- Coleslaw -> 200 g from `Coleslaw` stock per standalone sale
- Soda -> 1 can from `Soda Can` stock per standalone sale

An order stores `stockDeductedAt`, so inventory is deducted only once. Completed orders cannot be reopened because stock and financial results are finalized. If an Admin deletes an already-deducted order, its consumed stock is restored before the order is removed. Existing old Ready/Completed orders are marked during upgrade to prevent accidental double deduction.

Admins can configure the direct stock link from **Menu -> Add/Edit Menu Item**. A Recipe always takes priority over a direct stock link.

## English / Arabic interface

The whole React interface now supports English and Arabic. Use the language button on the login/signup page or in the sidebar.

- language choice persists in `localStorage`
- Arabic switches the document to RTL
- English switches back to LTR
- navigation, dashboards, CRUD tables/forms, cashier, kitchen, attendance, login/signup, statuses and payment labels are translated
- menu/category/inventory names use `nameAr` automatically in Arabic and fall back to English if Arabic data is missing


## Admin finance / profit analytics

The Admin has a dedicated **Finance** page plus Today Sales / Today Gross Profit cards on the main dashboard. Finance uses completed orders only and reports:

- sales revenue
- ingredient/stock cost (COGS)
- gross profit and gross margin
- completed orders and item quantity sold
- cash vs card sales
- average order value
- current remaining stock value
- daily results for the last 7 days
- all-time totals

Inventory `cost` means **cost per inventory unit** (for example EGP per gram, piece or can). When stock is first deducted for an order, the backend snapshots the ingredient quantities and unit costs into the Order. Therefore historical profit does not change later if the Admin edits an inventory cost.

Formula used: `Gross Profit = Completed Sales Revenue - Cost of Goods Sold (COGS)`.

## Final customer handover workflow + kitchen timer

The order lifecycle is now separated into real restaurant responsibilities:

1. **Cashier** creates the order (`Pending`).
2. **Kitchen / Chef** clicks **Start Preparing** (`Preparing`). The backend stores `preparingStartedAt` and the kitchen page shows a live cooking timer.
3. **Kitchen / Chef** clicks **Done Cooking** (`Ready`). The backend stores `readyAt`, `cookingDurationSeconds` and `preparedBy`, and stock/COGS are finalized exactly once.
4. **Cashier / Employee / Admin** opens **Pickup / Handover** and clicks **Hand to Customer & Complete** only when the customer actually receives the order (`Completed`). The backend stores `completedAt` and `completedBy`.

The server enforces these role/status transitions. A Chef cannot complete customer handover, and an Employee cannot mark food as cooked.

The Cashier menu also has a quantity selector for each item and `+ / -` quantity controls in the cart, so adding 5 of the same item no longer requires clicking the menu item five times.
