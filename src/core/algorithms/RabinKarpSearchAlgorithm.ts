import type { ISearchStrategy } from '../../domain/interfaces/ISearchStrategy';
import type { SearchResult } from '../../domain/models/SearchResult';
import type { SearchStep } from '../../domain/models/SearchStep';
import type { SearchMetrics } from '../../domain/models/SearchMetrics';
import { ResultBuilder } from '../services/ResultBuilder';
import { TelemetryClient } from '../../infrastructure/observability/TelemetryClient';
import { MetricsCollector } from '../../infrastructure/metrics/MetricsCollector';
import { StructuredLogger } from '../../infrastructure/logging/StructuredLogger';

/**
 * RabinKarpSearchAlgorithm - Algoritmo Rabin-Karp com observabilidade
 *
 * Características:
 * - Usa hashing para comparação rápida
 * - Usa rolling hash para eficiência
 * - Complexidade média: O(n + m)
 * - Pior caso: O(n*m) (colisões de hash)
 * - Útil para busca de múltiplos padrões
 *
 * Observabilidade completa integrada
 */
export class RabinKarpSearchAlgorithm implements ISearchStrategy {
  readonly name = 'Rabin-Karp Search';
  readonly version = '2.0.0';
  readonly theoreticalComplexity = 'O(n + m) médio / O(n*m) pior';
  readonly worstCaseComplexity = 'O(n*m)';
  readonly averageCaseComplexity = 'O(n + m)';
  readonly bestCaseComplexity = 'O(n)';
  readonly spaceComplexity = 'O(1)';

  private readonly d = 256; // Number of characters in input alphabet
  private readonly q = 101; // A prime number for modulo

  private telemetry = TelemetryClient.getInstance();
  private metrics = MetricsCollector.getInstance();
  private logger = new StructuredLogger('RabinKarpSearch');

