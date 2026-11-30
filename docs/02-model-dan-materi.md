# Memahami model dan hubungannya dengan materi kuliah

Proyek ini adalah prototipe sistem pendukung keputusan untuk menentukan prioritas lokasi cabang restoran. Masalahnya memiliki beberapa faktor yang bisa saling bertentangan: lokasi ramai bisa mahal, lokasi murah bisa kurang mudah diakses. Sistem membuat pertimbangan itu eksplisit melalui data, bobot, dan peringkat.

## 1 Peta materi yang digunakan

Nomor halaman di bawah adalah urutan halaman PDF, dimulai dari 1. Ringkasan ini menjelaskan kaitan dengan proyek, bukan menyatakan seluruh metode di materi telah diterapkan.

| Materi lokal | Bagian relevan | Hubungan dengan proyek |
| --- | --- | --- |
| [Overview Decision Model](../materi/Course%20Material%20SPKC%20-%205%20-%20Overview%20Dec%20Model.pptx.pdf) | Hlm. 3–13: data, model, pembobotan, scoring, benefit/cost/match; hlm. 14–24: SAW | Dasar struktur SPK dan perhitungan jumlah berbobot. WP pada hlm. 25–40 tidak dipakai |
| [Analytic Hierarchy Process](../materi/9.%20Analytic%20Hierarchy%20Process%20%28AHP%29.pdf) | Hlm. 2–10: hierarki dan pasangan; hlm. 14–17: normalisasi, bobot, konsistensi | AHP menentukan bobot enam kriteria dan CR. Proyek tidak memakai AHP untuk membandingkan setiap pasangan ruko |
| [Metode TOPSIS](../materi/8.%20Metode%20TOPSIS.pdf) | Hlm. 13–20: alur rumus; hlm. 24: AHP dapat menjadi sumber bobot; hlm. 25–30: contoh | Mendukung kombinasi pembobotan AHP dengan pemeringkatan TOPSIS |
| [Membangun DSS](../materi/11.%20Membangun-DSS.pdf) | Hlm. 7–8: proses pengembangan dan subsistem; hlm. 16–23: prototipe; hlm. 27–30: kualitas data dan fleksibilitas | Pemetaan data–model–dialog serta fitur mencoba perubahan input dan prioritas |
| [Profile Matching](../materi/7.%20Metode%20PROFILE%20MATCHING%20%28PM%29%20Klas%20IDS.pdf) | Hlm. 13–21: target, gap, core/secondary factor | Metode pembanding konseptual, tidak dijalankan di aplikasi |
| [GDSS](../materi/10.%20GDSS.pdf) | Hlm. 2–5: beberapa pengambil keputusan; hlm. 5–18: Borda dan Copeland | Rujukan pengembangan keputusan kelompok. Dua metode tidak otomatis membuat aplikasi menjadi GDSS |
| [Group DSS](../materi/11.%20Group%20DSS%20presentasi.pdf) | Hlm. 2–8: tujuan, komponen, dan tingkat dukungan kelompok; hlm. 15: negosiasi | Menjelaskan kebutuhan kolaborasi, agregasi preferensi, dan penyelesaian konflik yang belum tersedia |

Berkas `.ppt` AHP lama juga ada. Pembahasan AHP di sini menggunakan PDF yang dapat dibaca dan diperiksa, bukan menganggap kedua format sudah dibandingkan halaman demi halaman. `TINJAUAN-MATERI.md` adalah catatan pendamping; persamaan dan angka penting dicocokkan kembali ke PDF.

## 2 Gambaran alur

```mermaid
flowchart TD
    D[Data kondisi setiap ruko] --> X[Matriks alternatif dan kriteria]
    P[Perbandingan kepentingan kriteria] --> A[AHP: bobot dan CR]
    A --> W[Bobot aktif]
    Q[Bobot cepat langsung] --> W
    X --> T[TOPSIS]
    X --> S[SAW]
    W --> T
    W --> S
    T --> C[Bandingkan peringkat dan Spearman]
    S --> C
    C --> U[Tinjau data dan ambil keputusan]
```

AHP, SAW, dan TOPSIS adalah metode berbeda. Aplikasi menjalankan **AHP → TOPSIS** dan **AHP → SAW** sebagai dua jalur. Skor akhir kedua jalur tidak dirata-ratakan menjadi satu skor gabungan.

