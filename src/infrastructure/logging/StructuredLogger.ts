import type { ILogger, LogLevel, LogContext, LogEntry } from './ILogger';
import { LogLevel as LogLevelEnum } from './ILogger';

/**
 * StructuredLogger - Implementação de logger estruturado
 * 
 * Responsabilidade: Fornecer logging estruturado com suporte a contexto e traces
 * 
 * Características:
 * - Logs estruturados em JSON (facilita parsing)
 * - Suporte a contexto (trace ID, span ID, variáveis personalizadas)\n * - Armazenamento em memória para visualização no dashboard
 * - Sincronização com OpenTelemetry
 */
export class StructuredLogger implements ILogger {\n  private static readonly MAX_LOGS = 10000;\n  private static logs: LogEntry[] = [];
  private currentTraceId?: string;
  private currentSpanId?: string;
  private minLevel: LogLevel = LogLevelEnum.DEBUG;

  constructor(\n    private namespace: string,
    minLevel?: LogLevel
  ) {\n    if (minLevel) {\n      this.minLevel = minLevel;
    }
  }

  static getLogs(): LogEntry[] {\n    return [...StructuredLogger.logs];
  }

  static clearLogs(): void {\n    StructuredLogger.logs = [];
  }

  withTraceContext(traceId: string, spanId: string): ILogger {\n    const logger = new StructuredLogger(this.namespace, this.minLevel);
    logger.currentTraceId = traceId;
    logger.currentSpanId = spanId;
    return logger;
  }

  debug(message: string, context?: LogContext): void {\n    this.log(LogLevelEnum.DEBUG, message, undefined, context);
  }

  info(message: string, context?: LogContext): void {\n    this.log(LogLevelEnum.INFO, message, undefined, context);
  }

  warn(message: string, context?: LogContext): void {\n    this.log(LogLevelEnum.WARN, message, undefined, context);
  }

  error(message: string, error?: Error | unknown, context?: LogContext): void {\n    this.log(LogLevelEnum.ERROR, message, error, context);
  }

  fatal(message: string, error?: Error | unknown, context?: LogContext): void {\n    this.log(LogLevelEnum.FATAL, message, error, context);
  }

  private log(\n    level: LogLevel,
    message: string,
    error?: Error | unknown,
    context?: LogContext
  ): void {\n    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message: `[${this.namespace}] ${message}`,
      context: {\n        ...context,
        namespace: this.namespace\n      },
      traceId: this.currentTraceId,
      spanId: this.currentSpanId\n    };

    if (error instanceof Error) {\n      entry.error = {
        message: error.message,
        stack: error.stack,
        code: (error as any).code\n      };
    } else if (error) {\n      entry.error = {
        message: String(error)\n      };
    }

    // Armazenar em memória
    StructuredLogger.logs.push(entry);
    if (StructuredLogger.logs.length > StructuredLogger.MAX_LOGS) {\n      StructuredLogger.logs = StructuredLogger.logs.slice(-StructuredLogger.MAX_LOGS);
    }

    // Log no console (apenas para desenvolvimento)
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {\n      console.log(JSON.stringify(entry, null, 2));
    }
  }
}
