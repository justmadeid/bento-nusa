import type {
  AHPResult,
  ComparisonAnalysis,
  Criterion,
  ModelComparisonRow,
  RukoCandidate,
  SAWResult,
  SAWScoreRow,
  TOPSISResult,
  TOPSISScoreRow,
} from '../types/dss';

export const RI_TABLE: Record<number, number> = {
  1: 0,
  2: 0,
  3: 0.58,
  4: 0.9,
  5: 1.12,
  6: 1.24,
  7: 1.32,
  8: 1.41,
  9: 1.45,
  10: 1.49,
};

// Discrete Saaty scale values mapped from slider index [-8..8]
// -8 => 9 (left strongly preferred), 0 => 1 (equal), +8 => 1/9 (right strongly preferred)
export const SAATY_SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function sliderIndexToSaatyValue(sliderIndex: number): number {
  const clamped = Math.max(-8, Math.min(8, Math.round(sliderIndex)));
  if (clamped === 0) return 1;
  if (clamped < 0) return Math.abs(clamped) + 1; // Left criterion is (|idx|+1)x more important
  return 1 / (clamped + 1); // Right criterion is (idx+1)x more important
}

export function saatyValueToSliderIndex(val: number): number {
  if (Math.abs(val - 1) < 1e-6) return 0;
  if (val > 1) {
    return -Math.max(1, Math.min(8, Math.round(val) - 1));
  }
  const inv = 1 / val;
  return Math.max(1, Math.min(8, Math.round(inv) - 1));
}

export function formatSaatyRatio(val: number): string {
  if (Math.abs(val - 1) < 1e-4) return '1';
  if (val > 1) return `${Math.round(val)}`;
  const denom = Math.round(1 / val);
  return `1/${denom}`;
}

/**
 * Computes AHP priority weights and consistency ratio (CR) for active criteria.
 */
export function computeAHP(
  fullMatrix: number[][],
  criteria: Criterion[]
): AHPResult {
  const activeIndices: number[] = [];
  const activeCriteriaIds: string[] = [];
  criteria.forEach((c, idx) => {
    if (c.active) {
      activeIndices.push(idx);
      activeCriteriaIds.push(c.id);
    }
  });

  const n = activeIndices.length;
  if (n === 0) {
    return {
      activeCriteriaIds: [],
      matrix: [],
      columnSums: [],
      normalizedMatrix: [],
      weights: {},
      weightVector: [],
      weightedSumVector: [],
      consistencyVector: [],
      lambdaMax: 0,
      ci: 0,
      ri: 0,
      cr: 0,
      isConsistent: true,
    };
  }

  const subMatrix: number[][] = activeIndices.map((r) =>
    activeIndices.map((c) => fullMatrix[r]?.[c] ?? 1)
  );

  const columnSums = new Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += subMatrix[i][j];
    }
    columnSums[j] = sum || 1;
  }

  const normalizedMatrix: number[][] = subMatrix.map((row) =>
    row.map((val, j) => val / columnSums[j])
  );

  const weightVector: number[] = normalizedMatrix.map((row) => {
    const rowSum = row.reduce((acc, v) => acc + v, 0);
    return rowSum / n;
  });

  // Normalize tiny floating drift so sum(w) === 1
  const weightSum = weightVector.reduce((acc, v) => acc + v, 0) || 1;
  for (let i = 0; i < n; i++) {
    weightVector[i] = weightVector[i] / weightSum;
  }

  const weights: Record<string, number> = {};
  criteria.forEach((c) => {
    weights[c.id] = 0;
  });
  activeCriteriaIds.forEach((id, idx) => {
    weights[id] = weightVector[idx];
  });

  // A * w
  const weightedSumVector: number[] = subMatrix.map((row) =>
    row.reduce((acc, aij, j) => acc + aij * weightVector[j], 0)
  );

  // (A * w)_i / w_i
  const consistencyVector: number[] = weightedSumVector.map((aw, i) =>
    weightVector[i] > 0 ? aw / weightVector[i] : n
  );

  const lambdaMax =
    consistencyVector.reduce((acc, v) => acc + v, 0) / n;

  const ci = n > 1 ? Math.max(0, (lambdaMax - n) / (n - 1)) : 0;
  const ri = RI_TABLE[n] ?? 1.49;
  const cr = ri > 0 ? ci / ri : 0;
  const isConsistent = cr <= 0.1;

  return {
    activeCriteriaIds,
    matrix: subMatrix,
    columnSums,
    normalizedMatrix,
    weights,
    weightVector,
    weightedSumVector,
    consistencyVector,
    lambdaMax,
    ci,
    ri,
    cr,
    isConsistent,
  };
}

/**
 * Normalizes a custom percentage weight map across active criteria so sum === 1.
 */
