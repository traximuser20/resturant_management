<div align="center">

# 🎨 apps/web — Restaurant Frontend

**React 19 · TypeScript · Vite · TailwindCSS · Redux Toolkit · TanStack Query · Socket.IO**

<sub>Part of the [Restaurant Management System](../../README.md) monorepo.</sub>

</div>

---

## What this is

The operator-facing SPA: floor, kitchen, back office. 12 screens, JWT-protected routes,
live order updates over Socket.IO, dark/light theme and EN/ES i18n.

## Quick start

```bash
# from the repo root (recommended — shares the workspace install)
npm install
npm run dev:web        # → http://localhost:5173

# or from apps/web
npm install && npm run dev
```

The API must be running at `http://localhost:3000/api` (see [`../api`](../api/README.md));
`src/lib/api.ts` calls it directly (`VITE_API_URL` overrides, CORS allows the dev origin) —
there is no Vite proxy.

**Live deployment:** 🌐 <https://resturant-management-two.vercel.app/> (Vercel production, CD-managed).

## Scripts

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Vite dev server with HMR (:5173)     |
| `npm run build`   | Type-check + production build        |
| `npm run preview` | Serve the production build           |
| `npm run lint`    | oxlint (currently clean, 3 warnings) |

## Structure

```
src/
├── components/      # ErrorBoundary, Layout, Skeleton, TopBar
├── pages/           # 12 screens: Login, Dashboard, Menu, Orders, KDS, Tables,
│                     #   Reservations, Inventory, Billing, Staff, Crm, Reports
├── store/           # Redux Toolkit — auth / theme / lang slices  ← LIVE state layer
├── stores/          # old Zustand scaffold — DEAD CODE (see ADR-0002)
├── lib/             # api.ts (axios + JWT), socket.ts, i18n.tsx, toast.tsx
└── main.tsx         # Provider + QueryClient + Router wiring
```

**State rules**

- **Server state** → TanStack Query (cache invalidation on `order:*` socket events).
- **UI/session state** → Redux Toolkit in `src/store/` (never a second client library).
- A `401` triggers a clean logout: localStorage cleared → redirect to `/login`.
  (Refresh-token calling is not wired client-side yet — API-side rotation exists.)

## Design system

- Tailwind utility classes; dark/light theme toggled from the TopBar, persisted in `localStorage`.
- Hand-rolled i18n in `lib/i18n.tsx` (EN + ES).
- Toasts in `lib/toast.tsx` (no `alert()`), skeleton loaders, `ErrorBoundary` per route.

## Known gaps

- ⚠️ Bundle is a single **901 kB chunk** (265 kB gzip) — add route-level `React.lazy` splitting.
- ⚠️ No role-based UI gating yet (roles are enforced server-side only).
- 🚧 No Playwright E2E; root `npm run test:e2e` references a script that doesn't exist here.

## Conventions for agents

Repo-root [`AGENTS.md`](../../AGENTS.md) is the source of truth for commands and status.
Delete-only change? Check [ADR-0002](../../docs/adr/0002-state-management.md) before touching
`stores/` or `store/`.

## Template credit

Bootstrapped from the official Vite React-TS template (oxlint config), then built out.
