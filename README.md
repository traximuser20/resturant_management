<div align="center">

# 🍽️ Restaurant Management System

**A production-shaped, multi-tenant operations platform for restaurants —**
**orders in real time, a kitchen that never misses a ticket, and one number for every cent.**

<sub>NestJS · React · PostgreSQL · Prisma · Socket.IO · Docker</sub>

<sub>🌐 Live: <a href="https://resturant-management-two.vercel.app/">https://resturant-management-two.vercel.app</a></sub>

<br/>

[![Node](https://img.shields.io/badge/Node-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](#-license)
[![Lines of code](https://img.shields.io/badge/12%20modules-1%20schema-ff69b4.svg)](#-whats-inside)

<br/>

<a href="#-quick-start">Quick start</a> ·
<a href="#-whats-inside">Features</a> ·
<a href="#%EF%B8%8F-architecture">Architecture</a> ·
<a href#%EF%B8%8F-api-reference">API</a> ·
<a href="#%EF%B8%8F-project-status">Status</a> ·
<a href="#-roadmap">Roadmap</a>

</div>

---

## ✨ Why this repo

Most restaurant demos stop at a CRUD form. This one is built around the three things that
actually break a service floor:

| 🎯 The problem                         | 🛠️ What this system does                                                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **The ticket is the truth**            | Orders fan out over Socket.IO the instant they change — the KDS board, the POS list and the table view all move together, no refresh. |
| **The kitchen is a queue, not a chat** | Station routing (grill / bar / dessert), bump-to-complete, and prep-time metrics captured on every bump.                              |
| **Money must never drift**             | Every amount is stored as **integer cents** — no floating point ever touches a total (ADR-0001).                                      |
| **One database, many restaurants**     | Every table carries `restaurantId`; every query filters on it. Tenancy is a habit, not a feature flag.                                |
| **Roles actually gate**                | `ADMIN · MANAGER · WAITER · CHEF · CASHIER` with `@Roles()` on every mutation, enforced by `RolesGuard`.                              |

---

## 🚀 Quick start

> **Prereqs:** Node 20+, npm 10+, Docker + Docker Compose.

```bash
# 1 · clone & install (npm workspaces — one install at the root)
git clone <your-repo-url> && cd resturant_management
npm install

# 2 · configure
cp .env.example .env          # then edit DATABASE_URL / JWT secrets

# 3 · database + demo data
cd apps/api
npx prisma migrate dev       # create schema
npx prisma db seed           # demo restaurant, 5 users, menu, tables
cd ../..

# 4 · go
npm run dev
```

| Service       | URL                              |
| ------------- | -------------------------------- |
| 🌐 Web app    | http://localhost:5173            |
| 🔌 API        | http://localhost:3000/api        |
| 📚 Swagger UI | http://localhost:3000/docs       |
| ❤️ Health     | http://localhost:3000/api/health |

### 🔑 Demo credentials

Seeded by `apps/api/prisma/seed.ts` — restaurant slug **`demo`**:

| Field            | Value                       |
| ---------------- | --------------------------- |
| 🏪 Restaurant ID | `cmx7o2jv40000iod3fcrage0b` |

The login form asks for **all three**: Restaurant ID + email + password (nothing is
prefilled). The Restaurant ID above is pinned by the seed — local, Docker and the
production Neon database all use the same one, so it never drifts between environments.

| Role       | Email              | Password   |
| ---------- | ------------------ | ---------- |
| 👑 Admin   | `admin@demo.com`   | `admin123` |
| 🗂️ Manager | `manager@demo.com` | `admin123` |
| 🧑‍🍳 Waiter  | `waiter@demo.com`  | `admin123` |
| 🔥 Chef    | `chef@demo.com`    | `admin123` |
| 💵 Cashier | `cashier@demo.com` | `admin123` |

<sub>⚠️ Development seed only — change before anything resembling production.</sub>

### 🐳 Or run it with Docker

```bash
docker compose up -d
# postgres:5432 · redis:6379 · api:3000 · web/nginx:80
```

---

## 📦 What's inside

A single workspace monorepo: three packages, one `npm install`, one `npm run dev`.

```
restaurant_management/
├── apps/
│   ├── api/          ⚙️  NestJS 12 · Prisma · PostgreSQL 16 · Socket.IO · Swagger
│   └── web/          🎨  React 19 · Vite · Tailwind · Redux Toolkit · TanStack Query
├── packages/
│   └── shared/       🔗  Cross-app TypeScript contracts (roles, statuses, entities)
├── docs/adr/         📜  Architecture decision records
├── docker-compose.yml · Dockerfile.api · Dockerfile.web · nginx.conf
└── AGENTS.md · plan.md · skills.md · restaurant-management-prompt.md
```

### 🧩 The 12 modules

|  #  | Module                 | What it owns                                                                      | Status |
| :-: | ---------------------- | --------------------------------------------------------------------------------- | ------ |
|  1  | **🔐 Auth & Users**    | register · login · refresh rotation · logout · `RolesGuard` RBAC · audit on login | ✅     |
|  2  | **🍽️ Menu**            | categories · items · modifiers · availability toggle · soft delete                | ✅     |
|  3  | **🪑 Tables & Floor**  | table CRUD · status (free/occupied/reserved/cleaning) · merge                     | ✅     |
|  4  | **🧾 Orders**          | dine-in / takeaway / delivery · cart add-remove · full status flow · pagination   | ✅     |
|  5  | **👨‍🍳 Kitchen Display** | stations · tickets · bump/complete · prep-time metrics · realtime                 | ✅     |
|  6  | **📅 Reservations**    | booking CRUD · availability · waitlist                                            | ✅     |
|  7  | **📦 Inventory**       | ingredients · recipes (BOM) · stock movements · suppliers · POs · receive         | ✅     |
|  8  | **💳 Billing**         | invoices · payments · discounts · coupon validation · tips                        | ✅     |
|  9  | **👥 Staff**           | shifts · clock in/out · attendance · payroll                                      | ✅     |
| 10  | **📊 Reports**         | sales summary · top items · sales by hour                                         | ✅     |
| 11  | **🤝 Customer CRM**    | profiles · order history · loyalty points · reviews                               | ✅     |
| 12  | **🔔 Notifications**   | in-app notification feed · mark-as-read                                           | ✅     |

> 🚧 Planned, **not yet built**: QR table ordering, Stripe payments, receipt PDF,
> CSV/PDF exports, S3 image upload, email/SMS delivery, Redis-backed queues. See [Project status](#-project-status).

---

## 🏗️ Architecture

```mermaid
flowchart LR
    B["🌐 Browser<br/>React + Vite :5173"]
    N["🔀 nginx<br/>reverse proxy :80"]

    subgraph API["⚙️ NestJS API :3000"]
        direction TB
        C["Controllers<br/>ValidationPipe · @Roles · Swagger"]
        S["Services<br/>tenant-scoped business logic"]
        G["OrdersGateway<br/>Socket.IO"]
        P["PrismaService"]
    end

    subgraph DATA["🗄️ Data"]
        PG[("PostgreSQL 16<br/>38 tables")]
        RD[("Redis 7<br/>reserved for queues/cache")]
    end

    B <-->|REST /api + Bearer JWT| N
    B <-->|"order:created · order:status"| G
    N --> C
    C --> S --> P
    P --> PG
    API -.-> RD
```

**Request path:** `axios` attaches the JWT → `JwtAuthGuard` verifies → `RolesGuard` checks `@Roles()`
→ handler scopes every query with `req.user.restaurantId` → Prisma → JSON back with `{ data, meta }`.

**Realtime path:** a mutation in a service → `orders.gateway.emit()` → every subscribed socket →
TanStack Query invalidates → the screen updates without a refresh.

---

## 🛠️ API reference

Base URL `http://localhost:3000/api` · interactive docs at **`/docs`** · auth = `Authorization: Bearer <accessToken>`.

<details>
<summary><b>🔐 Auth</b> — <code>/auth</code></summary>

| Method | Path             | Notes                                   |
| ------ | ---------------- | --------------------------------------- |
| POST   | `/auth/register` | creates user (admin/manager seeded)     |
| POST   | `/auth/login`    | → `{ accessToken, refreshToken, user }` |
| POST   | `/auth/refresh`  | rotates the refresh token               |
| POST   | `/auth/logout`   | revokes all refresh tokens              |

</details>

<details>
<summary><b>🍽️ Menu · 🪑 Tables · 🧾 Orders · 👨‍🍳 KDS</b></summary>

| Area   | Endpoints                                                                                                                                                |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Menu   | `GET/POST/PATCH/DELETE /menu/categories`, `GET/POST/PATCH/DELETE /menu/items`, `PATCH /menu/items/:id/availability`                                      |
| Tables | `GET/POST/PATCH/DELETE /tables`, `PATCH /tables/:id/status`, `POST /tables/merge`                                                                        |
| Orders | `POST /orders`, `GET /orders` _(paginated)_, `GET /orders/:id`, `PATCH /orders/:id/status`, `POST /orders/:id/items`, `DELETE /orders/:id/items/:itemId` |
| KDS    | `GET/POST /kds/stations`, `GET/POST /kds/tickets`, `PATCH /kds/tickets/:id/status`                                                                       |

</details>

<details>
<summary><b>📅 Reservations · 📦 Inventory · 💳 Billing</b></summary>

| Area         | Endpoints                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reservations | `GET/POST/PATCH/DELETE /reservations`, `GET/POST /reservations/waitlist`                                                                                                                                                                       |
| Inventory    | `GET/POST/PATCH/DELETE /inventory/ingredients`, `POST /inventory/ingredients/:id/adjust`, `GET/POST /inventory/suppliers`, `GET/POST /inventory/purchase-orders`, `POST /inventory/purchase-orders/:id/receive`, `GET/POST /inventory/recipes` |
| Billing      | `GET/POST /billing/invoices`, `GET /billing/invoices/:id`, `POST /billing/invoices/:id/payments`, `GET/POST /billing/discounts`, `GET/POST /billing/coupons`, `POST /billing/coupons/validate`                                                 |

</details>

<details>
<summary><b>👥 Staff · 📊 Reports · 🤝 CRM · 🔔 Notifications</b></summary>

| Area           | Endpoints                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Staff          | `GET/POST/PATCH /staff/shifts`, `GET /staff/attendance`, `POST /staff/attendance/clock-in`, `POST /staff/attendance/:id/clock-out`, `GET/POST /staff/payroll` |
| Reports        | `GET /reports/sales-summary`, `GET /reports/top-items`, `GET /reports/sales-by-hour`                                                                          |
| CRM            | `GET/POST/PATCH/DELETE /crm/customers`, `GET /crm/customers/:id/orders`, `POST /crm/customers/:id/loyalty`, `GET/POST /crm/reviews`                           |
| Notifications  | `GET /notifications`, `POST /notifications`, `PATCH /notifications/:id/read`                                                                                  |
| Users · Health | `GET/PATCH/DELETE /users`, `GET /users/:id` · `GET /health`                                                                                                   |

</details>

---

## 🎨 The frontend

| Screen              | Highlights                                                    |
| ------------------- | ------------------------------------------------------------- |
| 🔐 **Login**        | protected routes, clean 401 → logout interceptor              |
| 📊 **Dashboard**    | stat cards with skeleton loaders, Recharts trends             |
| 🍽️ **Menu**         | categories · items · availability toggle                      |
| 🧾 **Orders**       | cart builder, realtime `order:*` invalidation, paginated list |
| 👨‍🍳 **KDS**          | station filter, aging tickets, one-tap bump                   |
| 🪑 **Tables**       | status colouring, merge                                       |
| 📅 **Reservations** | booking form + waitlist                                       |
| 📦 **Inventory**    | low-stock filter, stock adjust, suppliers & POs               |
| 💳 **Billing**      | invoice → payment → coupon validation                         |
| 👥 **Staff**        | shifts, clock-in/out, payroll                                 |
| 🤝 **CRM**          | customers, loyalty, reviews                                   |
| 📊 **Reports**      | Recharts dashboards                                           |

**Design system:** Tailwind + a dark/light theme toggle persisted in `localStorage`,
hand-rolled **EN / ES** i18n, a toast system (no more `alert()`), `ErrorBoundary`, and skeleton loaders.
State lives in **Redux Toolkit** (auth / theme / lang slices); server state lives in **TanStack Query**.

---

## 🧰 Commands

Run everything from the **repo root**:

| Command                               | What it does                                              |
| ------------------------------------- | --------------------------------------------------------- |
| `npm run dev`                         | API (watch) + web (Vite) side by side via `concurrently`  |
| `npm run dev:api` / `npm run dev:web` | one at a time                                             |
| `npm run build`                       | build all workspaces                                      |
| `npm run test`                        | API unit tests (Vitest)                                   |
| `npm run test:e2e`                    | API e2e via Vitest (Postgres required) — ✅ works now     |
| `npm run lint`                        | oxlint for api + web workspaces — ✅ works now (0 errors) |
| `npm run format`                      | Prettier write                                            |
| `npx prisma migrate dev`              | _(in `apps/api`)_ create/apply migration                  |
| `npx prisma db seed`                  | _(in `apps/api`)_ seed demo data                          |

---

## ✅ Project status

Verified by running the toolchain, not by reading `plan.md`:

| Check                             | Result                                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run build --prefix apps/api` | ✅ passes                                                                                                  |
| `npm run build --prefix apps/web` | ✅ passes (⚠️ one 901 kB chunk — needs code-splitting)                                                     |
| `npm run test --prefix apps/api`  | ⚠️ **1 test** (scaffold only) — the module suites aren't written yet                                       |
| `npm run lint --prefix apps/api`  | ✅ **0 errors** (was: 3 `no-floating-promises` — fixed)                                                    |
| `npm run lint --prefix apps/web`  | ✅ 0 errors, 2 warnings                                                                                    |
| CI (`.github/workflows/ci.yml`)   | ✅ api (install→prisma→lint→build→unit→migrate→e2e w/ Postgres 16 service) + web (install→lint→build) jobs |
| CD (`.github/workflows/cd.yml`)   | ✅ push to `master`: builds & pushes API image to GHCR, deploys web to Vercel                              |

**Honest scorecard against the original spec:** all 12 module backends and their screens exist and
wire together; auth, RBAC, tenancy, money-in-cents and realtime are real. Testing, CI gating and six
spec features (payments, exports, QR, notification delivery, uploads, background jobs) are the gap.

---

## 🚀 Deployment (Vercel + GitHub Actions)

- **Live web app:** 🌐 <https://resturant-management-two.vercel.app/>
- **Web** is deployed to **Vercel** (production) by the CD workflow on every push to `master`.
  - Vercel project: framework **Vite**, **Root Directory: `apps/web`**, build `vite build`, output `dist`
    (SPA rewrites in [`apps/web/vercel.json`](apps/web/vercel.json)).
  - Required env var: `VITE_API_URL` (public API base, e.g. `https://<api-host>/api`).
  - Secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)).
- **API** deploys as a Docker image to **GitHub Container Registry** (`ghcr.io/<owner>/<repo>-api`),
  built from `Dockerfile.api`; runs `prisma migrate deploy` then starts the server.
- Full runbook: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## 🗺️ Roadmap

Ordered by leverage:

1. ~~**Fix the quality gates** — 3 lint errors, root `lint`/`test:e2e` scripts, make CI run tests.~~ ✅ Done — lint green on both apps, root scripts fixed, CI runs lint+build+test+e2e.
2. **Test suite** — unit tests per service + integration tests asserting `restaurantId` filtering.
3. **Bundle health** — route-level `React.lazy` code splitting on the web app.
4. **Delete the dead `src/stores/` Zustand layer** (Redux is live) — see [ADR-0002](docs/adr/0002-state-management.md).
5. **Payments** — Stripe intents + signed webhooks → then receipts (PDF) and exports (CSV).
6. **Notifications 2.0** — Redis/BullMQ queue → email/SMS delivery for orders & reservations.
7. **QR table ordering** and menu image uploads (S3-compatible).
8. ~~**CD pipeline** that actually builds and pushes images.~~ ✅ Done — GHCR API image + Vercel web deploy.

---

## 📚 Docs

| File                                                                     | Purpose                                                                                |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [`AGENTS.md`](AGENTS.md)                                                 | **Read this first if you're an AI agent** — commands, conventions, module map, gotchas |
| [`plan.md`](plan.md)                                                     | Phase-by-phase execution plan + current status                                         |
| [`skills.md`](skills.md)                                                 | Which specialist skill to invoke for which task                                        |
| [`restaurant-management-prompt.md`](restaurant-management-prompt.md)     | Original scope / source of truth                                                       |
| [`docs/adr/0001-stack.md`](docs/adr/0001-stack.md)                       | Stack & defaults (money = cents, UTC, tenancy)                                         |
| [`docs/adr/0002-state-management.md`](docs/adr/0002-state-management.md) | Redux Toolkit over Zustand                                                             |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)                               | Vercel (web) + GitHub Actions/CD + Docker deployment runbook                           |
| [`apps/api/README.md`](apps/api/README.md)                               | API-specific setup & module notes                                                      |
| [`apps/web/README.md`](apps/web/README.md)                               | Web-specific setup & screens                                                           |

---

## 🤝 Contributing

1. Read [`AGENTS.md`](AGENTS.md) and [`plan.md`](plan.md) before touching code.
2. Work in **vertical slices**: schema → service → controller → DTO → test → (screen).
3. Run `npm run lint --prefix apps/api && npm run test --prefix apps/api` before you commit.
4. Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`).
5. New endpoint ⇒ Swagger decorators **and** at least one test.
6. Record non-obvious decisions in `docs/adr/`.

## 📜 License

MIT — no `LICENSE` file is committed yet; add one if you publish this repo.

---

<div align="center">
<sub>Built with <a href="https://nestjs.com">NestJS</a> · <a href="https://react.dev">React</a> · <a href="https://www.prisma.io">Prisma</a> · <a href="https://tailwindcss.com">Tailwind</a> — and too much coffee ☕</sub>
</div>