Dalam mode bobot cepat, sumber bobot berasal dari pengguna secara langsung. Karena itu lebih tepat menyebut hasilnya **TOPSIS/SAW dengan bobot langsung**, bukan hasil pembobotan AHP baru.

## 3 Bedakan istilah sebelum menghafal rumus

| Istilah | Artinya di proyek | Contoh |
| --- | --- | --- |
| Alternatif | Pilihan yang dibandingkan | Ruko L1, L2, L3, L4 |
| Kriteria | Faktor penilaian | Sewa, kepadatan mahasiswa, parkir |
| Data x | Kondisi satu alternatif pada satu kriteria | Sewa L3 = 55 juta per tahun |
| Bobot w | Tingkat kepentingan suatu kriteria | Sewa mempunyai pengaruh sekitar 20% pada bobot awal |
| Benefit | Nilai lebih besar lebih disukai | Skor parkir |
| Cost | Nilai lebih kecil lebih disukai | Sewa dan intensitas persaingan |
| Normalisasi | Mengubah skala data agar dapat digabungkan | Sewa jutaan rupiah dan skor 1–10 tidak dijumlahkan langsung |
| Peringkat | Urutan prioritas menurut model | L3 pada urutan pertama |
| Sensitivitas | Respons hasil terhadap perubahan input | Apa yang terjadi jika sewa L3 naik? |

Kriteria *match* pada materi berarti mendekati target tertentu, bukan selalu makin besar atau makin kecil. Implementasi sekarang hanya mendukung benefit dan cost. Skor C4 sudah merepresentasikan kecocokan harga menu, sehingga diperlakukan sebagai benefit; aplikasi tidak menghitung sendiri jarak harga terhadap target.

## 4 AHP langkah demi langkah

AHP adalah **Analytic Hierarchy Process**. Tujuan di tingkat atas adalah memilih lokasi; di bawahnya ada enam kriteria; ruko menjadi alternatif. Dalam proyek ini AHP berhenti pada bobot kriteria, lalu dua metode lain menyusun peringkat alternatif.

Misalkan n = jumlah kriteria aktif. Matriks A berukuran n × n. Diagonal bernilai 1, semua elemen positif, dan aji = 1/aij. Enam kriteria memerlukan 15 penilaian pasangan, bukan 36 penilaian bebas.

1. Jumlahkan setiap kolom: `cj = Σi aij`.
2. Normalisasi kolom: `nij = aij / cj`.
3. Ambil rata-rata baris: `wi = (Σj nij) / n`. Kode menormalisasi lagi untuk menghilangkan selisih kecil floating point.
4. Kalikan matriks dengan bobot: `zi = (Aw)i = Σj aij × wj`.
5. Estimasikan λ maksimum: `λ ≈ rata-rata(zi/wi)`.
6. Hitung `CI = (λ − n)/(n − 1)` dan `CR = CI/RI`.
7. Jika `CR ≤ 0,10`, penilaian dinyatakan cukup konsisten.

**Penting saat ditanya implementasi:** kode menggunakan pendekatan normalisasi kolom dan rata-rata baris, sebagaimana contoh materi AHP halaman 14–16. Kode tidak menjalankan solver eigenvector utama secara eksak atau iterasi pangkat. Sebutan “vektor prioritas pendekatan” lebih tepat untuk menjelaskan detail implementasinya.

Untuk enam kriteria, RI = 1,24. Matriks default aktual menghasilkan **CR sekitar 0,005945**, bukan 0,024 yang pernah tertulis pada komentar lama. Nilai benar harus berasal dari perhitungan matriks saat ini. CI dijaga tidak negatif oleh kode untuk mengatasi selisih numerik.

CR tidak memeriksa kebenaran observasi ruko. Penilai bisa konsisten mengutamakan faktor yang kurang relevan; karena itu pemilihan kriteria tetap perlu justifikasi bisnis.

## 5 SAW langkah demi langkah

SAW adalah **Simple Additive Weighting**, penjumlahan nilai berbobot. Misalkan xij adalah data ruko i pada kriteria j.

- Benefit: `rij = xij / max_i(xij)`.
- Cost: `rij = min_i(xij) / xij`.
- Skor: `Si = Σj wj × rij`.

