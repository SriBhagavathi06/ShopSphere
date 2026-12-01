# ShopSphere – Role-Based E-Commerce Platform (MERN)

A full-stack e-commerce app with three roles (Admin, Sales Person, User), image uploads to Cloudinary and Razorpay test-mode payments. **All role rules are enforced on the backend** – the UI only mirrors them.

| | |
|---|---|
| **Live frontend (Vercel)** | `https://<your-app>.vercel.app` ← fill in after deploying |
| **Live backend (Render)** | `https://<your-api>.onrender.com` ← fill in after deploying |

## Stack

- **Frontend:** React + Vite, React Router
- **Backend:** Node.js + Express
- **Database:** MongoDB (Mongoose ODM; MongoDB Atlas in production)
- **Auth:** JWT + bcrypt
- **Images:** Cloudinary · **Payments:** Razorpay (test mode)

## Project structure

```
backend/     Express API (src/models, routes, middleware, utils) + tests
frontend/    React SPA (src/pages, components, context)
render.yaml  Render blueprint for the backend
```

## Setup

Prerequisites: Node 18+, a MongoDB database (local or Atlas), Cloudinary and Razorpay **test** accounts.

```bash
# 1. Backend
cd backend
cp .env.example .env      # fill in the values (see table below)
npm install
npm run dev               # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev               # http://localhost:5173
```

Set `SEED_DEMO=true` in `backend/.env` once to create the demo accounts and 12 sample products (idempotent – safe to leave on).

### Environment variables

**backend/.env** (see `backend/.env.example`)

| Key | Purpose |
|---|---|
| `PORT` | API port (Render sets this itself) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string for signing tokens |
| `JWT_EXPIRES_IN` | Token lifetime, default `7d` |
| `CLIENT_URL` | Allowed CORS origin(s), comma separated – your Vercel URL |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary credentials |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay **test** keys (`rzp_test_…`) |
| `SEED_DEMO` | `true` to create demo users/products on startup |

**frontend/.env** (see `frontend/.env.example`)

| Key | Purpose |
|---|---|
| `VITE_API_URL` | Backend base URL including `/api`, e.g. `https://<your-api>.onrender.com/api` |

### Tests

```bash
cd backend
TEST_MONGO_URI=mongodb://127.0.0.1:27017/shopsphere_test npm test
```

12 integration tests cover password hashing, role guards (403s), product ownership, search/filters, cart/wishlist, forged-signature rejection, payment replay safety, seller/admin dashboards and role changes. **They drop the target database – point `TEST_MONGO_URI` at a throw-away DB.**

## Test credentials (created by `SEED_DEMO=true`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@123 |
| Sales Person | sales@example.com | Sales@123 |
| User | user@example.com | User@123 |

> These are demo-only. Change/remove them (or set `SEED_DEMO=false`) for anything beyond the assessment. New sign-ups are always plain `user`s; only an Admin can promote them.

Razorpay test payment: card `4111 1111 1111 1111`, any future expiry, any CVV, OTP `1234` (or UPI `success@razorpay`).

## Deployment

**Backend → Render**
1. Create a free cluster on MongoDB Atlas, add a DB user, allow `0.0.0.0/0` network access, copy the connection string.
2. Render → *New → Web Service* → connect this GitHub repo. Root directory `backend`, build `npm install`, start `npm start` (or use the included `render.yaml` blueprint).
3. Add every variable from the table above as environment variables. Set `CLIENT_URL` to your Vercel URL (add it after the step below, then redeploy).

**Frontend → Vercel**
1. Vercel → *Add New Project* → import the repo, set **Root Directory** to `frontend` (framework: Vite).
2. Add `VITE_API_URL=https://<your-api>.onrender.com/api`. Deploy (`vercel.json` already handles SPA route refreshes).

**Verify the live flow:** login → browse → add to cart → pay (test card) → order appears in *My Orders*, the Sales Person's *Orders*, and the Admin dashboard. (Render's free tier sleeps – the first request can take ~30s.)

## API overview

