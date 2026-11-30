# Persiapan presentasi dan tanya jawab BentoNusa

Pegangan utama: **“Kami membantu memilih prioritas lokasi berdasarkan data dan preferensi yang dapat diperiksa. Keputusan akhirnya tetap pada pengelola.”** Kuasai alasan di balik setiap langkah sebelum menghafal rumus.

## 1 Narasi presentasi sekitar delapan menit

| Waktu | Yang ditunjukkan | Contoh kalimat |
| --- | --- | --- |
| 0:00–1:00 | Cerita cabang dan pilihan lokasi | “Lokasi ramai belum tentu paling cocok. Bisa jadi sewanya tinggi atau pesaingnya padat. Kita perlu membandingkan beberapa faktor sekaligus.” |
| 1:00–2:00 | Enam kriteria | “Ada empat faktor yang nilainya makin tinggi makin baik, dan dua yang makin rendah makin baik: sewa dan persaingan.” |
| 2:00–3:00 | Bobot AHP | “AHP membantu menjawab mana yang lebih penting. Kami membandingkan dua faktor sekaligus, lalu memeriksa konsistensinya melalui CR.” |
| 3:00–4:00 | Diagram dua jalur model | “Bobot yang sama dipakai dua metode. SAW menjumlahkan nilai berbobot; TOPSIS melihat kedekatan ke kondisi terbaik dan jarak dari kondisi terburuk.” |
| 4:00–5:30 | Data latihan, Komparasi | “Pada empat ruko fiktif ini, keduanya memilih L3. Namun, urutan lain berbeda dan korelasinya 0,20. Pemenang sama tidak berarti semua urutan sama.” |
| 5:30–6:30 | Edit sewa L3 menjadi 90 | “Sekarang kita ubah satu input saja. L3 turun ke peringkat empat di kedua metode. Ini menunjukkan pengaruh data terhadap rekomendasi.” |
| 6:30–7:30 | Bedah Rumus | “Hasil dapat ditelusuri dari data awal, normalisasi, bobot, sampai skor. Semua perhitungan menggunakan presisi penuh.” |
| 7:30–8:00 | Kesimpulan dan batasan | “Aplikasi ini prototipe pendukung keputusan. Untuk pemakaian nyata, kami perlu data survei terverifikasi, penyimpanan permanen, dan evaluasi hasil lapangan.” |

Jika waktu hanya tiga menit: jelaskan masalah, peran tiga metode, tampilkan hasil latihan, lalu ubah sewa L3. Peta dan 3D bisa ditunjukkan setelah alur keputusan dipahami.

## 2 Urutan demo yang dapat diulang

1. Pastikan server hidup dan buka `http://localhost:3000/?autostart=1&dataset=latihan` pada tab demo.
2. Siapkan satu tab lain untuk presentasi pembuka bawaan bila diperlukan. Jelaskan peralihan dari studi kasus delapan ruko ke latihan empat ruko.
3. Di Komparasi, klik Reset Semua. Pastikan CR sekitar 0,006 dan ρ = 0,200.
4. Tunjukkan L3 peringkat 1 di kedua metode. TOPSIS L3 = 0,646481; SAW L3 = 0,840959.
5. Buka Bedah Rumus. Jelaskan satu nilai saja dahulu: SAW sewa L3 = 40/55, kemudian dikalikan bobot sewa.
6. Kembali ke Lokasi & Peta, Edit Nilai L3, ubah sewa menjadi 90.
7. Di Komparasi, TOPSIS memilih L1, SAW memilih L2. L3 menjadi peringkat 4 pada keduanya.
8. Reset Semua sebelum mencoba preset lain atau menjawab pertanyaan tentang data awal.
9. Ekspor/cetak jika perlu. Jangan refresh sebelum catatan perubahan disimpan.

## 3 Pertanyaan tentang masalah dan pilihan metode

### Apa masalah yang diselesaikan?

Memprioritaskan lokasi cabang dari beberapa ruko dengan mempertimbangkan sewa, mahasiswa, parkir, daya beli, akses, dan persaingan. Model belum menghitung laba bersih atau menentukan kapan balik modal.

### Mengapa perlu SPK jika pemilik bisa memilih sendiri?

SPK membuat alasan pemilihan lebih terstruktur dan dapat ditelusuri. Pemilik dapat menguji perubahan prioritas dan melihat konsekuensinya. Keahlian pemilik tetap diperlukan untuk memilih kriteria dan memvalidasi data.

### Mengapa memakai AHP bersama TOPSIS dan SAW?

