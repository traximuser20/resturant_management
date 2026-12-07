import { Controller, Get, Header, Headers, UnauthorizedException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { MetricsService } from './metrics.service.js';

@ApiExcludeController()
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  async scrape(@Headers('x-metrics-token') token?: string) {
    const expected = process.env.METRICS_TOKEN;
    if (expected && token !== expected) {
      throw new UnauthorizedException();
    }
    return this.metrics.registry.metrics();
  }
}
