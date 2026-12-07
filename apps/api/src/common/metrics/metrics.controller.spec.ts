import { UnauthorizedException } from '@nestjs/common';
import { MetricsController } from './metrics.controller.js';

describe('MetricsController', () => {
  const originalToken = process.env.METRICS_TOKEN;

  afterEach(() => {
    if (originalToken === undefined) delete process.env.METRICS_TOKEN;
    else process.env.METRICS_TOKEN = originalToken;
  });

  it('returns the scrape payload when no token is configured', async () => {
    delete process.env.METRICS_TOKEN;
    const controller = new MetricsController({
      registry: { metrics: vi.fn().mockResolvedValue('metrics') },
    } as any);

    await expect(controller.scrape()).resolves.toBe('metrics');
  });

  it('requires a matching token when METRICS_TOKEN is set', async () => {
    process.env.METRICS_TOKEN = 'secret';
    const controller = new MetricsController({
      registry: { metrics: vi.fn().mockResolvedValue('metrics') },
    } as any);

    await expect(controller.scrape('wrong')).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.scrape()).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.scrape('secret')).resolves.toBe('metrics');
  });
});
