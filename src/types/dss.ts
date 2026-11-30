export type CriterionType = 'benefit' | 'cost';

export type CityName = 'Semarang' | 'Yogyakarta' | 'Surakarta';

export interface Criterion {
  id: string;
  code: string;
  name: string;
  shortName: string;
  type: CriterionType;
  unit: string;
  min: number;
  max: number;
  step: number;
  description: string;
  active: boolean;
}

export interface RukoCandidate {
  id: string;
  name: string;
  city: CityName;
  campus: string;
  addressNote: string;
  lat: number;
  lng: number;
  heading: number;
  scores: Record<string, number>;
}

export type WeightMode = 'ahp' | 'quick';

export interface ScenarioPreset {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  matrix: number[][];
}

export interface AHPResult {
  activeCriteriaIds: string[];
  matrix: number[][];
  columnSums: number[];
  normalizedMatrix: number[][];
  weights: Record<string, number>;
  weightVector: number[];
  weightedSumVector: number[];
  consistencyVector: number[];
  lambdaMax: number;
  ci: number;
  ri: number;
  cr: number;
  isConsistent: boolean;
}

export interface SAWScoreRow {
  candidateId: string;
  normalizedScores: Record<string, number>;
  weightedScores: Record<string, number>;
  score: number;
  rank: number;
}

export interface SAWResult {
  criteriaExtremes: Record<string, {min: number; max: number}>;
  rows: SAWScoreRow[];
  rankedRows: SAWScoreRow[];
}

export interface TOPSISScoreRow {
  candidateId: string;
  normalizedScores: Record<string, number>;
  weightedScores: Record<string, number>;
  distPositive: number;
  distNegative: number;
  score: number;
  rank: number;
}

export interface TOPSISResult {
  columnNorms: Record<string, number>;
  idealPositive: Record<string, number>;
  idealNegative: Record<string, number>;
  rows: TOPSISScoreRow[];
  rankedRows: TOPSISScoreRow[];
}

export interface ModelComparisonRow {
  candidate: RukoCandidate;
  topsisScore: number;
  topsisRank: number;
  sawScore: number;
  sawRank: number;
  rankDiff: number; // sawRank - topsisRank (positive = ranked higher in TOPSIS)
}

export interface ComparisonAnalysis {
  rows: ModelComparisonRow[];
  topsisWinner: RukoCandidate | null;
  sawWinner: RukoCandidate | null;
  top1Match: boolean;
  exactAgreementCount: number;
  rankAgreementPct: number;
  spearmanRho: number;
  insightTitle: string;
  insightSummary: string;
}

export type WorkspaceTab = 'explore' | 'weights' | 'compare' | 'math' | 'corridor3d';
