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
EOF