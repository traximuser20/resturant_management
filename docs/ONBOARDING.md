# Onboarding Guide — Restaurant Management System

> Structured map of the codebase at `restaurant_management/`.
> Source of truth for scope: `restaurant-management-prompt.md`. Execution plan: `plan.md`.

## Overview

A production-shaped, multi-tenant restaurant operations platform: **NestJS backend + React
frontend**, real-time orders/Kitchen Display over Socket.IO, PostgreSQL via Prisma, JWT + RBAC
auth, integer-cents money, dark/light UI with EN/ES i18n.

- **Live web app:** <https://resturant-management-two.vercel.app/>
- **Live API:** <https://resturant-management-api.vercel.app/api>
- **Stack docs:** `docs/adr/0001-stack.md`

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | NestJS 12, TypeScript 6, ESM-only (`"type": "module"`, `module`/`moduleResolution: nodenext`, relative imports end in `.js`) |
| Database | PostgreSQL 16, Prisma 6.19 (`apps/api/prisma/schema.prisma` is the source of truth), migrations in `apps/api/prisma/migrations` |
| Auth | JWT access (15m) + refresh (7d) via `@nestjs/jwt` + passport-jwt; bcrypt; refresh-token rotation |
| Validation | class-validator + class-transformer; `ValidationPipe({ whitelist, transform, forbidNonWhitelisted })` |
| Cross-cutting | helmet, express-rate-limit (100 req/min/IP), pino-http, Swagger (`/docs`), Socket.IO, `AllExceptionsFilter`, `LoggingInterceptor` |
| Frontend | React 19 + Vite 8 + TailwindCSS 4; Redux Toolkit (UI/session), TanStack Query (server state); React Router 7; axios; socket.io-client; Recharts |
| Shared | `packages/shared` (`@shared/types`) — `Role`, `OrderType`, `OrderStatus`, `TableStatus`, `User`, `MenuItem`, `OrderItem`, `Order` |
| Testing | Vitest (api unit `*.spec.ts` beside code; e2e `*.e2e-spec.ts` under `apps/api/test`); web has no tests yet |
| Tooling | oxlint (api `--type-aware src/ test/`; web `oxlint`), Prettier |

## Architecture

```
Browser (React) --> Vercel (web) / nginx (local) --> NestJS API (/api) --> PostgreSQL (Prisma)
                        |                                            |
                        +--> Socket.IO /orders (namespace) ----------> KDS / orders screens
```

- Monorepo via **npm workspaces**: `apps/api`, `apps/web`, `packages/shared`.
- NestJS **module-per-feature**: each module owns controller + service (+ `dto/`), imports
  `PrismaModule` (global) + `AuthModule` (where needed).
- **Multi-tenant**: every record carries `restaurantId`; services filter with
  `{ id, restaurantId }`; JWT payload `{ sub, restaurantId, role }`.
- **Money**: integer cents everywhere. **Timestamps**: UTC.

### Request lifecycle

```
axios (Bearer token from localStorage)
  → JwtAuthGuard (Passport 'jwt') → JwtStrategy.validate → { userId, restaurantId, role }
  → RolesGuard (@Roles metadata, via Reflector) → controller handler
  → service (tenant-scoped Prisma queries)
  → Prisma → PostgreSQL
  → AllExceptionsFilter → { statusCode, timestamp, path, message }
```

Realtime: mutation in service → `OrdersGateway.emitOrderCreated/emitStatusChanged` →
Socket.IO room `restaurant:<restaurantId>` → frontend `socket.on('order:created'|'order:status')`
→ TanStack Query `invalidateQueries`.

## Key Entry Points

- API bootstrap: `apps/api/src/main.ts` (global prefix `/api`, Swagger at `/docs`, port `PORT||3000`)
- Root module: `apps/api/src/app.module.ts` (imports all feature modules)
- Prisma: `apps/api/src/prisma/prisma.service.ts` (global, extends `PrismaClient`)
- Config: `apps/api/src/config/config.module.ts` (global `@nestjs/config`)
- Gateway: `apps/api/src/modules/orders/orders.gateway.ts` (namespace `/orders`)
- Frontend entry: `apps/web/src/main.tsx` → `App.tsx` (routes; `Protected` checks Redux token)
- API client: `apps/web/src/lib/api.ts`; Socket: `apps/web/src/lib/socket.ts`
- Redux store: `apps/web/src/store/index.ts` (auth/theme/lang)
- Data model: `apps/api/prisma/schema.prisma`
- Seed: `apps/api/prisma/seed.ts`

## Directory Map

```
apps/api/src/
├── main.ts / app.module.ts / app.controller(.spec).ts / app.service(.ts)
├── common/      # guards/ (RolesGuard, JwtAuthGuard), decorators/ (Roles), filters/ (AllExceptionsFilter), interceptors/ (LoggingInterceptor)
├── config/      # config.module.ts
├── prisma/      # prisma.module.ts, prisma.service.ts
└── modules/     # auth, users, menu, tables, orders, kds, reservations, inventory, billing, staff, reports, crm, notifications, health
apps/web/src/
├── main.tsx / App.tsx / App.css / index.css
├── components/ # ErrorBoundary, Layout, Skeleton, TextInput, TopBar
├── lib/         # api.ts, socket.ts, i18n.tsx, toast.tsx
├── pages/       # Dashboard, Menu, Orders, KDS, Tables, Reservations, Inventory, Billing, Staff, Crm, Reports, Login, Register, Forgot, Profile
├── store/       # Redux Toolkit: authSlice, themeSlice, langSlice, index.ts
├── stores/      # Zustand — DEAD CODE (see ADR-0002)
└── assets/
packages/shared/src/index.ts   # cross-app types
docs/adr/                        # 0001 stack, 0002 state mgmt, 0003 Vercel deploy, 0004 API on Vercel Functions, 0005 account recovery
```

