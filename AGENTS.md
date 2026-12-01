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
- NestJS (TypeScript), REST + WebSocket (Socket.IO), Prisma ORM, PostgreSQL 16
- JWT auth (access + refresh), RBAC guards, Swagger/OpenAPI
- Redis (cache/sessions/queues), BullMQ (async jobs)
- pino structured logging, Prometheus metrics, health checks

Frontend (`apps/web`):
- React 18 + TypeScript, Vite, TailwindCSS, shadcn/ui
- React Router, TanStack Query, Zustand, React Hook Form + Zod, Recharts
- Socket.IO client, dark/light theme, i18n (EN + one more)

Infra:
- Docker + docker-compose (dev/prod), multi-stage Dockerfiles
- GitHub Actions (lint, test, build, push image, deploy)
- Nginx reverse proxy

Quality:
- ESLint, Prettier, Jest (unit/integration), Supertest, Playwright E2E
- Husky + lint-staged, conventional commits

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

## Non-Functional Requirements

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
- Tests: Jest unit + integration (Supertest); Playwright E2E for critical flows.
- Every new endpoint needs Swagger decorators and at least one test.

## Commands (run from repo root once scaffolded)

```bash
# install
npm install

# dev
npm run dev            # runs api + web
npm run dev:api
npm run dev:web

# build
npm run build

# test
npm run test           # unit
npm run test:e2e       # playwright
npm run lint
npm run format

# db
npx prisma migrate dev
npx prisma db seed

# docker
docker compose up -d
docker compose -f docker-compose.prod.yml up -d
```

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
│       │   ├── stores/      # zustand
│       │   ├── lib/         # api client, socket
│       │   └── main.tsx
│       └── e2e/             # playwright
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

- Helmet, CORS allowlist, rate limiting (ThrottlerModule), validation pipes.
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