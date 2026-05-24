import type { ISearchStrategy } from '../../domain/interfaces/ISearchStrategy';
import type { SearchResult } from '../../domain/models/SearchResult';
import type { SearchStep } from '../../domain/models/SearchStep';

/**
 * SearchContext - Gerenciador de contexto de busca usando padrão Strategy
 *
 * Responsabilidade: Executar algoritmos de busca através de uma interface consistente
 *
 * Características:
 * - Suporte a múltiplos algoritmos
 * - Execução simples e passo-a-passo
 * - Integração com observabilidade
 * - Padrão Strategy implementado
 */
export class SearchContext {
  constructor(private strategy: ISearchStrategy) {}

  /**
   * Alterar estratégia de busca
   */
  setStrategy(strategy: ISearchStrategy): void {
    this.strategy = strategy;
  }

  /**
   * Obter nome da estratégia atual
   */
  getStrategyName(): string {
    return this.strategy.name;
  }

  /**
   * Obter versão da estratégia
   */
  getStrategyVersion(): string {
    return this.strategy.version;
  }

  /**
   * Obter metadados da estratégia
   */
  getStrategyMetadata() {
    return {
      name: this.strategy.name,
      version: this.strategy.version,
      theoreticalComplexity: this.strategy.theoreticalComplexity,
      worstCaseComplexity: this.strategy.worstCaseComplexity,
      averageCaseComplexity: this.strategy.averageCaseComplexity,
      bestCaseComplexity: this.strategy.bestCaseComplexity,
      spaceComplexity: this.strategy.spaceComplexity
    };
  }

  /**
   * Executar busca completa
   */
  execute(text: string, pattern: string): SearchResult {
    return this.strategy.execute(text, pattern);
  }

  /**
   * Executar busca passo-a-passo
   */
  executeStepByStep(text: string, pattern: string): Generator<SearchStep, SearchResult, unknown> {
    return this.strategy.executeStepByStep(text, pattern);
  }
}
