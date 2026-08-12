# Farkha w Eish Restaurant Management System

## Team Members

> Replace the placeholders below with the exact team information before submission.

- Team Member 1 – Student ID: __________
- Team Member 2 – Student ID: __________
- Team Member 3 – Student ID: __________
- Team Member 4 – Student ID: __________
- Team Member 5 – Student ID: __________

## 1. Introduction

Farkha w Eish is a web-based restaurant management system designed to organize day-to-day restaurant operations in one application. It combines staff authentication, employee roles, menu and inventory management, order processing, kitchen workflow, recipe-based stock consumption, financial/profit analytics and GPS-assisted attendance.

## 2. Problem Definition

Small restaurants often manage orders, stock and employee attendance using separate tools or manual records. This creates duplicated work, weak access control, stock mistakes and difficulty knowing which employee performed an action. The proposed system centralizes these operations and gives each staff member access only to the modules required by their role.

## 3. Scope

The implemented scope includes:

- Staff login and employee signup.
- Role-based permissions for Admin, Cashier, Chef and Employee.
- Admin employee CRUD.
- Menu CRUD and categories.
- Inventory CRUD, low-stock indication and cost-per-unit tracking.
- Recipe-to-inventory relationships.
- Cashier order creation.
- Kitchen order-status workflow.
- Automatic recipe/direct-stock deduction when an order first becomes Ready or Completed.
- Order history and management.
- GPS clock-in/clock-out with distance and browser GPS accuracy.
- Search on management tables.
- Admin sales/COGS/gross-profit reporting with daily and all-time figures.
- English/Arabic language switch with RTL/LTR support.
- `.env` configuration with forced DNS servers for reliable MongoDB Atlas SRV lookup.

## 4. System Architecture

```text
React Frontend (port 3000)
        |
        | Axios / JSON / Bearer auth token
        v
Express REST API (port 5000)
        |
        | Mongoose ODM
        v
MongoDB Atlas
```

### Security flow

```text
Login / Signup
   -> Express validates credentials
   -> Password stored as scrypt hash
   -> Signed JWT returned to browser
   -> React stores session token
   -> Axios sends Authorization: Bearer <token>
   -> Express authentication middleware verifies token
   -> Role middleware accepts/rejects protected actions
```

## 5. Database Collections

The project exceeds the requirement of three collections and uses seven:

1. **Users** – staff accounts, roles and active status.
2. **Categories** – menu grouping.
3. **MenuItems** – products, price and category.
4. **Inventory** – ingredients, quantities, reorder levels and cost.
5. **Recipes** – relationships between menu products and inventory ingredients.
6. **Orders** – ordered items, total, payment and kitchen status.
7. **Attendance** – GPS position, distance, accuracy and work times.

## 6. Main Backend Functionalities

### Authentication and authorization

Public signup creates an Employee account. Admin/Cashier/Chef roles are assigned by an Admin. Passwords are hashed before storage. Protected API routes require a signed login token and validate the user's role.

### Order and kitchen workflow

Cashier or Admin can create an order. Chef/Admin can progress kitchen status. When an order first changes to `Ready` or `Completed`, the backend reads its Recipe (or direct stock link for standalone products), deducts used inventory quantities exactly once and snapshots the inventory cost used by that order.

### GPS attendance

Attendance uses the logged-in user automatically. The frontend requests browser geolocation with high accuracy enabled and sends latitude, longitude and accuracy to the backend. The backend calculates distance from the configured MSA demo branch using the Haversine formula. Clock-in is never rejected because of distance; it records a descriptive status instead.

## 7. API URLs

