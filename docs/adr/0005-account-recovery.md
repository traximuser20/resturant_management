# ADR 0005 — Account Recovery Without a Mail Provider (register + forgot email/password/Restaurant ID)

- Status: Accepted
- Date: 2026-12-04

## Context

The UI had a sign-in screen only, even though `plan.md` and the module list call for a register
page and password recovery. Two constraints shaped the design:

1. The API's `POST /auth/register` already existed (email, password, first/last name,
   `restaurantId`), but the frontend never called it.
2. There is **no email or SMS delivery** in this deployment (notifications are DB rows only —
   see AGENTS.md "Not built"), so the classic "email a reset link" flow has no channel to
   travel over.

A registered client also could not register at all: `RegisterDto.role` carried `@IsString()`
without `@IsOptional()`, so any payload omitting `role` failed validation with
`role must be a string` — and the UI (rightly) does not ask new users for a role.

## Decision

### Pages (apps/web)

- `pages/Register.tsx` at `/register` — First Name, Last Name, Restaurant ID, Email, Password
  (+ confirm). Submits to `POST /auth/register`, then auto-signs the user in with the tokens the
  endpoint already returns and routes to `/dashboard`.
- `pages/Forgot.tsx` at `/forgot` — three tabs:
  - **Restaurant ID** → `POST /auth/forgot/restaurant-id` `{ email }` → `{ restaurants: [{id, name}] }`.
    "Use" writes the id to `sessionStorage`, and `/login` reads it once as its initial value.
  - **Email** → `POST /auth/forgot/email` `{ restaurantId, firstName, lastName }` (case-insensitive
    match) → `{ emails: [...] }`.
  - **Password** → `POST /auth/forgot/password` `{ restaurantId, email }` returns a reset token,
    the user pastes it (it is prefilled) into `POST /auth/reset-password`
    `{ restaurantId, email, token, newPassword }`.
- Both pages link from `pages/Login.tsx`.

### Recovery endpoints (apps/api `auth` module)

Four new unauthenticated endpoints, Swagger-documented, all covered by
`src/modules/auth/auth.service.spec.ts`, and rate-limited by the existing global
`express-rate-limit` (100 req/min/IP).

### The reset token is shown in the UI instead of emailed

`POST /auth/forgot/password` returns `{ token, expiresInMinutes: 15, delivery: "display" }` and the
page renders it in an amber "no mail provider configured" panel. This is the honest equivalent of
an emailed link while the deployment has no channel for one. **When a provider is added, keep the
endpoint shape and replace the return with a `@nestjs/mail` send** — the token must stop being
returned in the response body.

### Single-use tokens without a schema change

The token is a 15-minute JWT (`JWT_RESET_SECRET`, falling back to `JWT_SECRET`) whose payload
carries `ph = passwordHash.slice(0, 29)` — the bcrypt cost prefix plus the 22-character salt. On
reset the service compares `ph` against the current hash: bcrypt salts are regenerated on every
hash, so the moment the password changes the token no longer verifies. That gives one-time
semantics for free instead of a `PasswordResetToken` table (Postgres migrations were deliberately
avoided for this feature; there is no schema change at all).

A successful reset also revokes every live `RefreshToken` for that user and writes a
`PASSWORD_RESET` audit row.

### Enumeration trade-offs

- `forgot/restaurant-id` and `forgot/email` return an empty list rather than an error, so they
  reveal nothing about a miss and the UI can show a friendly "no match" message.
- `forgot/password` **must** 404 on an unknown account — there is no token to sign otherwise. The
  endpoint leaks account existence for a given `restaurantId`+`email`, which the global rate limit
  bounds.
- Every successful lookup writes an `AuditLog` row (`FORGOT_RESTAURANT_ID`, `FORGOT_EMAIL`,
  `PASSWORD_RESET_REQUESTED`, `PASSWORD_RESET`).

## Consequences

- `POST /auth/register` now works without a `role` field (`@IsOptional()`), so the default
  `WAITER` role applies as the service already intended.
- Verified end-to-end against the local Postgres: register → duplicate 409 → lookup tabs →
  issue token → reset → old password 401 / new password 200 → token reuse 400 → tampered token
  400.
- Production hardening still owed when email lands: remove `delivery: "display"` from the response,
  and add a rate limit scoped specifically to `/auth/forgot/*`.
