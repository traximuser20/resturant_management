# Restaurant Management System — Full-Stack Project Prompt

Build a professional, production-ready Restaurant Management System with a beautiful, modern UI and a robust backend. Use the following stack and deliver a deployable project with CI/CD via Docker.

## Tech Stack

- **Backend**: NestJS (TypeScript), REST + WebSocket (real-time orders/KDS), Prisma ORM, PostgreSQL, JWT auth, RBAC (admin, manager, waiter, chef, cashier), Swagger/OpenAPI docs.
- **Frontend**: React 18 + TypeScript, Vite, TailwindCSS, shadcn/ui, React Router, TanStack Query, Zustand, React Hook Form + Zod, Recharts, Socket.IO client.
- **Database**: PostgreSQL 16 with migrations, seed data, and Row-Level Security where appropriate.
- **Infra**: Docker + docker-compose (dev/prod), GitHub Actions CI/CD (lint, test, build, push image, deploy), Nginx reverse proxy, Redis (cache/sessions/queues), BullMQ for async jobs.
- **Quality**: ESLint, Prettier, Jest (unit/integration), Supertest, Playwright E2E, Husky + lint-staged, conventional commits.

## Core Modules (implement all)

1. **Auth & Users**: register/login, roles, password reset, refresh tokens.
2. **Menu Management**: categories, items, variants, modifiers, availability, image upload (S3-compatible).
3. **Tables & Floor Plan**: table CRUD, status (free/occupied/reserved), merge/split, QR code ordering per table.
4. **Orders**: dine-in/takeaway/delivery, cart, kitchen display system (KDS) with real-time status, order notes, modifiers.
5. **Kitchen Display**: real-time ticket view, station routing (grill, bar, dessert), bump/complete, timing metrics.
6. **Reservations**: booking, availability calendar, waitlist, SMS/email confirmation.
7. **Inventory & Stock**: ingredients, recipes (BOM), stock movements, low-stock alerts, supplier management, purchase orders.
8. **Billing & Payments**: invoice generation, split bills, tips, discounts/coupons, Stripe payment integration, receipts (PDF).
9. **Staff Management**: shifts, attendance, payroll basics, performance metrics.
10. **Reports & Analytics**: sales by day/hour, top items, revenue, inventory usage, staff performance, export CSV/PDF.
11. **Customer CRM**: customer profiles, order history, loyalty points, feedback/reviews.
12. **Notifications**: email/SMS/push for order status, reservations, low stock.

## Non-Functional Requirements

- Responsive, accessible (WCAG 2.1 AA), dark/light theme, i18n (EN + one more).
- Multi-tenant ready (restaurantId scoping).
- Audit logs for sensitive actions.
- Rate limiting, CORS, helmet, input validation.
- Health checks, metrics (Prometheus), structured logging (pino).
- Seed script with demo restaurant, menu, tables, users.

## Deliverables

- Monorepo: `apps/api` (NestJS), `apps/web` (React), `packages/shared` (types/DTOs).
- `docker-compose.yml` (dev) + `docker-compose.prod.yml`.
- `Dockerfile` multi-stage for both apps.
- `.github/workflows/ci.yml` and `cd.yml`.
- README with setup, env vars, screenshots placeholder, API docs link.
- Postman/Insomnia collection export.

## Execution Plan (use subagents & skills)

1. Scaffold monorepo and Docker baseline.
2. Implement backend modules one by one with TDD (unit + integration).
3. Implement frontend with reusable components and pages.
4. Wire real-time (WebSocket) for orders/KDS.
5. Add payments, inventory, reports.
6. Add CI/CD, health checks, docs.
7. Final review: security audit, performance, accessibility, E2E tests.

Start by creating the project skeleton and the first module (Auth), then iterate. Ask clarifying questions only if a decision blocks progress; otherwise make sensible defaults and document them in an ADR.

When writing code, follow NestJS and React best practices, use strict TypeScript, and keep components small and reusable. Use Tailwind utility classes with a consistent design token set (colors, spacing, typography) for a polished, restaurant-grade look (warm palette, elegant typography, smooth micro-animations).

$ARGUMENTS