AHP digunakan untuk menyusun bobot dari perbandingan kepentingan. TOPSIS dan SAW digunakan untuk membandingkan alternatif dengan cara agregasi berbeda. Ini memisahkan proses menentukan prioritas dari proses menilai lokasi.

### Mengapa tidak memakai AHP saja?

AHP juga dapat dipakai untuk pemeringkatan alternatif, seperti dijelaskan materi. Pada rancangan ini, alternatif memiliki data numerik dan jumlahnya dapat bertambah, sehingga pemeringkatan dilakukan langsung oleh TOPSIS/SAW tanpa meminta perbandingan setiap pasangan ruko pada setiap kriteria. Ini pilihan desain, bukan bukti bahwa AHP saja buruk.

### Mengapa dua metode? Mana yang paling benar?

Dua metode membantu melihat apakah kesimpulan berubah ketika cara pengolahan berubah. Tidak ada bukti dari korelasi saja bahwa satu metode paling benar. Evaluasi terhadap keputusan ahli dan hasil lapangan diperlukan untuk menilai kesesuaiannya.

### Apa arti hybrid?

Penggabungan tugas: AHP untuk bobot, kemudian TOPSIS atau SAW untuk peringkat. Bukan merata-ratakan skor TOPSIS dan SAW, dan bukan melatih model AI.

### Mengapa tidak Profile Matching atau WP?

Profile Matching cocok ketika ada profil target dengan penilaian gap dan core/secondary factor. Rancangan ini memprioritaskan benefit/cost, sehingga menggunakan SAW dan TOPSIS. WP memakai perkalian berpangkat bobot; ia ada dalam materi tetapi belum diimplementasikan. Pemilihan ini harus dinilai dari tujuan dan asumsi kasus.

### Apakah ini GDSS?

Belum. Sistem saat ini memakai satu profil bobot dalam satu sesi. GDSS membutuhkan dukungan beberapa pengambil keputusan dan mekanisme menyelesaikan perbedaan, misalnya agregasi Borda/Copeland atau agregasi preferensi. Dua metode perhitungan bukan dua orang pengambil keputusan.

## 4 Pertanyaan tentang data dan bobot

### Dari mana data diperoleh? Apakah hasil survei?

“Data yang saya demonstrasikan adalah data latihan sintetis. Data bawaan merupakan input studi kasus di proyek; saya tidak mengklaimnya sebagai survei terverifikasi tanpa bukti sumber.” Untuk penerapan nyata, siapkan daftar sumber, tanggal, penilai, dan rubrik setiap nilai.

### Mengapa hanya enam kriteria?

Enam faktor tersebut mewakili biaya lokasi, potensi pelanggan, fasilitas, dan kompetisi dalam lingkup studi kasus. Belum mencakup semuanya. Biaya renovasi, izin, banjir, luas bangunan, dan logistik dapat menjadi kriteria tambahan atau syarat kelayakan setelah divalidasi bersama pengelola.

### Apakah skor 8 untuk parkir berarti delapan kendaraan?

Tidak. Itu skor kualitas/kapasitas parkir pada skala 1–10. Rubrik yang konsisten diperlukan agar penilai memberi makna yang sama pada angka 8. Demikian juga indeks mahasiswa 85 bukan jumlah 85 orang.

### Siapa yang menentukan bobot?

Pengambil keputusan atau ahli yang memahami kebutuhan usaha. AHP menghitung bobot dari penilaian mereka, bukan menemukan prioritas bisnis secara otomatis. Pada demo, matriks preset adalah asumsi skenario yang tersedia dalam kode.

### Apa bedanya nilai ruko dan bobot?

Nilai ruko menjelaskan kondisi lokasi, misalnya sewa 55 juta. Bobot menjelaskan pentingnya sewa dibanding faktor lain. Mengubah bobot sewa tidak mengubah harga sewa ruko.

### Mengapa persaingan adalah cost?

Skor C6 menyatakan intensitas persaingan; makin tinggi berarti makin banyak/kuat pesaing dan kurang diinginkan dalam model. Jika definisi skor dibalik menjadi “keunggulan menghadapi pesaing”, arah kriterianya juga harus ditinjau ulang.

### Apakah AHP menghilangkan subjektivitas?

Tidak. AHP menyusun preferensi subjektif secara terstruktur dan menguji konsistensinya. Subjektivitas perlu dikelola dengan ahli yang relevan, alasan tertulis, data, dan analisis sensitivitas.

### Bagaimana jika ada anggaran maksimum?

