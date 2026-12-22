# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-22

Ready for a public deployment.

### Added

- Demo mode (`DEMO_MODE=true`): "Try the demo" buttons that sign visitors into
  a shared customer or kitchen-admin account without sign-up, a startup
  bootstrap that seeds an empty database, and a daily reset of orders, visitor
  accounts and stock. `npm run seed:demo:reset` runs the reset by hand.
- One-origin deployment (`SERVE_CLIENT=true`): the API serves the built web
  client, so the session cookie is first-party in every browser, including
  Safari.
- A built-in temporary database (`EMBEDDED_DB=true`): with no `MONGO_URI`,
  the server starts its own MongoDB, so a demo needs no database account.
- A one-click "Deploy to Render" Blueprint (`render.yaml`) that needs no
  values filled in; `CLIENT_URL` falls back to Render's own service address.

### Fixed

- Rate limiting behind a hosting proxy: with `TRUST_PROXY` set, each visitor
  is limited by their own address instead of everyone sharing the proxy's.
- Security headers now allow Razorpay Checkout's script and frame, so payment
  works when the client is served by the API.

### Security

- Updated dependencies to clear every known vulnerability in production
  packages, including two critical ones.

## [1.0.0] - 2026-10-13

First complete release: ordering, payment, fulfilment and inventory all work
end to end.

### Added

- Email-verified accounts with JWT sessions in httpOnly cookies, password
  reset, and enumeration-safe forgot-password and resend-verification
  responses.
- A ready-made pizza catalogue and a four-step custom builder, priced by the
  server on every request.
- Razorpay checkout in INR with server-side signature verification, made
  idempotent so a replayed callback cannot charge or deduct stock twice.
- Atomic, quantity-guarded inventory deduction with rollback, and an order
  flagged as blocked rather than lost when an ingredient is short.
- A three-stage order lifecycle an admin advances one step at a time, with
  status history, and customer-side tracking that polls every five seconds.
- An admin dashboard for inventory (optimistic locking on concurrent edits)
  and for the order queue.
- A scheduled low-stock check that emails one consolidated alert per new
  shortage and re-arms when the item is restocked.
- Docker Compose stack, GitHub Actions CI, and API and architecture docs.

[1.0.0]: https://github.com/Shravanti-24/pizza-house/releases/tag/v1.0.0
