import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CalculationGuide, type CalculationGuideProps} from './CalculationGuide';
import {INITIAL_CRITERIA, DEFAULT_AHP_MATRIX} from '../data/katsuNusaData';
import {computeAHP, computeSAW, computeTOPSIS, normalizeQuickWeights} from '../engine/dss';
import data from '../../examples/data-latihan.json';
import type {RukoCandidate} from '../types/dss';
const candidates = data.candidates as RukoCandidate[];
function props(active = INITIAL_CRITERIA, quick = false): CalculationGuideProps {
  const ahpResult = computeAHP(DEFAULT_AHP_MATRIX, active);
  const activeWeights = quick ? normalizeQuickWeights({C1: 100}, active) : ahpResult.weights;
  return {section:'ahp',criteria:active,candidates,ahpResult,activeWeights,weightMode:quick?'quick':'ahp',sawResult:computeSAW(candidates,active,activeWeights),topsisResult:computeTOPSIS(candidates,active,activeWeights)};
}
const render = (p:CalculationGuideProps) => renderToStaticMarkup(createElement(CalculationGuide,p));
test('explains AHP column normalization and the actual consistency result',()=> {
  const html = render(props());
  assert.match(html,/0,005945/);
  assert.match(html,/2,916667/);
  assert.match(html,/15 pasangan unik/);
});
test('SAW and TOPSIS examples show computed training scores for L1',()=> {
  assert.match(render({...props(),section:'saw'}),/0,787258/);
  assert.match(render({...props(),section:'topsis'}),/0,559675/);
});
test('quick weights use active weights instead of the reference AHP weights',()=> {
  const html = render({...props(INITIAL_CRITERIA,true),section:'saw'});
  assert.match(html,/Mode bobot cepat aktif/);
  assert.match(html,/100%/);
  assert.match(html,/normalisasi proporsi bobot cepat/);
});
test('disabled default selectors fall back to active criteria without invalid values',()=> {
  const p=props(INITIAL_CRITERIA.map(c=>({...c,active:c.id==='C3'||c.id==='C5'})));
  const html=render(p);
  assert.match(html,/RI = 0/);
  assert.doesNotMatch(html,/NaN|undefined|Infinity/);
  assert.doesNotMatch(html,/value="C1"/);
});
test('handles no candidates and all-zero TOPSIS distances',()=> {
  const p=props();
  assert.match(render({...p,section:'topsis',candidates:[]}),/Tambahkan kandidat/);
  const identical=candidates.map(c=>({...c,scores:{...candidates[0].scores}}));
  assert.match(render({...p,section:'topsis',candidates:identical,topsisResult:computeTOPSIS(identical,p.criteria,p.activeWeights)}),/sama-sama nol/);
});
