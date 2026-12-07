import { MetricsService } from './metrics.service.js';

describe('MetricsService', () => {
  it('exposes default process metrics and http metrics', async () => {
    const metrics = new MetricsService();

    metrics.httpTotal.inc({ method: 'GET', route: '/api/health', status: '200' });
    metrics.httpDuration.observe({ method: 'GET', route: '/api/health', status: '200' }, 0.05);

    const text = await metrics.registry.metrics();

    expect(text).toContain('# HELP http_requests_total');
    expect(text).toContain('http_requests_total{method="GET",route="/api/health",status="200"} 1');
    expect(text).toContain('# HELP http_request_duration_seconds');
    expect(text).toContain('process_cpu_user_seconds_total');
  });
});
