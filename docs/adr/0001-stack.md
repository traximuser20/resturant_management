# ADR 0001 — Stack & Defaults

- Status: Accepted
- Date: 2026-12-01

## Context

Need a production-ready restaurant management system.

## Decision

- Backend: NestJS + Prisma + PostgreSQL 16 + JWT + RBAC.
- Frontend: React 18 + Vite + TailwindCSS + React Router + TanStack Query + Zustand.
- Money in integer cents. Timestamps UTC. Multi-tenant by restaurantId.
- Default language ES (i18n), dark/light theme.

## Consequences

- All list endpoints paginated; all mutations validated via DTOs.
- _Deviation (2026-12-01):_ state management is Redux Toolkit, not Zustand — see ADR-0002.
- _Deviation:_ tooling is oxlint + Vitest, not ESLint + Jest (spec assumed the latter).
- _Deviation:_ frontend is React 19 + Vite 8 (spec-era choice was React 18).
