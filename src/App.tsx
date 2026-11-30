/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  DEFAULT_AHP_MATRIX,
  INITIAL_CANDIDATES,
  INITIAL_CRITERIA,
  SCENARIO_PRESETS,
} from './data/katsuNusaData';
import {
  compareModels,
  computeAHP,
  computeSAW,
  computeTOPSIS,
  normalizeQuickWeights,
} from './engine/dss';
import type {
  Criterion,
  RukoCandidate,
  WeightMode,
  WorkspaceTab,
} from './types/dss';
import trainingData from '../examples/data-latihan.json';
import {PitchDeck} from './components/PitchDeck';
import {TopBar} from './components/TopBar';
import {LocationExplorer} from './components/LocationExplorer';
import {WeightController} from './components/WeightController';
import {ComparisonArena} from './components/ComparisonArena';
import {WhiteBoxMath} from './components/WhiteBoxMath';
import {Corridor3DView} from './components/Corridor3DView';

function cloneMatrix(m: number[][]): number[][] {
  return m.map((row) => [...row]);
}

// A separate, reproducible learning dataset; the original dataset remains the default.
const isTrainingDataset = new URLSearchParams(window.location.search).get('dataset') === 'latihan';
const startingCandidates: RukoCandidate[] = isTrainingDataset
  ? trainingData.candidates as RukoCandidate[]
  : INITIAL_CANDIDATES;
const startingCandidateId = isTrainingDataset ? 'L3' : 'B2';