Gunakan penyaringan awal untuk syarat yang wajib. Jika batas sewa 60 juta, ruko 85 juta perlu dikeluarkan sebelum pemeringkatan bila batas itu tidak bisa dilanggar. Memberi bobot sewa tinggi saja belum menjamin batas terpenuhi.

## 5 Pertanyaan tentang perhitungan

### Mengapa matriks AHP diagonalnya 1 dan ada 1/3?

Kriteria dibandingkan dengan dirinya sendiri sama penting, sehingga diagonalnya 1. Jika A tiga kali lebih penting daripada B, B terhadap A adalah 1/3. Sifat ini disebut resiprokal.

### Mengapa enam kriteria memerlukan 15 pasangan?

Jumlah pasangan unik adalah n(n−1)/2. Untuk n = 6, hasilnya 15. Pasangan terbalik dan diagonal tidak perlu dinilai ulang.

### Apakah bobot dihitung dengan eigenvector?

Implementasi ini menggunakan pendekatan normalisasi kolom dan rata-rata baris, seperti contoh materi. Kemudian Aw dibagi w untuk mengestimasi λ maksimum dan menghitung konsistensi. Bukan solver eigenvector eksak.

### Apa fungsi CR? Mengapa batasnya 0,10?

CR membandingkan inkonsistensi penilaian dengan indeks acak RI. Materi dan kode memakai batas penerimaan 0,10. Ini aturan penerimaan konsistensi penilaian, bukan ambang akurasi prediksi bisnis.

### Apa yang dilakukan saat CR lebih dari 0,10?

Tinjau pasangan yang saling bertentangan. Misalnya sangat mengutamakan A atas B, B atas C, tetapi C jauh di atas A. Jangan sekadar mengubah angka sampai hijau; pastikan perubahan mencerminkan preferensi yang masuk akal. Aplikasi hanya memberi peringatan, belum memblokir perhitungan.

### Apakah CR berlaku pada bobot cepat?

Tidak. Mode cepat memasukkan proporsi secara langsung dan menormalisasikannya. CR yang ditampilkan untuk matriks AHP adalah milik matriks itu, bukan bukti konsistensi bobot cepat.

### Mengapa SAW dan TOPSIS harus dinormalisasi?

Agar data dengan satuan dan skala berbeda bisa digabungkan. Menjumlahkan sewa 55 juta dengan skor parkir 8 secara langsung tidak bermakna. Kedua metode memiliki aturan normalisasi yang berbeda.

### Apa beda normalisasi ketiganya?

AHP: elemen matriks kepentingan dibagi jumlah kolom. SAW: nilai alternatif dibanding maksimum atau minimum sesuai benefit/cost. TOPSIS: nilai alternatif dibagi akar jumlah kuadrat kolom. Objek dan tujuan normalisasinya berbeda.

### Apa itu A+ dan A−?

A+ adalah gabungan nilai terbaik tiap faktor setelah normalisasi dan pembobotan. A− adalah gabungan terburuknya. Keduanya tidak harus merupakan ruko yang benar-benar ada. Cost mengambil minimum pada A+, benefit mengambil maksimum.

### Mengapa D− ada di pembilang TOPSIS?

Karena makin jauh dari kondisi terburuk makin diinginkan. Rumus `D−/(D+ + D−)` memberi nilai lebih tinggi ketika relatif jauh dari A− dan dekat A+. Dekat ke A− bukan keunggulan.

### Apakah TOPSIS otomatis menolak ruko dengan satu kelemahan besar?

Tidak. TOPSIS tidak memiliki aturan veto otomatis. Dampak kelemahan bergantung pada bobot dan posisi seluruh alternatif. Jika suatu faktor adalah syarat wajib, gunakan filter kelayakan terpisah.

### Apakah skor SAW 0,84 lebih baik daripada TOPSIS 0,65?

Tidak bisa dibandingkan begitu. Itu dua ukuran yang dihitung dengan cara berbeda. Bandingkan ruko dalam satu metode dan gunakan peringkat untuk membahas perbedaan antarmetode.

### Jika kedua pemenang sama, apakah semua hasil sama?

Tidak. Data latihan menghasilkan L3 sebagai pemenang kedua metode, tetapi L1 dan L2 bertukar urutan. Korelasi keseluruhannya hanya 0,20. Jadi “pemenang sama” berbeda dari “urutan sama”.

### Mengapa peringkat lama berubah saat menambah ruko?

Kumpulan pembanding berubah. Pada SAW, min/max bisa berubah; pada TOPSIS, pembagi dan titik ideal bisa berubah. Skor bersifat relatif terhadap kandidat yang dimasukkan.