export function normalizeQuickWeights(
  rawWeights: Record<string, number>,
  criteria: Criterion[]
): Record<string, number> {
  const active = criteria.filter((c) => c.active);
  const result: Record<string, number> = {};
  criteria.forEach((c) => {
    result[c.id] = 0;
  });
  if (active.length === 0) return result;

  const total = active.reduce((sum, c) => sum + Math.max(0, rawWeights[c.id] ?? 0), 0);
  if (total <= 0) {
    const equal = 1 / active.length;
    active.forEach((c) => {
      result[c.id] = equal;
    });
    return result;
  }

  active.forEach((c) => {
    result[c.id] = Math.max(0, rawWeights[c.id] ?? 0) / total;
  });
  return result;
}

/**
 * Computes Hybrid AHP + SAW ranking.
 */
export function computeSAW(
  candidates: RukoCandidate[],
  criteria: Criterion[],
  weights: Record<string, number>
): SAWResult {
  const activeCriteria = criteria.filter((c) => c.active);
  const criteriaExtremes: Record<string, {min: number; max: number}> = {};

  activeCriteria.forEach((c) => {
    const vals = candidates.map((cand) => Math.max(1e-6, cand.scores[c.id] ?? 1));
    criteriaExtremes[c.id] = {
      min: vals.length > 0 ? Math.min(...vals) : 1,
      max: vals.length > 0 ? Math.max(...vals) : 1,
    };
  });

  const rows: SAWScoreRow[] = candidates.map((cand) => {
    const normalizedScores: Record<string, number> = {};
    const weightedScores: Record<string, number> = {};
    let totalScore = 0;

    activeCriteria.forEach((c) => {
      const val = Math.max(1e-6, cand.scores[c.id] ?? 1);
      const {min, max} = criteriaExtremes[c.id];
      const r = c.type === 'benefit' ? val / (max || 1) : (min || 1) / val;
      const w = weights[c.id] ?? 0;
      const weighted = w * r;

      normalizedScores[c.id] = r;
      weightedScores[c.id] = weighted;
      totalScore += weighted;
    });

    return {
      candidateId: cand.id,
      normalizedScores,
      weightedScores,
      score: totalScore,
      rank: 0,
    };
  });

  const sorted = [...rows].sort((a, b) => b.score - a.score);
  sorted.forEach((row, index) => {
    row.rank = index + 1;
  });

  return {
    criteriaExtremes,
    rows,
    rankedRows: sorted,
  };
}

/**
 * Computes Hybrid AHP + TOPSIS ranking.
 */
export function computeTOPSIS(
  candidates: RukoCandidate[],
  criteria: Criterion[],
  weights: Record<string, number>
): TOPSISResult {
  const activeCriteria = criteria.filter((c) => c.active);
  const columnNorms: Record<string, number> = {};

  activeCriteria.forEach((c) => {
    const sumSq = candidates.reduce((acc, cand) => {
      const val = cand.scores[c.id] ?? 0;
      return acc + val * val;
    }, 0);
    columnNorms[c.id] = Math.sqrt(sumSq) || 1;
  });

  const normalizedByCandidate: Record<string, Record<string, number>> = {};
  const weightedByCandidate: Record<string, Record<string, number>> = {};

  candidates.forEach((cand) => {
    normalizedByCandidate[cand.id] = {};
    weightedByCandidate[cand.id] = {};
    activeCriteria.forEach((c) => {
      const val = cand.scores[c.id] ?? 0;
      const r = val / columnNorms[c.id];
      const y = (weights[c.id] ?? 0) * r;
      normalizedByCandidate[cand.id][c.id] = r;
      weightedByCandidate[cand.id][c.id] = y;
    });
  });

  const idealPositive: Record<string, number> = {};
  const idealNegative: Record<string, number> = {};

  activeCriteria.forEach((c) => {
    const colVals = candidates.map((cand) => weightedByCandidate[cand.id][c.id]);
    if (colVals.length === 0) {
      idealPositive[c.id] = 0;
      idealNegative[c.id] = 0;
      return;
    }
    const maxY = Math.max(...colVals);
    const minY = Math.min(...colVals);
    if (c.type === 'benefit') {
      idealPositive[c.id] = maxY;
      idealNegative[c.id] = minY;
    } else {
      idealPositive[c.id] = minY;
      idealNegative[c.id] = maxY;
    }
  });

  const rows: TOPSISScoreRow[] = candidates.map((cand) => {
    let sumSqPos = 0;
    let sumSqNeg = 0;
    activeCriteria.forEach((c) => {
      const y = weightedByCandidate[cand.id][c.id];
      sumSqPos += (y - idealPositive[c.id]) ** 2;
      sumSqNeg += (y - idealNegative[c.id]) ** 2;
    });
    const distPositive = Math.sqrt(sumSqPos);
    const distNegative = Math.sqrt(sumSqNeg);
    const denom = distPositive + distNegative;
    const score = denom > 0 ? distNegative / denom : 0;

    return {
      candidateId: cand.id,
      normalizedScores: normalizedByCandidate[cand.id],
      weightedScores: weightedByCandidate[cand.id],
      distPositive,
      distNegative,
      score,
      rank: 0,
    };
  });

  const sorted = [...rows].sort((a, b) => b.score - a.score);
  sorted.forEach((row, index) => {
    row.rank = index + 1;
  });

  return {
    columnNorms,
    idealPositive,
    idealNegative,
    rows,
    rankedRows: sorted,
  };
}

