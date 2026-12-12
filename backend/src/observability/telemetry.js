import crypto from 'node:crypto';

class TelemetryRegistry {
  constructor() {
    this.reset();
  }

  reset() {
    this.totalRequests = 0;
    this.errorRequests = 0;
    this.latenciesMs = [];
    this.routeCounters = {};
    this.structuredLogs = [];
    this.aiEvaluations = [];
  }

  recordHttpRequest({ requestId, method, path, statusCode, durationMs, userId = 'ANONYMOUS' }) {
    this.totalRequests += 1;
    if (statusCode >= 400) {
      this.errorRequests += 1;
    }

    this.latenciesMs.push(durationMs);
    if (this.latenciesMs.length > 1000) {
      this.latenciesMs.shift();
    }

    const key = `${method} ${path}`;
    this.routeCounters[key] = (this.routeCounters[key] || 0) + 1;

    const logEntry = {
      timestamp: new Date().toISOString(),
      level: statusCode >= 500 ? 'ERROR' : statusCode >= 400 ? 'WARN' : 'INFO',
      requestId,
      method,
      path,
      statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      userId,
    };

    this.structuredLogs.push(logEntry);
    if (this.structuredLogs.length > 500) {
      this.structuredLogs.shift();
    }
  }

  recordAiEvaluation({ query, grounded, guardrailCode, latencyMs }) {
    this.aiEvaluations.push({
      timestamp: new Date().toISOString(),
      query,
      grounded,
      guardrailCode,
      latencyMs: Number(latencyMs.toFixed(2)),
    });
  }

  getPercentile(pct) {
    if (this.latenciesMs.length === 0) return 0;
    const sorted = [...this.latenciesMs].sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.floor((pct / 100) * sorted.length));
    return Number(sorted[idx].toFixed(2));
  }

  getSnapshot() {
    const groundedCount = this.aiEvaluations.filter((e) => e.grounded).length;
    const blockedCount = this.aiEvaluations.filter((e) => e.guardrailCode !== 'VERIFIED').length;

    return {
      http: {
        totalRequests: this.totalRequests,
        errorRequests: this.errorRequests,
        errorRatePct:
          this.totalRequests > 0
            ? Number(((this.errorRequests / this.totalRequests) * 100).toFixed(2))
            : 0,
        p50LatencyMs: this.getPercentile(50),
        p95LatencyMs: this.getPercentile(95),
        routeCounters: this.routeCounters,
      },
      aiQuality: {
        totalEvaluated: this.aiEvaluations.length,
        groundedResponses: groundedCount,
        guardrailTriggered: blockedCount,
        groundingRatePct:
          this.aiEvaluations.length > 0
            ? Number(((groundedCount / this.aiEvaluations.length) * 100).toFixed(2))
            : 100,
      },
    };
  }
}

export const telemetry = new TelemetryRegistry();

export function requestTelemetryMiddleware(req, res, next) {
  const requestId = req.header('x-request-id') || `req-${crypto.randomUUID().slice(0, 8)}`;
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  const start = performance.now();

  res.on('finish', () => {
    const durationMs = performance.now() - start;
    telemetry.recordHttpRequest({
      requestId,
      method: req.method,
      path: req.baseUrl + req.path,
      statusCode: res.statusCode,
      durationMs,
      userId: req.user?.id || 'ANONYMOUS',
    });
  });

  next();
}