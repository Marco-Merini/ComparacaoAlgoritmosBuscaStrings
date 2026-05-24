import type { ISearchStrategy } from '../../domain/interfaces/ISearchStrategy';
import type { SearchResult } from '../../domain/models/SearchResult';
import type { SearchStep } from '../../domain/models/SearchStep';
import type { SearchMetrics } from '../../domain/models/SearchMetrics';
import { ResultBuilder } from '../services/ResultBuilder';
import { TelemetryClient } from '../../infrastructure/observability/TelemetryClient';
import { MetricsCollector } from '../../infrastructure/metrics/MetricsCollector';
import { StructuredLogger } from '../../infrastructure/logging/StructuredLogger';

/**
 * KMPSearchAlgorithm - Algoritmo Knuth-Morris-Pratt com observabilidade
 *
 * Características:
 * - Pré-processamento do padrão (LPS array)
 * - Complexidade linear: O(n + m)
 * - Evita comparações desnecessárias
 *
 * Observabilidade completa integrada
 */
export class KMPSearchAlgorithm implements ISearchStrategy {
  readonly name = 'KMP Search (Knuth-Morris-Pratt)';
  readonly version = '2.0.0';
  readonly theoreticalComplexity = 'O(n + m)';
  readonly worstCaseComplexity = 'O(n + m)';
  readonly averageCaseComplexity = 'O(n + m)';
  readonly bestCaseComplexity = 'O(n)';
  readonly spaceComplexity = 'O(m)';

  private telemetry = TelemetryClient.getInstance();
  private metrics = MetricsCollector.getInstance();
  private logger = new StructuredLogger('KMPSearch');

  private computeLPSArray(pattern: string): number[] {
    const m = pattern.length;
    const lps = new Array(m).fill(0);
    let len = 0;
    let i = 1;

    while (i < m) {
      if (pattern[i] === pattern[len]) {
        len++;
        lps[i] = len;
        i++;
      } else {
        if (len !== 0) {
          len = lps[len - 1];
        } else {
          lps[i] = 0;
          i++;
        }
      }
    }
    return lps;
  }

  execute(text: string, pattern: string): SearchResult {
    const traceId = this.telemetry.getCurrentTraceId();
    const logger = this.logger.withTraceContext(traceId, '');

    return this.telemetry.startSyncSpan(
      'kmp-search.execute',
      {
        'algorithm.name': this.name,
        'dataset.size': text.length,
        'pattern.length': pattern.length
      },
      (span) => {
        try {
          logger.info('Iniciando busca KMP', {
            textLength: text.length,
            patternLength: pattern.length
          });

          const startTime = performance.now();
          const startNs = performance.timeOrigin + startTime;

          const n = text.length;
          const m = pattern.length;

          if (m === 0) {
            const metrics: SearchMetrics = {
              executionTimeMs: 0,
              executionTimeNs: 0,
              comparisons: 0,
              iterations: 0,
              textLength: n,
              patternLength: m,
              occurrencesFound: 0,
              success: true,
              startTimestamp: startNs,
              endTimestamp: startNs,
              preprocessingTimeMs: 0,
              preprocessingComparisons: 0
            };

            return ResultBuilder.createSuccess(
              this.name,
              this.version,
              [],
              metrics,
              this.theoreticalComplexity,
              traceId
            );
          }

          // Pré-processamento
          const lps = this.computeLPSArray(pattern);
          const preprocessingTime = performance.now() - startTime;

          logger.debug('Pré-processamento concluído', {
            lpsArray: lps,
            preprocessingTimeMs: preprocessingTime
          });

          // Busca
          const occurrences: number[] = [];
          let comparisons = 0;
          let iterations = 0;
          let i = 0;
          let j = 0;

          while (i < n) {
            iterations++;
            comparisons++;

            if (pattern[j] === text[i]) {
              j++;
              i++;
            }

            if (j === m) {
              occurrences.push(i - j);
              span.addEvent('pattern-found', { index: i - j });
              j = lps[j - 1];
            } else if (i < n && pattern[j] !== text[i]) {
              comparisons++;
              if (j !== 0) {
                j = lps[j - 1];
              } else {
                i++;
              }
            }
          }

          const endTime = performance.now();
          const endNs = performance.timeOrigin + endTime;
          const executionTimeMs = endTime - startTime;

          const metrics: SearchMetrics = {
            executionTimeMs,
            executionTimeNs: endNs - startNs,
            comparisons,
            iterations,
            textLength: n,
            patternLength: m,
            occurrencesFound: occurrences.length,
            success: true,
            startTimestamp: startNs,
            endTimestamp: endNs,
            preprocessingTimeMs: preprocessingTime,
            preprocessingComparisons: m
          };

          const result = ResultBuilder.createSuccess(
            this.name,
            this.version,
            occurrences,
            metrics,
            this.theoreticalComplexity,
            traceId
          );

          // Registrar métricas
          this.metrics.recordExecution(
            this.name,
            executionTimeMs,
            comparisons,
            occurrences.length,
            n,
            true
          );

          this.telemetry.recordExecution(
            this.name,
            executionTimeMs,
            comparisons,
            occurrences.length,
            n
          );

          logger.info('Busca KMP concluída com sucesso', {
            occurrences: occurrences.length,
            comparisons,
            iterations,
            executionTimeMs,
            preprocessingTimeMs: preprocessingTime
          });

          span.setAttributes({
            'search.occurrences': occurrences.length,
            'search.comparisons': comparisons,
            'search.iterations': iterations,
            'execution.time_ms': executionTimeMs,
            'preprocessing.time_ms': preprocessingTime
          });

          return result;
        } catch (error) {
          logger.error('Erro durante busca KMP', error as Error);
          this.metrics.recordExecution(
            this.name,
            0,
            0,
            0,
            text.length,
            false,
            (error as Error).message
          );
          this.telemetry.recordError(this.name, (error as Error).message, text.length);

          return ResultBuilder.createError(
            this.name,
            this.version,
            error instanceof Error ? error : new Error(String(error)),
            this.theoreticalComplexity,
            traceId
          );
        }
      }
    );
  }

