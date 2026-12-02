import {useState, type ReactNode} from 'react';
import type {AHPResult, Criterion, RukoCandidate, SAWResult, TOPSISResult, WeightMode} from '../types/dss';

export interface CalculationGuideProps {
  section: 'ahp' | 'saw' | 'topsis';
  criteria: Criterion[];
  candidates: RukoCandidate[];
  ahpResult: AHPResult;
  sawResult: SAWResult;
  topsisResult: TOPSISResult;
  weightMode: WeightMode;
  activeWeights: Record<string, number>;
}
const f = (value: number) => Number.isFinite(value) ? value.toLocaleString('id-ID', {maximumFractionDigits:6}) : '—';
const sum = (values: number[]) => values.map(f).join(' + ');

function Step({title, formula, children}: {title: string; formula: string; children: ReactNode}) {
  return <div className="space-y-2 border-t border-slate-200 pt-4">
    <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
    <p className="rounded-lg bg-slate-100 px-3 py-2 font-mono-tabular text-xs leading-relaxed text-slate-800 break-words">{formula}</p>
    <div className="text-sm leading-relaxed text-slate-600 space-y-2 break-words">{children}</div>
  </div>;
}

export function CalculationGuide({section, criteria, candidates, ahpResult: a, sawResult, topsisResult: t, weightMode, activeWeights}: CalculationGuideProps) {
  const active = criteria.filter(c=>c.active);
  const [criterionId,setCriterionId] = useState('C1');
  const [columnId,setColumnId] = useState('C2');
  const [candidateId,setCandidateId] = useState(candidates[0]?.id ?? '');
  const criterion = active.find(c=>c.id===criterionId) ?? active[0];
  const column = active.find(c=>c.id===columnId) ?? active[1] ?? active[0];
  const candidate = candidates.find(c=>c.id===candidateId) ?? candidates[0];
  if (!criterion || !column) return <p className="text-sm text-slate-600">Aktifkan kriteria untuk melihat contoh perhitungan.</p>;
  const i = a.activeCriteriaIds.indexOf(criterion.id);
  const j = a.activeCriteriaIds.indexOf(column.id);
  const n = active.length;
  const saw = sawResult.rows.find(r=>r.candidateId===candidate?.id);
  const topsis = t.rows.find(r=>r.candidateId===candidate?.id);
  const k = criterion.id;
  const ext = sawResult.criteriaExtremes[k];
  const weight = activeWeights[k] ?? 0;
  const raw = candidate?.scores[k] ?? 0;
  const values = candidates.map(c=>c.scores[k]);
  const ys = t.rows.map(r=>r.weightedScores[k]);
  const positiveRule = criterion.type==='benefit' ? 'maksimum' : 'minimum';
  const negativeRule = criterion.type==='benefit' ? 'minimum' : 'maksimum';
  const selectClass = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
  return <section aria-label="Penjelasan asal angka" className="rounded-xl border border-amber-200 bg-white p-5 sm:p-6 space-y-4">
    <div>
      <h2 className="text-lg font-semibold text-slate-900">Angka ini berasal dari mana?</h2>
      <p className="mt-1 text-sm text-slate-600">Pilih contoh di bawah. Rumus dan substitusi angka mengikuti data serta kriteria aktif saat ini.</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-xs font-medium text-slate-600">{section==='ahp' ? 'Kriteria baris yang dijelaskan' : 'Kriteria yang dijelaskan'}
        <select className={selectClass} value={criterion.id} onChange={e=>setCriterionId(e.target.value)}>{active.map(c=><option key={c.id} value={c.id}>{c.code} · {c.shortName}</option>)}</select>
      </label>
      {section==='ahp' ? <label className="text-xs font-medium text-slate-600">Kriteria kolom pembanding
        <select className={selectClass} value={column.id} onChange={e=>setColumnId(e.target.value)}>{active.map(c=><option key={c.id} value={c.id}>{c.code} · {c.shortName}</option>)}</select>
      </label> : <label className="text-xs font-medium text-slate-600">Ruko contoh
        <select className={selectClass} value={candidate?.id ?? ''} onChange={e=>setCandidateId(e.target.value)} disabled={!candidates.length}>{candidates.map(c=><option key={c.id} value={c.id}>{c.id} · {c.name}</option>)}</select>
      </label>}
    </div>
    <p className="text-xs leading-relaxed text-slate-500">Σ berarti jumlahkan seluruh suku; √ berarti akar kuadrat. n = {n} kriteria aktif; m = {candidates.length} ruko. Angka contoh ditampilkan sampai 6 desimal; hasil dihitung dengan presisi penuh sehingga pembulatan dapat menimbulkan selisih kecil.</p>
    {weightMode==='quick' && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Mode bobot cepat aktif. Bobot untuk SAW/TOPSIS berasal dari proporsi slider dibagi total proporsi kriteria aktif (dibagi rata jika semuanya nol). Matriks dan CR AHP di sini hanya referensi, bukan uji konsistensi bobot cepat.</p>}
    {section==='ahp' && i>=0 && j>=0 && <>
      <Step title="1. Nilai pasangan berasal dari penilaian kepentingan" formula="aᵢᵢ = 1; aⱼᵢ = 1 / aᵢⱼ">
        <p>Matriks berasal dari skenario atau perbandingan pasangan pada menu Bobot AHP, bukan dari harga atau skor ruko. Baris {criterion.code} dibanding kolom {column.code}: a = {f(a.matrix[i][j])}. Nilai di atas 1 mengutamakan baris; di bawah 1 mengutamakan kolom; 1 berarti sama penting.</p>
        <p>Pasangan terbalik: 1 / {f(a.matrix[i][j])} = {f(a.matrix[j][i])}. Diagonal selalu 1. Untuk {n} kriteria ada {n} × ({n} − 1) / 2 = {n*(n-1)/2} pasangan unik.</p>
      </Step>
      <Step title="2. Jumlah kolom dan normalisasi" formula="sⱼ = Σᵢ aᵢⱼ; Nᵢⱼ = aᵢⱼ / sⱼ">
        <p>Jumlah kolom {column.code} = {sum(a.matrix.map(row=>row[j]))} = <strong>{f(a.columnSums[j])}</strong>.</p>
        <p>Sel normalisasi ({criterion.code}, {column.code}) = {f(a.matrix[i][j])} / {f(a.columnSums[j])} = <strong>{f(a.normalizedMatrix[i][j])}</strong>.</p>
      </Step>
      <Step title="3. Bobot adalah rata-rata baris normalisasi" formula="wᵢ = (Σⱼ Nᵢⱼ) / n">
        <p>Bobot {criterion.code} = ({sum(a.normalizedMatrix[i])}) / {n} = <strong>{f(a.weightVector[i])}</strong> atau {f(a.weightVector[i]*100)}%.</p>
        <p>Ini pendekatan normalisasi kolom dan rata-rata baris, bukan solver eigenvector eksak. Kode menormalisasi kembali bobot untuk mengatasi selisih floating point. Jumlah seluruh bobot = {f(a.weightVector.reduce((s,v)=>s+v,0))}.</p>
      </Step>
      <Step title="4. Dari bobot ke estimasi λ maksimum" formula="(Aw)ᵢ = Σⱼ aᵢⱼ × wⱼ; qᵢ = (Aw)ᵢ / wᵢ; λ ≈ (Σᵢ qᵢ) / n">
        <p>Aw untuk {criterion.code} = {a.matrix[i].map((v,index)=>`(${f(v)} × ${f(a.weightVector[index])})`).join(' + ')} = <strong>{f(a.weightedSumVector[i])}</strong>.</p>
        <p>q untuk {criterion.code} = {f(a.weightedSumVector[i])} / {f(a.weightVector[i])} = {f(a.consistencyVector[i])}.</p>
        <p>λ ≈ ({sum(a.consistencyVector)}) / {n} = <strong>{f(a.lambdaMax)}</strong>.</p>
      </Step>
      <Step title="5. CI, RI, dan CR memeriksa konsistensi" formula="CI = max(0, (λ − n) / (n − 1)); CR = CI / RI">
        <p>{n>1 ? `CI = max(0, (${f(a.lambdaMax)} − ${n}) / ${n-1}) = ${f(a.ci)}.` : 'Untuk satu kriteria, CI ditetapkan 0.'} RI = {f(a.ri)}, diambil dari tabel indeks acak untuk n = {n}, bukan dihitung dari data ruko.</p>
        <p>{a.ri>0 ? `CR = ${f(a.ci)} / ${f(a.ri)} = ${f(a.cr)}.` : 'Untuk satu atau dua kriteria, RI = 0; kode menetapkan CR = 0 tanpa membagi dengan nol.'} {a.isConsistent ? 'CR ≤ 0,10: cukup konsisten.' : 'CR > 0,10: tinjau kembali penilaian pasangan.'} Ini tidak membuktikan data survei benar atau usaha pasti berhasil.</p>
      </Step>
    </>}
    {section!=='ahp' && (!candidate || !saw || !topsis) && <p>Tambahkan kandidat untuk melihat contoh hitungan.</p>}
    {section!=='ahp' && candidate && saw && topsis && <>
      <Step title="1. Mulai dari data ruko dan bobot aktif" formula="xᵢⱼ = nilai ruko i pada kriteria j; wⱼ = bobot kriteria j">
        <p>{candidate.id} · {candidate.name}: {criterion.name} = <strong>{f(raw)}</strong> ({criterion.unit}). Nilai ini berasal dari data awal atau Edit Nilai pada Lokasi &amp; Peta.</p>
        <p>{criterion.code} adalah <strong>{criterion.type}</strong>: {criterion.type==='cost' ? 'makin rendah makin baik' : 'makin tinggi makin baik'}. Bobot aktif w = <strong>{f(weight)}</strong> ({f(weight*100)}%), berasal dari {weightMode==='ahp' ? 'hasil AHP pada kriteria aktif' : 'normalisasi proporsi bobot cepat'}.</p>
      </Step>
      {section==='saw' && ext && <>
        <Step title="2. Normalisasi sesuai arah kriteria" formula={criterion.type==='benefit' ? 'rᵢⱼ = xᵢⱼ / maksimum(xⱼ)' : 'rᵢⱼ = minimum(xⱼ) / xᵢⱼ'}>
          <p>Nilai {criterion.code} dari semua ruko: {candidates.map(c=>`${c.id}: ${f(c.scores[k])}`).join('; ')}. Minimum = {f(ext.min)}; maksimum = {f(ext.max)}.</p>
          <p>r({candidate.id}, {criterion.code}) = {criterion.type==='benefit' ? `${f(Math.max(1e-6,raw))} / ${f(ext.max)}` : `${f(ext.min)} / ${f(Math.max(1e-6,raw))}`} = <strong>{f(saw.normalizedScores[k])}</strong>.</p>
          <p className="text-xs">Input seharusnya lengkap dan positif. Mesin SAW memakai batas bawah 0,000001 untuk mencegah pembagian nol; nilai hilang diberi fallback 1.</p>
        </Step>
        <Step title="3. Kalikan bobot, lalu jumlahkan semua kontribusi" formula="Kontribusiᵢⱼ = wⱼ × rᵢⱼ; Sᵢ = Σⱼ (wⱼ × rᵢⱼ)">
          <p>Kontribusi {criterion.code} = {f(weight)} × {f(saw.normalizedScores[k])} = <strong>{f(saw.weightedScores[k])}</strong>.</p>
          <p>Skor {candidate.id} = {active.map(c=>`(${c.code}: ${f(activeWeights[c.id]??0)} × ${f(saw.normalizedScores[c.id])})`).join(' + ')} = <strong>{f(saw.score)}</strong>.</p>
          <p>Urutkan skor SAW dari terbesar ke terkecil: {sawResult.rankedRows.map(r=>`${r.candidateId} (${f(r.score)})`).join(' → ')}. {candidate.id} berada di peringkat <strong>{saw.rank}</strong>.</p>
        </Step>
      </>}
      {section==='topsis' && <>
        <Step title="2. Pembagi kolom dan normalisasi vektor" formula="bⱼ = √(Σᵢ xᵢⱼ²); rᵢⱼ = xᵢⱼ / bⱼ">
          <p>Pembagi {criterion.code} = √({values.map(v=>`${f(v)}²`).join(' + ')}) = <strong>{f(t.columnNorms[k])}</strong>.</p>
          <p>r({candidate.id}, {criterion.code}) = {f(raw)} / {f(t.columnNorms[k])} = <strong>{f(topsis.normalizedScores[k])}</strong>. Semua ruko ikut membentuk pembagi, bukan hanya ruko yang dipilih.</p>
          <p className="text-xs">Jika seluruh nilai kolom nol, kode memakai pembagi 1 agar tidak membagi dengan nol.</p>
        </Step>
        <Step title="3. Nilai normalisasi terbobot" formula="yᵢⱼ = wⱼ × rᵢⱼ">
          <p>y({candidate.id}, {criterion.code}) = {f(weight)} × {f(topsis.normalizedScores[k])} = <strong>{f(topsis.weightedScores[k])}</strong>. Inilah angka pada tabel Y di bawah.</p>
        </Step>
        <Step title="4. Ambil kondisi terbaik dan terburuk tiap kolom" formula="Benefit: A⁺ⱼ = max(yⱼ), A⁻ⱼ = min(yⱼ). Cost: A⁺ⱼ = min(yⱼ), A⁻ⱼ = max(yⱼ).">
          <p>Nilai Y pada {criterion.code}: {t.rows.map(r=>`${r.candidateId}: ${f(r.weightedScores[k])}`).join('; ')}.</p>
          <p>Karena {criterion.type}, A+ = {positiveRule}({ys.map(f).join('; ')}) = <strong>{f(t.idealPositive[k])}</strong>; A− = {negativeRule}({ys.map(f).join('; ')}) = <strong>{f(t.idealNegative[k])}</strong>.</p>
          <p>Ideal merupakan gabungan nilai terbaik/terburuk per kriteria; tidak harus berasal dari satu ruko yang sama.</p>
        </Step>
        <Step title="5. Hitung jarak menggunakan seluruh kriteria aktif" formula="D⁺ᵢ = √Σⱼ(yᵢⱼ − A⁺ⱼ)²; D⁻ᵢ = √Σⱼ(yᵢⱼ − A⁻ⱼ)²">
          <p>D+({candidate.id}) = √({active.map(c=>`(${f(topsis.weightedScores[c.id])} − ${f(t.idealPositive[c.id])})²`).join(' + ')}) = <strong>{f(topsis.distPositive)}</strong>.</p>
          <p>D−({candidate.id}) = √({active.map(c=>`(${f(topsis.weightedScores[c.id])} − ${f(t.idealNegative[c.id])})²`).join(' + ')}) = <strong>{f(topsis.distNegative)}</strong>.</p>
          <p>Dekat dengan A+ dan jauh dari A− adalah arah yang diinginkan.</p>
        </Step>
        <Step title="6. Kedekatan relatif menjadi skor dan peringkat" formula="Vᵢ = D⁻ᵢ / (D⁺ᵢ + D⁻ᵢ)">
          <p>{topsis.distPositive+topsis.distNegative>0 ? `V(${candidate.id}) = ${f(topsis.distNegative)} / (${f(topsis.distPositive)} + ${f(topsis.distNegative)}) = ${f(topsis.score)}.` : 'D+ dan D− sama-sama nol. Kode menetapkan skor 0; kondisi ini tidak membedakan kandidat, bukan berarti lokasi buruk.'}</p>
          <p>Urutan skor terbesar ke terkecil: {t.rankedRows.map(r=>`${r.candidateId} (${f(r.score)})`).join(' → ')}. {candidate.id} berada di peringkat <strong>{topsis.rank}</strong>.</p>
        </Step>
      </>}
      <p className="text-xs text-slate-500">Skor bukan persentase peluang keberhasilan. Bandingkan skor dalam metode yang sama. Jika skor tepat sama, aplikasi saat ini memberi nomor peringkat berurutan, bukan peringkat rata-rata.</p>
    </>}
  </section>;
}
