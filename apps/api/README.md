<div align="center">

# ⚙️ apps/api — Restaurant API

**NestJS 12 · Prisma · PostgreSQL 16 · Socket.IO · Swagger**

<sub>Part of the [Restaurant Management System](../../README.md) monorepo.</sub>

</div>

---

## What this is

The backend: 16 Nest modules, a multi-tenant Prisma data layer (38 models, every table
scoped by `restaurantId`), JWT auth with refresh rotation, role-based guards, and a
Socket.IO gateway that pushes order/KDS updates to every connected screen.

```
src/
├── modules/        # 16 feature modules (auth, menu, tables, orders, kds, ...)
├── common/         # guards (Jwt, Roles), interceptors (logging), filters, DTOs
├── config/         # global ConfigModule
├── app.module.ts   # root module — imports every feature module
└── main.ts         # bootstrap: prefix /api, CORS, Swagger, validation pipe
prisma/
├── schema.prisma   # source of truth for the DB
├── migrations/
└── seed.ts         # demo restaurant + 5 users + menu + tables
test/               # vitest e2e
```

## Setup

```bash
# from the repo root (workspaces) or from apps/api:
npm install

# env
cp .env.example .env      # set DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET

# database
npx prisma migrate dev
npx prisma db seed
```

| Env var                             | Required for                                   |
| ----------------------------------- | ---------------------------------------------- |
| `DATABASE_URL`                      | Prisma → Postgres                              |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | auth (a fallback dev secret exists — set both) |
| `PORT`                              | defaults to `3000`                             |

## Run

```bash
npm run start:dev     # watch mode  → http://localhost:3000/api
npm run build
npm run start:prod
```

- Base prefix: **`/api`** — health at `GET /api/health`
- Swagger UI: **`/docs`**

## Test & lint (actual tooling)

```bash
npm test                # vitest unit tests (*.spec.ts beside the code)
npm run test:e2e        # vitest e2e (test/)
npm run test:cov        # coverage
npm run lint            # oxlint
```

> Runner is **Vitest** (ESM): use `vi.fn()`, not `jest.fn()`.
> Known lint debt: 3 `no-floating-promises` errors (`orders.gateway.ts` ×2, `main.ts`).

## Module map

| Module        | Prefix           | Highlights                                                    |
| ------------- | ---------------- | ------------------------------------------------------------- |
| auth          | `/auth`          | register · login · refresh rotation · logout · audit on login |
| users         | `/users`         | CRUD, role changes                                            |
| menu          | `/menu`          | categories, items, availability toggle                        |
| tables        | `/tables`        | status flow, merge                                            |
| orders        | `/orders`        | full lifecycle, cart items, paginated list                    |
| kds           | `/kds`           | stations, tickets, bump/complete + realtime                   |
| reservations  | `/reservations`  | booking, waitlist                                             |
| inventory     | `/inventory`     | ingredients, recipes, stock adjust, suppliers, POs            |
| billing       | `/billing`       | invoices, payments, discounts, coupons                        |
| staff         | `/staff`         | shifts, attendance clock-in/out, payroll                      |
| reports       | `/reports`       | sales summary, top items, sales-by-hour                       |
| crm           | `/crm`           | customers, loyalty, reviews                                   |
| notifications | `/notifications` | in-app feed, mark-as-read                                     |
| health        | `/health`        | liveness                                                      |

**Conventions:** money in integer cents · UTC timestamps · every query filters
`restaurantId` · Swagger + at least one test per new endpoint.

## Conventions for agents

See the repo-root [`AGENTS.md`](../../AGENTS.md) first; app-specific notes live in
[`AGENTS.md`](./AGENTS.md) (loaded via `CLAUDE.md`). Vendored skill bundles under
`.agents/` and `.claude/` are reference libraries — don't edit them as project docs.

## License

MIT.
