# AGENTS.md — Restaurant Management System

This file guides AI coding agents (Claude Code, etc.) working in this repository.
Read it before making changes. The source of truth for scope is
`restaurant-management-prompt.md`.

## Project Summary

A professional, production-ready Restaurant Management System: NestJS backend + React
frontend, real-time orders/KDS over WebSocket, PostgreSQL, Docker/CI/CD.

- Monorepo layout: `apps/api` (NestJS), `apps/web` (React), `packages/shared` (types/DTOs).
- Multi-tenant: every domain record is scoped by `restaurantId`.
- Roles (RBAC): `admin`, `manager`, `waiter`, `chef`, `cashier`.

## Tech Stack

Backend (`apps/api`):

- NestJS (TypeScript) — **ES module package**: `"type": "module"`, `module`/`moduleResolution:
nodenext`, every relative import ends in `.js` (NestJS 12 is ESM-only)
- REST + WebSocket (Socket.IO), Prisma ORM, PostgreSQL 16
- JWT auth (access + refresh), RBAC guards, Swagger/OpenAPI
- Redis (ioredis installed; used by BullMQ for the notification queue), BullMQ (`@nestjs/bullmq`)
  — **unused for caching / heavy jobs beyond notifications**
- pino structured logging via `pino-http` middleware, health checks, Prometheus metrics via
  `prom-client` (`GET /metrics`, optional `METRICS_TOKEN`), audit-log writes + admin `GET /audit-logs`
- Rate limiting via `express-rate-limit` middleware (100 req/min per IP)

Frontend (`apps/web`):

- React 19 + TypeScript, Vite, TailwindCSS (plain components — no shadcn/ui installed)
- React Router, TanStack Query (server state), **Redux Toolkit in `src/store/`** (UI state:
  auth/theme/lang slices — this is the live state layer; the old `src/stores/` Zustand dir is
  dead code, see ADR-0002), React Hook Form + Zod, Recharts
- Socket.IO client, dark/light theme, i18n (EN + ES, hand-rolled, default EN in code)

Infra:

- Docker + docker-compose (dev: postgres 16, redis, api, web, nginx; api container runs
  `prisma migrate deploy` then starts), multi-stage Dockerfiles (`Dockerfile.api`, `Dockerfile.web`)
- GitHub Actions: `ci.yml` (api: install→prisma generate→lint→build→unit→migrate→e2e w/ Postgres service; web: install→lint→build), `cd.yml` (push to `master`: build+push API image to GHCR, deploy web to Vercel)
- Nginx reverse proxy (`nginx.conf`, proxies `/api/`→api, `/`→web, WS upgrade headers)
- Redis is provisioned in compose and backs the BullMQ `notifications` queue only
- Web deploys to Vercel (production) from the CD workflow → **live: <https://resturant-management-two.vercel.app/>**;
  API deploys to its own Vercel project (`resturant-management-api`, root `apps/api`) from Git,
  with Neon Postgres injected by the Vercel Marketplace integration. The GHCR image is still
  built by CD for container hosts.

Quality (ACTUAL tooling — verified, differs from the original spec):

- **oxlint** per app (`npm run lint --prefix apps/api|web`; **0 errors** — only warnings remain)
- **Vitest** for API tests (`*.spec.ts` beside code, `test/` for e2e) — NOT Jest; supertest present
- Prettier (`npm run format`), conventional commits (config exists; **no Husky hooks installed**)
- **Playwright smoke suite** for the SPA (`apps/web/e2e/`, `npm run test:e2e:web`) — runs the Vite
  dev server itself; CI runs it in a dedicated `web-e2e` job. `npm run test:e2e` still runs the API e2e

## Core Modules (implement all)

