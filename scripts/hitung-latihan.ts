import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {computeAHP, computeSAW, computeTOPSIS, compareModels} from '../src/engine/dss';
import {INITIAL_CRITERIA, INITIAL_CANDIDATES, SCENARIO_PRESETS} from '../src/data/katsuNusaData';
import type {RukoCandidate} from '../src/types/dss';

const data = JSON.parse(readFileSync(new URL('../examples/data-latihan.json', import.meta.url), 'utf8')) as {
  title: string; status: string; criteriaOrder: string[]; pairwiseMatrix: number[][]; candidates: RukoCandidate[];
};
const criteria = INITIAL_CRITERIA;
if (JSON.stringify(data.criteriaOrder) !== JSON.stringify(criteria.map(c => c.id))) throw new Error('Urutan kriteria tidak sesuai.');
const ids = new Set<string>();
for (const c of data.candidates) {
  if (ids.has(c.id)) throw new Error(`ID duplikat: ${c.id}`);
  ids.add(c.id);
  for (const k of criteria) {
    const v = c.scores[k.id];
    if (!Number.isFinite(v) || v < k.min || v > k.max) throw new Error(`Nilai ${c.id}/${k.id} di luar rentang.`);
  }
}
const matrix = data.pairwiseMatrix;
if (matrix.length !== criteria.length || matrix.some(row => row.length !== criteria.length)) throw new Error('Ukuran matriks AHP salah.');
for (let i = 0; i < matrix.length; i++) for (let j = 0; j < matrix.length; j++) {
  if (!Number.isFinite(matrix[i][j]) || matrix[i][j] <= 0 || Math.abs(matrix[i][j]*matrix[j][i]-1)>1e-10 || (i===j && matrix[i][j]!==1)) throw new Error('Matriks AHP harus positif dan resiprokal, diagonal 1.');
}
function calculate(candidates: RukoCandidate[], matrix: number[][]) {
  const ahp = computeAHP(matrix, criteria);
  const saw = computeSAW(candidates, criteria, ahp.weights);
  const topsis = computeTOPSIS(candidates, criteria, ahp.weights);
  const comparison = compareModels(topsis, saw, candidates, criteria, ahp.weights);
  return {ahp, saw, topsis, comparison};
}
const result = calculate(data.candidates, matrix);
const scenarios = SCENARIO_PRESETS.map(p => ({id:p.id, name:p.name, ...calculate(data.candidates,p.matrix)}));
const baseline = SCENARIO_PRESETS.map(p => ({id:p.id, name:p.name, ...calculate(INITIAL_CANDIDATES,p.matrix)}));
const raisedRent = data.candidates.map(c => c.id==='L3' ? {...c,scores:{...c.scores,C1:90}} : c);
const sensitivity = calculate(raisedRent,matrix);
const outputDir = new URL('../examples/',import.meta.url);
mkdirSync(outputDir,{recursive:true});
writeFileSync(new URL('hasil-latihan.json',outputDir), JSON.stringify({data, ...result, scenarios, baseline, sensitivity:{change:'Sewa L3 dari 55 menjadi 90 juta/tahun, input lain tetap',...sensitivity}},null,2)+'\n');
const f = (n:number) => n.toFixed(6);
const table = (headers:string[], rows:(string|number)[][]) => [headers,headers.map(()=> '---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
const keys = criteria.map(c=>c.id);
const record = (r:Record<string,number>) => keys.map(k=>f(r[k]));
const vectorTable = (rows:number[][]) => table(['Baris',...keys], rows.map((r,i)=>[keys[i],...r.map(f)]));
let md = `# Contoh perhitungan lengkap data latihan\n\n${data.status}\n\nDihasilkan ulang dengan \`npm run contoh:hitung\`. Angka tabel dibulatkan 6 desimal; mesin menggunakan presisi penuh. Contoh ini hanya membandingkan L1–L4, bukan dicampur dengan delapan ruko bawaan.\n\n`;
md += '## 1 Data awal\n\n'+table(['ID','Nama',...keys],data.candidates.map(c=>[c.id,c.name,...keys.map(k=>c.scores[k])]))+'\n\nC1: juta rupiah/tahun (cost); C2: indeks 1–100 (benefit); C3 parkir, C4 daya beli, C5 akses: skor 1–10 (benefit); C6 persaingan: skor 1–10 (cost). Angka 85 pada C2 adalah indeks, bukan 85 orang.\n\n';
md += '## 2 AHP menentukan bobot\n\nUrutan baris dan kolom C1–C6. Nilai 2 pada C1 terhadap C3 berarti sewa dinilai dua kali lebih penting daripada parkir. Ini perbandingan kepentingan, bukan perbandingan harga sewa. Enam kriteria memerlukan 6 × 5 / 2 = 15 penilaian pasangan.\n\n'+vectorTable(matrix)+'\n\nJumlah setiap kolom:\n\n'+table(keys,[result.ahp.columnSums.map(f)])+'\n\nNormalisasi: bagi setiap elemen dengan jumlah kolomnya.\n\n'+vectorTable(result.ahp.normalizedMatrix)+'\n\nBobot = rata-rata setiap baris normalisasi.\n\n'+table(['Kriteria','Bobot w','Persen','Aw','Aw / w'],keys.map((k,i)=>[k,f(result.ahp.weightVector[i]),(result.ahp.weightVector[i]*100).toFixed(3)+'%',f(result.ahp.weightedSumVector[i]),f(result.ahp.consistencyVector[i])]))+'\n\n';
md += `Contoh C1: normalisasi sel pertama = 1 / ${f(result.ahp.columnSums[0])} = ${f(result.ahp.normalizedMatrix[0][0])}. Rata-rata enam sel baris C1 = ${f(result.ahp.weights.C1)}. Jumlah seluruh bobot = 1.\n\nλ = rata-rata(Aw / w) = ${f(result.ahp.lambdaMax)}. CI = (λ − 6) / 5 = ${f(result.ahp.ci)}. RI untuk 6 kriteria = 1,24. CR = CI / RI = ${f(result.ahp.cr)} ≤ 0,10: cukup konsisten. Ini tidak menguji kebenaran data survei.\n\n`;
md += '## 3 SAW menjumlahkan nilai berbobot\n\nBenefit: r = x / maksimum kolom. Cost: r = minimum kolom / x. Karena itu sewa lebih rendah menghasilkan nilai normalisasi lebih tinggi.\n\n'+table(['Ekstrem',...keys],[['Minimum',...keys.map(k=>result.saw.criteriaExtremes[k].min)],['Maksimum',...keys.map(k=>result.saw.criteriaExtremes[k].max)]])+'\n\nMatriks normalisasi R:\n\n'+table(['Ruko',...keys],result.saw.rows.map(r=>[r.candidateId,...record(r.normalizedScores)]))+'\n\nKalikan tiap nilai R dengan bobot AHP, lalu jumlahkan per baris:\n\n'+table(['Ruko',...keys,'Jumlah S','Peringkat'],result.saw.rows.map(r=>[r.candidateId,...record(r.weightedScores),f(r.score),r.rank]))+'\n\n';
const s3=result.saw.rows.find(r=>r.candidateId==='L3')!;
md += `Contoh L3: sewa = 40/55 = ${f(s3.normalizedScores.C1)}, mahasiswa = 85/95 = ${f(s3.normalizedScores.C2)}. Kontribusi sewa = ${f(result.ahp.weights.C1)} × ${f(s3.normalizedScores.C1)} = ${f(s3.weightedScores.C1)}. Setelah keenam kontribusi dijumlahkan, S(L3) = ${f(s3.score)}.\n\n`;
md += '## 4 TOPSIS mengukur kedekatan ke kondisi ideal\n\nPembagi setiap kolom adalah akar jumlah kuadrat nilai: √Σx². Untuk sewa: √(40² + 85² + 55² + 60²).\n\n'+table(keys,[record(result.topsis.columnNorms)])+'\n\nR = x / pembagi kolom:\n\n'+table(['Ruko',...keys],result.topsis.rows.map(r=>[r.candidateId,...record(r.normalizedScores)]))+'\n\nY = R × bobot AHP:\n\n'+table(['Ruko',...keys],result.topsis.rows.map(r=>[r.candidateId,...record(r.weightedScores)]))+'\n\nA+ mengambil maksimum Y untuk benefit dan minimum Y untuk cost. A− kebalikannya. Keduanya merupakan gabungan nilai per kriteria, bukan harus sebuah ruko nyata.\n\n'+table(['Ideal',...keys],[['A+',...record(result.topsis.idealPositive)],['A−',...record(result.topsis.idealNegative)]])+'\n\nD+ = √Σ(Y − A+)²; D− = √Σ(Y − A−)²; V = D− / (D+ + D−). Nilai V lebih besar memperoleh peringkat lebih tinggi.\n\n'+table(['Ruko','D+','D−','V','Peringkat'],result.topsis.rows.map(r=>[r.candidateId,f(r.distPositive),f(r.distNegative),f(r.score),r.rank]))+'\n\n';
const t3=result.topsis.rows.find(r=>r.candidateId==='L3')!;
md += `Contoh L3: R sewa = 55 / ${f(result.topsis.columnNorms.C1)} = ${f(t3.normalizedScores.C1)}; Y sewa = ${f(t3.weightedScores.C1)}. V(L3) = ${f(t3.distNegative)} / (${f(t3.distPositive)} + ${f(t3.distNegative)}) = ${f(t3.score)}. D− yang besar berarti jauh dari kondisi terburuk, sehingga menguntungkan.\n\n`;
md += '## 5 Bandingkan hasil\n\n'+table(['ID','TOPSIS','Rank T','SAW','Rank S','d²'],result.comparison.rows.map(r=>[r.candidate.id,f(r.topsisScore),r.topsisRank,f(r.sawScore),r.sawRank,(r.topsisRank-r.sawRank)**2]))+`\n\nPemenang TOPSIS: ${result.comparison.topsisWinner?.id}. Pemenang SAW: ${result.comparison.sawWinner?.id}. Spearman ρ = 1 − 6Σd² / [4(4²−1)] = ${f(result.comparison.spearmanRho)}. Rumus ini dipakai untuk urutan tanpa ties. Skor SAW dan TOPSIS tidak boleh dibandingkan langsung sebagai ukuran akurasi.\n\n`;
md += '## 6 Ubah prioritas pada data yang sama\n\n'+table(['Skenario','CR','Urutan TOPSIS','Urutan SAW','ρ'],scenarios.map(r=>[r.name,f(r.ahp.cr),r.topsis.rankedRows.map(x=>x.candidateId).join(' > '),r.saw.rankedRows.map(x=>x.candidateId).join(' > '),f(r.comparison.spearmanRho)]))+'\n\n## 7 Uji perubahan satu data\n\nSewa L3 dinaikkan dari 55 menjadi 90 juta/tahun; data lain dan bobot awal tetap. Ini eksperimen sensitivitas, bukan ramalan harga.\n\n'+table(['ID','Rank T awal','Rank T baru','Rank S awal','Rank S baru'],data.candidates.map(c=>{const a=result.comparison.rows.find(r=>r.candidate.id===c.id)!;const b=sensitivity.comparison.rows.find(r=>r.candidate.id===c.id)!;return [c.id,a.topsisRank,b.topsisRank,a.sawRank,b.sawRank]}))+'\n\n## 8 Pembanding data bawaan proyek\n\nTabel ini dihitung pada delapan ruko bawaan, terpisah dari empat data latihan.\n\n'+table(['Skenario','CR','Pemenang TOPSIS','Pemenang SAW','ρ'],baseline.map(r=>[r.name,f(r.ahp.cr),r.comparison.topsisWinner?.id??'',r.comparison.sawWinner?.id??'',f(r.comparison.spearmanRho)]))+'\n';
writeFileSync(new URL('../docs/03-contoh-perhitungan.md',import.meta.url),md);
console.table(result.comparison.rows.map(r=>({id:r.candidate.id,TOPSIS:f(r.topsisScore),rankT:r.topsisRank,SAW:f(r.sawScore),rankS:r.sawRank})));
console.log(`CR=${f(result.ahp.cr)}; rho=${f(result.comparison.spearmanRho)}. Hasil: examples/hasil-latihan.json dan docs/03-contoh-perhitungan.md`);
