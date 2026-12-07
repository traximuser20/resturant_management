# ADR 0004 — API on Vercel Functions (ESM) with Neon Postgres

- Status: Accepted
- Date: 2026-12-03

## Context

The production SPA at <https://resturant-management-two.vercel.app/> shipped with
`VITE_API_URL=http://localhost:3000/api`, so login called the visitor's own machine and no API
existed anywhere. The API image was pushed to GHCR by CD but never run.

Three hosts were considered: an existing container host, a local API behind a tunnel, and
Vercel + Neon. The Vercel + Neon path was chosen because everything else already lives on
Vercel and the Neon Marketplace integration injects `DATABASE_URL` with no extra credential
handling.

Two problems surfaced while deploying `apps/api` as a Vercel Function:

1. **Framework misdetection.** `apps/api` lists `vite` (for Vitest) in `devDependencies`, so
   Vercel auto-detected a Vite site and served `NOT_FOUND` for every route. The project's
   framework must be pinned to `nestjs`.
2. **ESM-only NestJS.** `@nestjs/core@12` ships `"type": "module"`. The API compiled to
   CommonJS (`module: commonjs`), and Vercel's Node runtime loads the function entry with
   `require()`, producing:

   ```
   Error [ERR_REQUIRE_ESM]: require() of ES Module
   /var/task/node_modules/.pnpm/@nestjs+core@12.6.3/.../index.js from
   /var/task/apps/api/src/main.js not supported.
   ```

## Decision

- `apps/api` is an **ES module package**: `"type": "module"`, `module`/`moduleResolution:
nodenext`, and explicit `.js` extensions on every relative import (required by Node's ESM
  resolver anyway).
- `prisma db seed` uses `node prisma/seed.ts` instead of `ts-node`, relying on Node's built-in
  TypeScript support (Node 22.18+). `ts-node` cannot load ESM entrypoints without a loader.
- `Dockerfile.api` copies `apps/api/package.json` into the production stage so the compiled
  `dist` keeps being loaded as ESM, and builds on `node:22-alpine` to match CI.
- Prisma's client generator declares `binaryTargets = ["native", "rhel-openssl-3.0.x"]` so the
  query engine matches both the Vercel runtime and local/container builds.
- The API is its own Vercel project (`resturant-management-api`, root `apps/api`, framework
  `nestjs`), linked to GitHub; the web project stays root `apps/web`.
- npm workspaces are the only package manager (`package-lock.json`). The leftover
  `pnpm-lock.yaml` / `pnpm-workspace.yaml` were removed: with both lockfiles present Vercel
  installed the API with pnpm, whose dependency layout resolved `helmet` to different type
  declarations than the npm tree CI and Docker use, and the build failed with
  `TS2349: This expression is not callable` on `helmet()`.
- Two CommonJS Nest packages were dropped because they `require()` `@nestjs/common`, which is
  ESM and cannot be `require()`d by Vercel's loader:
  `@nestjs/throttler` (replaced by `express-rate-limit` middleware in `main.ts`; the old
  `ThrottlerModule.forRoot()` was never bound to a guard, so it enforced nothing) and
  `nestjs-pino` (replaced by `pino-http` middleware, which is where the structured request
  logs now come from).
- Socket.IO needed an explicit static import in `main.ts` (`import '@nestjs/websockets/socket-module'`
  - `new IoAdapter(app)`): the `@vercel/nestjs` builder pins `@vercel/nft@1.10.0`, which cannot
    resolve package `exports` entries of the shape `"./*.js"`. Nest loads the socket module and the
    platform adapter through dynamic `import()`/`optionalRequire`, so nft never saw them, the
    function shipped without `@nestjs/platform-socket.io` or `websockets/socket-module.js`, the
    failure was swallowed silently, and `/socket.io/` returned 404 in production while working
    locally. Note the extension-less specifier — `socket-module.js` (with `.js`) is dropped by
    nft 1.10.0, `socket-module` is traced. Keep this in mind when any package uses a `./*.js`
    exports pattern.

## Consequences

- The whole API is ESM. New relative imports must include the `.js` extension or Node fails at
  runtime (TypeScript does not rewrite specifiers).
- Scripts that execute TypeScript directly need Node 22.18+; `ts-node` is no longer used for the
  seed.
- Realtime (Socket.IO) runs on a serverless function with no sticky sessions. Orders/KDS keep
  working but their views have no polling fallback, so long realtime sessions are best served by
  the container image (§5 of the deployment guide).
- Two Vercel projects now deploy from the same repository: the API from Git, the web app from
  GitHub Actions (`vercel deploy --prebuilt`). The web project's Git link is intentionally
  disconnected so a push cannot publish a stale local `.vercel/output` build.
