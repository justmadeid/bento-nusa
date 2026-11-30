import {useState} from 'react';
import {AlertTriangle, CheckCircle2, RotateCcw, Sliders} from 'lucide-react';
import type {AHPResult, Criterion, WeightMode} from '../types/dss';
import {SCENARIO_PRESETS} from '../data/katsuNusaData';
import {
  formatSaatyRatio,
  saatyValueToSliderIndex,
  sliderIndexToSaatyValue,
} from '../engine/dss';

interface WeightControllerProps {
  criteria: Criterion[];
  ahpMatrix: number[][];
  ahpResult: AHPResult;
  weightMode: WeightMode;
  quickWeights: Record<string, number>;
  activeWeights: Record<string, number>;
  activePresetId: string | null;
  onChangeWeightMode: (mode: WeightMode) => void;
  onUpdatePairwise: (rowIdx: number, colIdx: number, val: number) => void;
  onUpdateQuickWeight: (criterionId: string, value: number) => void;
  onToggleCriterion: (criterionId: string) => void;
  onApplyPreset: (presetId: string) => void;
  onResetWeights: () => void;
}

export function WeightController({
  criteria,
  ahpMatrix,
  ahpResult,
  weightMode,
  quickWeights,
  activeWeights,
  activePresetId,
  onChangeWeightMode,
  onUpdatePairwise,
  onUpdateQuickWeight,
  onToggleCriterion,
  onApplyPreset,
  onResetWeights,
}: WeightControllerProps) {
  const [showMatrixPreview, setShowMatrixPreview] = useState(false);

  const activeCriteriaWithIndex = criteria
    .map((c, idx) => ({criterion: c, idx}))
    .filter((item) => item.criterion.active);

  const pairs: {
    left: Criterion;
    leftIdx: number;
    right: Criterion;
    rightIdx: number;
    val: number;
  }[] = [];

  for (let i = 0; i < activeCriteriaWithIndex.length; i++) {
    for (let j = i + 1; j < activeCriteriaWithIndex.length; j++) {
      const a = activeCriteriaWithIndex[i];
      const b = activeCriteriaWithIndex[j];
      pairs.push({
        left: a.criterion,
        leftIdx: a.idx,
        right: b.criterion,
        rightIdx: b.idx,
        val: ahpMatrix[a.idx]?.[b.idx] ?? 1,
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Scenario Presets */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Konfigurasi Bobot &amp; Prioritas Kriteria
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Sesuaikan bobot prioritas bisnis melalui Matriks Perbandingan AHP
              (dengan uji konsistensi) atau Slider Persentase Langsung.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetWeights}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors self-start lg:self-auto whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bobot Default</span>
          </button>
        </div>

        {/* 1-Click Scenario Presets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SCENARIO_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id && weightMode === 'ahp';
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-amber-50/70 border-amber-500 text-slate-900'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{preset.name}</span>
                  {isSelected && (
                    <span className="text-xs font-semibold text-amber-700">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {preset.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Criteria Toggle & Live Weight Allocation */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Kriteria Evaluasi &amp; Distribusi Bobot Aktif
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Minimal 2 kriteria harus aktif. Perubahan langsung memperbarui
              TOPSIS dan SAW.
            </p>
          </div>
          <div className="text-xs font-mono-tabular text-slate-600">
            Total Bobot:{' '}
            <strong className="text-slate-900">
              {(
                Object.values(activeWeights).reduce((a, b) => a + b, 0) * 100
              ).toFixed(1)}
              %
            </strong>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {criteria.map((c) => {
            const w = activeWeights[c.id] ?? 0;
            const activeCount = criteria.filter((item) => item.active).length;
            const canDisable = !c.active || activeCount > 2;
            return (
              <div
                key={c.id}
                className={`p-3.5 rounded-lg border transition-colors ${
                  c.active
                    ? 'bg-white border-slate-200'
                    : 'bg-slate-50 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={c.active}
                      disabled={!canDisable}
                      onChange={() => onToggleCriterion(c.id)}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer disabled:cursor-not-allowed"
                    />
                    <span className="text-sm font-semibold text-slate-900">
                      {c.code} · {c.shortName}
                    </span>
                  </label>
                  <span className="font-mono-tabular text-sm font-bold text-amber-700">
                    {(w * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                  <span>{c.type === 'benefit' ? 'Benefit (Maks)' : 'Cost (Min)'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{c.unit}</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 transition-all duration-200"
                    style={{width: `${Math.min(100, w * 100)}%`}}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dual-Mode Weight Controller */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div
            role="tablist"
            aria-label="Mode Pengaturan Bobot"
            className="inline-flex p-1 bg-slate-100 rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={weightMode === 'ahp'}
              onClick={() => onChangeWeightMode('ahp')}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                weightMode === 'ahp'
                  ? 'bg-white text-slate-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mode AHP Standar (Pairwise)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={weightMode === 'quick'}
              onClick={() => onChangeWeightMode('quick')}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                weightMode === 'quick'
                  ? 'bg-white text-slate-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mode Simulasi Cepat (%)
            </button>
          </div>

          {weightMode === 'ahp' && (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border ${
                ahpResult.isConsistent
                  ? 'bg-green-50 border-green-200 text-green-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {ahpResult.isConsistent ? (
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span className="font-mono-tabular">
                {ahpResult.isConsistent ? 'KONSISTEN' : 'TIDAK KONSISTEN'} · CR ={' '}
                {ahpResult.cr.toFixed(4)} {ahpResult.isConsistent ? '≤' : '>'} 0,10
              </span>
            </div>
          )}
        </div>

        {weightMode === 'ahp' ? (
          <div className="space-y-5">
            {!ahpResult.isConsistent && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-sm text-red-900">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    Peringatan Konsistensi Rasio (CR = {ahpResult.cr.toFixed(3)})
                  </div>
                  <p className="text-xs text-red-800 mt-0.5">
                    Perbandingan berpasangan saat ini mengandung kontradiksi
                    logika (CR &gt; 0,10). Selaraskan slider antar pasangan
                    kriteria atau gunakan salah satu preset skenario agar bobot
                    AHP valid secara metodologis.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Geser ke kiri untuk memprioritaskan kriteria kiri, atau ke kanan
                untuk kriteria kanan (Skala Saaty 1–9).
              </span>
              <button
                type="button"
                onClick={() => setShowMatrixPreview((v) => !v)}
                className="text-amber-700 hover:text-amber-800 font-medium whitespace-nowrap"
              >
                {showMatrixPreview ? 'Sembunyikan Matriks A' : 'Pratinjau Matriks A'}
              </button>
            </div>

            {showMatrixPreview && (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-xs text-right font-mono-tabular">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3 text-left">Matriks A</th>
                      {activeCriteriaWithIndex.map(({criterion}) => (
                        <th key={criterion.id} className="py-2 px-3">
                          {criterion.code}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeCriteriaWithIndex.map(({criterion}, rIdx) => (
                      <tr key={criterion.id}>
                        <td className="py-2 px-3 text-left font-semibold text-slate-800">
                          {criterion.code}
                        </td>
                        {activeCriteriaWithIndex.map((col, cIdx) => (
                          <td key={col.criterion.id} className="py-2 px-3 text-slate-700">
                            {formatSaatyRatio(ahpResult.matrix[rIdx]?.[cIdx] ?? 1)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {pairs.map((pair) => {
                const sliderIdx = saatyValueToSliderIndex(pair.val);
                const labelText =
                  sliderIdx === 0
                    ? 'Sama penting (1 : 1)'
                    : sliderIdx < 0
                    ? `${pair.left.code} lebih penting ${Math.abs(sliderIdx) + 1}×`
                    : `${pair.right.code} lebih penting ${sliderIdx + 1}×`;

                return (
                  <div
                    key={`${pair.left.id}-${pair.right.id}`}
                    className="p-4 border border-slate-200 rounded-lg bg-slate-50/50 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          sliderIdx < 0 ? 'text-amber-700' : 'text-slate-800'
                        }`}
                      >
                        {pair.left.code} · {pair.left.shortName}
                      </span>
                      <span className="font-mono-tabular text-slate-600">
                        {labelText}
                      </span>
                      <span
                        className={`font-semibold ${
                          sliderIdx > 0 ? 'text-amber-700' : 'text-slate-800'
                        }`}
                      >
                        {pair.right.code} · {pair.right.shortName}
                      </span>
                    </div>

                    <input
                      type="range"
                      min={-8}
                      max={8}
                      step={1}
                      value={sliderIdx}
                      aria-label={`Perbandingan ${pair.left.name} vs ${pair.right.name}`}
                      onChange={(e) => {
                        const nextVal = sliderIndexToSaatyValue(
                          Number(e.target.value)
                        );
                        onUpdatePairwise(pair.leftIdx, pair.rightIdx, nextVal);
                      }}
                      className="w-full dss-slider"
                    />

                    <div className="flex justify-between text-[10px] font-mono-tabular text-slate-400">
                      <span>9</span>
                      <span>7</span>
                      <span>5</span>
                      <span>3</span>
                      <span className="text-slate-600 font-semibold">1</span>
                      <span>3</span>
                      <span>5</span>
                      <span>7</span>
                      <span>9</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Sliders className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Geser persentase langsung untuk simulasi cepat. Sistem otomatis
                menormalisasi total bobot ke 100%.
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeCriteriaWithIndex.map(({criterion}) => {
                const rawVal = quickWeights[criterion.id] ?? 0;
                const normPct = (activeWeights[criterion.id] ?? 0) * 100;
                return (
                  <div
                    key={criterion.id}
                    className="p-4 border border-slate-200 rounded-lg bg-slate-50/60 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`quick-weight-${criterion.id}`}
                        className="text-sm font-semibold text-slate-900"
                      >
                        {criterion.code} · {criterion.name}
                      </label>
                      <span className="font-mono-tabular text-sm font-bold text-amber-700">
                        {normPct.toFixed(1)}%
                      </span>
                    </div>
                    <input
                      id={`quick-weight-${criterion.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round(rawVal)}
                      onChange={(e) =>
                        onUpdateQuickWeight(criterion.id, Number(e.target.value))
                      }
                      className="w-full dss-slider"
                    />
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>{criterion.description}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
