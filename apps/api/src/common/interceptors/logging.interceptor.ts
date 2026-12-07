import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const started = Date.now();
    const { method, originalUrl, ip } = req;
    return next.handle().pipe(
      tap({
        next: () => {
          const res = context.switchToHttp().getResponse();
          this.logger.log(
            `${method} ${originalUrl} ${res.statusCode} +${Date.now() - started}ms ${ip}`,
          );
        },
        error: () => {
          this.logger.error(
            `${method} ${originalUrl} FAILED +${Date.now() - started}ms ${ip}`,
          );
        },
      }),
    );
  }
}