  execute(text: string, pattern: string): SearchResult {
    const traceId = this.telemetry.getCurrentTraceId();
    const logger = this.logger.withTraceContext(traceId, '');

    return this.telemetry.startSyncSpan(
      'rabin-karp-search.execute',
      {
        'algorithm.name': this.name,
        'dataset.size': text.length,
        'pattern.length': pattern.length
      },
      (span) => {
        try {
          logger.info('Iniciando busca Rabin-Karp', {
            textLength: text.length,
            patternLength: pattern.length,
            primeNumber: this.q,
            alphabetSize: this.d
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

          // Pré-processamento: calcular h = d^(m-1) % q
          const preprocessingStart = performance.now();
          let h = 1;
          for (let i = 0; i < m - 1; i++) {
            h = (h * this.d) % this.q;
          }

          // Calcular hash do padrão e primeira janela
          let p = 0; // hash do padrão
          let t = 0; // hash da janela atual

          for (let i = 0; i < m; i++) {
            p = (this.d * p + pattern.charCodeAt(i)) % this.q;
            t = (this.d * t + text.charCodeAt(i)) % this.q;
          }

          const preprocessingTime = performance.now() - preprocessingStart;

          logger.debug('Hashes pré-computados', {
            patternHash: p,
            firstWindowHash: t,
            preprocessingTimeMs: preprocessingTime
          });

          // Busca
          const occurrences: number[] = [];
          let comparisons = 0;
          let iterations = 0;
          let hashCollisions = 0;

          for (let i = 0; i <= n - m; i++) {
            iterations++;
            comparisons++; // Hash comparison

            // Se hashes combinam, verificar caracteres
            if (p === t) {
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
                logger.debug('Padrão encontrado (verificação de caracteres confirmou)', {
                  index: i
                });
              } else {
                hashCollisions++;
                logger.debug('Colisão de hash detectada', { index: i });
              }
            }

            // Calcular hash para próxima janela usando rolling hash
            if (i < n - m) {
              t = (this.d * (t - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % this.q;

              // Tratar valor negativo
              if (t < 0) {
                t = t + this.q;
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

          logger.info('Busca Rabin-Karp concluída com sucesso', {
            occurrences: occurrences.length,
            comparisons,
            iterations,
            hashCollisions,
            executionTimeMs
          });

          span.setAttributes({
            'search.occurrences': occurrences.length,
            'search.comparisons': comparisons,
            'search.iterations': iterations,
            'search.hash_collisions': hashCollisions,
            'execution.time_ms': executionTimeMs
          });

          return result;
        } catch (error) {
          logger.error('Erro durante busca Rabin-Karp', error as Error);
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

    logger.info('Iniciando execução passo-a-passo (Rabin-Karp)', {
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
    let h = 1;
    for (let i = 0; i < m - 1; i++) {
      h = (h * this.d) % this.q;
    }

    let p = 0;
    let t = 0;

    for (let i = 0; i < m; i++) {
      p = (this.d * p + pattern.charCodeAt(i)) % this.q;
      t = (this.d * t + text.charCodeAt(i)) % this.q;
    }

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
      description: `Hashes pré-computados. Padrão: ${p}, Primeiro hash: ${t}. Iniciando busca.`,
      algorithmSpecificData: { hashPattern: p, hashText: t }
    };

    const occurrences: number[] = [];
    let comparisons = 0;
    let iterations = 0;
    let hashCollisions = 0;

    // Busca passo-a-passo
    for (let i = 0; i <= n - m; i++) {
      iterations++;
      comparisons++;
      const hashMatch = p === t;

      yield {
        textIndex: i,
        patternIndex: 0,
        windowStart: i,
        windowEnd: Math.min(i + m - 1, n - 1),
        comparisonsCount: comparisons,
        iterationNumber: iterations,
        compareTextChar: text[i],
        comparePatternChar: pattern[0],
        match: false,
        found: false,
        occurrencesFound: [...occurrences],
        description: hashMatch
          ? `Janela [${i}-${i + m - 1}]: Hash coincide (P:${p} = T:${t}). Verificando caracteres...`
          : `Janela [${i}-${i + m - 1}]: Hashes diferentes (P:${p} ≠ T:${t}). Próxima janela.`,
        highlightRegions: [
          {
            start: i,
            end: Math.min(i + m, n),
            type: hashMatch ? 'match' : 'skip'
          }
        ],
        algorithmSpecificData: { hashPattern: p, hashText: t }
      };

      if (hashMatch) {
        // Verificação de caractere por caractere
        let j = 0;
        while (j < m) {
          comparisons++;
          const charMatch = text[i + j] === pattern[j];

          yield {
            textIndex: i,
            patternIndex: j,
            windowStart: i,
            windowEnd: Math.min(i + m, n),
            comparisonsCount: comparisons,
            iterationNumber: iterations,
            compareTextChar: text[i + j],
            comparePatternChar: pattern[j],
            match: charMatch,
            found: false,
            occurrencesFound: [...occurrences],
            description: charMatch
              ? `Posição ${i + j}: '${text[i + j]}' = '${pattern[j]}' (match)`
              : `Posição ${i + j}: '${text[i + j]}' ≠ '${pattern[j]}' (colisão)`,
            algorithmSpecificData: { hashPattern: p, hashText: t }
          };

          if (!charMatch) {
            hashCollisions++;
            break;
          }
          j++;
        }

        if (j === m) {
          occurrences.push(i);
          logger.debug('Padrão encontrado (Rabin-Karp)', { index: i });
        }
      }

      // Rolling hash para próxima janela
      if (i < n - m) {
        t = (this.d * (t - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % this.q;
        if (t < 0) {
          t = t + this.q;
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
      endTimestamp: endNs
    };

    logger.info('Execução passo-a-passo (Rabin-Karp) concluída', {
      occurrences: occurrences.length,
      totalComparisons: comparisons,
      totalIterations: iterations,
      hashCollisions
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
