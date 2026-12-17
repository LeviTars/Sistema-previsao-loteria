export interface LotteryConfig {
  type?: string;
  predictive?: boolean;
  specialLabel?: string;
  specialRange?: number;
  specialCount?: number;
  columns?: number;
  maxPerColumn?: number;
}

export interface Lottery {
  id: string;
  name: string;
  totalNumbers: number;
  minNumbers: number;
  maxNumbers: number;
  drawCount: number;
  lastSyncAt?: string | null;
  config?: LotteryConfig | null;
}

export interface ModelQuality {
  validated: boolean;
  metric: string;
  modelBrier: number;
  baselineBrier: number;
  relativeImprovement: number;
  trainDraws: number;
  testDraws: number;
}

export interface AdvancedData {
  aiScore?: number;
  predictedProbability?: number;
  modelQuality?: ModelQuality;
  sampleSize?: number;
  historicalRate?: number;
  recentRate?: number;
  expectedRate?: number;
  frequencyDeviationZ?: number;
  trendRatio?: number | null;
  avgCycle?: number | null;
  currentGap?: number;
  cycleVolatility?: number | null;
}

export interface NumberStat {
  id: string;
  number: number;
  frequency: number;
  delay: number;
  lastDrawnAt?: string | null;
  advancedData?: AdvancedData | null;
}

export interface PrizeTier {
  descricaoFaixa: string;
  numeroDeGanhadores: number;
  valorPremio: number;
}

export interface WinnerLocation {
  municipio: string;
  uf: string;
  ganhadores: number;
}

export interface DrawDetails {
  listaTrevos?: Array<string | number>;
  trevosSorteados?: Array<string | number>;
  nomeTimeCoracaoMesSorte?: string;
  nomeMesSorte?: string;
  nomeTimeCoracao?: string;
  valorEstimadoProximoConcurso?: number;
  listaRateioPremio?: PrizeTier[];
  listaMunicipioUFGanhadores?: WinnerLocation[];
}

export interface Draw {
  id: string;
  contestNumber: number;
  drawDate: string;
  numbers: number[];
  isAccumulated?: boolean | null;
  prizeValue?: number | null;
  details?: DrawDetails | null;
}

export interface GeneratedGame {
  id: string;
  numbers: number[];
  strategyUsed: string;
  specialItems?: Record<string, unknown> | null;
  createdAt: string;
  lottery?: Lottery;
}

export interface HistoryParams {
  startDate?: string;
  endDate?: string;
}
