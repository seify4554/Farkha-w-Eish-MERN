# Grading Checklist

## Implementation score coverage

| Grading item | Status | Evidence in project |
|---|---|---|
| MongoDB cluster with at least 3 collections | ✅ Implemented | 7 Mongoose collections: Users, Categories, MenuItems, Inventory, Recipes, Orders, Attendance |
| Use `.env` for environment variables | ✅ Implemented | `server/.env` for Atlas URI, port, JWT and DNS; `client/.env` for API URL; safe `.env.example` files included |
| Connect to MongoDB using Mongoose | ✅ Implemented | `mongoose.connect(mongoUri)` in `server/index.js` and `server/seed.js` |
| Express backend with minimum 3 functionalities | ✅ Implemented | Authentication, order/kitchen workflow, inventory/recipes, GPS attendance, finance analytics, employee management |
| CRUD operations | ✅ Implemented | Employee, Menu, Inventory and Recipe full CRUD; Order create/read/update/delete flow |
| Admin dashboard | ✅ Implemented | Admin-only dashboard, management modules, Today Sales/Profit cards and dedicated Finance page |
| React frontend interacting with backend | ✅ Implemented | React + Axios + React Router consuming the Express REST API |
| Login and signup | ✅ Implemented | `/api/auth/login`, `/api/auth/signup`, hashed passwords, signed tokens and role-based authorization |
| Writing / Documentation | ✅ Implemented | `README.md`, `DOCUMENTATION.md`, `PROJECT_MAP.md`, test report and GUI screenshots |

**Implementation rubric coverage: 18/18 items are represented in the code.** Actual awarded marks remain the instructor's decision.

## Enriched / bonus features

- GPS attendance with employee location, accuracy and distance from MSA branch without a strict clock-in block.
- Arabic/English switch with RTL/LTR support and saved language preference.
- Recipe-based and direct standalone-item inventory deduction with double-deduction protection.
- Admin finance analytics: sales revenue, COGS, gross profit, margin, payment split, current stock value and 7-day daily results.
- Forced DNS configuration for reliable MongoDB Atlas SRV resolution on the tested Windows/ISP setup.
- Searchable reusable CRUD tables and role-separated Admin/Cashier/Chef/Employee interfaces.

## Before final submission

1. Replace the team-member placeholders in `DOCUMENTATION.md` with the real names and student IDs.
2. Keep `.env` out of public GitHub. Commit `.env.example`; the ZIP contains `.env` only for the local classroom demo.
3. Do not run `npm run seed` unless you intentionally want to reset all demo collections.
