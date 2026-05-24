import type { ISearchStrategy } from '../../domain/interfaces/ISearchStrategy';
import type { SearchResult } from '../../domain/models/SearchResult';
import type { SearchStep } from '../../domain/models/SearchStep';
import type { SearchMetrics } from '../../domain/models/SearchMetrics';
import { ResultBuilder } from '../services/ResultBuilder';
import { TelemetryClient } from '../../infrastructure/observability/TelemetryClient';
import { MetricsCollector } from '../../infrastructure/metrics/MetricsCollector';
import { StructuredLogger } from '../../infrastructure/logging/StructuredLogger';

/**
 * NaiveSearchAlgorithm - Implementação de Busca Naive (Força Bruta) com observabilidade
 *
 * Características:
 * - Busca simples e direta
 * - Complexidade: O(n * m) no pior caso
 * - Sem pré-processamento
 *
 * Observabilidade:
 * - Rastreamento completo (OpenTelemetry)
 * - Métricas detalhadas
 * - Logging estruturado
 */
export class NaiveSearchAlgorithm implements ISearchStrategy {
  readonly name = 'Naive Search (Força Bruta)';
  readonly version = '2.0.0';
  readonly theoreticalComplexity = 'O(n * m)';
  readonly worstCaseComplexity = 'O(n * m)';
  readonly averageCaseComplexity = 'O(n * m)';
  readonly bestCaseComplexity = 'O(m)';
  readonly spaceComplexity = 'O(1)';

  private telemetry = TelemetryClient.getInstance();
  private metrics = MetricsCollector.getInstance();
  private logger = new StructuredLogger('NaiveSearch');

  execute(text: string, pattern: string): SearchResult {
    const traceId = this.telemetry.getCurrentTraceId();
    const logger = this.logger.withTraceContext(traceId, '');

    return this.telemetry.startSyncSpan(
      'naive-search.execute',
      {
        'algorithm.name': this.name,
        'dataset.size': text.length,
        'pattern.length': pattern.length
      },
      (span) => {
        try {
          logger.info('Iniciando busca Naive', {
            textLength: text.length,
            patternLength: pattern.length
          });

          const startTime = performance.now();
          const startNs = performance.timeOrigin + startTime;

          const occurrences: number[] = [];
          let comparisons = 0;
          let iterations = 0;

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
              endTimestamp: startNs
            };

            const result = ResultBuilder.createSuccess(
              this.name,
              this.version,
              occurrences,
              metrics,
              this.theoreticalComplexity,
              traceId
            );

            logger.info('Busca concluída (padrão vazio)', { occurrences: 0 });
            return result;
          }

          // Algoritmo Naive
          for (let i = 0; i <= n - m; i++) {
            iterations++;
            let j = 0;

            while (j < m) {
              comparisons++;
              if (text[i + j] !== pattern[j]) {
                break;
              }
              j++;
            }

            if (j === m) {
              occurrences.push(i);
              span.addEvent('pattern-found', { index: i });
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
            endTimestamp: endNs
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

          // Log final
          logger.info('Busca concluída com sucesso', {
            occurrences: occurrences.length,
            comparisons,
            iterations,
            executionTimeMs
          });

          span.setAttributes({
            'search.occurrences': occurrences.length,
            'search.comparisons': comparisons,
            'search.iterations': iterations,
            'execution.time_ms': executionTimeMs
          });

          return result;
        } catch (error) {
          logger.error('Erro durante busca Naive', error as Error);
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

    const occurrences: number[] = [];
    let comparisons = 0;
    let iterations = 0;

    const n = text.length;
    const m = pattern.length;

    logger.info('Iniciando execução passo-a-passo (Naive)', {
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
        occurrences,
        metrics,
        this.theoreticalComplexity,
        traceId
      );
    }

    // Algoritmo Naive passo-a-passo
    for (let i = 0; i <= n - m; i++) {
      iterations++;
      let j = 0;
      let matched = true;

      while (j < m) {
        comparisons++;
        const textChar = text[i + j];
        const patternChar = pattern[j];
        const charMatch = textChar === patternChar;

        if (!charMatch) {
          matched = false;
        }

        const step: SearchStep = {
          textIndex: i,
          patternIndex: j,
          windowStart: i,
          windowEnd: i + m - 1,
          comparisonsCount: comparisons,
          iterationNumber: iterations,
          compareTextChar: textChar,
          comparePatternChar: patternChar,
          match: charMatch,
          found: false,
          occurrencesFound: [...occurrences],
          description: charMatch
            ? `Posição ${i + j}: '${textChar}' = '${patternChar}' (match)`
            : `Posição ${i + j}: '${textChar}' ≠ '${patternChar}' (mismatch)`,
          highlightRegions: [
            {
              start: i,
              end: Math.min(i + j + 1, n),
              type: charMatch ? 'match' : 'mismatch'
            }
          ]
        };

        yield step;

        if (!charMatch) {
          break;
        }
        j++;
      }

      if (matched && j === m) {
        occurrences.push(i);
        logger.debug('Ocorrência encontrada', { index: i });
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
      endTimestamp: endNs
    };

    logger.info('Execução passo-a-passo concluída', {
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
