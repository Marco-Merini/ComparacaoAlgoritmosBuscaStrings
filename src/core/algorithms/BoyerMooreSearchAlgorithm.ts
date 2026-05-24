import type { ISearchStrategy } from '../../domain/interfaces/ISearchStrategy';
import type { SearchResult } from '../../domain/models/SearchResult';
import type { SearchStep } from '../../domain/models/SearchStep';
import type { SearchMetrics } from '../../domain/models/SearchMetrics';
import { ResultBuilder } from '../services/ResultBuilder';
import { TelemetryClient } from '../../infrastructure/observability/TelemetryClient';
import { MetricsCollector } from '../../infrastructure/metrics/MetricsCollector';
import { StructuredLogger } from '../../infrastructure/logging/StructuredLogger';

/**
 * BoyerMooreSearchAlgorithm - Algoritmo Boyer-Moore com observabilidade
 *
 * Características:
 * - Busca começando do final do padrão
 * - Heurística de caractere ruim
 * - Melhor performance em padrões longos
 * - Complexidade: O(n/m) melhor caso / O(n*m) pior caso
 *
 * Observabilidade completa integrada
 */
export class BoyerMooreSearchAlgorithm implements ISearchStrategy {
  readonly name = 'Boyer-Moore Search';
  readonly version = '2.0.0';
  readonly theoreticalComplexity = 'O(n/m) melhor / O(n*m) pior';
  readonly worstCaseComplexity = 'O(n*m)';
  readonly averageCaseComplexity = 'O(n/m)';
  readonly bestCaseComplexity = 'O(n/m)';
  readonly spaceComplexity = 'O(k)'; // k = tamanho do alfabeto

  private telemetry = TelemetryClient.getInstance();
  private metrics = MetricsCollector.getInstance();
  private logger = new StructuredLogger('BoyerMooreSearch');

  private badCharHeuristic(pattern: string): Record<string, number> {
    const badChar: Record<string, number> = {};
    const m = pattern.length;

    for (let i = 0; i < m; i++) {
      badChar[pattern[i]] = i;
    }
    return badChar;
  }

  execute(text: string, pattern: string): SearchResult {
    const traceId = this.telemetry.getCurrentTraceId();
    const logger = this.logger.withTraceContext(traceId, '');

    return this.telemetry.startSyncSpan(
      'boyer-moore-search.execute',
      {
        'algorithm.name': this.name,
        'dataset.size': text.length,
        'pattern.length': pattern.length
      },
      (span) => {
        try {
          logger.info('Iniciando busca Boyer-Moore', {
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
              shifts: 0,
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
          const badChar = this.badCharHeuristic(pattern);
          const preprocessingTime = performance.now() - startTime;

          logger.debug('Heurística de caractere ruim computada', {
            badCharTableSize: Object.keys(badChar).length,
            preprocessingTimeMs: preprocessingTime
          });

          // Busca
          const occurrences: number[] = [];
          let comparisons = 0;
          let shifts = 0;
          let iterations = 0;
          let s = 0; // shift

          while (s <= n - m) {
            iterations++;
            let j = m - 1;

            while (j >= 0) {
              comparisons++;
              if (pattern[j] !== text[s + j]) {
                break;
              }
              j--;
            }

            if (j < 0) {
              occurrences.push(s);
              span.addEvent('pattern-found', { index: s });
              const badCharIdx =
                s + m < n && badChar[text[s + m]] !== undefined
                  ? badChar[text[s + m]]
                  : -1;
              shifts++;
              s += s + m < n ? m - badCharIdx : 1;
            } else {
              const badCharIdx =
                badChar[text[s + j]] !== undefined ? badChar[text[s + j]] : -1;
              const shiftAmount = Math.max(1, j - badCharIdx);
              shifts += shiftAmount;
              s += shiftAmount;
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
            shifts,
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

          logger.info('Busca Boyer-Moore concluída com sucesso', {
            occurrences: occurrences.length,
            comparisons,
            iterations,
            shifts,
            executionTimeMs
          });

          span.setAttributes({
            'search.occurrences': occurrences.length,
            'search.comparisons': comparisons,
            'search.iterations': iterations,
            'search.shifts': shifts,
            'execution.time_ms': executionTimeMs
          });

          return result;
        } catch (error) {
          logger.error('Erro durante busca Boyer-Moore', error as Error);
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

    logger.info('Iniciando execução passo-a-passo (Boyer-Moore)', {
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
        shifts: 0,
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
    const badChar = this.badCharHeuristic(pattern);

    yield {
      textIndex: 0,
      patternIndex: m - 1,
      windowStart: 0,
      windowEnd: Math.min(m - 1, n - 1),
      comparisonsCount: 0,
      iterationNumber: 0,
      compareTextChar: text[m - 1] || '',
      comparePatternChar: pattern[m - 1],
      match: false,
      found: false,
      occurrencesFound: [],
      description: `Heurística de caractere ruim computada. Iniciando busca pelo fim do padrão.`,
      algorithmSpecificData: { badCharTable: badChar }
    };

    const occurrences: number[] = [];
    let comparisons = 0;
    let shifts = 0;
    let iterations = 0;
    let s = 0;

    // Busca passo-a-passo
    while (s <= n - m) {
      iterations++;
      let j = m - 1;
      let matched = true;

      while (j >= 0) {
        comparisons++;
        const match = pattern[j] === text[s + j];

        yield {
          textIndex: s,
          patternIndex: j,
          windowStart: s,
          windowEnd: Math.min(s + m - 1, n - 1),
          comparisonsCount: comparisons,
          iterationNumber: iterations,
          compareTextChar: text[s + j],
          comparePatternChar: pattern[j],
          match,
          found: false,
          occurrencesFound: [...occurrences],
          description: match
            ? `Posição ${s + j}: '${text[s + j]}' = '${pattern[j]}' (match)`
            : `Posição ${s + j}: '${text[s + j]}' ≠ '${pattern[j]}' (mismatch)`,
          highlightRegions: [
            {
              start: s,
              end: Math.min(s + m, n),
              type: match ? 'match' : 'mismatch'
            }
          ],
          algorithmSpecificData: { badCharTable: badChar }
        };

        if (!match) {
          matched = false;
          break;
        }
        j--;
      }

      if (matched && j < 0) {
        occurrences.push(s);
        logger.debug('Ocorrência encontrada (Boyer-Moore)', { index: s });
      }

      if (j < 0) {
        const badCharIdx =
          s + m < n && badChar[text[s + m]] !== undefined
            ? badChar[text[s + m]]
            : -1;
        shifts++;
        s += s + m < n ? m - badCharIdx : 1;
      } else {
        const badCharIdx =
          badChar[text[s + j]] !== undefined ? badChar[text[s + j]] : -1;
        const shiftAmount = Math.max(1, j - badCharIdx);
        shifts += shiftAmount;
        s += shiftAmount;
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
      shifts,
      textLength: n,
      patternLength: m,
      occurrencesFound: occurrences.length,
      success: true,
      startTimestamp: startNs,
      endTimestamp: endNs
    };

    logger.info('Execução passo-a-passo (Boyer-Moore) concluída', {
      occurrences: occurrences.length,
      totalComparisons: comparisons,
      totalIterations: iterations,
      totalShifts: shifts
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
