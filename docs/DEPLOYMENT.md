# Deployment Guide

This project ships three deployment surfaces:

1. **Web (Vercel)** — React SPA in `apps/web`. Deployed automatically by GitHub Actions on
   every push to `master` (see `.github/workflows/cd.yml`).
2. **API (Docker / GHCR)** — NestJS API in `apps/api`. Built and pushed to GitHub Container
   Registry as `ghcr.io/<owner>/<repo>-api` on every push to `master`.
3. **Local stack (Docker Compose)** — full local dev stack (Postgres + Redis + API + Web + Nginx).

## Architecture

```
                    ┌─────────────────────────────┐
                    │  Vercel (web)                │
                    │  apps/web → SPA on edge      │
                    │  /api/* → backend URL        │
                    └──────────────┬──────────────┘
                                   │ HTTPS
                    ┌──────────────▼──────────────┐
                    │  API host (Docker)           │
                    │  apps/api (NestJS + Socket.IO)
                    │  Postgres + Redis            │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │  Postgres / Redis            │
                    └─────────────────────────────┘
```

The realtime order flow (Socket.IO over `/api/socket.io`) and Postgres/KDS workloads do not
run on Vercel serverless functions, so **the API is expected to run as a container** on a
container platform (Railway, Render, Fly.io, VPS/Docker host) or a private network reachable
from the Vercel deployment.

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

| Variable | Environment | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Production | Base URL of the deployed API, e.g. `https://<api-host>/api`. Used by the axios client and WebSocket. |
| `VITE_API_URL` | Preview | Same, or a preview API URL. |
| `VITE_DEMO_RESTAURANT_ID` | Production | Demo restaurant ID (`cmx4r8lyy0000io7t07qrxfzj`). |
| `VITE_DEMO_EMAIL` | Production | Demo login email. |
| `VITE_DEMO_PASSWORD` | Production | Demo login password. |

Without `VITE_API_URL` the app defaults to `http://localhost:3000/api` (dev default) and will be
unusable in production.

## 2. GitHub Actions — required secrets

Add these under **Settings → Secrets and variables → Actions** for the repository:

| Secret | Value | Used by |
| --- | --- | --- |
| `VERCEL_TOKEN` | Vercel access token (`vercel whoami` / account settings → Tokens) | Web deploy job. |
| `VERCEL_ORG_ID` | Vercel team/user ID (`vercel org ls` or the value from the Vercel dashboard project settings). | Web deploy job. |
| `VERCEL_PROJECT_ID` | Vercel project ID (`vercel project ls` or dashboard project settings). | Web deploy job. |

The GitHub Container Registry push uses the automatically-provided `GITHUB_TOKEN`, so no
secret is needed for the API image build/push.

### Vercel CLI project link

`vercel pull` / `vercel build` / `vercel deploy` need the project linked. With
`VERCEL_ORG_ID` + `VERCEL_PROJECT_ID` env vars set in the workflow, the CLI treats the
deployment as scoped to that project. The **Root Directory (`apps/web`)** is a project-level
setting and must match what you configured in the Vercel dashboard.

## 3. Continuous deployment flow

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

## 4. API — running the container

The image is based on `node:20-alpine`, runs migrations then starts the API:

```sh
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://restaurant:restaurant@postgres:5432/restaurant_dev" \
  -e JWT_SECRET="..." \
  -e JWT_REFRESH_SECRET="..." \
  -e CORS_ORIGIN="https://<your-frontend-domain>" \
  -e DEMO_RESTAURANT_ID="cmx4r8lyy0000io7t07qrxfzj" \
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

## 5. Post-deploy checklist

- [ ] Vercel: env `VITE_API_URL` points at the live API.
- [ ] Vercel: demo credentials env vars set (if demo login should work).
- [ ] API host: migrations applied to production DB.
- [ ] API host: `CORS_ORIGIN` set to the Vercel domain.
- [ ] API host: `DATABASE_URL` points at production Postgres.
- [ ] Web deploy: `POST /api/...` health endpoint responds through the API URL.
- [ ] WebSocket: Socket.IO connects (check network path between Vercel and API host).

## 6. Useful commands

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
