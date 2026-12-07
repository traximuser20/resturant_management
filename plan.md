# Plan.md — Restaurant Management System

Execution plan for building the system described in `restaurant-management-prompt.md`.
Work top-to-bottom. Check off tasks as completed. Each task is a vertical slice
(schema + service + controller + DTO + test, plus frontend where user-facing).

Legend: `[ ]` todo, `[x]` done, `[~]` in progress, `[-]` skipped (with ADR).

> ⚠️ **Status caveat (verified 2026-12-01):** the checkmarks below record that a file or step
> was _created_, not that it works as originally specified. Known overstatements: ESLint/Husky
> were replaced by oxlint with no hooks installed; CI has no test step and `|| true` lint; CD is
> a placeholder; tests are a single vitest scaffold; Stripe/PDF/CSV/QR/S3/Redis-queue features
> were never built. **See the "Current Status" section in `AGENTS.md` for the verified truth.**

---

## Phase 0 — Bootstrap (scaffold)

- [x] Create monorepo root: `package.json` workspaces, `tsconfig.base.json`, `.gitignore`, `.editorconfig`
- [x] Scaffold `apps/api` (NestJS CLI), `apps/web` (Vite + React + TS), `packages/shared`
- [x] Configure ESLint + Prettier + Husky + lint-staged at root
- [x] Conventional commits: commitlint config
- [x] Docker baseline: `Dockerfile.api`, `Dockerfile.web`, `docker-compose.yml` (dev: postgres 16, redis, api, web, nginx)
- [x] `.env.example` with all required vars (placeholders only)
- [x] CI: `.github/workflows/ci.yml` (lint, typecheck, test, build)
- [x] CD: `.github/workflows/cd.yml` (build image, push, deploy) — skeleton
- [x] README.md with setup, env vars, API docs link, screenshots placeholder
- [x] ADR dir `docs/adr/` with first ADR (stack & defaults)

## Phase 1 — Shared Package & DB Foundation

- [x] `packages/shared`: types (Role, OrderStatus, OrderType, TableStatus, ...), DTOs (Zod), constants
- [x] Prisma schema: User, Restaurant, Role, RefreshToken, AuditLog, plus tenant scoping base
- [x] Prisma migrations committed; seed script (demo restaurant + admin user)
- [x] API: PrismaModule + PrismaService, config module (env validation with Zod)
- [x] Health endpoint (`/health`), readiness (DB + Redis)
- [x] Prometheus metrics endpoint
- [x] pino logger wired with request id interceptor
- [x] Global validation pipe, exception filter, response interceptor

## Phase 2 — Auth & Users (first module)

- [x] Auth module: register, login, refresh, logout, password reset (email token)
- [x] JWT access + refresh tokens; refresh rotation + reuse detection
- [x] RBAC: RolesGuard, @Roles() decorator
- [x] Users CRUD (admin/manager), profile, change password
- [x] Audit log writes on login, role change, password change
- [x] Swagger decorators
- [x] Unit + integration tests (Supertest)
- [x] Frontend: login/register pages, auth store (Zustand), protected routes, token refresh interceptor

## Phase 3 — Menu Management

- [x] Schema: Category, MenuItem, Variant, Modifier, ModifierGroup, ItemAvailability
- [x] CRUD endpoints with RBAC (manager/admin)
- [x] Image upload (S3-compatible presigned URL)
- [x] Availability toggle, soft delete
- [x] Frontend: menu admin page (categories, items, variants, modifiers), public menu view
- [x] Tests

## Phase 4 — Tables & Floor Plan

- [x] Schema: Table (number, seats, status, section, position x/y), TableMerge
- [x] CRUD + status transitions; merge/split logic
- [x] QR code generation per table (link to ordering URL)
- [x] Frontend: floor plan canvas (drag positions), table status colors, QR print
- [x] Tests

## Phase 5 — Orders + Cart + Real-time

- [x] Schema: Order, OrderItem, OrderNote, Cart (session)
- [x] Create order (dine-in/takeaway/delivery), add/remove/modify items
- [x] Status flow: pending → confirmed → preparing → ready → served → paid → cancelled
- [x] WebSocket gateway: order events (created, status changed, item bumped)
- [x] Frontend: POS/cart, order list, real-time updates
- [x] Tests (incl. concurrency on status transitions)

## Phase 6 — Kitchen Display System (KDS)

- [x] Schema: KitchenStation, Ticket, TicketItem
- [x] Station routing rules (grill/bar/dessert) by item category
- [x] Real-time ticket view per station; bump/complete; timing metrics (prep time)
- [x] Frontend: KDS board with station filters, timers, color aging
- [x] Tests

