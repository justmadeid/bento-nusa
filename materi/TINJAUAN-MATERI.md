# Tinjauan awal materi SPK

Tanggal tinjauan: 14 November 2026. Catatan ini membedakan konsep metode dari angka contoh yang perlu diverifikasi. OCR pada PDF berbasis gambar dapat salah mengenali simbol; temuan numerik di bawah dihitung ulang dari angka yang terbaca dan perlu dicocokkan dengan slide asli saat implementasi.

## Relevansi untuk proyek

- `8. Metode TOPSIS.pdf`, slide 3–10: SPK menuntut alternatif keputusan dan peringkat; model mencakup data, pembobotan, penilaian, perangkingan, serta antarmuka. Kriteria dapat berupa benefit, cost, atau match. Kriteria match perlu ditransformasikan menjadi skor kesesuaian sebelum TOPSIS/SAW dipakai.
- `Course Material SPKC - 5 - Overview Dec Model.pptx.pdf`, slide 14–24: SAW memakai normalisasi matriks keputusan dan jumlah berbobot. Contoh enam kandidat seluruhnya benefit.
- `8. Metode TOPSIS.pdf`, slide 13–30: TOPSIS memakai normalisasi vektor, pembobotan, solusi ideal positif/negatif, jarak, dan kedekatan relatif. Slide 24 menyatakan bobot bisa berasal dari AHP. Ini mendukung rancangan AHP sebagai pembobotan dan TOPSIS sebagai pemeringkatan.
- `11. Membangun-DSS.pdf`, slide 7–8: proses DSS meliputi perencanaan, penelitian data, analisis model, perancangan data/model/dialog, implementasi, dan evaluasi. Slide 27 mengingatkan risiko hasil salah akibat proses pengembangan dan pengelolaan data.
- `7. Metode PROFILE MATCHING (PM) Klas IDS.pdf`: metode terpisah yang menggunakan gap profil, pemetaan bobot gap, core/secondary factor, dan agregasi aspek. Berguna sebagai konteks kuliah, tetapi tidak masuk alur AHP–TOPSIS/SAW yang sedang dirancang.
- `10. GDSS.pdf`: keputusan kelompok, termasuk agregasi peringkat dengan Borda dan Copeland.
- `11. Group DSS presentasi.pdf`: materi GDSS berbasis gambar; telah dibaca ulang melalui OCR. Isinya menjelaskan tujuan, komponen, dan tingkatan GDSS. Keduanya relevan jika aplikasi kelak melibatkan lebih dari satu pengambil keputusan, tetapi bukan dasar alur individu saat ini.
- Berkas knowledge graph dan presentasi KPI yang sempat ada saat tinjauan pertama kini tidak ada di folder. Keduanya tidak termasuk inventaris materi SPK saat ini.

## Koreksi dan pemeriksaan contoh yang terverifikasi

1. TOPSIS, slide 28: solusi ideal negatif untuk kriteria pertama mencetak `max {2,9440; 1,9627; 3,5328} = 2,9440`. Nilai maksimum yang benar adalah **3,5328**. Dengan matriks Y pada slide 26 dan arah benefit/cost pada slide 18, A- yang benar adalah `(3,5328; 1,3919; 3,1712; 1,9185; 1,5308)`. Menghitung ulang menghasilkan D+ ≈ `(0,9870; 0,7706; 2,4418)`, D- ≈ `(1,9850; 2,1991; 0,5103)`, dan V ≈ `(0,6679; 0,7405; 0,1729)`. Peringkat akhir pada slide 30 tetap A2 > A1 > A3. Jadi angka salah berada pada tampilan A-, sedangkan jarak berikutnya tampaknya memakai nilai yang benar.
2. Profile Matching, slide 52: perhitungan akhir `20% × 3,94 + 30% × 4,12 + 50% × 4,5` adalah **4,274**. Angka antara yang dicetak `0,78 + 1,24 + 2,25` berjumlah **4,27**, bukan 4,274. Nilai antara tanpa pembulatan ialah `0,788 + 1,236 + 2,25 = 4,274`. Karena itu implementasi harus menyimpan presisi penuh dan membulatkan hanya saat menampilkan hasil.

3. AHP, slide 14–17: matriks perbandingan `[[1, 1/2, 3], [2, 1, 4], [1/3, 1/4, 1]]` menghasilkan bobot dengan pendekatan normalisasi kolom dan rata-rata baris ≈ `(0,32024; 0,55714; 0,12262)`, λ ≈ `3,01832`, dan CR ≈ `0,0158` memakai RI 0,58. Ini mendukung bobot tercetak `(0,32; 0,56; 0,12)` dan CR tercetak `0,016`. Slide 16 membulatkan Ax menjadi `(0,97; 1,69; 0,37)` lalu menampilkan rasio `(3,02; 3,03; 3,01)`; rasio itu tidak dapat direproduksi dari angka Ax dan bobot yang sudah dibulatkan. Simpan presisi penuh pada perhitungan. Tabel RI pada slide 16 juga mencetak RI untuk n=7 sebagai `1`, yang patut diverifikasi terhadap sumber RI sebelum dipakai untuk matriks 7 kriteria.

4. SAW, slide 20–24 pada `Course Material SPKC - 5 - Overview Dec Model.pptx.pdf`: dari matriks nilai asli, semua benefit, dan bobot `(0,35; 0,25; 0,25; 0,15)`, perhitungan tanpa pembulatan antara memberi skor Indra `0,796078`, Roni `0,770588`, Putri `0,900980`, Dani `0,912157`, Ratna `0,939412`, Mira `0,783725`. Urutan tetap Ratna > Dani > Putri > Indra > Mira > Roni. Skor slide 23 `(0,796; 0,770; 0,900; 0,909; 0,939; 0,784)` tidak semuanya cocok dengan data asli; beberapa juga tidak tepat bila dihitung dari matriks R dua desimal yang ditampilkan. Contoh jelas: Dani `0,35×(82/85)+0,25×(70/75)+0,25×(65/85)+0,15×1 = 0,912157`, sedangkan slide menulis `0,909`. Peringkat pemenang tidak berubah.

## Hal yang belum diverifikasi

- `9. Analytic Hierarchy Process (AHP).pdf` kini tersedia dan berhasil dibaca; PDF ini menggantikan hambatan pembacaan berkas `.ppt` lama. Contoh AHP telah dihitung ulang secara independen.
- Materi SAW kini tersedia dalam `Course Material SPKC - 5 - Overview Dec Model.pptx.pdf`, slide 14–24. Definisi SAW untuk benefit/cost ada di slide 16, tetapi contoh numeriknya seluruh kriteria benefit. Perlakuan nilai nol pada cost dan tie ranking tetap perlu ditetapkan eksplisit sebelum implementasi.
- Beberapa PDF berbasis gambar dibaca lewat OCR. Persamaan/simbol pada OCR dapat hilang; gunakan slide asli untuk pemeriksaan final.

## Implikasi rancangan

Gunakan satu matriks alternatif dan bobot AHP yang sama untuk TOPSIS serta SAW. Simpan nilai mentah, arah kriteria, transformasi rating/match, hasil antara, dan aturan pembulatan. Lakukan verifikasi numerik independen sebelum membangun antarmuka hasil.
