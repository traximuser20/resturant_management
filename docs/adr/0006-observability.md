# ADR 0006 — Observability: Prometheus metrics and audit trail

- Status: Accepted
- Date: 2026-12-07

## Context

The non-functional requirements call for health checks, Prometheus metrics and audit logs, but
only `/health` and login-time audit rows existed. Operators needed (a) a scrape endpoint for
latency/throughput and (b) a queryable trail for sensitive actions, without adding a separate
observability stack or an APM vendor.

## Decision

- **Metrics** use `prom-client` with a dedicated `Registry`:
  - default Node process metrics,
  - `http_requests_total{method,route,status}` counter,
  - `http_request_duration_seconds{method,route,status}` histogram.
  The metrics are recorded by a global `APP_INTERCEPTOR` (`MetricsInterceptor`), so every
  controller is instrumented without per-route code. `/metrics` is excluded from Swagger and
  can be protected by setting `METRICS_TOKEN` (callers send `x-metrics-token`); with no token
  configured it stays open for local scraping.
- **Audit** writes go through `AuditService.log()`, which is best-effort: a failed audit write is
  swallowed so it can never break the business operation it records. Writes are added for
  `LOGIN`, `PASSWORD_CHANGED` (existing), plus `PAYMENT_REFUND`, `ROLE_CHANGE` and
  `USER_DELETED`. `GET /audit-logs` exposes a tenant-scoped, action-filtered, paginated trail
  (ADMIN only, page size capped at 200).

## Consequences

- No external dependency: metrics are pull-based and the audit trail lives in Postgres next to
  the data it describes.
- `MetricsService` is a singleton registry; tests assert label output directly.
- Route labels fall back to `req.path` when Express has not populated `req.route`, which keeps
  metrics valid but slightly higher-cardinality for unmatched paths.
- Audit coverage is explicit, not automatic. New sensitive endpoints must call
  `AuditService.log()`; the list above is the current baseline.
