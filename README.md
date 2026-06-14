# SoulSeer Initial Launch

Production-oriented TypeScript monorepo for the SoulSeer initial public launch:

- `client`: Vite React app with the launch route set only.
- `server`: Node/Express API with Auth0 JWT auth, role guards, Stripe, Agora token generation, Cloudinary uploads, and server-owned billing timers.
- `shared`: Drizzle schema, constants, finance helpers, and Zod validation shared by client/server.

Deferred product areas are intentionally not scaffolded as public routes: `/shop`, `/live`, `/messages`, and `/gifts`.

## Required Environment

Copy `.env.example` to `.env` and fill all production secrets before deployment:

- `DATABASE_URL`
- `AUTH0_DOMAIN`
- `AUTH0_AUDIENCE`
- `AUTH0_CLIENT_ID`
- `AUTH0_CLIENT_SECRET`
- `AUTH0_MANAGEMENT_CLIENT_ID`
- `AUTH0_MANAGEMENT_CLIENT_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `VITE_STRIPE_PUBLISHABLE_KEY`
- `AGORA_APP_ID`
- `AGORA_APP_CERTIFICATE`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `FRONTEND_ORIGIN`
- `API_ORIGIN`
- `VITE_API_ORIGIN`
- `FACEBOOK_GROUP_URL`
- `DISCORD_INVITE_URL`

`NODE_ENV=production` fails fast if any required server secret is missing.

## Local Commands

```powershell
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

## Database

The initial Drizzle SQL migration is in `drizzle/0000_initial_soulseer.sql`.

```powershell
npm run db:migrate
```

Run migrations against the target Neon database before production traffic. If the target database already has old SoulSeer tables, inspect and migrate that schema carefully before applying the initial launch migration.

## Production Notes

- Host the Express API on a persistent Node runtime so the in-process billing scheduler and websocket notification surface stay alive.
- Host the Vite client separately, with `VITE_API_ORIGIN` pointed at the API origin.
- Configure Stripe webhooks to `POST /api/webhooks/stripe`.
- Auth0 Universal Login must enable email/password plus Google and Apple social providers.
- Reader account creation is admin-only and uses Auth0 Management API plus Stripe Connect Express account creation.
