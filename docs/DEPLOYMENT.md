# Deployment Guide

This project ships three deployment surfaces:

1. **Web (Vercel)** — React SPA in `apps/web`. Deployed automatically by GitHub Actions on
   every push to `master` (see `.github/workflows/cd.yml`).
2. **API (Vercel Functions + Neon Postgres)** — NestJS API in `apps/api`. Deployed by Vercel
   from Git (project `resturant-management-api`, root directory `apps/api`) and backed by the
   Neon Postgres database provisioned through the Vercel Marketplace.
3. **Local stack (Docker Compose)** — full local dev stack (Postgres + Redis + API + Web + Nginx).
   `Dockerfile.api` additionally builds a container image pushed to GHCR on every push to
   `master` for any container host that prefers it.

## Architecture

```
                    ┌─────────────────────────────┐
                    │  Vercel (web)                │
                    │  apps/web → SPA              │
                    │  VITE_API_URL → API origin   │
                    └──────────────┬──────────────┘
                                   │ HTTPS (CORS allowlist)
                    ┌──────────────▼──────────────┐
                    │  Vercel (api)                │
                    │  apps/api (NestJS, ESM)      │
                    │  resturant-management-api    │
                    └──────────────┬──────────────┘
                                   │ pooled Postgres connection
                    ┌──────────────▼──────────────┐
                    │  Neon Postgres (Marketplace) │
                    └─────────────────────────────┘
```

The API runs as a single NestJS server-style Function on Fluid compute. Socket.IO is served by
the same function and the web client connects with `transports: ['websocket']`. Long-lived
realtime sessions are not guaranteed on serverless, and the KDS/orders views have no polling
fallback, so those screens only refresh on navigation or manual refetch when the socket is
unavailable. A dedicated container host (see §4) remains the recommended home for
realtime-heavy use.

## 1. Web — Vercel

**Live URL:** <https://resturant-management-two.vercel.app/>

The Vercel project must be configured with:

- **Framework Preset:** Vite
- **Root Directory:** `apps/web`
- **Build Command:** `vite build` (enforced via `apps/web/vercel.json`)
- **Output Directory:** `dist` (enforced via `apps/web/vercel.json`)

`apps/web/vercel.json` contains the SPA rewrite:

