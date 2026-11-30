import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAHP,
  computeSAW,
  computeTOPSIS,
  compareModels,
  normalizeQuickWeights,
  sliderIndexToSaatyValue,
  saatyValueToSliderIndex,
} from './dss';
import {
  DEFAULT_AHP_MATRIX,
  INITIAL_CANDIDATES,
  INITIAL_CRITERIA,
  SCENARIO_PRESETS,
} from '../data/katsuNusaData';

test('default AHP matrix produces consistent CR <= 0.10 and weights sum to 1', () => {
  const ahp = computeAHP(DEFAULT_AHP_MATRIX, INITIAL_CRITERIA);
  const weightSum = Object.values(ahp.weights).reduce((a, b) => a + b, 0);

  assert.ok(Math.abs(weightSum - 1) < 1e-9, `Expected weights sum to 1, got ${weightSum}`);
  assert.ok(ahp.cr <= 0.1, `Expected CR <= 0.10, got ${ahp.cr}`);
  assert.ok(ahp.cr < 0.04, `Expected default CR below 0.04, got ${ahp.cr}`);
  assert.equal(ahp.isConsistent, true);
  // C2 (Kepadatan Mahasiswa) should have the highest weight in default matrix
  assert.ok(ahp.weights.C2 > ahp.weights.C1);
  assert.ok(ahp.weights.C2 > ahp.weights.C3);
});

test('extreme contradictory pairwise comparisons trigger CR > 0.10 inconsistent state', () => {
  const badMatrix = DEFAULT_AHP_MATRIX.map((row) => [...row]);
  // Create strong circular inconsistency: C1 >> C2, C2 >> C3, C3 >> C1
  badMatrix[0][1] = 9;
  badMatrix[1][0] = 1 / 9;
  badMatrix[1][2] = 9;
  badMatrix[2][1] = 1 / 9;
  badMatrix[2][0] = 9;
  badMatrix[0][2] = 1 / 9;

  const ahp = computeAHP(badMatrix, INITIAL_CRITERIA);
  assert.ok(ahp.cr > 0.1, `Expected CR > 0.10 for inconsistent matrix, got ${ahp.cr}`);
  assert.equal(ahp.isConsistent, false);
});

test('all scenario presets maintain CR <= 0.10', () => {
  for (const preset of SCENARIO_PRESETS) {
    const ahp = computeAHP(preset.matrix, INITIAL_CRITERIA);
    assert.equal(
      ahp.isConsistent,
      true,
      `Preset ${preset.id} should be consistent, got CR=${ahp.cr}`
    );
  }
});

test('SAW and TOPSIS produce valid scores in [0, 1] and unique ranks 1..8', () => {
  const ahp = computeAHP(DEFAULT_AHP_MATRIX, INITIAL_CRITERIA);
  const saw = computeSAW(INITIAL_CANDIDATES, INITIAL_CRITERIA, ahp.weights);
  const topsis = computeTOPSIS(INITIAL_CANDIDATES, INITIAL_CRITERIA, ahp.weights);

  assert.equal(saw.rankedRows.length, 8);
  assert.equal(topsis.rankedRows.length, 8);

  saw.rankedRows.forEach((row, idx) => {
    assert.equal(row.rank, idx + 1);
    assert.ok(row.score > 0 && row.score <= 1.00001);
  });

  topsis.rankedRows.forEach((row, idx) => {
    assert.equal(row.rank, idx + 1);
    assert.ok(row.score >= 0 && row.score <= 1.00001);
  });
});

test('frugal preset shifts top ranking toward lower-rent candidates compared to volume preset', () => {
  const frugalPreset = SCENARIO_PRESETS.find((p) => p.id === 'frugal')!;
  const volumePreset = SCENARIO_PRESETS.find((p) => p.id === 'volume')!;

  const ahpFrugal = computeAHP(frugalPreset.matrix, INITIAL_CRITERIA);
  const ahpVolume = computeAHP(volumePreset.matrix, INITIAL_CRITERIA);

  const topsisFrugal = computeTOPSIS(INITIAL_CANDIDATES, INITIAL_CRITERIA, ahpFrugal.weights);
  const topsisVolume = computeTOPSIS(INITIAL_CANDIDATES, INITIAL_CRITERIA, ahpVolume.weights);

  const frugalTopId = topsisFrugal.rankedRows[0].candidateId;
  const volumeTopId = topsisVolume.rankedRows[0].candidateId;

  const frugalTop = INITIAL_CANDIDATES.find((c) => c.id === frugalTopId)!;
  const volumeTop = INITIAL_CANDIDATES.find((c) => c.id === volumeTopId)!;

  assert.ok(
    frugalTop.scores.C1 <= volumeTop.scores.C1,
    `Expected frugal winner (${frugalTop.id}, rent ${frugalTop.scores.C1}) to have <= rent than volume winner (${volumeTop.id}, rent ${volumeTop.scores.C1})`
  );
});

test('disabling a criterion cleanly recomputes AHP, SAW, TOPSIS, and comparison', () => {
  const subsetCriteria = INITIAL_CRITERIA.map((c) =>
    c.id === 'C6' ? {...c, active: false} : c
  );
  const ahp = computeAHP(DEFAULT_AHP_MATRIX, subsetCriteria);
  assert.equal(ahp.weights.C6, 0);
  const activeSum = ahp.activeCriteriaIds.reduce((acc, id) => acc + ahp.weights[id], 0);
  assert.ok(Math.abs(activeSum - 1) < 1e-9);

  const saw = computeSAW(INITIAL_CANDIDATES, subsetCriteria, ahp.weights);
  const topsis = computeTOPSIS(INITIAL_CANDIDATES, subsetCriteria, ahp.weights);
  const comp = compareModels(topsis, saw, INITIAL_CANDIDATES, subsetCriteria, ahp.weights);

  assert.equal(comp.rows.length, 8);
  assert.ok(comp.spearmanRho >= -1 && comp.spearmanRho <= 1);
});

test('quick weight normalizer and Saaty slider helpers behave symmetrically', () => {
  const normalized = normalizeQuickWeights(
    {C1: 50, C2: 50, C3: 0, C4: 0, C5: 0, C6: 0},
    INITIAL_CRITERIA
  );
  assert.ok(Math.abs(normalized.C1 - 0.5) < 1e-9);
  assert.ok(Math.abs(normalized.C2 - 0.5) < 1e-9);

  for (let idx = -8; idx <= 8; idx++) {
    const saaty = sliderIndexToSaatyValue(idx);
    const back = saatyValueToSliderIndex(saaty);
    assert.equal(back, idx);
  }
});