1. Auth & Users — register/login, roles, password reset, refresh tokens
2. Menu Management — categories, items, variants, modifiers, availability, image upload (S3-compatible)
3. Tables & Floor Plan — table CRUD, status (free/occupied/reserved), merge/split, QR code ordering per table
4. Orders — dine-in/takeaway/delivery, cart, KDS real-time status, order notes, modifiers
5. Kitchen Display — real-time ticket view, station routing (grill, bar, dessert), bump/complete, timing metrics
6. Reservations — booking, availability calendar, waitlist, SMS/email confirmation
7. Inventory & Stock — ingredients, recipes (BOM), stock movements, low-stock alerts, supplier management, purchase orders
8. Billing & Payments — invoice generation, split bills, tips, discounts/coupons, Stripe, receipts (PDF)
9. Staff Management — shifts, attendance, payroll basics, performance metrics
10. Reports & Analytics — sales by day/hour, top items, revenue, inventory usage, staff performance, export CSV/PDF
11. Customer CRM — customer profiles, order history, loyalty points, feedback/reviews
12. Notifications — email/SMS/push for order status, reservations, low stock

## Non-Functional Requirements (spec — see Current Status for what's actually built)

- Responsive, accessible (WCAG 2.1 AA), dark/light theme, i18n (EN + one more, default ES)
- Multi-tenant ready (`restaurantId` scoping on every query)
- Audit logs for sensitive actions
- Rate limiting, CORS, helmet, input validation (Zod/class-validator)
- Health checks, Prometheus metrics, structured logging (pino)
- Seed script: demo restaurant, menu, tables, users

## Conventions

- Strict TypeScript everywhere (`strict: true`, no `any` in core).
- NestJS module-per-feature; each module owns controller/service/repository/DTO.
- Prisma schema is the source of truth for DB; migrations committed.
- DTOs shared via `packages/shared` (types + Zod schemas).
- All money in integer minor units (cents) to avoid float errors.
- Timestamps UTC; format in frontend.
- Errors: NestJS standard HTTP exceptions; never leak stack traces.
- Logging: pino with request id; no `console.log` in production code.
- Commits: conventional commits (`feat:`, `fix:`, `chore:`, ...).
- Tests: Vitest unit + e2e (`apps/api`); Playwright smoke E2E for the SPA (`apps/web/e2e/`).
- Every new endpoint needs Swagger decorators and at least one test.

## Commands (run from repo root)

```bash
# install (npm workspaces — one install at the root)
npm install

# dev
npm run dev            # api (watch) + web (vite) via concurrently
npm run dev:api
npm run dev:web

# build
npm run build

# test (ACTUAL — verified working forms)
npm run test --prefix apps/api          # vitest unit tests
npm run test:e2e --prefix apps/api      # vitest e2e (test/)
npm run test:e2e                        # ✅ now works (delegates to apps/api)
npm run test:e2e:web                    # playwright smoke suite (spawns vite dev server)

# lint (ACTUAL)
npm run lint --prefix apps/api          # oxlint (0 errors — warnings only)
npm run lint --prefix apps/web          # oxlint (0 errors — warnings only)
npm run lint                            # ✅ now works (workspaces: api + web)
npm run format                          # prettier

# db (run inside apps/api)
cd apps/api && npx prisma migrate dev && npx prisma db seed

# docker
docker compose up -d                     # dev stack (postgres, redis, api, web, nginx)
docker compose -f docker-compose.prod.yml up -d --build   # prod (needs .env secrets; no published DB ports)
```

## Current Status (verified 2026-12-09 — trust this over `plan.md`'s `[x]` marks)

- ✅ All 12 modules exist end-to-end (Prisma model → service → controller → DTO → screen), builds pass.
- ✅ Auth (JWT + refresh rotation + `RolesGuard` RBAC), `restaurantId` tenancy, money-in-cents, realtime orders via Socket.IO.
- ✅ Lint green on both apps (oxlint): 0 errors; warnings only (api ~13, web ~5) — `no-floating-promises` fixed (`void` / `void bootstrap()`).
- ✅ Tests: 76 API unit tests + 4 Playwright smoke tests green; API e2e green locally with Postgres; root `lint`, `test:e2e` and `test:e2e:web` scripts work via workspaces.
- ✅ Recent feature slices: Stripe payments/refunds, BullMQ email delivery, order notes, presigned S3 menu images,
  table merge/split + QR ordering + floor plan, reports CSV/PDF exports with bounded aggregates, staff metrics,
  reservations availability/waitlist, Prometheus metrics + audit trail, Playwright smoke suite,
  route-level code splitting, `docker-compose.prod.yml`.
