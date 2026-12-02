# ADR 0003 — Vercel Deploy Pipeline via GitHub Actions (classic PAT + CI secrets)

- Status: Accepted
- Date: 2026-12-02

## Context

The CD workflow (`.github/workflows/cd.yml`) deploys the React SPA in `apps/web` to Vercel on
every push to `master`. The first attempt failed at the `vercel pull` step with:

```
✗ option requires argument: --token
```

Root cause: an empty `VERCEL_TOKEN` repository secret meant the CLI had no auth material.

## Decision

- Store `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` as GitHub Actions repository
  secrets; a pre-deploy guard step fails fast with `::error::` naming any missing secret.
- Pass the token via the `VERCEL_TOKEN` **environment variable** only — the Vercel CLI reads an
  exported `VERCEL_TOKEN` natively, so no `--token` flag is required on `vercel pull/build/deploy`.
- Set the Vercel project **Root Directory** to `apps/web` (project-level setting applied via the
  Vercel API; `vercel pull` then propagates it into `.vercel/project.json` → the CLI builds from
  that directory).
- Authenticate with a **classic personal access token** (`vcp_…`) scoped to the team
  (`team_7kfR76BEUFRioYmxHYstEDUS`). The CLI's own OAuth login cannot mint tokens
  (`Only user authentication tokens can be used to create new tokens.`), `vercel tokens create`
  is rejected for this team (`Cannot create tokens for this app.`), and the CLI's OIDC helper is
  not wired into `vercel pull/build/deploy` (it serves only the local board server / npm publish).
  A classic PAT is the only viable auth path for headless CI.

## Consequences

- `cd.yml` deploy-web job: `vercel pull --yes --environment=production` →
  `vercel build --prod` → `vercel deploy --prebuilt --prod` all succeed with the secrets above set.
- **Live deployment verified:** production URL <https://resturant-management-two.vercel.app/>
  serves the built SPA (HTTP 200, assets OK) — CD run `46901320361` rerun: **success**.
- Build output correctly resolves to `apps/web` (`vite build`, output `dist`).
- CI (`ci.yml`) and CD (`cd.yml`) are both green on `master`; the API image builds in GHCR
  (`ghcr.io/<owner>/<repo>-api`).
- Post-deploy checklist (docs/DEPLOYMENT.md §5): set Vercel env `VITE_API_URL` (and demo vars) —
  the deployed SPA still defaults to `http://localhost:3000/api` until then.
- Token handling: never print or commit secret values; store only via
  `gh secret set VERCEL_TOKEN --body "<token>"`.
