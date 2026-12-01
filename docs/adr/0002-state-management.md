# ADR-0002 — Redux Toolkit over Zustand for UI state

- Status: Accepted
- Date: 2026-12-01

## Context

ADR-0001 listed Zustand as the frontend state library. During implementation the app grew
slices that need predictable, devtools-inspectable transitions (auth session, theme, locale)
plus a hard boundary against server state. Two directories exist in `apps/web/src/`:

- `store/` — **Redux Toolkit** (`auth`, `theme`, `lang` slices). This is what every screen
  imports; it is wired through `<Provider store={...}>` in `main.tsx`.
- `stores/` — **Zustand** leftovers from the original scaffold. Nothing imports it at runtime;
  it is dead code kept only until it is deleted.

Server state is owned by TanStack Query in both cases; neither store caches API responses.

## Decision

- Use **Redux Toolkit** for UI/session state (`src/store/`).
- Delete the dead `src/stores/` Zustand directory in a follow-up cleanup and drop
  `zustand` from `apps/web/package.json` (skills.md keeps a Zustand row only for that cleanup).
- Do not mix a second client-state library.

## Consequences

- `skills.md` and `AGENTS.md` reference Redux, not Zustand, as the live pattern.
- New UI state goes into an existing slice or a new slice under `src/store/`, never a new library.
- Removing `zustand` shrinks the already-heavy web bundle slightly; the 901 kB single chunk
  still needs route-level code splitting regardless.
