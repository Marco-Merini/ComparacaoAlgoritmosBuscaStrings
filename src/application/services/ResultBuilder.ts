import type { SearchResult } from '../../domain/models/SearchResult';
import type { SearchMetrics } from '../../domain/models/SearchMetrics';

/**
 * ResultBuilder - Construtor de resultados de busca com observabilidade
 *
 * Responsabilidade: Criar resultados estruturados com todas as informações necessárias
 */
export class ResultBuilder {
  static createSuccess(
    algorithmName: string,
    algorithmVersion: string,
    occurrences: number[],
    metrics: SearchMetrics,
    theoreticalComplexity: string,
    traceId: string
  ): SearchResult {
    const durationMs = metrics.executionTimeMs;

    return {
      algorithmName,
      algorithmVersion,
      executionId: this.generateUUID(),
      traceId,
      occurrences,
      totalOccurrences: occurrences.length,
      success: true,
      metrics,
      timestamp: new Date(),
      duration: {
        totalMs: durationMs,
        formattedDuration: this.formatDuration(durationMs)
      },
      theoreticalComplexity
    };
  }

  static createError(
    algorithmName: string,
    algorithmVersion: string,
    error: Error,
    theoreticalComplexity: string,
    traceId: string
  ): SearchResult {
    const emptyMetrics: SearchMetrics = {
      executionTimeMs: 0,
      executionTimeNs: 0,
      comparisons: 0,
      iterations: 0,
      textLength: 0,
      patternLength: 0,
      occurrencesFound: 0,
      success: false,
      startTimestamp: Date.now(),
      endTimestamp: Date.now()
    };

    return {
      algorithmName,
      algorithmVersion,
      executionId: this.generateUUID(),
      traceId,
      occurrences: [],
      totalOccurrences: 0,
      success: false,
      error: {
        message: error.message,
        code: (error as any).code || 'UNKNOWN',
        stack: error.stack
      },
      metrics: emptyMetrics,
      timestamp: new Date(),
      duration: {
        totalMs: 0,
        formattedDuration: '0ms'
      },
      theoreticalComplexity
    };
  }

  private static formatDuration(ms: number): string {
    if (ms < 1) return '<1ms';
    if (ms < 1000) return `${Math.round(ms)}ms`;
    const seconds = (ms / 1000).toFixed(2);
    return `${seconds}s`;
  }

  private static generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