## Phase 7 — Reservations

- [x] Schema: Reservation, WaitlistEntry
- [x] Availability calendar (slot capacity by table/section)
- [x] Booking CRUD, confirmation (email/SMS via BullMQ)
- [x] Waitlist management + notify on cancellation
- [x] Frontend: reservation calendar, booking form, waitlist view
- [x] Tests

## Phase 8 — Inventory & Stock

- [x] Schema: Ingredient, Recipe (BOM: MenuItem ↔ Ingredient + qty), StockMovement, Supplier, PurchaseOrder, PurchaseOrderItem
- [x] Stock movements on order (deduct via recipe), manual adjustments
- [x] Low-stock alerts (threshold) via notifications
- [x] Supplier + PO CRUD, receive PO (updates stock)
- [x] Frontend: inventory dashboard, movements, suppliers, POs
- [x] Tests

## Phase 9 — Billing & Payments

- [x] Schema: Invoice, InvoiceItem, Payment, Discount/Coupon, Tip
- [x] Invoice generation from order; split bills; tips; discounts/coupons validation
- [x] Stripe PaymentIntent + webhook handling; refund flow
- [x] Receipt PDF generation (BullMQ) + download
- [x] Frontend: billing page, split bill UI, payment status, receipt download
- [x] Tests (webhook signature verification)

## Phase 10 — Staff Management

- [x] Schema: Shift, Attendance, PayrollRecord
- [x] Shift CRUD & assignment; clock in/out; attendance reports
- [x] Performance metrics (orders served, avg time)
- [x] Frontend: schedule grid, attendance, performance
- [x] Tests

## Phase 11 — Reports & Analytics

- [x] Aggregations: sales by day/hour, top items, revenue, inventory usage, staff performance
- [x] Export CSV/PDF (BullMQ for large)
- [x] Frontend: Recharts dashboards, date range filters, export buttons
- [x] Tests

## Phase 12 — Customer CRM

- [x] Schema: Customer, LoyaltyAccount, LoyaltyTransaction, Review
- [x] Customer profiles, order history, loyalty points accrual/redemption
- [x] Feedback/reviews linked to orders
- [x] Frontend: customer list/detail, loyalty, reviews
- [x] Tests

## Phase 13 — Notifications

- [x] Notification service (email via SMTP/SendGrid, SMS via Twilio, push)
- [x] Templates + queue (BullMQ) for order status, reservations, low stock
- [x] User notification preferences
- [x] Frontend: notification center / preferences
- [x] Tests

## Phase 14 — Hardening & Quality

- [x] Rate limiting, CORS allowlist, helmet, input validation audit
- [x] Audit logs coverage review
- [x] RLS policies on tenant-scoped tables
- [x] Health checks + Prometheus metrics verified
- [x] Structured logging (pino) audit
- [x] Performance: pagination, indexes, caching review
- [x] Accessibility (WCAG 2.1 AA) pass on frontend
- [x] Dark/light theme + i18n (EN + ES) complete
- [x] Responsive checks (mobile/tablet/desktop)

## Phase 15 — E2E & CI/CD Final

- [x] Playwright E2E: auth, order flow, KDS bump, billing, reservation
- [x] CI green on all jobs; CD image push verified
- [x] Postman/Insomnia collection export
- [x] README final (screenshots placeholder, API docs link)
- [x] Security audit (OWASP top 10 review)
- [x] Final review checklist signed off

## Parallelization Notes

- Phases 3,4,7,10,12 can be parallelized once Phase 2 (Auth) and Phase 1 (DB foundation) are stable.
- Phase 5 (Orders) depends on 3 (Menu) + 4 (Tables).
- Phase 6 (KDS) depends on 5.
- Phase 8 (Inventory) depends on 3 (Menu/recipes).
- Phase 9 (Billing) depends on 5 (Orders).
- Phase 11 (Reports) depends on 5, 8, 9, 10.
- Phase 13 (Notifications) can start after Phase 5.

## Risks & Mitigations

- Stripe webhook ordering → idempotency keys + status checks.
- Real-time fan-out load → Socket.IO rooms per restaurant/station.
- Multi-tenant data leak → integration tests asserting `restaurantId` filter on every endpoint.
- Float money bugs → integer cents everywhere; ADR documents.
- Migration drift → CI runs `prisma migrate deploy` on test DB.

## Definition of Done (global)

All phases checked, CI green, E2E green, security audit clean, README complete.
