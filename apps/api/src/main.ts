import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { RequestHandler } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
// Vercel's file tracer does not follow @nestjs/core's dynamic import() of these
// two modules (it loads them via optionalRequire/loadAdapter). Without a static
// import they are dropped from the function bundle, optionalRequire swallows the
// failure, no gateway registers, engine.io never attaches, and /socket.io/
// answers 404 in production while working locally.
import { IoAdapter } from '@nestjs/platform-socket.io';
import '@nestjs/websockets/socket-module.js';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';

// helmet ships dual CJS/ESM type declarations. Depending on how the dependency
// tree resolves them, the default import can be typed as the module namespace
// instead of the callable factory, so narrow it explicitly.
const helmetMiddleware = helmet as unknown as (options?: Record<string, unknown>) => RequestHandler;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Install the Socket.IO adapter explicitly: it forces the platform package
  // into the module graph and skips @nestjs/core's dynamic loadAdapter().
  app.useWebSocketAdapter(new IoAdapter(app));
  // Vercel terminates TLS in front of the function, so the client IP arrives in
  // the first X-Forwarded-For hop.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.use(pinoHttp());
  app.use(helmetMiddleware());
  app.use(rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }));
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