export default function App() {
  const [showDeck, setShowDeck] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('explore');
  const [criteria, setCriteria] = useState<Criterion[]>(() =>
    INITIAL_CRITERIA.map((c) => ({...c}))
  );
  const [candidates, setCandidates] = useState<RukoCandidate[]>(() =>
    startingCandidates.map((c) => ({...c, scores: {...c.scores}}))
  );
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(startingCandidateId);
  const [ahpMatrix, setAhpMatrix] = useState<number[][]>(() =>
    cloneMatrix(DEFAULT_AHP_MATRIX)
  );
  const [weightMode, setWeightMode] = useState<WeightMode>('ahp');
  const [activePresetId, setActivePresetId] = useState<string | null>('balanced');
  const [quickWeights, setQuickWeights] = useState<Record<string, number>>(() => {
    const initAhp = computeAHP(DEFAULT_AHP_MATRIX, INITIAL_CRITERIA);
    const map: Record<string, number> = {};
    INITIAL_CRITERIA.forEach((c) => {
      map[c.id] = Math.round((initAhp.weights[c.id] ?? 0) * 100);
    });
    return map;
  });

  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => {
      setQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  // Core White-Box Computations
  const ahpResult = useMemo(
    () => computeAHP(ahpMatrix, criteria),
    [ahpMatrix, criteria]
  );

  const activeWeights = useMemo(() => {
    if (weightMode === 'ahp') {
      return ahpResult.weights;
    }
    return normalizeQuickWeights(quickWeights, criteria);
  }, [weightMode, ahpResult.weights, quickWeights, criteria]);

  const sawResult = useMemo(
    () => computeSAW(candidates, criteria, activeWeights),
    [candidates, criteria, activeWeights]
  );

  const topsisResult = useMemo(
    () => computeTOPSIS(candidates, criteria, activeWeights),
    [candidates, criteria, activeWeights]
  );

  const comparison = useMemo(
    () =>
      compareModels(
        topsisResult,
        sawResult,
        candidates,
        criteria,
        activeWeights
      ),
    [topsisResult, sawResult, candidates, criteria, activeWeights]
  );

  // Handlers
  const handleUpdatePairwise = useCallback(
    (rowIdx: number, colIdx: number, val: number) => {
      setActivePresetId(null);
      setAhpMatrix((prev) => {
        const next = cloneMatrix(prev);
        next[rowIdx][colIdx] = val;
        next[colIdx][rowIdx] = 1 / val;
        return next;
      });
    },
    []
  );

  const handleUpdateQuickWeight = useCallback(
    (criterionId: string, value: number) => {
      setActivePresetId(null);
      setQuickWeights((prev) => ({
        ...prev,
        [criterionId]: value,
      }));
    },
    []
  );

  const handleToggleCriterion = useCallback((criterionId: string) => {
    setCriteria((prev) => {
      const activeCount = prev.filter((c) => c.active).length;
      return prev.map((c) => {
        if (c.id !== criterionId) return c;
        if (c.active && activeCount <= 2) return c;
        return {...c, active: !c.active};
      });
    });
  }, []);

  const handleApplyPreset = useCallback((presetId: string) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setWeightMode('ahp');
    setActivePresetId(preset.id);
    setAhpMatrix(cloneMatrix(preset.matrix));
    const computed = computeAHP(preset.matrix, INITIAL_CRITERIA);
    const nextQuick: Record<string, number> = {};
    INITIAL_CRITERIA.forEach((c) => {
      nextQuick[c.id] = Math.round((computed.weights[c.id] ?? 0) * 100);
    });
    setQuickWeights(nextQuick);
  }, []);

  const handleResetWeights = useCallback(() => {
    setCriteria((prev) => prev.map((c) => ({...c, active: true})));
    handleApplyPreset('balanced');
  }, [handleApplyPreset]);

  const handleUpdateCandidateScore = useCallback(
    (candidateId: string, criterionId: string, value: number) => {
      setCandidates((prev) =>
        prev.map((cand) =>
          cand.id === candidateId
            ? {...cand, scores: {...cand.scores, [criterionId]: value}}
            : cand
        )
      );
    },
    []
  );

  const handleAddCandidate = useCallback((candidate: RukoCandidate) => {
    setCandidates((prev) => [...prev, candidate]);
  }, []);

  const handleDeleteCandidate = useCallback(
    (candidateId: string) => {
      setCandidates((prev) => {
        const next = prev.filter((c) => c.id !== candidateId);
        if (selectedCandidateId === candidateId && next[0]) {
          setSelectedCandidateId(next[0].id);
        }
        return next;
      });
    },
    [selectedCandidateId]
  );

  const handleResetAll = useCallback(() => {
    setCriteria(INITIAL_CRITERIA.map((c) => ({...c})));
    setCandidates(
      startingCandidates.map((c) => ({...c, scores: {...c.scores}}))
    );
    setSelectedCandidateId(startingCandidateId);
    handleApplyPreset('balanced');
  }, [handleApplyPreset]);

  const handleExportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      brand: 'BentoNusa',
      weightMode,
      ahpConsistencyRatio: Number(ahpResult.cr.toFixed(4)),
      ahpIsConsistent: ahpResult.isConsistent,
      activeWeights,
      topsisWinner: comparison.topsisWinner?.id ?? null,
      sawWinner: comparison.sawWinner?.id ?? null,
      spearmanRho: Number(comparison.spearmanRho.toFixed(4)),
      rankings: comparison.rows.map((r) => ({
        id: r.candidate.id,
        name: r.candidate.name,
        city: r.candidate.city,
        campus: r.candidate.campus,
        topsisRank: r.topsisRank,
        topsisScore: Number(r.topsisScore.toFixed(4)),
        sawRank: r.sawRank,
        sawScore: Number(r.sawScore.toFixed(4)),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bentonusa-spkc-ringkasan.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [weightMode, ahpResult, activeWeights, comparison]);

  const handleOpen3D = useCallback((candidateId: string) => {
    setSelectedCandidateId(candidateId);
    setActiveTab('corridor3d');
  }, []);

  const quotaBanner = quotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (showDeck) {
    return (
      <>
        {quotaBanner}
        <PitchDeck
          onStartSimulation={(initialTab) => {
            if (initialTab) setActiveTab(initialTab);
            setShowDeck(false);
          }}
        />
      </>
    );
  }

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col"
      data-state="workspace"
      data-active-tab={activeTab}
    >
      {quotaBanner}

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenDeck={() => setShowDeck(true)}
      />

      {isTrainingDataset && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-950 text-center">
          Data latihan fiktif · Empat ruko untuk belajar perhitungan, bukan hasil survei.{' '}
          <a className="underline font-semibold" href="/?autostart=1">Kembali ke data bawaan</a>
        </div>
      )}

      {/* Live Decision Summary Strip */}
      <div className="bg-white border-b border-slate-200 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-slate-500">
              Rekomendasi TOPSIS:{' '}
              <strong className="font-mono-tabular text-blue-700">
                {comparison.topsisWinner?.id} · {comparison.topsisWinner?.name}
              </strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              |
            </span>
            <span className="text-slate-500">
              Rekomendasi SAW:{' '}
              <strong className="font-mono-tabular text-teal-700">
                {comparison.sawWinner?.id} · {comparison.sawWinner?.name}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono-tabular">
            <span
              className={
                weightMode === 'ahp'
                  ? ahpResult.isConsistent
                    ? 'text-green-700 font-semibold'
                    : 'text-red-700 font-semibold'
                  : 'text-amber-700 font-semibold'
              }
            >
              {weightMode === 'ahp'
                ? `CR = ${ahpResult.cr.toFixed(3)} (${
                    ahpResult.isConsistent ? 'Konsisten' : 'Tidak Konsisten'
                  })`
                : 'Mode Bobot Cepat (%)'}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-slate-600">
              ρ = {comparison.spearmanRho.toFixed(3)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Workspace Viewport */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'explore' && (
          <LocationExplorer
            candidates={candidates}
            criteria={criteria}
            comparison={comparison}
            selectedCandidateId={selectedCandidateId}
            quotaExceeded={quotaExceeded}
            onSelectCandidate={setSelectedCandidateId}
            onUpdateCandidateScore={handleUpdateCandidateScore}
            onAddCandidate={handleAddCandidate}
            onDeleteCandidate={handleDeleteCandidate}
            onOpen3D={handleOpen3D}
          />
        )}

        {activeTab === 'weights' && (
          <WeightController
            criteria={criteria}
            ahpMatrix={ahpMatrix}
            ahpResult={ahpResult}
            weightMode={weightMode}
            quickWeights={quickWeights}
            activeWeights={activeWeights}
            activePresetId={activePresetId}
            onChangeWeightMode={setWeightMode}
            onUpdatePairwise={handleUpdatePairwise}
            onUpdateQuickWeight={handleUpdateQuickWeight}
            onToggleCriterion={handleToggleCriterion}
            onApplyPreset={handleApplyPreset}
            onResetWeights={handleResetWeights}
          />
        )}

        {activeTab === 'compare' && (
          <ComparisonArena
            comparison={comparison}
            criteria={criteria}
            weights={activeWeights}
            topsis={topsisResult}
            saw={sawResult}
            onSelectCandidate={(id) => {
              setSelectedCandidateId(id);
              setActiveTab('explore');
            }}
            onExportJson={handleExportJson}
            onResetAll={handleResetAll}
          />
        )}

        {activeTab === 'math' && (
          <WhiteBoxMath
            criteria={criteria}
            candidates={candidates}
            ahpResult={ahpResult}
            sawResult={sawResult}
            topsisResult={topsisResult}
            weightMode={weightMode}
            activeWeights={activeWeights}
          />
        )}

        {activeTab === 'corridor3d' && (
          <Corridor3DView
            candidates={candidates}
            comparison={comparison}
            selectedCandidateId={selectedCandidateId}
            onSelectCandidate={setSelectedCandidateId}
          />
        )}
      </main>
    </div>
  );
}