```json
{
  "framework": "vite",
  "installCommand": "npm install",
  "buildCommand": "vite build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Vercel checks the filesystem before applying rewrites, so `/assets/*` and other static
assets are served correctly while client-side routes fall back to `index.html`.

### Required Vercel environment variables

| Variable       | Environment | Purpose                                                                                              |
| -------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | Production  | Base URL of the deployed API, e.g. `https://<api-host>/api`. Used by the axios client and WebSocket. |
| `VITE_API_URL` | Preview     | Same, or a preview API URL.                                                                          |

The login form never prefills credentials: email, password and Restaurant ID start
empty, and there are no `VITE_DEMO_*` variables (remove any you still have — Vite only
exposes `VITE_`-prefixed names, so plain `DEMO_EMAIL` / `DEMO_PASSWORD` were never read
by the app anyway). Sign in with an account from `prisma db seed`, or register one.

Without `VITE_API_URL` the app defaults to `http://localhost:3000/api` (dev default) and will be
unusable in production.

## 2. API — Vercel Functions + Neon Postgres

**Live URL:** <https://resturant-management-api.vercel.app/api/health>

| Setting          | Value                                                                        |
| ---------------- | ---------------------------------------------------------------------------- |
| Vercel project   | `resturant-management-api` (separate from the web project)                   |
| Root Directory   | `apps/api`                                                                   |
| Framework Preset | **NestJS** (Vercel detects Vite from devDependencies if left on auto-detect) |
| Database         | Neon Postgres via Vercel Marketplace (env vars injected automatically)       |

The API project is linked to the GitHub repo, so every push to `master` deploys it.

### Environment variables

| Variable                           | Purpose                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`                     | Neon pooled connection string (injected by the Neon integration).                      |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Token signing secrets — generate with `openssl rand -hex 32`.                          |
| `CORS_ORIGIN`                      | Comma-separated allowlist, must include `https://resturant-management-two.vercel.app`. |

### Module system

NestJS 12 is ESM-only, so `apps/api` is an ES module package: `"type": "module"` in
`apps/api/package.json`, `module`/`moduleResolution: nodenext` in `tsconfig.json`, and every
relative import carries an explicit `.js` extension. Vercel's Node runtime loads the function
entry with `require()`, which fails on ESM dependencies (`ERR_REQUIRE_ESM`) if the package is
treated as CommonJS — see `docs/adr/0004-api-esm-vercel-functions.md`.

`prisma db seed` runs through Node's built-in TypeScript support (`node prisma/seed.ts`), so it
needs Node 22.18+ locally.

### First-time database setup

```sh
cd apps/api
DATABASE_URL="<unpooled Neon URL>" npx prisma migrate deploy
DATABASE_URL="<unpooled Neon URL>" npx prisma db seed
```

Use the **unpooled** URL for migrations; the app itself uses the pooled one.

## 3. GitHub Actions — required secrets

Add these under **Settings → Secrets and variables → Actions** for the repository:

| Secret              | Value                                                                                          | Used by         |
| ------------------- | ---------------------------------------------------------------------------------------------- | --------------- |
| `VERCEL_TOKEN`      | Vercel access token (`vercel whoami` / account settings → Tokens)                              | Web deploy job. |
| `VERCEL_ORG_ID`     | Vercel team/user ID (`vercel org ls` or the value from the Vercel dashboard project settings). | Web deploy job. |
| `VERCEL_PROJECT_ID` | Vercel project ID (`vercel project ls` or dashboard project settings).                         | Web deploy job. |

The GitHub Container Registry push uses the automatically-provided `GITHUB_TOKEN`, so no
secret is needed for the API image build/push.

### Vercel CLI project link

`vercel pull` / `vercel build` / `vercel deploy` need the project linked. With
`VERCEL_ORG_ID` + `VERCEL_PROJECT_ID` env vars set in the workflow, the CLI treats the
deployment as scoped to that project. The **Root Directory (`apps/web`)** is a project-level
setting and must match what you configured in the Vercel dashboard.

## 4. Continuous deployment flow

`.github/workflows/cd.yml` runs on every push to `master`:

1. **Build & push API image** — `docker/metadata-action` + `docker/build-push-action` build
   `Dockerfile.api` and push to `ghcr.io/<owner>/<repo>-api:<tags>`.
2. **Deploy web to Vercel** — installs Vercel CLI, runs `vercel pull` → `vercel build --prod` →
   `vercel deploy --prebuilt --prod` with the three secrets above.

`.github/workflows/ci.yml` runs on pushes/PRs to `master`/`main`:

1. **API job** — `npm ci`, `prisma generate`, lint, build, unit tests, `prisma migrate deploy`,
   e2e tests (Postgres 16 service container).
2. **Web job** — `npm ci`, lint, build.

The old `|| true` lint bypass and placeholder CD steps are gone; both workflows now gate real
checks.

## 5. API — running the container

The image is based on `node:22-alpine`, runs migrations then starts the API:

```sh
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://restaurant:restaurant@postgres:5432/restaurant_dev" \
  -e JWT_SECRET="..." \
  -e JWT_REFRESH_SECRET="..." \
  -e CORS_ORIGIN="https://<your-frontend-domain>" \
  -e DEMO_RESTAURANT_ID="cmx7o2jv40000iod3fcrage0b" \
  -e DEMO_EMAIL="admin@demo.com" \
  -e DEMO_PASSWORD="admin123" \
  ghcr.io/<owner>/<repo>-api:latest
```

Notes:

- Migrations are applied automatically on container start via `prisma migrate deploy`
  (`apps/api/prisma/migrations`).
- `CORS_ORIGIN` must be the **public frontend origin** (e.g. `https://<project>.vercel.app`).
- Use a production-grade database (managed Postgres) and rotate JWT secrets.

### Local full stack

```sh
docker compose up -d
```

Brings up Postgres 16, Redis, API (port 3000) and Web (nginx, port 5173).

## 6. Post-deploy checklist

- [x] Vercel: env `VITE_API_URL` points at the live API.
- [ ] Vercel: demo credentials env vars set (if demo login should work).
- [x] API host: migrations applied to production DB.
- [x] API host: `CORS_ORIGIN` set to the Vercel domain.
- [x] API host: `DATABASE_URL` points at production Postgres.
- [x] Web deploy: `POST /api/...` health endpoint responds through the API URL.
- [x] WebSocket: Socket.IO connects — verified 2026-12-07 against
      `https://resturant-management-api.vercel.app`: `GET /socket.io/?EIO=4&transport=polling`
      returns an Engine.IO handshake and a `socket.io-client` WebSocket connects to the
      `/orders` namespace.

> **Tracer gotcha (why Socket.IO used to 404 in prod):** the `@vercel/nestjs` builder pins
> `@vercel/nft@1.10.0`, which cannot resolve package `exports` entries shaped `"./*.js"`.
> `main.ts` must therefore import the socket module **extension-less**
> (`import '@nestjs/websockets/socket-module'`) and install `IoAdapter` explicitly, or the
> modules are silently dropped from the function bundle. See ADR-0004.

## 7. Useful commands

```sh
# GitHub Actions: create Vercel secrets
gh secret set VERCEL_TOKEN --body "<token>"
gh secret set VERCEL_ORG_ID --body "<org-id>"
gh secret set VERCEL_PROJECT_ID --body "<project-id>"

# Vercel CLI
npx vercel whoami
npx vercel org ls
npx vercel project ls

# Local Docker
docker compose up -d --build
docker compose logs -f api

# API container
docker run ... ghcr.io/<owner>/<repo>-api:latest
```