- ✅ CI (`.github/workflows/ci.yml`): api job (install → prisma generate → lint → build → unit → migrate → e2e w/ Postgres 16 service), web job (install → lint → build), web-e2e job (playwright chromium).
- ✅ CD (`.github/workflows/cd.yml`): on push to `master` — builds & pushes `Dockerfile.api` to GHCR, deploys web to Vercel (Vercel CLI: pull → build --prod → deploy --prebuilt --prod).
- ✅ **API is live on Vercel Functions** at `https://resturant-management-api.vercel.app/api` (project
  `resturant-management-api`, root `apps/api`, framework pinned to NestJS), backed by Neon Postgres
  from the Vercel Marketplace. Web `VITE_API_URL` points at it. See ADR-0004 for the ESM migration.
- ❌ Not built: PDF receipts (a sales-summary PDF exists, not per-order receipts), SMS delivery,
  audit-log writes beyond the recorded login/password-change/refund/role-change/user-delete actions.
- ⚠️ Web bundle: initial route now ~335 kB (route-level splitting via `React.lazy`), but the shared
  Recharts chunk is still ~393 kB and the sidebar lists most routes eagerly — worth further splitting.
- ⚠️ Several list endpoints are still unpaginated (only orders, audit logs and report exports are bounded).
- ⚠️ Socket.IO on serverless has no sticky sessions; orders/KDS have no polling fallback, so the
  container image remains the better home for realtime-heavy use.

## Project Structure (target)

```
restaurant-management/
├── apps/
│   ├── api/                 # NestJS
│   │   ├── src/
│   │   │   ├── modules/     # auth, menu, tables, orders, kds, reservations, inventory, billing, staff, reports, crm, notifications
│   │   │   ├── common/      # guards, filters, interceptors, pipes
│   │   │   ├── config/
│   │   │   └── main.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   └── test/
│   └── web/                 # React + Vite
│       ├── src/
│       │   ├── components/
│       │   ├── features/    # per module
│       │   ├── pages/
│       │   ├── store/       # Redux Toolkit (live; old src/stores/ Zustand is dead — ADR-0002)
│       │   ├── lib/         # api client, socket
│       │   └── main.tsx
│       └── e2e/             # playwright (planned, not yet created)
├── packages/
│   └── shared/              # types, DTOs, zod schemas
├── docker-compose.yml
├── docker-compose.prod.yml
├── .github/workflows/ci.yml
├── .github/workflows/cd.yml
└── README.md
```

## Agent Working Rules

1. Read `restaurant-management-prompt.md` and `plan.md` before starting a phase.
2. Make sensible defaults; document decisions in `docs/adr/` (ADR format) instead of asking.
3. Work in small, vertical slices: schema + service + controller + DTO + test + (frontend if applicable).
4. Run lint + tests after each change; fix before moving on.
5. Never commit secrets; use `.env.example` with placeholders.
6. Prefer existing shared types/DTOs; don't duplicate.
7. When a decision blocks progress, ask; otherwise proceed and document.
8. Use subagents for parallel independent modules only after their dependencies are stable.

## Security Baseline

- Helmet, CORS allowlist, rate limiting (`express-rate-limit`), validation pipes.
- JWT in httpOnly cookies or Authorization header; refresh token rotation.
- Passwords hashed (bcrypt/argon2).
- RLS policies on tenant-scoped tables where Prisma raw queries are used.
- Audit log table for sensitive actions (login, role change, payment, refund, delete).
- Stripe webhooks verified by signature.

## Performance Baseline

- TanStack Query caching on frontend; Redis caching on backend hot paths.
- Pagination on all list endpoints (cursor or offset).
- DB indexes on FKs and frequently filtered columns.
- BullMQ for heavy jobs (email/SMS, PDF, reports, stock recalc).

## Definition of Done (per feature)

- Schema migrated; seed updated if needed.
- Service + controller with RBAC guards.
- DTOs validated (Zod/class-validator) and shared.
- Swagger docs.
- Unit + integration tests green.
- Frontend page wired (if user-facing).
- Real-time event emitted (if order/KDS related).
- README/ADR updated if a decision was made.