Base URL during local development: `http://localhost:5000/api`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/auth/signup` | Create Employee account | Public |
| POST | `/auth/login` | Staff login | Public |
| GET | `/auth/me` | Current logged-in user | Authenticated |
| GET/POST/PUT/DELETE | `/users` | Employee management | Admin |
| GET/POST/PUT/DELETE | `/menu` | Menu management | Read authenticated, write Admin |
| GET/POST/PUT/DELETE | `/inventory` | Stock management | Admin (Chef can read) |
| GET/POST/PUT/DELETE | `/recipes` | Recipe management | Admin (Chef can read) |
| GET | `/orders` | Order list | Admin/Cashier/Chef |
| POST | `/orders` | Create order | Admin/Cashier |
| PUT | `/orders/:id` | Update order/status | Admin/Cashier/Chef |
| DELETE | `/orders/:id` | Delete order | Admin |
| GET | `/attendance` | All attendance for Admin / own attendance for staff | Authenticated |
| GET | `/attendance/store` | Store GPS configuration | Authenticated |
| POST | `/attendance/clock-in` | GPS clock-in | Authenticated |
| PUT | `/attendance/:id/clock-out` | Clock out | Owner/Admin |
| DELETE | `/attendance/:id` | Delete attendance record | Admin |
| GET | `/finance/summary` | Today/all-time/7-day revenue, COGS, profit and stock value | Admin |

## 8. GPS Store Location

The demo restaurant branch is configured at MSA University, 6th October City, Egypt.

- Latitude: `29.956673`
- Longitude: `30.958153`
- On-site label: up to 300 m
- Nearby label: up to 1.5 km
- Remote label: above 1.5 km
- Clock-in remains allowed at every distance.

The store coordinates and distance thresholds are hard-coded in `server/routes/attendance.js` for this demo build.

## 9. Tools and Technologies

- **Frontend:** React, React Router, Axios, CSS.
- **Backend:** Node.js, Express.
- **Database:** MongoDB Atlas.
- **ODM:** Mongoose.
- **Authentication:** HMAC-signed JWT + scrypt password hashing using Node's built-in crypto module.
- **Configuration:** `.env` environment variables for MongoDB Atlas, JWT, port, DNS resolvers and React API URL; `.env.example` templates are included for GitHub.
- **Version control:** Git and GitHub.
- **Location:** Browser Geolocation API + Haversine distance calculation.

## 10. GUI Screenshots

### Login and authentication

![Login GUI](docs/screenshots/login.png)

### Admin dashboard

![Admin Dashboard GUI](docs/screenshots/admin-dashboard.png)

### GPS attendance

![Attendance GUI](docs/screenshots/attendance.png)

## 11. CRUD Modal Fix

The original Add pages used an empty JavaScript object as the edit state. Because an empty object is truthy, clicking Add incorrectly executed the update path and attempted a `PUT` request without an ID. The corrected pages now use an explicit modal mode: `create` or `edit`.

The shared modal can be dismissed by:

- Close `×` button.
- Cancel button.
- Escape key.
- Clicking outside the modal.

## 12. Bonus / Enriched Features

- GPS-based attendance with distance and GPS accuracy rather than a strict blocking radius.
- Role-aware dashboards and navigation.
- Searchable CRUD tables.
- Automatic inventory deduction from recipes and standalone product stock links.
- Admin financial analytics for revenue, stock cost (COGS), gross profit, margin, payment split and stock value.
- English/Arabic language switch with RTL/LTR support.
- Secure migration of old plain-text demo passwords to hashed values after the first correct login.

## 13. Finance and Profit Calculation

The Admin dashboard shows **Today's Sales** and **Today's Gross Profit**, and a dedicated Finance page provides more detailed reporting. Only `Completed` orders count as sales.

For every inventory item, `cost` means the purchase/cost value of one inventory unit (for example EGP per gram, piece or can). When an order first consumes stock, the server saves a financial snapshot in that Order containing the ingredient quantities, cost per unit, total Cost of Goods Sold (COGS), and gross profit. This keeps historical profit stable even if the Admin later changes an inventory cost.

The main calculations are:

- **Sales Revenue** = total of completed orders.
- **COGS** = sum of `(ingredient quantity used × inventory cost per unit)`.
- **Gross Profit** = Sales Revenue − COGS.
- **Gross Margin %** = Gross Profit ÷ Sales Revenue × 100.
- **Current Stock Value** = remaining inventory quantity × current inventory cost per unit.

The Finance page also shows completed-order count, quantity of items sold, average order value, cash/card split, all-time totals and daily results for the last seven days using Egypt time.

## 14. Environment Variables and Reliable Atlas DNS

The backend reads `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` and `DNS_SERVERS` from `server/.env`. The React frontend reads `REACT_APP_API_URL` from `client/.env`. Safe `.env.example` files are included and real `.env` files are ignored by Git.

Before `mongoose.connect(...)`, both the normal server and seed script call Node's `dns.setServers(...)` with the configured DNS servers. This preserves the workaround that fixed the tested Windows/ISP `querySrv ECONNREFUSED` MongoDB Atlas SRV lookup problem.

## 15. Conclusion

The project meets the required MERN stack architecture and implements a complete restaurant management workflow with more than three MongoDB collections, Express functionality, CRUD, an admin dashboard, a React frontend, authentication and structured documentation. The GPS attendance and role separation enrich the project beyond basic CRUD requirements.
