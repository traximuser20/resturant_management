# Skills.md — Restaurant Management System

Curated skills (from the Claude Code skill catalog) to invoke for this project.
Invoke a skill via the `skill` tool when the task matches its description.

## Core Engineering

| Task                                                                     | Skill                                                             |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| NestJS patterns, modules, DI, pipes, guards                              | `nestjs-patterns`, `nestjs-expert`                                |
| NestJS security (auth, validation, headers)                              | `nestjs-security`, `security-review`, `cc-skill-security-review`  |
| NestJS TDD (**Vitest** — this repo's runner; `vi.fn()`, not `jest.fn()`) | `tdd-workflow`, `test-driven-development`                         |
| NestJS verification before PR                                            | `verification-loop`, `verification-before-completion`             |
| React + TS patterns                                                      | `react-patterns`, `react-dev`, `react-best-practices`             |
| React performance                                                        | `react-performance`, `react-component-performance`                |
| React testing                                                            | `react-testing`, `testing-patterns`                               |
| Tailwind (plain components — no shadcn installed)                        | `tailwind-patterns`, `tailwind-design-system`, `ui-design-system` |
| Frontend accessibility                                                   | `frontend-a11y`, `accessibility`, `accessibility-auditor`         |
| State: **Redux Toolkit** (live, `src/store/`)                            | `react-state-management`                                          |
| State: Zustand (`src/stores/` — dead code, pending removal, ADR-0002)    | `zustand-store-ts`                                                |
| TanStack Query (server state)                                            | `tanstack-query-expert`                                           |
| Forms (RHF + Zod)                                                        | `zod-validation-expert`, `form-cro`                               |
| TypeScript strict patterns                                               | `typescript-patterns`, `typescript-pro`, `typescript-expert`      |
| Node.js backend patterns                                                 | `nodejs-backend-patterns`, `nodejs-best-practices`                |
| Monorepo orchestration                                                   | `monorepo-architect`                                              |
| API design                                                               | `api-design`, `api-design-principles`, `api-patterns`             |
| Error handling                                                           | `error-handling`                                                  |
| i18n                                                                     | `i18n-localization`, `i18n-sync`                                  |

## Data & Persistence

| Task                                | Skill                                                                                                                   |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Prisma schema/migrations/queries    | `prisma-patterns`, `prisma-expert`                                                                                      |
| PostgreSQL schema & perf            | `postgres-patterns`, `postgres-best-practices`, `postgresql`, `postgresql-optimization`, `neon-postgres-best-practices` |
| Database migrations (zero-downtime) | `database-migrations`, `database-migration`                                                                             |
| Redis caching/locks/queues          | `redis-patterns`                                                                                                        |
| Multi-tenant SaaS isolation         | `saas-multi-tenant`                                                                                                     |
| Row-level security                  | `readonly-sql-guard` (review), `postgres-patterns` (RLS)                                                                |

## Real-time & Async

| Task                     | Skill                                             |
| ------------------------ | ------------------------------------------------- |
| WebSocket / Socket.IO    | `nestjs-patterns` (gateway), `backend-patterns`   |
| BullMQ jobs              | `bullmq-specialist`                               |
| Queues / async execution | `workflow-automation`, `inngest` (reference only) |

## Payments & Integrations

| Task                               | Skill                                    |
| ---------------------------------- | ---------------------------------------- |
| Stripe integration                 | `stripe-integration`                     |
| File/image upload (S3)             | `file-uploads`                           |
| Email/SMS notifications            | `email-systems`, `twilio-communications` |
| PDF generation (receipts/invoices) | `pdf-processing`, `pdf-processing-pro`   |

## Infra & DevOps

| Task                          | Skill                                                                       |
| ----------------------------- | --------------------------------------------------------------------------- |
| Docker multi-stage            | `docker-patterns`, `docker-expert`                                          |
| Docker Compose                | `docker-patterns`                                                           |
| CI/CD GitHub Actions          | `github-actions-creator`, `github-actions-templates`, `deployment-patterns` |
| Nginx reverse proxy           | `server-management`                                                         |
| Health checks / observability | `observability-engineer`, `prometheus-configuration`, `grafana-dashboards`  |
| Logging (pino)                | `observability-engineer`                                                    |

## Quality, Testing, Review

| Task                                                       | Skill                                                     |
| ---------------------------------------------------------- | --------------------------------------------------------- |
| TDD workflow                                               | `tdd-workflow`, `test-driven-development`                 |
| Bug fixing (root cause)                                    | `systematic-debugging`, `fix-it-for-real`, `five-whys`    |
| Code review                                                | `code-review`, `code-reviewer`, `code-review-excellence`  |
| Find bugs in diff                                          | `find-bugs`                                               |
| Security audit                                             | `security-audit`, `security-review`, `sast-configuration` |
| Accessibility audit                                        | `accessibility-auditor`                                   |
| E2E (Playwright — **not yet installed**; add before using) | `playwright`, `e2e-testing`, `e2e-testing-patterns`       |
| Performance profiling                                      | `performance-profiling`, `performance-optimizer`          |
| Verification before completion                             | `verification-before-completion`, `verification-loop`     |

## Planning & Docs

| Task                 | Skill                                                      |
| -------------------- | ---------------------------------------------------------- |
| Brainstorming design | `brainstorming`, `feature-design-assistant`                |
| Writing plans        | `writing-plans`, `concise-planning`, `create-plan`         |
| Executing plans      | `executing-plans`, `execute-plan`, `task-execution-engine` |
| PRD authoring        | `ai-driven-prd`, `product-capability`                      |
| ADRs                 | `architecture-decision-records`                            |
| README               | `crafting-effective-readmes`                               |

## Agent Orchestration

| Task                       | Skill                                                        |
| -------------------------- | ------------------------------------------------------------ |
| Subagent dispatch          | `dispatching-parallel-agents`, `subagent-driven-development` |
| Parallel execution         | `parallel-execution-optimizer`, `parallel-agents`            |
| Orchestrated feature build | `orch-add-feature`, `orch-build-mvp`                         |

## How to Use

- Before each phase, check `plan.md` **and the "Current Status" section of `AGENTS.md`** (plan `[x]` marks overstate reality) and pick the relevant skills from the tables above.
- Prefer invoking skills over ad-hoc reasoning for specialized domains (Prisma, Stripe, Playwright, etc.).
- When multiple skills overlap, pick the most specific one (e.g. `prisma-patterns` over `database-design`).
- Document any skill-driven decision in `docs/adr/`.