  *executeStepByStep(text: string, pattern: string): Generator<SearchStep, SearchResult, unknown> {
    const traceId = this.telemetry.getCurrentTraceId();
    const logger = this.logger.withTraceContext(traceId, '');

    const startTime = performance.now();
    const startNs = performance.timeOrigin + startTime;

    const n = text.length;
    const m = pattern.length;

    logger.info('Iniciando execução passo-a-passo (KMP)', {
      textLength: n,
      patternLength: m
    });

    if (m === 0) {
      const endTime = performance.now();
      const metrics: SearchMetrics = {
        executionTimeMs: 0,
        executionTimeNs: 0,
        comparisons: 0,
        iterations: 0,
        textLength: n,
        patternLength: m,
        occurrencesFound: 0,
        success: true,
        startTimestamp: startNs,
        endTimestamp: performance.timeOrigin + endTime
      };

      return ResultBuilder.createSuccess(
        this.name,
        this.version,
        [],
        metrics,
        this.theoreticalComplexity,
        traceId
      );
    }

    // Pré-processamento
    const lps = this.computeLPSArray(pattern);

    yield {
      textIndex: 0,
      patternIndex: 0,
      windowStart: 0,
      windowEnd: Math.min(m - 1, n - 1),
      comparisonsCount: 0,
      iterationNumber: 0,
      compareTextChar: text[0] || '',
      comparePatternChar: pattern[0],
      match: false,
      found: false,
      occurrencesFound: [],
      description: `Tabela LPS computada: [${lps.join(', ')}]. Iniciando busca.`,
      algorithmSpecificData: { lps }
    };

    const occurrences: number[] = [];
    let comparisons = 0;
    let iterations = 0;
    let i = 0;
    let j = 0;

    // Busca passo-a-passo
    while (i < n) {
      iterations++;
      comparisons++;
      const match = pattern[j] === text[i];

      yield {
        textIndex: i,
        patternIndex: j,
        windowStart: Math.max(0, i - j),
        windowEnd: Math.min(i + m - j - 1, n - 1),
        comparisonsCount: comparisons,
        iterationNumber: iterations,
        compareTextChar: text[i],
        comparePatternChar: pattern[j],
        match,
        found: false,
        occurrencesFound: [...occurrences],
        description: match
          ? `Posição ${i}: '${text[i]}' = '${pattern[j]}' (match)`
          : `Posição ${i}: '${text[i]}' ≠ '${pattern[j]}' (mismatch)`,
        highlightRegions: [
          {
            start: Math.max(0, i - j),
            end: Math.min(i + m - j, n),
            type: match ? 'match' : 'mismatch'
          }
        ],
        algorithmSpecificData: { lps }
      };

      if (match) {
        j++;
        i++;
      }

      if (j === m) {
        occurrences.push(i - j);
        logger.debug('Ocorrência encontrada (KMP)', { index: i - j });
        j = lps[j - 1];
      } else if (i < n && pattern[j] !== text[i]) {
        comparisons++;
        if (j !== 0) {
          j = lps[j - 1];
        } else {
          i++;
        }
      }
    }

    const endTime = performance.now();
    const endNs = performance.timeOrigin + endTime;
    const executionTimeMs = endTime - startTime;

    const metrics: SearchMetrics = {
      executionTimeMs,
      executionTimeNs: endNs - startNs,
      comparisons,
      iterations,
      textLength: n,
      patternLength: m,
      occurrencesFound: occurrences.length,
      success: true,
      startTimestamp: startNs,
      endTimestamp: endNs,
      preprocessingTimeMs: 0,
      preprocessingComparisons: m
    };

    logger.info('Execução passo-a-passo (KMP) concluída', {
      occurrences: occurrences.length,
      totalComparisons: comparisons,
      totalIterations: iterations
    });

    this.metrics.recordExecution(
      this.name,
      executionTimeMs,
      comparisons,
      occurrences.length,
      n,
      true
    );

    return ResultBuilder.createSuccess(
      this.name,
      this.version,
      occurrences,
      metrics,
      this.theoreticalComplexity,
      traceId
    );
  }
}
