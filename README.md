# Test_23dec_26

## Identity, accounts and roles (settings)

Passwords live only in Auth0 (ADR-0008). Each setting is documented beside the code that reads it:

| Component | File | Settings |
| --- | --- | --- |
| Commerce API | `apps/api/.env.example` | `DATABASE_URL`, `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_AUDIENCE`, `AUTH0_CONNECTION` (default `Username-Password-Authentication`), `AUTH0_MGMT_CLIENT_ID`, `AUTH0_MGMT_CLIENT_SECRET`, `ADMIN_BOOTSTRAP_EMAIL` |
| Background Worker | `apps/worker/.env.example` | `DATABASE_URL`, `MAIL_TRANSPORT` (default `log`: the message, link included, goes to the worker log), `WEB_BASE_URL`, `OUTBOX_POLL_MS` (default 5000) |
| Web App | `apps/web/.env.example` | `API_BASE_URL` |

Deploy order: `pnpm --filter api migrate`, start the API, then the worker and the web app.
Create the first admin invitation with `pnpm --filter api seed:admin` (idempotent).

Auth0 tenant: a Regular Web Application with the Password grant enabled, a Management API machine-to-machine
client allowed `create:users` and `update:users`, an API (audience) issuing JWT access tokens, and Auth0's own
brute-force protection turned off for the database connection (the API owns the 5-failure / 15-minute lockout).

The real-database tests run on request: `TEST_DATABASE_URL=postgres://... pnpm exec vitest run test/auth-db.spec.ts`
from `apps/api`.
