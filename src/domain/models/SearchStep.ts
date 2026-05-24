/**
 * SearchStep - Representa um passo individual na execução passo-a-passo de um algoritmo
 * 
 * Responsabilidade: Capturar o estado do algoritmo em um momento específico
 */
export interface SearchStep {
  // Position info
  textIndex: number;
  patternIndex: number;
  windowStart?: number;
  windowEnd?: number;

  // Comparison details
  comparisonsCount: number;
  iterationNumber: number;
  compareTextChar: string;
  comparePatternChar: string;
  match: boolean;

  // Results
  found: boolean;
  occurrencesFound: number[];

  // Visualization
  description: string;
  highlightRegions?: Array<{
    start: number;
    end: number;
    type: 'match' | 'mismatch' | 'skip';
  }>;

  // Algorithm-specific data
  algorithmSpecificData?: {
    lps?: number[];
    badCharTable?: Record<string, number>;
    goodSuffixTable?: number[];
    hashText?: number;
    hashPattern?: number;
    shift?: number;
  };
}
