# Assessment 10 — Observability, Audit Logging & Evaluation Metrics

## Telemetry & Monitoring Features (`backend/src/observability/telemetry.js`)
- **Correlation Tracing (`x-request-id`):** Every incoming request is tagged with a unique `x-request-id` header propagated across logs and responses.
- **Structured JSON Request Logs (`GET /api/v1/observability/logs`):** Captures timestamp, severity level (`INFO`/`WARN`/`ERROR`), HTTP method, route path, status code, duration (`ms`), and authenticated `userId`.
- **Latency & AI Evaluation Telemetry (`GET /api/v1/observability/metrics`):** Computes `p50` and `p95` HTTP latencies, error rates, per-route traffic counters, and AI quality metrics (grounding rate vs. guardrail triggers) restricted to `HR_OFFICER` and `ADMIN` roles.