| Method & path | Access |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | public / any logged-in |
| `GET /api/products` (`q, category, minPrice, maxPrice, sort, page`), `GET /api/products/categories`, `GET /api/products/:id` | public |
| `GET /api/products/mine` | admin, sales |
| `POST /api/products`, `PUT/DELETE /api/products/:id` | admin (any), sales (own only) |
| `/api/cart/*`, `/api/wishlist/*`, `/api/payments/*`, `GET /api/orders/mine` | user |
| `GET /api/orders/seller` | sales (only their line items) |
| `GET /api/orders`, `PATCH /api/orders/:id/status` | admin |
| `GET /api/admin/stats`, `/api/admin/users` (list, change role, delete) | admin |

## Screenshots

_Add 2–3 screenshots here after deploying (e.g. product listing, cart/checkout, admin dashboard):_

```
![Shop](docs/shop.png)
![Admin dashboard](docs/admin.png)
```

## Feature Completion Summary

| Feature | Implementation | How it works | Assumptions / limitations |
|---|---|---|---|
| Authentication | JWT + bcrypt (cost 10) | `/auth/login` returns a signed token; `authenticate` middleware verifies it and **reloads the user from the DB** on every request | Token in `localStorage` (simple; not an httpOnly cookie) |
| Role-based access | `authorize(...roles)` middleware on every protected route | Wrong role → HTTP 403 from the API; product routes also check ownership; role changes apply immediately even to existing tokens | Cart/wishlist/checkout are restricted to the `user` role as per the spec |
| Product CRUD | Mongoose `Product` with `seller` reference | Admin manages any product; sales only where `seller == me`; seller is set from the token, never from the request body | – |
| Cloudinary upload | `multer` memory storage → `upload_stream` | File is streamed to Cloudinary; only `secure_url` + `public_id` are saved; old image is deleted on replace/delete | 5 MB limit, JPG/PNG/WEBP/GIF only |
| Search & filters | Server-side query on `/products` | Keyword (name/description/category), category, min/max price, sort, pagination; debounced UI | Regex search (fine for small catalogues) |
| Wishlist | Per-user `Wishlist` document | Idempotent add (`$addToSet`) / remove; heart toggle on cards | – |
| Cart | Per-user `Cart` document | Add, set quantity, remove; stock-checked; navbar badge shows total item count | Prices are always read from the DB, never trusted from the client |
| Razorpay | Test mode, two-step | `create-order` builds the order from the server-side cart and creates a Razorpay order; `verify` checks the HMAC-SHA256 signature (timing-safe) before marking the order **paid**, reducing stock and clearing the cart | Idempotent against replayed callbacks; no webhook handler |
| Order history & dashboards | `Order` with item snapshots | User: own orders. Sales: orders containing their items (only their lines shown). Admin: all orders, status updates and stats (sales, orders, users, products) | Unpaid/pending checkouts are hidden |
| Admin user management | `/admin/users` | List users, change roles, delete users (also removes their products) | Admin cannot demote/delete themselves |
| Git workflow | Milestone commits, feature branches merged into `main` | See `git log --graph` | Open the PRs on GitHub (see below) |
| Deployment | Render (API) + Vercel (SPA) | See *Deployment* | Free-tier cold starts |

## Implementation report

**Completed:** every task in the brief – auth + RBAC, product CRUD with Cloudinary, listing/search/filters, wishlist & cart, Razorpay test checkout with signature verification, role dashboards, README, and deployment configuration.

**Challenges & solutions**
- *Trusting the client:* prices, seller IDs and roles are never taken from the request – the server recomputes totals from its own cart, sets `seller` from the token and always registers new accounts as `user`.
- *Fake payment callbacks:* orders start as `pending` and only become `paid` after a valid HMAC signature; a replayed callback cannot double-decrement stock.
- *Stale roles in tokens:* the JWT only carries the user id; the role is read fresh from the database, so demotion takes effect immediately.

**Known limitations / pending**
- No automated frontend tests; backend tests run against a real MongoDB.
- No Razorpay webhook (relies on client callback + signature verification).
- No shipping address, coupons or email notifications.
- Live URLs and screenshots must be added after you deploy with your own accounts.
