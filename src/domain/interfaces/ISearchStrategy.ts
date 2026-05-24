import type { SearchResult } from '../models/SearchResult';
import type { SearchStep } from '../models/SearchStep';

/**
 * ISearchStrategy - Interface para implementação de algoritmos de busca
 * 
 * Responsabilidade: Definir contrato que todos os algoritmos devem cumprir
 * 
 * Benefícios:
 * - Consistência entre implementações
 * - Substituição dinâmica de algoritmos
 * - Testabilidade
 * - Rastreabilidade (OpenTelemetry)
 */
export interface ISearchStrategy {
  // Metadata
  readonly name: string;
  readonly version: string;
  readonly theoreticalComplexity: string;
  readonly worstCaseComplexity: string;
  readonly averageCaseComplexity: string;
  readonly bestCaseComplexity: string;
  readonly spaceComplexity: string;

  // Execution methods
  /**
   * Executa a busca completa
   * @param text Texto onde procurar
   * @param pattern Padrão a buscar
   * @returns Resultado com métricas completas
   */
  execute(text: string, pattern: string): SearchResult;

  /**
   * Executa a busca passo-a-passo (generator)
   * @param text Texto onde procurar
   * @param pattern Padrão a buscar
   * @yields Cada passo da execução
   * @returns Resultado final
   */
  executeStepByStep(text: string, pattern: string): Generator<SearchStep, SearchResult, unknown>;
}
