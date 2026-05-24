/**
 * SearchMetrics - Captura todas as métricas relacionadas à execução de um algoritmo de busca
 * 
 * Responsabilidade: Armazenar dados quantitativos sobre a execução
 */
export interface SearchMetrics {
  // Timing
  executionTimeMs: number;
  executionTimeNs: number;

  // Comparisons and iterations
  comparisons: number;
  iterations: number;
  shifts?: number; // Para Boyer-Moore

  // Dataset info
  textLength: number;
  patternLength: number;

  // Results
  occurrencesFound: number;
  success: boolean;

  // Timestamps
  startTimestamp: number;
  endTimestamp: number;

  // Algorithm-specific data
  preprocessingTimeMs?: number;
  preprocessingComparisons?: number;
}
