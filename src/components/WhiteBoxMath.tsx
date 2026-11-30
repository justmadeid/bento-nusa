import {useState} from 'react';
import {CheckCircle2, AlertTriangle} from 'lucide-react';
import type {
  AHPResult,
  Criterion,
  RukoCandidate,
  SAWResult,
  TOPSISResult,
  WeightMode,
} from '../types/dss';
import {formatSaatyRatio} from '../engine/dss';

interface WhiteBoxMathProps {
  criteria: Criterion[];
  candidates: RukoCandidate[];
  ahpResult: AHPResult;
  sawResult: SAWResult;
  topsisResult: TOPSISResult;
  weightMode: WeightMode;
  activeWeights: Record<string, number>;
}

type MathSection = 'ahp' | 'saw' | 'topsis';

export function WhiteBoxMath({
  criteria,
  candidates,
  ahpResult,
  sawResult,
  topsisResult,
  weightMode,
  activeWeights,
}: WhiteBoxMathProps) {
  const [section, setSection] = useState<MathSection>('ahp');
  const activeCriteria = criteria.filter((c) => c.active);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Bedah Perhitungan Matematis (White-Box DSS)
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Transparansi penuh seluruh matriks normalisasi, solusi ideal, dan
              vektor bobot secara real-time.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Tahapan Perhitungan Matematis"
            className="inline-flex p-1 bg-slate-100 rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'ahp'}
              onClick={() => setSection('ahp')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                section === 'ahp'
                  ? 'bg-white text-slate-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. Bobot AHP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'saw'}
              onClick={() => setSection('saw')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                section === 'saw'
                  ? 'bg-white text-teal-800 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2A. Hybrid AHP–SAW
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'topsis'}
              onClick={() => setSection('topsis')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                section === 'topsis'
                  ? 'bg-white text-blue-800 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2B. Hybrid AHP–TOPSIS
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: AHP */}
      {section === 'ahp' && (
        <div className="space-y-6">
          {weightMode === 'quick' && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900">
              Catatan: Saat ini Anda menggunakan{' '}
              <strong>Mode Simulasi Cepat (%)</strong>. Tabel di bawah tetap
              menampilkan matriks AHP terakhir Anda sebagai referensi, sedangkan
              bobot yang dipakai di TOPSIS &amp; SAW berasal dari slider cepat.
            </div>
          )}

          {/* Consistency Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Eigenvalue (λ max)</div>
              <div className="text-xl font-bold font-mono-tabular text-slate-900 mt-1">
                {ahpResult.lambdaMax.toFixed(4)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Consistency Index (CI)</div>
              <div className="text-xl font-bold font-mono-tabular text-slate-900 mt-1">
                {ahpResult.ci.toFixed(4)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">
                Random Index (RI, n={activeCriteria.length})
              </div>
              <div className="text-xl font-bold font-mono-tabular text-slate-900 mt-1">
                {ahpResult.ri.toFixed(2)}
              </div>
            </div>
            <div
              className={`border rounded-xl p-4 ${
                ahpResult.isConsistent
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                {ahpResult.isConsistent ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                )}
                <span>Consistency Ratio (CR)</span>
              </div>
              <div
                className={`text-xl font-bold font-mono-tabular mt-1 ${
                  ahpResult.isConsistent ? 'text-green-800' : 'text-red-800'
                }`}
              >
                {ahpResult.cr.toFixed(4)}
              </div>
            </div>
          </div>

          {/* Pairwise Matrix A */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                1.1 Matriks Perbandingan Berpasangan (A)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm font-mono-tabular text-right">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 text-left">Kriteria</th>
                    {activeCriteria.map((c) => (
                      <th key={c.id} className="py-2.5 px-4">
                        {c.code}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeCriteria.map((rowC, rIdx) => (
                    <tr key={rowC.id}>
                      <td className="py-2.5 px-4 text-left font-semibold text-slate-900">
                        {rowC.code} · {rowC.shortName}
                      </td>
                      {activeCriteria.map((colC, cIdx) => (
                        <td key={colC.id} className="py-2.5 px-4 text-slate-700">
                          {formatSaatyRatio(ahpResult.matrix[rIdx]?.[cIdx] ?? 1)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                    <td className="py-2.5 px-4 text-left">Jumlah Kolom</td>
                    {ahpResult.columnSums.map((sum, idx) => (
                      <td key={activeCriteria[idx]?.id ?? idx} className="py-2.5 px-4">
                        {sum.toFixed(3)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Normalized AHP Matrix & Eigen Vector */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                1.2 Matriks Normalisasi AHP &amp; Vektor Bobot Prioritas (w)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm font-mono-tabular text-right">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 text-left">Kriteria</th>
                    {activeCriteria.map((c) => (
                      <th key={c.id} className="py-2.5 px-4">
                        {c.code}
                      </th>
                    ))}
                    <th className="py-2.5 px-4 text-amber-700">Bobot AHP (w)</th>
                    <th className="py-2.5 px-4 text-slate-700">Bobot Aktif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeCriteria.map((rowC, rIdx) => (
                    <tr key={rowC.id}>
                      <td className="py-2.5 px-4 text-left font-semibold text-slate-900">
                        {rowC.code} · {rowC.shortName}
                      </td>
                      {activeCriteria.map((colC, cIdx) => (
                        <td key={colC.id} className="py-2.5 px-4 text-slate-600">
                          {(ahpResult.normalizedMatrix[rIdx]?.[cIdx] ?? 0).toFixed(4)}
                        </td>
                      ))}
                      <td className="py-2.5 px-4 font-bold text-amber-700">
                        {(ahpResult.weightVector[rIdx] ?? 0).toFixed(4)}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">
                        {((activeWeights[rowC.id] ?? 0) * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2A: SAW */}
      {section === 'saw' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                2A.1 Matriks Keputusan Mentah (X) &amp; Nilai Ekstrem (Min / Max)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm font-mono-tabular text-right">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 text-left">Alternatif</th>
                    {activeCriteria.map((c) => (
                      <th key={c.id} className="py-2.5 px-4">
                        {c.code} ({c.type === 'benefit' ? 'Max' : 'Min'})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {candidates.map((cand) => (
                    <tr key={cand.id}>
                      <td className="py-2.5 px-4 text-left font-semibold text-slate-900">
                        {cand.id} · {cand.name}
                      </td>
                      {activeCriteria.map((c) => (
                        <td key={c.id} className="py-2.5 px-4 text-slate-700">
                          {cand.scores[c.id]}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-teal-50/60 font-semibold text-teal-900 border-t border-teal-200">
                    <td className="py-2.5 px-4 text-left">Acuan Normalisasi</td>
                    {activeCriteria.map((c) => {
                      const ext = sawResult.criteriaExtremes[c.id];
                      const target = c.type === 'benefit' ? ext?.max : ext?.min;
                      return (
                        <td key={c.id} className="py-2.5 px-4">
                          {c.type === 'benefit' ? 'max=' : 'min='}
                          {target}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                2A.2 Matriks Normalisasi (R SAW) &amp; Skor Preferensi Akhir (V SAW)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm font-mono-tabular text-right">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 text-left">Alternatif</th>
                    {activeCriteria.map((c) => (
                      <th key={c.id} className="py-2.5 px-4">
                        r({c.code})
                      </th>
                    ))}
                    <th className="py-2.5 px-4 text-teal-700">Skor V (SAW)</th>
                    <th className="py-2.5 px-4 text-center text-teal-700">Rank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sawResult.rankedRows.map((row) => {
                    const cand = candidates.find((c) => c.id === row.candidateId);
                    return (
                      <tr key={row.candidateId}>
                        <td className="py-2.5 px-4 text-left font-semibold text-slate-900">
                          {row.candidateId} · {cand?.name}
                        </td>
                        {activeCriteria.map((c) => (
                          <td key={c.id} className="py-2.5 px-4 text-slate-600">
                            {(row.normalizedScores[c.id] ?? 0).toFixed(4)}
                          </td>
                        ))}
                        <td className="py-2.5 px-4 font-bold text-teal-700">
                          {row.score.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-teal-800">
                          #{row.rank}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2B: TOPSIS */}
      {section === 'topsis' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                2B.1 Matriks Keputusan Ternormalisasi Terbobot (Y = w · R) &amp;
                Solusi Ideal (A+ / A-)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm font-mono-tabular text-right">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 text-left">Alternatif</th>
                    {activeCriteria.map((c) => (
                      <th key={c.id} className="py-2.5 px-4">
                        y({c.code})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topsisResult.rows.map((row) => {
                    const cand = candidates.find((c) => c.id === row.candidateId);
                    return (
                      <tr key={row.candidateId}>
                        <td className="py-2.5 px-4 text-left font-semibold text-slate-900">
                          {row.candidateId} · {cand?.name}
                        </td>
                        {activeCriteria.map((c) => (
                          <td key={c.id} className="py-2.5 px-4 text-slate-600">
                            {(row.weightedScores[c.id] ?? 0).toFixed(4)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  <tr className="bg-blue-50/70 font-semibold text-blue-900 border-t border-blue-200">
                    <td className="py-2.5 px-4 text-left">
                      Solusi Ideal Positif (A+)
                    </td>
                    {activeCriteria.map((c) => (
                      <td key={c.id} className="py-2.5 px-4">
                        {(topsisResult.idealPositive[c.id] ?? 0).toFixed(4)}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-slate-100 font-semibold text-slate-800">
                    <td className="py-2.5 px-4 text-left">
                      Solusi Ideal Negatif (A-)
                    </td>
                    {activeCriteria.map((c) => (
                      <td key={c.id} className="py-2.5 px-4">
                        {(topsisResult.idealNegative[c.id] ?? 0).toFixed(4)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                2B.2 Jarak Solusi Ideal (D+ / D-) &amp; Nilai Preferensi Akhir (V
                TOPSIS)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm font-mono-tabular text-right">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 text-left">Alternatif</th>
                    <th className="py-2.5 px-4">Jarak Ideal Positif (D+)</th>
                    <th className="py-2.5 px-4">Jarak Ideal Negatif (D-)</th>
                    <th className="py-2.5 px-4 text-blue-700">
                      Kedekatan Relatif (V)
                    </th>
                    <th className="py-2.5 px-4 text-center text-blue-700">
                      Rank
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topsisResult.rankedRows.map((row) => {
                    const cand = candidates.find((c) => c.id === row.candidateId);
                    return (
                      <tr key={row.candidateId}>
                        <td className="py-2.5 px-4 text-left font-semibold text-slate-900">
                          {row.candidateId} · {cand?.name}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          {row.distPositive.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          {row.distNegative.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-blue-700">
                          {row.score.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-blue-800">
                          #{row.rank}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
