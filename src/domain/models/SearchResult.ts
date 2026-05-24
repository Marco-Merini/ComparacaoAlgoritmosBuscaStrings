import type { SearchMetrics } from './SearchMetrics';

/**
 * SearchResult - Resultado completo da execução de uma busca
 * 
 * Responsabilidade: Encapsular o resultado de uma busca com toda a contextualização
 */
export interface SearchResult {
  // Identification
  algorithmName: string;
  algorithmVersion: string;
  executionId: string; // UUID da execução
  traceId: string; // Para correlacionar com OpenTelemetry

  // Results
  occurrences: number[];
  totalOccurrences: number;

  // Status
  success: boolean;
  error?: {
    message: string;
    code: string;
    stack?: string;
  };

  // Metrics
  metrics: SearchMetrics;

  // Timing
  timestamp: Date;
  duration: {
    totalMs: number;
    formattedDuration: string;
  };

  // Complexity analysis
  theoreticalComplexity: string;
  observedComplexity?: string;

  // Additional metadata
  metadata?: {
    [key: string]: unknown;
  };
}
