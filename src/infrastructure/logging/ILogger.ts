/**
 * LogLevel - Níveis de severidade de log
 */
export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  FATAL = 'FATAL'
}

/**
 * LogContext - Contexto estruturado para logs
 */
export interface LogContext {
  [key: string]: unknown;
}

/**
 * LogEntry - Entrada de log estruturada
 */
export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  traceId?: string;
  spanId?: string;
  error?: {
    message: string;
    stack?: string;
    code?: string;
  };
}

/**
 * ILogger - Interface para sistema de logging estruturado
 * 
 * Responsabilidade: Fornecer logging consistente e estruturado em toda a aplicação
 */
export interface ILogger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, error?: Error | unknown, context?: LogContext): void;
  fatal(message: string, error?: Error | unknown, context?: LogContext): void;

  // Para integração com OpenTelemetry
  withTraceContext(traceId: string, spanId: string): ILogger;
}
