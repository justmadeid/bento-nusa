import {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Download,
  Equal,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type {
  ComparisonAnalysis,
  Criterion,
  SAWResult,
  TOPSISResult,
} from '../types/dss';

interface ComparisonArenaProps {
  comparison: ComparisonAnalysis;
  criteria: Criterion[];
  weights: Record<string, number>;
  topsis: TOPSISResult;
  saw: SAWResult;
  onSelectCandidate: (id: string) => void;
  onExportJson: () => void;
  onResetAll: () => void;
}

export function ComparisonArena({
  comparison,
  criteria,
  weights,
  topsis,
  saw,
  onSelectCandidate,
  onExportJson,
  onResetAll,
}: ComparisonArenaProps) {
  const [hoveredCandidateId, setHoveredCandidateId] = useState<string | null>(
    null
  );

  const activeCriteria = criteria.filter((c) => c.active);
  const top3Rows = comparison.rows.slice(0, 3);
  const topsisWinnerRow = comparison.rows.find((r) => r.topsisRank === 1);
  const sawWinnerRow = comparison.rows.find((r) => r.sawRank === 1);

  // Radar Chart geometry helpers
  const radarSize = 300;
  const radarCenter = radarSize / 2;
  const radarRadius = 104;
  const top3Colors = ['#D97706', '#2563EB', '#0D9488'];

  const getNormalizedCriteriaValues = (candidateId: string) => {
    const sawRow = saw.rows.find((r) => r.candidateId === candidateId);
    return activeCriteria.map((c) => sawRow?.normalizedScores[c.id] ?? 0);
  };

  const hoveredRow = comparison.rows.find(
    (r) => r.candidate.id === hoveredCandidateId
  );

  return (
    <div className="space-y-6">
      {/* Header & Export Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Arena Komparasi: Hybrid AHP–TOPSIS vs. AHP–SAW
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Bandingkan hasil dua metode untuk meninjau pilihan lokasi cabang baru BentoNusa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Ringkasan</span>
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Semua</span>
          </button>
        </div>
      </div>

      {/* Champion Cards & Agreement Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* TOPSIS Winner */}
        <div className="bg-white border border-blue-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-blue-700">
              <span>Juara Model A · AHP + TOPSIS</span>
              <Award className="w-4 h-4 text-blue-600" />
            </div>
            {topsisWinnerRow ? (
              <>
                <div className="mt-3 text-lg font-bold text-slate-900">
                  {topsisWinnerRow.candidate.id} ·{' '}
                  {topsisWinnerRow.candidate.name}
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {topsisWinnerRow.candidate.city} ·{' '}
                  {topsisWinnerRow.candidate.campus}
                </div>
              </>
            ) : null}
          </div>
          {topsisWinnerRow && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="text-xs text-slate-500">
                Kedekatan Relatif (V+)
              </span>
              <span className="text-2xl font-bold font-mono-tabular text-blue-700">
                {topsisWinnerRow.topsisScore.toFixed(4)}
              </span>
            </div>
          )}
        </div>

        {/* SAW Winner */}
        <div className="bg-white border border-teal-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-teal-700">
              <span>Juara Model B · AHP + SAW</span>
              <Award className="w-4 h-4 text-teal-600" />
            </div>
            {sawWinnerRow ? (
              <>
                <div className="mt-3 text-lg font-bold text-slate-900">
                  {sawWinnerRow.candidate.id} · {sawWinnerRow.candidate.name}
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {sawWinnerRow.candidate.city} ·{' '}
                  {sawWinnerRow.candidate.campus}
                </div>
              </>
            ) : null}
          </div>
          {sawWinnerRow && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="text-xs text-slate-500">
                Nilai Preferensi (V)
              </span>
              <span className="text-2xl font-bold font-mono-tabular text-teal-700">
                {sawWinnerRow.sawScore.toFixed(4)}
              </span>
            </div>
          )}
        </div>

        {/* Agreement & Spearman */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-600">
              Indeks Kesesuaian Peringkat
            </div>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <div className="text-2xl font-bold font-mono-tabular text-slate-900">
                  {comparison.rankAgreementPct.toFixed(0)}%
                </div>
                <div className="text-xs text-slate-500">
                  {comparison.exactAgreementCount}/{comparison.rows.length}{' '}
                  peringkat identik
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono-tabular text-amber-700">
                  {comparison.spearmanRho.toFixed(3)}
                </div>
                <div className="text-xs text-slate-500">
                  Korelasi Spearman (ρ)
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
            Status Juara:{' '}
            <strong className="text-slate-900">
              {comparison.top1Match
                ? 'Peringkat 1 Sama'
                : 'Berbeda (Perlu Tinjauan Trade-Off)'}
            </strong>
          </div>
        </div>
      </div>

      {/* Automatic Insight Generator */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
        <div className="text-xs font-semibold text-amber-700">
          Analisis Otomatis Kompensasi Model
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          {comparison.insightTitle}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          {comparison.insightSummary}
        </p>
      </div>

      {/* Side-by-Side Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Tabel Pemeringkatan Berdampingan
          </h2>
          <span className="text-xs text-slate-500">
            Diurutkan berdasarkan Peringkat AHP–TOPSIS
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 text-left font-semibold">Kandidat Ruko</th>
                <th className="py-3 px-4 text-left font-semibold">Kota · Kampus</th>
                <th className="py-3 px-4 text-right font-semibold text-blue-700">
                  Skor TOPSIS
                </th>
                <th className="py-3 px-4 text-center font-semibold text-blue-700">
                  Rank TOPSIS
                </th>
                <th className="py-3 px-4 text-right font-semibold text-teal-700">
                  Skor SAW
                </th>
                <th className="py-3 px-4 text-center font-semibold text-teal-700">
                  Rank SAW
                </th>
                <th className="py-3 px-4 text-center font-semibold">
                  Selisih Rank
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparison.rows.map((row) => {
                const diff = row.rankDiff;
                return (
                  <tr
                    key={row.candidate.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectCandidate(row.candidate.id)}
                        className="text-left hover:text-amber-700 transition-colors"
                      >
                        <span className="font-mono-tabular font-bold text-slate-900 mr-2">
                          {row.candidate.id}
                        </span>
                        <span className="font-medium text-slate-900">
                          {row.candidate.name}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {row.candidate.city} · {row.candidate.campus}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-blue-700">
                      {row.topsisScore.toFixed(4)}
                    </td>
                    <td className="py-3 px-4 text-center font-mono-tabular font-bold text-blue-800">
                      #{row.topsisRank}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-teal-700">
                      {row.sawScore.toFixed(4)}
                    </td>
                    <td className="py-3 px-4 text-center font-mono-tabular font-bold text-teal-800">
                      #{row.sawRank}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {diff === 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono-tabular text-slate-600">
                          <Equal className="w-3.5 h-3.5" />
                          <span>Sama</span>
                        </span>
                      ) : diff > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold text-blue-700">
                          <ArrowUp className="w-3.5 h-3.5" />
                          <span>+{diff} TOPSIS</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold text-teal-700">
                          <ArrowDown className="w-3.5 h-3.5" />
                          <span>{diff} SAW</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Grid: Grouped Bar Chart & Top-3 Radar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Grouped Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Grafik Skor Preferensi: TOPSIS vs. SAW
              </h2>
              <p className="text-xs text-slate-500">
                Arahkan kursor ke batang untuk membandingkan skor numerik.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-3 h-3 rounded-sm bg-blue-600 inline-block" />
                AHP–TOPSIS
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-3 h-3 rounded-sm bg-teal-600 inline-block" />
                AHP–SAW
              </span>
            </div>
          </div>

          <div className="relative">
            <svg
              viewBox="0 0 640 260"
              className="w-full h-auto"
              role="img"
              aria-label="Grafik batang berkelompok perbandingan skor TOPSIS dan SAW"
            >
              {/* Y-axis gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                const y = 220 - tick * 190;
                return (
                  <g key={tick}>
                    <line
                      x1="44"
                      y1={y}
                      x2="625"
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={tick === 0 ? undefined : '4 4'}
                    />
                    <text
                      x="38"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748B"
                      className="font-mono-tabular"
                    >
                      {tick.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {comparison.rows.map((row, idx) => {
                const groupWidth = 570 / Math.max(1, comparison.rows.length);
                const xCenter = 52 + idx * groupWidth + groupWidth / 2;
                const barW = Math.min(20, groupWidth * 0.34);
                const tH = Math.max(2, row.topsisScore * 190);
                const sH = Math.max(2, row.sawScore * 190);
                const isHover = hoveredCandidateId === row.candidate.id;

                return (
                  <g
                    key={row.candidate.id}
                    onMouseEnter={() => setHoveredCandidateId(row.candidate.id)}
                    onMouseLeave={() => setHoveredCandidateId(null)}
                    className="cursor-pointer"
                  >
                    {isHover && (
                      <rect
                        x={xCenter - barW - 6}
                        y={20}
                        width={barW * 2 + 16}
                        height={200}
                        rx="4"
                        fill="#F1F5F9"
                      />
                    )}
                    <rect
                      x={xCenter - barW - 2}
                      y={220 - tH}
                      width={barW}
                      height={tH}
                      rx="3"
                      fill="#2563EB"
                    />
                    <rect
                      x={xCenter + 2}
                      y={220 - sH}
                      width={barW}
                      height={sH}
                      rx="3"
                      fill="#0D9488"
                    />
                    <text
                      x={xCenter}
                      y="240"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#0F172A"
                    >
                      {row.candidate.id}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredRow && (
              <div className="mt-2 px-3 py-2 bg-slate-900 text-white rounded-lg text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  {hoveredRow.candidate.id} · {hoveredRow.candidate.name}
                </span>
                <span className="font-mono-tabular">
                  TOPSIS: {hoveredRow.topsisScore.toFixed(4)} (#
                  {hoveredRow.topsisRank}) · SAW: {hoveredRow.sawScore.toFixed(4)}{' '}
                  (#{hoveredRow.sawRank})
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Top 3 Radar Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Profil Kriteria 3 Kandidat Teratas
            </h2>
            <p className="text-xs text-slate-500">
              Skor ternormalisasi tiap kriteria (makin luas area, makin unggul).
            </p>
          </div>

          <div className="flex justify-center">
            <svg
              viewBox={`0 0 ${radarSize} ${radarSize}`}
              className="w-64 h-64 sm:w-72 sm:h-72"
              role="img"
              aria-label="Grafik radar profil kriteria 3 kandidat teratas"
            >
              {/* Concentric polygons */}
              {[0.25, 0.5, 0.75, 1].map((level) => {
                const pts = activeCriteria
                  .map((_, i) => {
                    const angle =
                      (Math.PI * 2 * i) / Math.max(1, activeCriteria.length) -
                      Math.PI / 2;
                    const r = radarRadius * level;
                    return `${radarCenter + r * Math.cos(angle)},${
                      radarCenter + r * Math.sin(angle)
                    }`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={level}
                    points={pts}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Axes + Labels */}
              {activeCriteria.map((c, i) => {
                const angle =
                  (Math.PI * 2 * i) / Math.max(1, activeCriteria.length) -
                  Math.PI / 2;
                const x2 = radarCenter + radarRadius * Math.cos(angle);
                const y2 = radarCenter + radarRadius * Math.sin(angle);
                const lx = radarCenter + (radarRadius + 22) * Math.cos(angle);
                const ly = radarCenter + (radarRadius + 22) * Math.sin(angle);
                return (
                  <g key={c.id}>
                    <line
                      x1={radarCenter}
                      y1={radarCenter}
                      x2={x2}
                      y2={y2}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                    <text
                      x={lx}
                      y={ly + 3}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#334155"
                    >
                      {c.code}
                    </text>
                  </g>
                );
              })}

              {/* Top 3 candidate polygons */}
              {top3Rows.map((row, rIdx) => {
                const vals = getNormalizedCriteriaValues(row.candidate.id);
                const pts = vals
                  .map((val, i) => {
                    const angle =
                      (Math.PI * 2 * i) / Math.max(1, activeCriteria.length) -
                      Math.PI / 2;
                    const r = radarRadius * Math.max(0.08, Math.min(1, val));
                    return `${radarCenter + r * Math.cos(angle)},${
                      radarCenter + r * Math.sin(angle)
                    }`;
                  })
                  .join(' ');
                const color = top3Colors[rIdx] ?? '#64748B';
                return (
                  <polygon
                    key={row.candidate.id}
                    points={pts}
                    fill={color}
                    fillOpacity="0.14"
                    stroke={color}
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            {top3Rows.map((row, idx) => (
              <div
                key={row.candidate.id}
                className="flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2 text-slate-800 font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{backgroundColor: top3Colors[idx]}}
                  />
                  <span>
                    #{idx + 1} {row.candidate.id} · {row.candidate.name}
                  </span>
                </span>
                <span className="font-mono-tabular text-slate-600">
                  {row.topsisScore.toFixed(3)}
                </span>
              </div>
            ))}
          </div>

          {/* Dominant weight note */}
          <div className="text-[11px] text-slate-500 pt-1">
            Bobot aktif terbesar:{' '}
            {activeCriteria
              .slice()
              .sort((a, b) => (weights[b.id] ?? 0) - (weights[a.id] ?? 0))
              .slice(0, 2)
              .map(
                (c) =>
                  `${c.code} (${Math.round((weights[c.id] ?? 0) * 100)}%)`
              )
              .join(', ')}
          </div>
        </div>
      </div>

      {/* Hidden quick reference so topsis prop stays meaningfully surfaced */}
      <div className="text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 px-1">
        <span>
          Total alternatif dievaluasi:{' '}
          <strong className="font-mono-tabular text-slate-700">
            {topsis.rankedRows.length}
          </strong>
        </span>
        <span>
          Selisih skor Juara 1 &amp; 2 TOPSIS:{' '}
          <strong className="font-mono-tabular text-slate-700">
            {topsis.rankedRows.length >= 2
              ? (topsis.rankedRows[0].score - topsis.rankedRows[1].score).toFixed(
                  4
                )
              : '0.0000'}
          </strong>
        </span>
      </div>
    </div>
  );
}