Urutkan S dari besar ke kecil. Dengan data positif dan bobot nonnegatif berjumlah 1, hasil berada pada rentang 0–1. Keunggulan satu kriteria dapat mengimbangi kekurangan kriteria lain melalui penjumlahan kontribusi.

Contoh: minimum sewa empat ruko adalah 40. Ruko dengan sewa 55 memperoleh `40/55 = 0,727273`; ruko sewa 85 memperoleh `40/85 = 0,470588`. Arah cost sudah ditangani oleh rumus, sehingga tidak perlu membalik nilai sewa terlebih dahulu.

## 6 TOPSIS langkah demi langkah

TOPSIS adalah **Technique for Order Preference by Similarity to Ideal Solution**. Model mengukur posisi relatif ruko terhadap gabungan kondisi terbaik dan terburuk pada data yang dibandingkan.

1. Pembagi tiap kolom: `bj = √Σi xij²`.
2. Normalisasi vektor: `rij = xij/bj`.
3. Pembobotan: `yij = wj × rij`.
4. Ideal positif A+: maksimum y untuk benefit, minimum y untuk cost.
5. Ideal negatif A−: minimum y untuk benefit, maksimum y untuk cost.
6. Jarak: `Di+ = √Σj(yij − Aj+)²` dan `Di− = √Σj(yij − Aj−)²`.
7. Kedekatan relatif: `Vi = Di−/(Di+ + Di−)`, lalu urutkan menurun.

**Dekat A+ dan jauh A− adalah arah yang diinginkan.** A− bukan titik yang harus didekati. Jangan menjelaskan bahwa TOPSIS “menghukum karena jauh dari ideal negatif”.

TOPSIS juga bukan aturan veto: satu faktor buruk tidak otomatis menggugurkan ruko. Pengaruhnya bergantung pada bobot, jarak, dan kandidat pembanding. Istilah “profil paling seimbang” tidak otomatis terbukti hanya karena ruko menang TOPSIS.

## 7 Mengapa hasilnya berbeda

SAW dan TOPSIS berbeda pada **normalisasi** dan **agregasi**. SAW memakai rasio terhadap min/max dan jumlah linear. TOPSIS memakai pembagi akar jumlah kuadrat serta rasio dua jarak Euclidean. Perbedaan itu cukup untuk menghasilkan urutan berbeda pada input dan bobot yang sama.

Pada empat data latihan, L3 menang di keduanya, tetapi L1 berada di urutan 2 TOPSIS dan 4 SAW; L2 berada di urutan 4 TOPSIS dan 2 SAW. Saat menjelaskan penyebab spesifik, tunjukkan kontribusi SAW dan jarak TOPSIS di tabel lengkap, bukan mengandalkan slogan tentang sifat metode.

Korelasi Spearman pada kode adalah `ρ = 1 − 6Σdi² / [m(m² − 1)]`, dengan m jumlah alternatif dan di selisih kedua peringkat. Pada latihan, Σd² = 8 dan m = 4, sehingga `ρ = 1 − 48/60 = 0,20`.

Ukuran ini adalah **kesamaan urutan**, bukan akurasi, probabilitas keberhasilan, atau bukti bahwa metode lebih baik. Akurasi terhadap hasil bisnis memerlukan pembanding nyata dan desain evaluasi tersendiri.

## 8 Pemetaan konsep ke kode

| Subsistem atau fungsi | Lokasi | Tanggung jawab |
| --- | --- | --- |
| Data awal | `src/data/katsuNusaData.ts` | Delapan ruko, enam kriteria, matriks awal, tiga skenario |
| Data latihan | `examples/data-latihan.json` | Empat alternatif fiktif dan matriks untuk belajar |
| Definisi struktur data | `src/types/dss.ts` | Tipe kriteria, kandidat, hasil perhitungan |
| Model | `src/engine/dss.ts` | `computeAHP`, `computeSAW`, `computeTOPSIS`, `compareModels` |
| Pengelolaan sesi | `src/App.tsx` | State data, bobot aktif, hitung ulang, pergantian menu, ekspor |
| Dialog pengguna | `src/components/` | Form lokasi, pengatur bobot, tabel, peta, rumus, 3D, presentasi |
| Verifikasi yang tersedia | `src/engine/dss.test.ts` | Konsistensi, rentang skor, skenario, kriteria nonaktif, bobot cepat |
| Contoh yang dapat diulang | `scripts/hitung-latihan.ts` | Menjalankan mesin yang sama dan menghasilkan tabel lengkap |

