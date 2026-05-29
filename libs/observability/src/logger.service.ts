import { Injectable, LoggerService } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface LogContext {
  correlationId?: string;
  batchId?: string;
  itemId?: string;
  eventId?: string;
  [key: string]: unknown;
}

@Injectable()
export class BillingLogger implements LoggerService {
  private readonly appName: string;

  constructor(private readonly config?: ConfigService) {
    this.appName = config?.get<string>('app.name') ?? 'billing-hub';
  }

  private write(level: string, message: string, context?: LogContext): void {
    const entry = { level, appName: this.appName, message, ...context, ts: new Date().toISOString() };
    process.stdout.write(JSON.stringify(entry) + '\n');
  }

  log(message: string, context?: string | LogContext): void {
    const ctx = typeof context === 'string' ? undefined : context;
    this.write('info', message, ctx);
  }

  error(message: string, trace?: string, context?: string | LogContext): void {
    const ctx = typeof context === 'string' ? undefined : context;
    this.write('error', message, { ...ctx, trace });
  }

  warn(message: string, context?: string | LogContext): void {
    const ctx = typeof context === 'string' ? undefined : context;
    this.write('warn', message, ctx);
  }

  debug(message: string, context?: string | LogContext): void {
    const ctx = typeof context === 'string' ? undefined : context;
    this.write('debug', message, ctx);
  }

  verbose(message: string, context?: string | LogContext): void {
    const ctx = typeof context === 'string' ? undefined : context;
    this.write('verbose', message, ctx);
  }
}