## Module Map (API)

| Module | Prefix | Purpose | Notable endpoints |
| --- | --- | --- | --- |
| auth | `/auth` | register/login/refresh/logout + account recovery | register, login, refresh, logout, forgot/restaurant-id, forgot/email, forgot/password, reset-password |
| users | `/users` | staff CRUD + self-service | `GET` (ADMIN/MANAGER), `GET/PATCH /me`, `PATCH /me/password`, `GET/PATCH/DELETE /:id` |
| menu | `/menu` | categories/items/variants/modifiers/availability | categories CRUD, items CRUD, `PATCH /items/:id/availability` |
| tables | `/tables` | floor plan | CRUD, status, `POST /merge` |
| orders | `/orders` | order lifecycle, cart items, pagination | `POST /orders`, `GET /orders` (page/limit), `PATCH /orders/:id/status`, items add/remove; PAID → invoice creation |
| kds | `/kds` | kitchen stations/tickets | stations CRUD, tickets list/create/status (`NEW→IN_PROGRESS→DONE|BUMPED`) |
| reservations | `/reservations` | bookings + waitlist | CRUD + `/waitlist` |
| inventory | `/inventory` | stock/BOM/POs | ingredients, adjust, suppliers, purchase orders, receive, recipes |
| billing | `/billing` | invoices/payments/discounts/coupons | invoices, payments, coupons/validate |
| staff | `/staff` | shifts/attendance/payroll | shifts, clock-in/out, payroll |
| reports | `/reports` | analytics | sales-summary, top-items, sales-by-hour |
| crm | `/crm` | customers/loyalty/reviews | customers, loyalty, reviews, order history |
| notifications | `/notifications` | in-app feed | list/create/mark-read |
| health | `/health` | liveness | DB check |

RBAC roles: `ADMIN, MANAGER, WAITER, CHEF, CASHIER`. `@Roles(...)` + `RolesGuard`; without `@Roles`, any authenticated user passes.

## Conventions

- Strict TypeScript; no `any` in core; NestJS exceptions only (never leak stack traces).
- Money in integer cents; UTC timestamps; tenant scoping via `restaurantId`.
- ESM: `.js` extensions on relative imports; `void bootstrap();` pattern; Node 22.18+ for `node prisma/seed.ts`.
- Logging: pino-http (no `console.log` in prod code).
- Tests: Vitest, `vi.fn()` not `jest.fn()`; unit beside code, e2e in `test/`.
- New endpoint → Swagger decorators + at least one test.
- Conventional commits (`feat:`, `fix:`, ...).

## Commands

```bash
npm run dev            # api watch + web vite
npm run dev:api        # api only
npm run dev:web        # web only
npm run build          # all workspaces
npm run test --prefix apps/api
npm run test:e2e --prefix apps/api
npm run lint --prefix apps/api   # oxlint --type-aware
npm run lint --prefix apps/web
npm run format

# db (inside apps/api)
npx prisma migrate dev
npx prisma db seed

# docker
docker compose up -d
```

## Deployment

- Web → Vercel via GitHub Actions CD on push to `master` (Vercel CLI `pull → build --prod → deploy --prebuilt --prod`).
- API → Vercel (own project `resturant-management-api`, root `apps/api`, framework NestJS, Neon Postgres via Marketplace) + GHCR Docker image (`Dockerfile.api`) for container hosts.

## Known Gaps / Honest Status

- Not built: Stripe, PDF receipts, CSV/PDF exports, QR ordering, S3 uploads, Redis/BullMQ, email/SMS, Prometheus.
- Not wired client-side: refresh-token call (`/auth/refresh`), token refresh interceptor.
- Serverless caveats: Socket.IO no sticky sessions; orders/KDS have no polling fallback.
- Web bundle: 901 kB single chunk (no route-level code splitting).
- Reports aggregate over unbounded `findMany`; only the orders list is paginated.
- Tests: only scaffold unit tests + one e2e (`app.e2e-spec.ts`); module suites pending.

## Where to Look (cheat sheet)

| Task | File(s) |
| --- | --- |
| Add an API endpoint | `apps/api/src/modules/<feature>/` |
| Auth / token rotation | `apps/api/src/modules/auth/auth.service.ts`, `strategies/jwt.strategy.ts` |
| Order → KDS → invoice flow | `apps/api/src/modules/orders/orders.service.ts`, `orders.gateway.ts`, `billing/billing.service.ts` |
| Data model change | `apps/api/prisma/schema.prisma` + migration |
| Frontend screen | `apps/web/src/pages/<Feature>.tsx` + route in `App.tsx` + nav in `components/Layout.tsx` |
| UI state | Redux slice in `apps/web/src/store/` |
| Server state | TanStack Query in page + `lib/api.ts` |