React dan TypeScript membangun antarmuka serta logika; Vite menjalankan dan membangun aplikasi; Tailwind mengatur gaya; Three.js menampilkan ilustrasi 3D. Perhitungan dilakukan di browser. Data berada di modul dan state aplikasi, belum berupa database persisten. Adanya paket Express atau Gemini dalam dependensi tidak berarti fitur backend atau AI sudah dipakai. Tidak ada training machine learning dalam mesin keputusan ini.

## 9 Hal yang perlu disebut jujur saat presentasi

- **Prototipe satu profil keputusan:** belum ada akun pengguna, agregasi beberapa penilai, atau Borda/Copeland. Dua jalur metode bukan dua pengambil keputusan.
- **Sumber data:** nilai bawaan belum dilengkapi bukti survei di struktur aplikasi; data latihan dinyatakan sintetis. Nilai acuan omzet/porsi cabang juga bukan validasi otomatis terhadap model lokasi.
- **Penyimpanan:** state hilang saat refresh; ekspor UI belum menjadi berkas pemulihan sesi.
- **Ties:** kode mengurutkan skor lalu memberi rank 1, 2, 3 secara berurutan. Skor yang sama belum diberi average rank. Karena itu Spearman pada data berties tidak boleh dianggap korelasi tie-aware yang sudah benar.
- **Data kosong/nol:** SAW membatasi nilai minimal 0,000001 dan memberi fallback 1 jika nilai hilang. TOPSIS memberi fallback 0 untuk nilai hilang. Ini pelindung komputasi, bukan pengganti validasi data. Gunakan input lengkap dan positif sesuai rentang.
- **Semua kandidat identik:** jika kedua jarak TOPSIS nol, implementasi mengembalikan skor 0. Ini berarti model tidak membedakan kandidat, bukan semua lokasi buruk.
- **Perubahan kumpulan alternatif:** min/max, pembagi, dan kondisi ideal bergantung pada kandidat. Penambahan/penghapusan kandidat dapat mengubah skor dan bahkan urutan lama.
- **Batas keras:** anggaran maksimum atau izin usaha belum menjadi filter kelayakan. Jika ada syarat wajib, saring kelayakan terlebih dahulu; jangan mengandalkan bobot saja.
- **Peta dan 3D:** membantu konteks visual, tidak mengukur otomatis parkir, kepadatan mahasiswa, atau kelayakan sewa.
- **Presentasi pembuka:** memakai data awal dan pratinjau skenario sendiri; bukan laporan langsung atas perubahan sesi simulasi.

## 10 Membaca angka materi dengan teliti

Pada PDF TOPSIS halaman 28, maksimum dari 2,9440; 1,9627; 3,5328 ditulis 2,9440. Maksimum yang benar adalah **3,5328**. Terapkan rumus sesuai arah benefit/cost; jangan menyalin angka salah ketik. Contoh akhirnya tetap memilih alternatif kedua.

Contoh AHP halaman 14–16 memakai matriks `[1, 1/2, 3; 2, 1, 4; 1/3, 1/4, 1]`. Bobot pendekatannya sekitar `(0,320238; 0,557143; 0,122619)` dan CR sekitar 0,0158. Perhitungan dari angka tampilan yang dibulatkan dapat berbeda dari presisi penuh. Matriks pada halaman 13 memiliki arah pasangan pertama yang berbeda dari contoh perhitungan halaman 14; gunakan satu matriks yang konsisten sepanjang penjelasan.

Contoh SAW pada Overview halaman 20 dan 23: data Dani `(82,70,65,85)` dengan bobot `(0,35;0,25;0,25;0,15)` dan maksimum `(85,75,85,85)` menghasilkan **0,912157**, bukan 0,909 yang tercetak. Pemenang tetap Ratna. Ini alasan untuk menunjukkan proses, bukan sekadar mencocokkan angka akhir slide.

Aturan proyek: pertahankan presisi saat menghitung, bulatkan saat menampilkan. Lihat [tabel hitung lengkap](03-contoh-perhitungan.md) untuk angka yang mengikuti mesin proyek.