### Apa yang terjadi jika ada skor sama?

Implementasi sekarang masih memberi nomor peringkat berurutan sesuai hasil sort. Belum memakai average rank. Untuk analisis statistik dengan skor sama, penanganan ties dan perhitungan Spearman perlu diperbaiki. Perbedaan angka yang hanya tampak sama setelah pembulatan bukan otomatis tie.

### Bagaimana membuktikan perhitungannya benar?

Tunjukkan satu perhitungan manual, tabel hasil antara, pengujian kode, dan pemeriksaan independen. `npm run contoh:hitung` menjalankan mesin proyek; pemeriksaan Python terpisah membandingkan hasilnya. Benar secara aritmetika belum membuktikan data atau keputusan bisnisnya benar.

## 6 Pertanyaan tentang implementasi

### Apa fungsi Google Maps dan tampilan 3D?

Memberi konteks visual dan membantu peninjauan lokasi. Keduanya tidak menghasilkan skor kriteria secara otomatis. Ilustrasi 3D bukan bukti kondisi bangunan nyata.

### Apakah ini aplikasi AI atau machine learning?

Mesin keputusan ini deterministik berbasis rumus. Tidak ada proses training atau prediksi dari model machine learning. Nama paket Gemini yang ada di dependensi tidak berarti hasil peringkat dibuat AI.

### Di mana data disimpan?

Data awal ada di berkas proyek, perubahan pengguna ada di state browser. Belum ada database atau pemulihan sesi setelah refresh. Ekspor UI adalah ringkasan, belum backup lengkap yang bisa diimpor.

### Apa kelemahan utama dan rencana pengembangannya?

Prioritasnya adalah validasi sumber dan rubrik data, penyimpanan/impor sesi, penanganan ties dan validasi input, serta evaluasi bersama ahli. Setelah itu dapat ditambahkan keputusan kelompok dan kriteria atau filter kelayakan lain sesuai kebutuhan.

### Bagaimana jika peta tidak tersedia saat presentasi?

Perhitungan tetap berjalan. Tunjukkan data, bobot, Komparasi, dan Bedah Rumus. Jelaskan peta sebagai fitur konteks, bukan prasyarat model keputusan.

## 7 Kalimat yang perlu dihindari

| Hindari | Gunakan |
| --- | --- |
| “CR kecil berarti keputusan pasti benar.” | “Penilaian kepentingan cukup konsisten; data tetap perlu diverifikasi.” |
| “TOPSIS 0,65 berarti peluang berhasil 65%.” | “Skor kedekatan relatifnya 0,65 terhadap alternatif yang dibandingkan.” |
| “Dua model sepakat, jadi akurasinya 100%.” | “Pemenangnya sama; kesamaan seluruh urutan dilihat terpisah.” |
| “Data Google Maps otomatis menentukan nilai parkir.” | “Nilai parkir dimasukkan pengguna; peta membantu pemeriksaan visual.” |
| “AHP membuat semua penilaian objektif.” | “AHP membuat preferensi lebih terstruktur dan dapat diperiksa.” |
| “Ruko termurah pasti menang.” | “Sewa hanya satu faktor; hasil juga dipengaruhi faktor lain dan bobot.” |

## 8 Latihan mandiri sebelum hari presentasi

Jawab tanpa membuka catatan:

1. Jelaskan alur data → bobot → normalisasi → skor → peringkat dalam 30 detik.
2. Mengapa sewa 55 memperoleh normalisasi SAW 40/55, bukan 55/40?
3. Mengapa jumlah bobot 1, tetapi jumlah skor semua ruko tidak harus 1?
4. Apa perbedaan CR dan Spearman?
5. Tunjukkan perubahan peringkat ketika sewa L3 naik, lalu kembalikan keadaan awal.
6. Sebutkan satu keterbatasan matematis, satu keterbatasan data, dan satu keterbatasan implementasi.

Kunci ringkas: (2) sewa adalah cost; (3) bobot adalah pembagian kepentingan, skor dihitung masing-masing ruko; (4) CR mengukur konsistensi pasangan kriteria, Spearman mengukur kesamaan urutan dua hasil; (6) contoh: ties belum ditangani, rubrik survei perlu validasi, sesi belum persisten.

Jika pertanyaan belum bisa dijawab, gunakan: “Yang sudah saya verifikasi adalah bagian ini … Untuk bagian tersebut saya perlu menguji …” Lanjutkan dengan data atau langkah yang bisa ditunjukkan, tanpa mengarang hasil validasi.
