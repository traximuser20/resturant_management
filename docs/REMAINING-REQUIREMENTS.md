# Restaurant Management System — Remaining & Missing Requirements

> Status snapshot: **2026-12-09** (post-slice-10, post-Vercel-fix era).
> Source of truth docs: `restaurant-management-prompt.md` (requirements), `plan.md`
> (execution plan), `AGENTS.md` (verified current status), `docs/adr/*` (decisions).
> Code evidence: `apps/api/src/modules/*`, `apps/web/src/**`, `packages/shared`.

## 1. Requirement inventory (what was asked for)

### 1.1 Full-stack prompt (`restaurant-management-prompt.md`)

- **Tech stack**: NestJS + REST/WS (Socket.IO) + Prisma + PostgreSQL 16 + JWT/RBAC
  (admin, manager, waiter, chef, cashier); Swagger; React + TS/Vite/Tailwind/shadcn + RHF/Zod +
  Recharts; PostgreSQL 16 + migrations + seed; Docker dev/prod; GitHub Actions CI/CD; Nginx;
  Redis + BullMQ; quality: lint/test/build, Playwright, Husky.
- **Modules (all 12 required)**:
  1. Auth & Users — register/login, roles, password reset, refresh tokens
  2. Menu — categories, items, variants, modifiers, availability, image upload (S3)
  3. Tables & Floor Plan — CRUD, status, merge/split, QR ordering per table
  4. Orders — dine-in/takeaway/delivery, cart, KDS realtime, notes, modifiers
  5. Kitchen Display — realtime ticket view, stations (grill/bar/dessert), bump/complete, timing
  6. Reservations — booking, availability calendar, waitlist, SMS/email confirmation
  7. Inventory & Stock — ingredients, recipes (BOM), movements, low-stock alerts, suppliers, POs
  8. Billing & Payments — invoices, split bills, tips, discounts/coupons, Stripe, receipts (PDF)
  9. Staff — shifts, attendance, payroll basics, performance metrics
  10. Reports & Analytics — sales by day/hour, top items, revenue, inventory usage, staff, CSV/PDF export
  11. CRM — customer profiles, order history, loyalty, feedback/reviews
  12. Notifications — email/SMS/push for order status, reservations, low stock
- **NFRs**: responsive, accessible (WCAG 2.1 AA), dark/light theme, i18n (EN + one more, default EN),
  multi-tenant (`restaurantId` scoping), audit logs for sensitive actions, rate limiting, CORS, helmet,
  validation, health checks, metrics (Prometheus), structured logging (pino), demo seed.
- **Deliverables**: monorepo, docker-compose (dev+prod), Dockerfiles, CI/CD workflows, README,
  API docs link, Postman collection, ADRs.

### 1.2 Execution plan (`plan.md`)

15 phases, each vertical slice (schema + service + controller + DTO + test + frontend where needed).
Global DoD: all phases checked, CI green, E2E green, security audit clean, README complete.

## 2. Snapshot: implemented vs. missing (verified)

Legend: ✅ implemented & verified · 🟡 partially implemented · ❌ not implemented.

| Area              | Requirement                                                                                | Status | Evidence                                                             |
| ----------------- | ------------------------------------------------------------------------------------------ | ------ | -------------------------------------------------------------------- |
| P0 Bootstrap      | monorepo, Dockerfiles, compose, env, README, ADR-0001                                      | ✅     | files exist; AGENTS verified                                         |
| P1 Foundation     | shared types, Prisma, health, metrics, pino, pipes/filters/interceptor, RBAC base          | ✅     | ADR-0001..0004                                                       |
| P2 Auth           | register/login/refresh/logout/reset, RBAC, users, audit, Swagger, tests, web auth          | ✅     | ADR-0002/0005, tests green                                           |
| P3 Menu           | Category/Item/Variant/Modifier/Availability, CRUD+RBAC, S3 presigned, public view, tests   | ✅     | slice committed                                                      |
| P4 Tables         | Table, merge/split, QR, floor plan, tests                                                  | ✅     | slice committed                                                      |
| P5 Orders         | Order/OrderItem/OrderNote/Cart, status flow, WS gateway, POS, tests                        | ✅     | realtime caveat                                                      |
| P6 KDS            | KitchenStation/Ticket/TicketItem, routing, bump/complete, timing, tests                    | ✅     | slice committed                                                      |
| P7 Reservations   | Reservation/Waitlist, calendar, booking, email confirm, waitlist, tests                    | ✅     | slice committed                                                      |
| P8 Inventory      | Ingredient/Recipe/BOM/StockMovement/Supplier/PO, low-stock alert, tests                    | ✅     | slice committed                                                      |
| P9 Billing        | Invoice/InvoiceItem/Payment/Discount/Tip, Stripe Intent+webhook+refund, receipt PDF, tests | 🟡     | **PDF receipts per order ❌** (sales-summary only); subscriptions ❌ |
| P10 Staff         | Shift/Attendance/Payroll, metrics, tests                                                   | ✅     | slice committed                                                      |
| P11 Reports       | aggregations, CSV/PDF export, frontend charts, tests                                       | ✅     | bounded aggregates                                                   |
| P12 CRM           | Customer/Loyalty/Review, profiles, loyalty, feedback, tests                                | 🟡     | loyalty runtime wiring ❓                                            |
| P13 Notifications | service, templates, BullMQ queue, order/reservation/low-stock, tests                       | 🟡     | **SMS ❌, push ❌, preferences ❌, center UI now ✅(bell wired)**    |
| P14 Hardening     | rate limit, audit, RLS ❌, health/metrics, logging, perf, a11y, i18n EN, responsive        | 🟡     | **RLS ❌**, i18n ES ❌, a11y full ❓                                 |
| P15 E2E/CI/CD     | Playwright, CI green, CD, Postman ❌, README, security audit                               | 🟡     | **Postman collection ❌**, security audit partial                    |

