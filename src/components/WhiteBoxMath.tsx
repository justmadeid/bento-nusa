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
import {ExplainNumber} from './ExplainNumber';
import {CalculationGuide} from './CalculationGuide';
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

const f = (v: number) => v.toLocaleString('id-ID', {maximumFractionDigits: 6});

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

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">Klik angka bergaris titik di tabel untuk melihat asal data, rumus, dan langkah hitungnya.</p>
      <details className="rounded-xl border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold text-slate-700">Buka panduan perhitungan lengkap</summary>
      <div className="mt-4"><CalculationGuide
        section={section}
        criteria={criteria}
        candidates={candidates}
        ahpResult={ahpResult}
        sawResult={sawResult}
        topsisResult={topsisResult}
        weightMode={weightMode}
        activeWeights={activeWeights}
      /></div>
      </details>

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
              <div className="text-xs text-slate-500">Estimasi eigenvalue (λ max)</div>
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
                          <ExplainNumber title={`Perbandingan ${rowC.code} terhadap ${colC.code}`} formula="aᵢᵢ = 1; aⱼᵢ = 1 / aᵢⱼ" calculation={rIdx === cIdx ? 'Kriteria dibanding dirinya sendiri selalu bernilai 1 (sama penting).' : `Nilai ${f(ahpResult.matrix[rIdx][cIdx])} berasal dari penilaian pasangan atau preset pada menu Bobot AHP. Nilai > 1 mengutamakan ${rowC.code}; nilai < 1 mengutamakan ${colC.code}. Pasangan terbalik = 1 / ${f(ahpResult.matrix[rIdx][cIdx])} = ${f(ahpResult.matrix[cIdx][rIdx])}.`} note="Ini input penilaian kepentingan, bukan hasil perhitungan data ruko.">{formatSaatyRatio(ahpResult.matrix[rIdx]?.[cIdx] ?? 1)}</ExplainNumber>
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                    <td className="py-2.5 px-4 text-left">Jumlah Kolom</td>
                    {ahpResult.columnSums.map((sum, idx) => (
                      <td key={activeCriteria[idx]?.id ?? idx} className="py-2.5 px-4">
                        <ExplainNumber title={`Jumlah kolom ${activeCriteria[idx]?.code}`} formula="sⱼ = Σᵢ aᵢⱼ" calculation={`${ahpResult.matrix.map(r => f(r[idx])).join(' + ')} = ${f(sum)}. Semua nilai dalam kolom ini dijumlahkan.`}>{sum.toFixed(3)}</ExplainNumber>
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
                          <ExplainNumber title={`Normalisasi AHP ${rowC.code}, ${colC.code}`} formula="Nᵢⱼ = aᵢⱼ / sⱼ" calculation={`Nilai pasangan ${f(ahpResult.matrix[rIdx][cIdx])} dibagi jumlah kolom ${colC.code} (${f(ahpResult.columnSums[cIdx])}).
${f(ahpResult.matrix[rIdx][cIdx])} / ${f(ahpResult.columnSums[cIdx])} = ${f(ahpResult.normalizedMatrix[rIdx][cIdx])}.`}>{(ahpResult.normalizedMatrix[rIdx]?.[cIdx] ?? 0).toFixed(4)}</ExplainNumber>
                        </td>
                      ))}
                      <td className="py-2.5 px-4 font-bold text-amber-700">
                        <ExplainNumber title={`Bobot AHP ${rowC.code}`} formula="wᵢ = Σⱼ Nᵢⱼ / n" calculation={`Rata-rata baris normalisasi ${rowC.code}:
(${ahpResult.normalizedMatrix[rIdx].map(f).join(' + ')}) / ${activeCriteria.length} = ${f(ahpResult.weightVector[rIdx])}.`} note="Pendekatan rata-rata baris; bobot dinormalisasi kembali agar totalnya 1.">{(ahpResult.weightVector[rIdx] ?? 0).toFixed(4)}</ExplainNumber>
                      </td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">
                        <ExplainNumber title={`Bobot aktif ${rowC.code}`} formula={weightMode === 'quick' ? 'wⱼ = proporsi slider / total proporsi aktif' : 'Persentase = wⱼ AHP × 100%'} calculation={`Bobot yang dipakai SAW dan TOPSIS = ${f(activeWeights[rowC.id] ?? 0)} × 100% = ${f((activeWeights[rowC.id] ?? 0) * 100)}%.`} note={weightMode === 'quick' ? 'Berasal dari slider Mode Cepat, dinormalisasi terhadap kriteria aktif. Jika semua proporsi nol, bobot dibagi rata.' : 'Berasal dari kolom Bobot AHP pada baris ini.'}>{((activeWeights[rowC.id] ?? 0) * 100).toFixed(1)}%</ExplainNumber>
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
                          <ExplainNumber title={`Data ${cand.id}, ${c.code}`} formula="xᵢⱼ = nilai input ruko i pada kriteria j" calculation={`${cand.name}: ${c.name} = ${f(cand.scores[c.id])} ${c.unit}. Berasal dari dataset awal atau Edit Nilai pada menu Lokasi & Peta.`} note={`${c.type === 'benefit' ? 'Benefit: makin tinggi makin baik.' : 'Cost: makin rendah makin baik.'} Angka input tidak dihasilkan oleh AHP, SAW, atau TOPSIS.`}>{cand.scores[c.id]}</ExplainNumber>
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
                          <ExplainNumber title={`Acuan SAW ${c.code}`} formula={c.type === 'benefit' ? 'Acuan = max(xⱼ)' : 'Acuan = min(xⱼ)'} calculation={`Nilai seluruh ruko: ${candidates.map(r => `${r.id}: ${f(r.scores[c.id])}`).join('; ')}.
${c.type === 'benefit' ? 'Maksimum' : 'Minimum'} = ${f(target ?? 0)}.`} note="SAW membatasi nilai minimum menjadi 0,000001 untuk menghindari pembagian nol.">{c.type === 'benefit' ? 'max=' : 'min='}{target}</ExplainNumber>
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
                            <ExplainNumber title={`Normalisasi SAW ${row.candidateId}, ${c.code}`} formula={c.type === 'benefit' ? 'rᵢⱼ = xᵢⱼ / max(xⱼ)' : 'rᵢⱼ = min(xⱼ) / xᵢⱼ'} calculation={`${c.type === 'benefit' ? `${f(Math.max(1e-6, cand?.scores[c.id] ?? 1))} / ${f(sawResult.criteriaExtremes[c.id].max)}` : `${f(sawResult.criteriaExtremes[c.id].min)} / ${f(Math.max(1e-6, cand?.scores[c.id] ?? 1))}`} = ${f(row.normalizedScores[c.id])}. Pembanding diambil dari seluruh ruko pada tabel mentah.`} note="Benefit memakai nilai terbesar sebagai pembagi; cost memakai nilai terkecil sebagai pembilang. Nilai nol dibatasi menjadi 0,000001.">{(row.normalizedScores[c.id] ?? 0).toFixed(4)}</ExplainNumber>
                          </td>
                        ))}
                        <td className="py-2.5 px-4 font-bold text-teal-700">
                          <ExplainNumber title={`Skor SAW ${row.candidateId}`} formula="Vᵢ = Σⱼ (wⱼ × rᵢⱼ)" calculation={`${activeCriteria.map(c => `${c.code}: ${f(activeWeights[c.id] ?? 0)} × ${f(row.normalizedScores[c.id])} = ${f(row.weightedScores[c.id])}`).join('\n')}
Jumlah kontribusi = ${f(row.score)}.`} note="Bobot aktif dikalikan nilai normalisasi tiap kriteria, lalu seluruh kontribusi dijumlahkan.">{row.score.toFixed(4)}</ExplainNumber>
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-teal-800">
                          <ExplainNumber title={`Peringkat ${row.candidateId}`} formula="Urutkan skor V dari terbesar ke terkecil" calculation={`${sawResult.rankedRows.map(r => `${r.rank}. ${r.candidateId}: ${f(r.score)}`).join('\n')}`} note="Skor dibandingkan dalam metode yang sama. Skor persis sama saat ini diberi peringkat berurutan mengikuti urutan data.">#{row.rank}</ExplainNumber>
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
                            <ExplainNumber title={`Nilai Y TOPSIS ${row.candidateId}, ${c.code}`} formula="bⱼ = √Σᵢ xᵢⱼ²; rᵢⱼ = xᵢⱼ / bⱼ; yᵢⱼ = wⱼ × rᵢⱼ" calculation={`Pembagi = √(${candidates.map(r => `${f(r.scores[c.id])}²`).join(' + ')}) = ${f(topsisResult.columnNorms[c.id])}.
Normalisasi = ${f(cand?.scores[c.id] ?? 0)} / ${f(topsisResult.columnNorms[c.id])} = ${f(row.normalizedScores[c.id])}.
Bobot aktif × normalisasi = ${f(activeWeights[c.id] ?? 0)} × ${f(row.normalizedScores[c.id])} = ${f(row.weightedScores[c.id])}.`} note="Jika semua nilai kolom nol, pembagi diganti 1.">{(row.weightedScores[c.id] ?? 0).toFixed(4)}</ExplainNumber>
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
                        <ExplainNumber title={`Solusi ideal + ${c.code}`} formula={c.type === 'benefit' ? 'A + = max(yⱼ)' : 'A + = min(yⱼ)'} calculation={`Nilai Y: ${topsisResult.rows.map(r => `${r.candidateId}: ${f(r.weightedScores[c.id])}`).join('; ')}.
Karena ${c.type}, ambil ${c.type === 'benefit' ? 'maksimum' : 'minimum'} = ${f(topsisResult.idealPositive[c.id])}.`} note="Solusi ideal dibentuk per kriteria; tidak harus berasal dari satu ruko yang sama.">{(topsisResult.idealPositive[c.id] ?? 0).toFixed(4)}</ExplainNumber>
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-slate-100 font-semibold text-slate-800">
                    <td className="py-2.5 px-4 text-left">
                      Solusi Ideal Negatif (A-)
                    </td>
                    {activeCriteria.map((c) => (
                      <td key={c.id} className="py-2.5 px-4">
                        <ExplainNumber title={`Solusi ideal − ${c.code}`} formula={c.type === 'cost' ? 'A − = max(yⱼ)' : 'A − = min(yⱼ)'} calculation={`Nilai Y: ${topsisResult.rows.map(r => `${r.candidateId}: ${f(r.weightedScores[c.id])}`).join('; ')}.
Karena ${c.type}, ambil ${c.type === 'cost' ? 'maksimum' : 'minimum'} = ${f(topsisResult.idealNegative[c.id])}.`} note="Solusi ideal dibentuk per kriteria; tidak harus berasal dari satu ruko yang sama.">{(topsisResult.idealNegative[c.id] ?? 0).toFixed(4)}</ExplainNumber>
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
                          <ExplainNumber title={`Jarak D + ${row.candidateId}`} formula="D + ᵢ = √Σⱼ (yᵢⱼ − A + ⱼ)²" calculation={`√(${activeCriteria.map(c => `(${f(row.weightedScores[c.id])} − ${f(topsisResult.idealPositive[c.id])})²`).join(' + ')}) = ${f(row.distPositive)}.`} note={`Selisih setiap kriteria dikuadratkan, dijumlahkan, lalu diakar. Urutan kriteria: ${activeCriteria.map(c => c.code).join(', ')}.`}>{row.distPositive.toFixed(4)}</ExplainNumber>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          <ExplainNumber title={`Jarak D − ${row.candidateId}`} formula="D − ᵢ = √Σⱼ (yᵢⱼ − A − ⱼ)²" calculation={`√(${activeCriteria.map(c => `(${f(row.weightedScores[c.id])} − ${f(topsisResult.idealNegative[c.id])})²`).join(' + ')}) = ${f(row.distNegative)}.`} note={`Selisih setiap kriteria dikuadratkan, dijumlahkan, lalu diakar. Urutan kriteria: ${activeCriteria.map(c => c.code).join(', ')}.`}>{row.distNegative.toFixed(4)}</ExplainNumber>
                        </td>
                        <td className="py-2.5 px-4 font-bold text-blue-700">
                          <ExplainNumber title={`Skor TOPSIS ${row.candidateId}`} formula="Vᵢ = D⁻ᵢ / (D⁺ᵢ + D⁻ᵢ)" calculation={row.distPositive + row.distNegative === 0 ? 'Kedua jarak nol. Aplikasi menetapkan skor 0 karena tidak ada pembeda jarak.' : `${f(row.distNegative)} / (${f(row.distPositive)} + ${f(row.distNegative)}) = ${f(row.score)}.`} note="Skor tinggi menunjukkan lebih dekat ke kondisi terbaik dan lebih jauh dari kondisi terburuk. Ini bukan probabilitas keberhasilan.">{row.score.toFixed(4)}</ExplainNumber>
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-blue-800">
                          <ExplainNumber title={`Peringkat ${row.candidateId}`} formula="Urutkan skor V dari terbesar ke terkecil" calculation={`${topsisResult.rankedRows.map(r => `${r.rank}. ${r.candidateId}: ${f(r.score)}`).join('\n')}`} note="Skor dibandingkan dalam metode yang sama. Skor persis sama saat ini diberi peringkat berurutan mengikuti urutan data.">#{row.rank}</ExplainNumber>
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