/**
 * Compares AHP-TOPSIS vs AHP-SAW rankings, computes Spearman rho, and generates insight prose.
 */
export function compareModels(
  topsis: TOPSISResult,
  saw: SAWResult,
  candidates: RukoCandidate[],
  criteria: Criterion[],
  weights: Record<string, number>
): ComparisonAnalysis {
  const topsisById: Record<string, TOPSISScoreRow> = {};
  topsis.rows.forEach((r) => {
    topsisById[r.candidateId] = r;
  });

  const sawById: Record<string, SAWScoreRow> = {};
  saw.rows.forEach((r) => {
    sawById[r.candidateId] = r;
  });

  const rows: ModelComparisonRow[] = candidates
    .map((candidate) => {
      const t = topsisById[candidate.id];
      const s = sawById[candidate.id];
      const topsisRank = t?.rank ?? 0;
      const sawRank = s?.rank ?? 0;
      return {
        candidate,
        topsisScore: t?.score ?? 0,
        topsisRank,
        sawScore: s?.score ?? 0,
        sawRank,
        rankDiff: sawRank - topsisRank,
      };
    })
    .sort((a, b) => a.topsisRank - b.topsisRank);

  const topsisWinner = rows.find((r) => r.topsisRank === 1)?.candidate ?? null;
  const sawWinner = rows.find((r) => r.sawRank === 1)?.candidate ?? null;
  const top1Match = Boolean(topsisWinner && sawWinner && topsisWinner.id === sawWinner.id);

  const m = rows.length;
  const exactAgreementCount = rows.filter((r) => r.rankDiff === 0).length;
  const rankAgreementPct = m > 0 ? (exactAgreementCount / m) * 100 : 100;

  let spearmanRho = 1;
  if (m > 1) {
    const sumD2 = rows.reduce((acc, r) => acc + (r.topsisRank - r.sawRank) ** 2, 0);
    spearmanRho = 1 - (6 * sumD2) / (m * (m * m - 1));
  }

  const dominantCriterion = [...criteria]
    .filter((c) => c.active)
    .sort((a, b) => (weights[b.id] ?? 0) - (weights[a.id] ?? 0))[0];

  const dominantLabel = dominantCriterion
    ? `${dominantCriterion.shortName} (${Math.round((weights[dominantCriterion.id] ?? 0) * 100)}%)`
    : 'Kriteria Aktif';

  let insightTitle = '';
  let insightSummary = '';

  if (top1Match && topsisWinner) {
    insightTitle = `Pemenang Sama: ${topsisWinner.id} (${topsisWinner.name}) Peringkat 1 di Kedua Model`;
    insightSummary = `Kedua metode memilih ${topsisWinner.name} (${topsisWinner.city} · ${topsisWinner.campus}) sebagai peringkat 1. Kemiripan seluruh urutan ditunjukkan oleh Spearman ρ = ${spearmanRho.toFixed(3)}; pemenang yang sama tidak berarti seluruh peringkat sama. Bobot terbesar saat ini: ${dominantLabel}. Hasil mengikuti data dan bobot yang digunakan, bukan jaminan keberhasilan usaha.`;
  } else if (topsisWinner && sawWinner) {
    insightTitle = `Divergensi Peringkat 1: TOPSIS Memilih ${topsisWinner.id} vs. SAW Memilih ${sawWinner.id}`;
    insightSummary = `TOPSIS memilih ${topsisWinner.name}, sedangkan SAW memilih ${sawWinner.name} (ρ = ${spearmanRho.toFixed(3)}). SAW menjumlahkan nilai normalisasi berbobot. TOPSIS menilai kedekatan ke kondisi ideal terbaik sekaligus jarak dari kondisi terburuk. Perbedaan normalisasi dan penggabungan nilai dapat menghasilkan peringkat berbeda, meskipun data dan bobot sama. Bobot terbesar: ${dominantLabel}. Periksa kontribusi dan jarak pada Bedah Rumus untuk menjelaskan hasil ini.`;
  } else {
    insightTitle = 'Menunggu Kandidat Lokasi';
    insightSummary = 'Tambahkan minimal satu kandidat lokasi untuk membandingkan peringkat AHP–TOPSIS dan AHP–SAW.';
  }

  return {
    rows,
    topsisWinner,
    sawWinner,
    top1Match,
    exactAgreementCount,
    rankAgreementPct,
    spearmanRho,
    insightTitle,
    insightSummary,
  };
}
