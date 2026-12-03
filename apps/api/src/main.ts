import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { RequestHandler } from 'express';
import helmet from 'helmet';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';

// helmet ships dual CJS/ESM type declarations. Depending on how the dependency
// tree resolves them, the default import can be typed as the module namespace
// instead of the callable factory, so narrow it explicitly.
const helmetMiddleware = helmet as unknown as (options?: Record<string, unknown>) => RequestHandler;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmetMiddleware());
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'], credentials: true });

  const config = new DocumentBuilder()
    .setTitle('Restaurant Management API')
    .setDescription('Restaurant Management System REST API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT || 3000);
}
void bootstrap();
