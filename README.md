# Pizza House

A full-stack pizza ordering platform: build a pizza ingredient by ingredient,
pay through Razorpay, and watch the order move from the kitchen to the door —
with an admin side that keeps stock honest and emails itself when something runs
low.

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](.nvmrc)

**Live demo: <https://pizza-house-0wtw.onrender.com>**

![The Pizza House landing page](docs/screenshots/01-landing.png)

---

## Try the live demo

Open <https://pizza-house-0wtw.onrender.com>. No sign-up is needed:

- **Try it as a customer** signs you into a shared demo account. Order a house
  pizza or build your own, then pay in Razorpay **test mode**: no real money
  moves. Use one of Razorpay's
  [test UPI IDs or cards](https://razorpay.com/docs/payments/payments/test-upi-details/).
  After payment, the order page tracks the kitchen stages live.
- **Try the kitchen admin** (on the admin login page) opens the admin side:
  move paid orders through the kitchen and edit stock.

Some things to know about the hosted demo:

- It runs on Render's free plan, which sleeps after 15 minutes without
  visitors. **The first visit after that takes about a minute** to wake up.
- The database lives inside the service and is reseeded on every wake-up, so
  orders and new accounts don't persist. It also resets daily at 04:00 IST.
- Everyone shares the same demo accounts, so you may see other visitors'
  orders.
- The demo sends no real email. Sign-up with email verification, password
  reset and the low-stock alert emails work in a full setup with a Resend key
  (see [Configuration](#configuration)); on the demo they are only logged.

## Why this exists

Most ordering demos stop at "cart works, payment succeeds". The interesting
problems start just after that: who decides what a pizza costs, what happens
when two orders want the last ball of mozzarella, what a customer sees while
their order sits in a kitchen, and what stops a replayed payment callback from
charging someone twice.

Pizza House is built around those questions. The client is treated as an
untrusted caller throughout — every price, every payment outcome and every
status transition is decided on the server.

## Features

### Order a pizza, or design one

Pick a house favourite, or walk the four-step builder — one base, one sauce, one
cheese, as many vegetables as you like — with the price updating as you go. The
displayed price comes from the server (`POST /api/builder/validate`), so what you
see is what you are charged.

![Pizza menu](docs/screenshots/02-dashboard.png)
![Custom pizza builder](docs/screenshots/03-builder.png)

### Pay, and know it stuck

Checkout creates a Razorpay order in INR and verifies the signature **server-side**
before anything is marked paid. Verification is idempotent — a replayed callback
cannot pay an order twice or deduct stock twice.

![Order summary before payment](docs/screenshots/04-order-review.png)

### Follow the order

Once paid, the order detail page tracks the three kitchen stages and updates
itself every five seconds — no refresh, no manual check. Polling stops on its own
at `Sent to Delivery`, and a failed poll keeps the last known status on screen
rather than throwing an error at the customer.

![Live order tracking](docs/screenshots/05-order-tracking.png)

### Run the kitchen

Admins advance orders one stage at a time — the backend rejects anything else,
including a crafted request that tries to skip a stage — and every transition is
recorded with the admin who made it.

![Admin order queue](docs/screenshots/06-admin-orders.png)

### Keep stock honest

Paying for an order deducts its ingredients atomically. Concurrent orders cannot
drive stock negative, and if an ingredient turns out to be short, the deductions
already applied are rolled back and the order is flagged rather than silently
lost. Two admins editing the same item get a conflict, not a lost update.

![Admin inventory](docs/screenshots/07-admin-inventory.png)

A scheduled job checks every ingredient against its threshold independently of
any request and emails a single consolidated alert when something newly runs low
— then stays quiet about it until the item is restocked.

## Tech stack

| Layer      | Choice                                                   |
| ---------- | -------------------------------------------------------- |
| Frontend   | React 19, Vite, React Router, Tailwind CSS, Axios        |
| Backend    | Node.js, Express 5, MongoDB, Mongoose                    |
| Auth       | JWT in an httpOnly cookie, bcrypt password hashing       |
| Payments   | Razorpay (test mode), INR                                |
| Email      | Resend — verification, password reset, low-stock alerts  |
| Scheduling | node-cron                                                |
| Testing    | Vitest, Supertest, React Testing Library — 183 tests     |
| Tooling    | npm workspaces, ESLint, Prettier, GitHub Actions, Docker |

## Quick start

### With Docker

```bash
cp server/.env.example server/.env   # set JWT_SECRET and the ADMIN_* block
docker compose up --build
docker compose exec api npm run seed
```

The app is then on <http://localhost:8080>.

### Without Docker

Requires Node 22+ and a MongoDB connection string (local `mongod` or Atlas).

```bash
npm install                          # installs both workspaces
cp server/.env.example server/.env   # set MONGO_URI, JWT_SECRET, ADMIN_*
cp client/.env.example client/.env   # defaults are fine for local work

npm run seed                         # catalogue, inventory and the admin account
npm run dev                          # API on :5000, web client on :5173
```

Razorpay and Resend are optional in development: without Razorpay keys the
payment endpoints return a clear `503` instead of a broken checkout, and without
a Resend key emails are printed to the console instead of sent.

### The scripts

| Command          | What it does                             |
| ---------------- | ---------------------------------------- |
| `npm run dev`    | API and web client together, with reload |
| `npm test`       | Both test suites                         |
| `npm run lint`   | ESLint across both workspaces            |
| `npm run format` | Prettier, in place                       |
| `npm run build`  | Production build of the web client       |
| `npm run seed`   | Catalogue, inventory and admin account   |

Demo-reset helpers (local only, never pointed at production) live in
`server/seed/`: `seed:inventory:reset` restocks everything,
`seed:reset:orders` clears order history, and `seed:reset:users` removes every
non-admin account.

## Configuration

Every variable is documented in `server/.env.example` and `client/.env.example`.
The ones without a safe default:

| Variable                         | Why it matters                                        |
| -------------------------------- | ----------------------------------------------------- |
| `MONGO_URI`                      | Database connection string                            |
| `JWT_SECRET`                     | Signs session cookies — long and random               |
| `CLIENT_URL`                     | CORS origin, and the base for links inside emails     |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | The seeded admin account; also where alerts are sent  |
| `RAZORPAY_KEY_ID` / `_SECRET`    | Test-mode payment keys                                |
| `RESEND_API_KEY` / `EMAIL_FROM`  | Transactional email                                   |
| `LOW_STOCK_CRON_SCHEDULE`        | Defaults to every 15 minutes; `* * * * *` for a demo  |
| `SERVE_CLIENT`                   | `true` to serve the web client from the API process   |
| `TRUST_PROXY`                    | Proxies in front of the app; `1` on most hosts        |
| `DEMO_MODE`                      | `true` for a public demo (see Deployment)             |
| `EMBEDDED_DB`                    | `true` to start a temporary MongoDB if no `MONGO_URI` |

No secrets are committed to this repository.

## Testing

```bash
npm test             # 117 API tests + 66 web client tests
npm run test:server
npm run test:client
```

The API suite covers the pricing authority, payment-verification idempotency,
inventory deduction and rollback, the status state machine, auth middleware,
token hashing and the money conversions. The client suite covers the route
guards, the polling hook's lifecycle, and the formatting and validation helpers.
CI runs both on Node 22 and 24, along with lint, format check and a production
build.

## Project structure

```
.
├── client/              React + Vite web client
│   └── src/
│       ├── components/  Reusable UI and the route guards
│       ├── pages/       One component per route
│       ├── hooks/       Session, polling, Razorpay checkout
│       ├── services/    One module per API resource
│       └── tests/       Vitest + Testing Library
├── server/              Express API
│   ├── routes/          One router per resource
│   ├── controllers/     Request in, response out
│   ├── services/        Business rules and database writes
│   ├── models/          Mongoose schemas and indexes
│   ├── jobs/            The low-stock scheduler
│   ├── seed/            Catalogue, inventory, admin, demo resets
│   └── tests/           Vitest + Supertest
└── docs/                API reference, architecture notes, screenshots
```

Full details: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for how the pieces
fit and why, **[docs/API.md](docs/API.md)** for every endpoint.

## Deployment

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Shravanti-24/Pizza-house)

The button above creates a complete public demo on Render's free tier, with
nothing to fill in: sign in to Render, click **Deploy Blueprint**, and wait for
the build. The repository's Blueprint, [`render.yaml`](render.yaml), describes
one web service that:

- **serves the API and the built web client from one address,** so the session
  cookie stays first-party (Safari blocks the cross-site kind) and no CORS
  setup is needed;
- **starts its own temporary MongoDB** (`EMBEDDED_DB=true`) when no `MONGO_URI`
  is set, and seeds the catalogue, stock and demo accounts into it on boot;
- **runs in demo mode** (below), and generates its own `JWT_SECRET`.

Render's free tier sleeps after 15 minutes without traffic, and the first visit
after that takes about a minute. Because the built-in database lives inside the
service, **each restart or sleep starts the demo afresh**. That suits a demo; to
keep data, add these in the service's **Environment** settings at any time:

| Add                                             | To                                                          |
| ----------------------------------------------- | ----------------------------------------------------------- |
| `MONGO_URI` (a free MongoDB Atlas M0 cluster)   | Keep orders and accounts across restarts                    |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`       | Turn on test-mode checkout (otherwise payment says 503)     |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Your own admin account (`npm run seed:admin` against Atlas) |
| `RESEND_API_KEY`                                | Send real emails                                            |

For Atlas, allow access from anywhere (`0.0.0.0/0`), since free hosts have no
fixed IP. A free uptime monitor that requests `/api/health` every few minutes
keeps the service awake and its scheduled jobs running.

### Demo mode

`DEMO_MODE=true` turns a deployment into a public demo:

- **"Try the demo" buttons** on the home and login pages sign visitors into a
  shared customer or kitchen-admin account, with no sign-up or email step.
  These accounts have no usable password; `POST /api/demo/login` is the only
  way in, and it returns `404` when demo mode is off.
- **A daily reset** (04:00 India time by default) clears every order, removes
  accounts visitors registered and restocks every ingredient, so the demo
  always starts clean. `npm run seed:demo:reset` runs the same reset by hand.

Never enable demo mode for a real shop.

### Other hosts

- **Same pattern elsewhere:** any Node host works. Build with
  `npm ci --include=dev && npm run build`, start with `npm start`, and set
  `NODE_ENV=production`, `SERVE_CLIENT=true` and `TRUST_PROXY=1` (the number of
  proxies in front of the app, needed so rate limiting sees each visitor's
  real address).
- **Split frontend and API:** publish `client/dist` to a static host with
  `VITE_API_URL` set at build time, and run the API on its own. Prefer a
  static host that can proxy `/api` to the API, so the cookie stays
  first-party; a cross-site API works in Chrome but not in Safari.
- **Docker:** see Quick start. The Compose stack puts nginx in front of the API
  on one origin, the same way.

Nothing hardcodes `localhost`: hosts, origins and credentials are all
environment-driven, so the same code runs locally and deployed.

## License

MIT — see [LICENSE](LICENSE).