## 3. Missing requirements (detailed — full remaining & missing list)

### 3.1 Auth & Users (missing / outstanding)

- Password policy (complexity/length/enrollment) beyond seed demo strength.
- Account lockout / failed-attempt throttling (rate limit exists, but per-account lockout ❌).
- Email verification on self-registration (❌ — register trusts email).
- Session/device listing & revocation UI.
- Multi-tenant isolation integration tests beyond unit-level (risk register lists this).

### 3.2 Menu Management (missing)

- Menu open/close windows (selling hours) for ordering.
- Public menu read endpoint RBAC/tenant scoping checks.
- Menu item availability windows (time-of-day).

### 3.3 Orders (missing)

- Server-side cart persistence/expiry (cart model exists, usage partial).
- Order-level split bills/tips/discounts (billing side partial; order-side wiring ❓).
- Cancellation & refund policy enforcement (Stripe refund ✓, order cancel flow partial).
- Customer-facing self-service ordering entry (QR/public order page exists partially).

### 3.4 Kitchen Display (missing)

- Sound/alerting, ticket print, priority queue (KDS board exists; bump/complete ✅).

### 3.5 Reservations (missing)

- SMS confirmation ❌ (email via queue ✅).
- Overbooking protection at calendar level (availability ✅; double-booking guard ✅ per slice).
- Recurrence (RDATE) support.

### 3.6 Inventory & Stock (missing)

- Full stock-count adjustments workflow UI.
- Supplier payment / PO financial posting.
- Recipe usage from modifiers/variants completeness.

### 3.7 Billing & Payments (missing)

- **Per-order receipt PDF ❌** (only sales-summary PDF exists) — largest functional gap.
- Subscription billing / recurring invoices ❌.

### 3.8 Staff Management (missing)

- Payroll integration/finalization, shift swap workflow.

### 3.9 Reports & Analytics (missing)

- Inventory usage & staff performance exports verified ✅; scheduled report delivery ❌.

### 3.10 Customer CRM (missing)

- Loyalty accrual/redemption runtime wiring ❓ (schema ✅).
- Feedback/reviews UI complete ❓ (schema ✅; UI partial).

### 3.11 Notifications (missing)

- **SMS ❌, push ❌** (email ✅ via BullMQ).
- User notification preferences ❌ (per-user opt-out).
- Mark-all-read endpoint ❌.
- Center UI: bell wired ✅ (real data, click → read → navigate); preferences page ❌.

### 3.12 Cross-cutting / Non-functional (missing)

- **Row-Level Security (RLS) policies ❌** (Prisma multi-tenant + tests; RLS planned in plan/ADR).
- **Pagination** on list endpoints ❌ (only orders/audit/reports bounded).
- **Redis caching** on hot paths ❌ (Redis used for BullMQ/email only).
- **i18n** second language (ES) ❌ (EN implemented; ES partial).
- **WCAG 2.1 AA** full audit ❓ (accessibility skill invoked; not yet fully verified).
- Prometheus metrics token gating ✅; alerting/thresholds ❓.
- Rate-limit tuning per role ❓.

### 3.13 Deliverables (missing)

- Postman/Insomnia collection ❌.

## 4. Remaining work queue (prioritized)

1. **P0** — Per-order PDF receipt (billing), SMS delivery (notifications).
2. **P1** — Notification preferences + mark-all-read; order cancel/refund policy; cart server-side persistence.
3. **P2** — Loyalty accrual/redemption wiring; CRM reviews UI; staff payroll finalization.
4. **P3** — RLS, pagination, caching, i18n ES, full WCAG audit, delivery of remaining phases.
5. **P4** — Long-tail: subscriptions, multi-branch, hardware/pos integration, mobile native.

## 5. How to keep this file accurate

Re-run the verification loop (lint/build/tests/e2e/web build) and update §2 before closing any slice.
ADR process (`docs/adr/`) for decisions; plan checkboxes in `plan.md` when slices land.

## 6. Source references

- `restaurant-management-prompt.md`
- `plan.md`
- `AGENTS.md` (verified status, updated 2026-12-09)
- `docs/adr/0001-stack.md` … `0006-observability.md`
- `docs/DEPLOYMENT.md`, `docs/ONBOARDING.md`
