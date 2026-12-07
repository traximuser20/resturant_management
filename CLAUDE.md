# Restaurant Management System

## Project Identity

A production-ready restaurant management system with real-time order management, multi-tenant architecture, and comprehensive role-based access control. Built with NestJS backend and React frontend for professional restaurant operations.

**Live web app:** <https://resturant-management-two.vercel.app/> (Vercel, deployed by CD on push to `master`).

**Live API:** <https://resturant-management-api.vercel.app/api> (NestJS on Vercel Functions, Neon Postgres).

## Tech Stack

| Layer            | Technology                                        | Version               |
| ---------------- | ------------------------------------------------- | --------------------- |
| Framework        | NestJS                                            | 12                    |
| Frontend         | React 19 + Vite                                   | 19                    |
| Database         | PostgreSQL                                        | 16                    |
| ORM              | Prisma                                            | 6.19                  |
| Auth             | JWT + Refresh Tokens                              | Custom implementation |
| State Management | Redux Toolkit (UI), TanStack Query (server state) | Live state layer      |
| Styling          | TailwindCSS                                       | Plain components      |
| Real-time        | Socket.IO                                         | Order/KDS updates     |
| Testing          | Vitest                                            | Unit + E2E            |
| Linting          | oxlint                                            | 0 errors on both apps |

## Architecture

```
Browser (React) --> Nginx (reverse proxy) --> NestJS API (3000) --> PostgreSQL (16) + Redis (7)
                          |                   |
                          |--> Socket.IO (real-time) --> Kitchen Display System
                          |
                          --> Redux Toolkit (UI state) + TanStack Query (server state)
```

## Key Directories

| Path               | Purpose                                              |
| ------------------ | ---------------------------------------------------- |
| apps/api/src/      | NestJS backend code (modules, controllers, services) |
| apps/web/src/      | React frontend code (components, pages, store)       |
| packages/shared/   | Shared types, DTOs, and validation schemas           |
| docs/adr/          | Architecture Decision Records                        |
| docker-compose.yml | Development environment setup                        |

## Module Map

NestJS module-per-feature under `apps/api/src/modules/`: auth, users, menu, tables, orders, kds,
reservations, inventory, billing, staff, reports, crm, notifications, health. Each module owns a
controller + service (+ dto/) and imports the global PrismaModule plus AuthModule where needed.

## Entry Points

- Main: `apps/api/src/main.ts` — boots NestJS server on port 3000
- API: `apps/api/src/` — REST endpoints with Swagger docs at `/docs`
- UI: `apps/web/src/main.tsx` — React entry point with Vite dev server on 5173

## Data Flow

User action → Frontend (React) → API call (NestJS) → Prisma queries (PostgreSQL) → Service layer → Socket.IO emit → Frontend state update via TanStack Query/Redux

## Conventions

- Strict TypeScript; no `any` in core; NestJS standard exceptions (never leak stack traces).
- Money in integer cents; timestamps UTC; every query tenant-scoped by `restaurantId`.
- API is ESM: relative imports end in `.js`; `void bootstrap();`; Node 22.18+ for `node prisma/seed.ts`.
- Logging via pino (no `console.log` in prod code).
- Tests: Vitest, `vi.fn()` not `jest.fn()`; unit `*.spec.ts` beside code, e2e `*.e2e-spec.ts`.
- New endpoint → Swagger decorators + at least one test; conventional commits.

## Dev Workflow

- Install: `npm install` (root workspace)
- Dev: `npm run dev` (concurrently runs API watch + web dev)
- API Dev: `npm run dev:api` (NestJS watch mode)
- Web Dev: `npm run dev:web` (Vite dev mode)
- Build: `npm run build` (all workspaces)
- Test: `npm run test` (Vitest unit tests)
- E2E: `npm run test:e2e` (Vitest e2e tests with Postgres)
- Lint: `npm run lint` (oxlint for both apps)
- Format: `npm run format` (Prettier)

## Gotchas

- Web bundle is 901 kB single chunk (needs route-level code splitting)
- Only scaffold tests exist; module suites pending
- Redis is provisioned but unused (no BullMQ queues yet)
- Notifications are DB rows only (no email/SMS delivery); account recovery returns reset token with `delivery: 'display'`
- API requires Prisma migrations before seed/data operations; run `npx prisma db seed` after migrations
- Demo credentials use `admin123` password (change for production)
- Socket.IO on serverless has no sticky sessions; orders/KDS have no polling fallback (container image is the better home for realtime-heavy use)
- Reports aggregate over unbounded `findMany`; only the orders list is paginated
- Client-side refresh-token call (`/auth/refresh`) is not wired yet; API rotation exists
- API deploys as ESM NestJS on Vercel Functions (ADR-0004); framework must be pinned `nestjs`, not auto-detected via stray `vite` devDep
