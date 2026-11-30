# Contoh perhitungan lengkap data latihan

Data sintetis untuk belajar, bukan hasil survei atau rekomendasi investasi. Koordinat hanya ilustrasi kawasan.

Dihasilkan ulang dengan `npm run contoh:hitung`. Angka tabel dibulatkan 6 desimal; mesin menggunakan presisi penuh. Contoh ini hanya membandingkan L1–L4, bukan dicampur dengan delapan ruko bawaan.

## 1 Data awal

| ID | Nama | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| L1 | Latihan Ruko Hemat | 40 | 75 | 5 | 7 | 6 | 4 |
| L2 | Latihan Ruko Ramai | 85 | 95 | 6 | 9 | 9 | 9 |
| L3 | Latihan Ruko Seimbang | 55 | 85 | 8 | 8 | 8 | 5 |
| L4 | Latihan Ruko Lapang | 60 | 70 | 9 | 8 | 7 | 3 |

C1: juta rupiah/tahun (cost); C2: indeks 1–100 (benefit); C3 parkir, C4 daya beli, C5 akses: skor 1–10 (benefit); C6 persaingan: skor 1–10 (cost). Angka 85 pada C2 adalah indeks, bukan 85 orang.

## 2 AHP menentukan bobot

Urutan baris dan kolom C1–C6. Nilai 2 pada C1 terhadap C3 berarti sewa dinilai dua kali lebih penting daripada parkir. Ini perbandingan kepentingan, bukan perbandingan harga sewa. Enam kriteria memerlukan 6 × 5 / 2 = 15 penilaian pasangan.

| Baris | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | 1.000000 | 0.500000 | 2.000000 | 1.000000 | 2.000000 | 3.000000 |
| C2 | 2.000000 | 1.000000 | 3.000000 | 2.000000 | 3.000000 | 4.000000 |
| C3 | 0.500000 | 0.333333 | 1.000000 | 0.500000 | 1.000000 | 2.000000 |
| C4 | 1.000000 | 0.500000 | 2.000000 | 1.000000 | 2.000000 | 3.000000 |
| C5 | 0.500000 | 0.333333 | 1.000000 | 0.500000 | 1.000000 | 2.000000 |
| C6 | 0.333333 | 0.250000 | 0.500000 | 0.333333 | 0.500000 | 1.000000 |

Jumlah setiap kolom:

| C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- |
| 5.333333 | 2.916667 | 9.500000 | 5.333333 | 9.500000 | 15.000000 |

Normalisasi: bagi setiap elemen dengan jumlah kolomnya.

| Baris | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | 0.187500 | 0.171429 | 0.210526 | 0.187500 | 0.210526 | 0.200000 |
| C2 | 0.375000 | 0.342857 | 0.315789 | 0.375000 | 0.315789 | 0.266667 |
| C3 | 0.093750 | 0.114286 | 0.105263 | 0.093750 | 0.105263 | 0.133333 |
| C4 | 0.187500 | 0.171429 | 0.210526 | 0.187500 | 0.210526 | 0.200000 |
| C5 | 0.093750 | 0.114286 | 0.105263 | 0.093750 | 0.105263 | 0.133333 |
| C6 | 0.062500 | 0.085714 | 0.052632 | 0.062500 | 0.052632 | 0.066667 |

Bobot = rata-rata setiap baris normalisasi.

| Kriteria | Bobot w | Persen | Aw | Aw / w |
| --- | --- | --- | --- | --- |
| C1 | 0.194580 | 19.458% | 1.176838 | 6.048087 |
| C2 | 0.331850 | 33.185% | 2.010913 | 6.059695 |
| C3 | 0.107608 | 10.761% | 0.647960 | 6.021512 |
| C4 | 0.194580 | 19.458% | 1.176838 | 6.048087 |
| C5 | 0.107608 | 10.761% | 0.647960 | 6.021512 |
| C6 | 0.063774 | 6.377% | 0.384064 | 6.022270 |

Contoh C1: normalisasi sel pertama = 1 / 5.333333 = 0.187500. Rata-rata enam sel baris C1 = 0.194580. Jumlah seluruh bobot = 1.

λ = rata-rata(Aw / w) = 6.036860. CI = (λ − 6) / 5 = 0.007372. RI untuk 6 kriteria = 1,24. CR = CI / RI = 0.005945 ≤ 0,10: cukup konsisten. Ini tidak menguji kebenaran data survei.

## 3 SAW menjumlahkan nilai berbobot

Benefit: r = x / maksimum kolom. Cost: r = minimum kolom / x. Karena itu sewa lebih rendah menghasilkan nilai normalisasi lebih tinggi.

| Ekstrem | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| Minimum | 40 | 70 | 5 | 7 | 6 | 3 |
| Maksimum | 85 | 95 | 9 | 9 | 9 | 9 |

Matriks normalisasi R:

| Ruko | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | 1.000000 | 0.789474 | 0.555556 | 0.777778 | 0.666667 | 0.750000 |
| L2 | 0.470588 | 1.000000 | 0.666667 | 1.000000 | 1.000000 | 0.333333 |
| L3 | 0.727273 | 0.894737 | 0.888889 | 0.888889 | 0.888889 | 0.600000 |
| L4 | 0.666667 | 0.736842 | 1.000000 | 0.888889 | 0.777778 | 1.000000 |

Kalikan tiap nilai R dengan bobot AHP, lalu jumlahkan per baris:

| Ruko | C1 | C2 | C3 | C4 | C5 | C6 | Jumlah S | Peringkat |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| L1 | 0.194580 | 0.261987 | 0.059782 | 0.151340 | 0.071738 | 0.047831 | 0.787258 | 4 |
| L2 | 0.091567 | 0.331850 | 0.071738 | 0.194580 | 0.107608 | 0.021258 | 0.818602 | 2 |
| L3 | 0.141513 | 0.296919 | 0.095651 | 0.172960 | 0.095651 | 0.038264 | 0.840959 | 1 |
| L4 | 0.129720 | 0.244521 | 0.107608 | 0.172960 | 0.083695 | 0.063774 | 0.802278 | 3 |

Contoh L3: sewa = 40/55 = 0.727273, mahasiswa = 85/95 = 0.894737. Kontribusi sewa = 0.194580 × 0.727273 = 0.141513. Setelah keenam kontribusi dijumlahkan, S(L3) = 0.840959.

## 4 TOPSIS mengukur kedekatan ke kondisi ideal

Pembagi setiap kolom adalah akar jumlah kuadrat nilai: √Σx². Untuk sewa: √(40² + 85² + 55² + 60²).

| C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- |
| 124.298029 | 163.630682 | 14.352700 | 16.062378 | 15.165751 | 11.445523 |

R = x / pembagi kolom:

| Ruko | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | 0.321807 | 0.458349 | 0.348367 | 0.435801 | 0.395628 | 0.349482 |
| L2 | 0.683840 | 0.580576 | 0.418040 | 0.560316 | 0.593442 | 0.786334 |
| L3 | 0.442485 | 0.519462 | 0.557386 | 0.498058 | 0.527504 | 0.436852 |
| L4 | 0.482711 | 0.427793 | 0.627060 | 0.498058 | 0.461566 | 0.262111 |

Y = R × bobot AHP:

| Ruko | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | 0.062617 | 0.152103 | 0.037487 | 0.084798 | 0.042573 | 0.022288 |
| L2 | 0.133062 | 0.192664 | 0.044984 | 0.109026 | 0.063859 | 0.050148 |
| L3 | 0.086099 | 0.172384 | 0.059979 | 0.096912 | 0.056763 | 0.027860 |
| L4 | 0.093926 | 0.141963 | 0.067476 | 0.096912 | 0.049668 | 0.016716 |

A+ mengambil maksimum Y untuk benefit dan minimum Y untuk cost. A− kebalikannya. Keduanya merupakan gabungan nilai per kriteria, bukan harus sebuah ruko nyata.

| Ideal | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| A+ | 0.062617 | 0.192664 | 0.067476 | 0.109026 | 0.063859 | 0.016716 |
| A− | 0.133062 | 0.141963 | 0.037487 | 0.084798 | 0.042573 | 0.050148 |

D+ = √Σ(Y − A+)²; D− = √Σ(Y − A−)²; V = D− / (D+ + D−). Nilai V lebih besar memperoleh peringkat lebih tinggi.

| Ruko | D+ | D− | V | Peringkat |
| --- | --- | --- | --- | --- |
| L1 | 0.060131 | 0.076429 | 0.559675 | 2 |
| L2 | 0.081154 | 0.060555 | 0.427319 | 4 |
| L3 | 0.036608 | 0.066946 | 0.646481 | 1 |
| L4 | 0.062442 | 0.061203 | 0.494989 | 3 |

Contoh L3: R sewa = 55 / 124.298029 = 0.442485; Y sewa = 0.086099. V(L3) = 0.066946 / (0.036608 + 0.066946) = 0.646481. D− yang besar berarti jauh dari kondisi terburuk, sehingga menguntungkan.

## 5 Bandingkan hasil

| ID | TOPSIS | Rank T | SAW | Rank S | d² |
| --- | --- | --- | --- | --- | --- |
| L3 | 0.646481 | 1 | 0.840959 | 1 | 0 |
| L1 | 0.559675 | 2 | 0.787258 | 4 | 4 |
| L4 | 0.494989 | 3 | 0.802278 | 3 | 0 |
| L2 | 0.427319 | 4 | 0.818602 | 2 | 4 |

Pemenang TOPSIS: L3. Pemenang SAW: L3. Spearman ρ = 1 − 6Σd² / [4(4²−1)] = 0.200000. Rumus ini dipakai untuk urutan tanpa ties. Skor SAW dan TOPSIS tidak boleh dibandingkan langsung sebagai ukuran akurasi.

## 6 Ubah prioritas pada data yang sama

| Skenario | CR | Urutan TOPSIS | Urutan SAW | ρ |
| --- | --- | --- | --- | --- |
| Default Seimbang | 0.005945 | L3 > L1 > L4 > L2 | L3 > L2 > L4 > L1 | 0.200000 |
| Ekspansi Hemat Modal | 0.006665 | L1 > L4 > L3 > L2 | L1 > L4 > L3 > L2 | 1.000000 |
| Kejar Volume Mahasiswa | 0.003128 | L3 > L2 > L4 > L1 | L2 > L3 > L4 > L1 | 0.800000 |

## 7 Uji perubahan satu data

Sewa L3 dinaikkan dari 55 menjadi 90 juta/tahun; data lain dan bobot awal tetap. Ini eksperimen sensitivitas, bukan ramalan harga.

| ID | Rank T awal | Rank T baru | Rank S awal | Rank S baru |
| --- | --- | --- | --- | --- |
| L1 | 2 | 1 | 4 | 3 |
| L2 | 4 | 3 | 2 | 1 |
| L3 | 1 | 4 | 1 | 4 |
| L4 | 3 | 2 | 3 | 2 |

## 8 Pembanding data bawaan proyek

Tabel ini dihitung pada delapan ruko bawaan, terpisah dari empat data latihan.

| Skenario | CR | Pemenang TOPSIS | Pemenang SAW | ρ |
| --- | --- | --- | --- | --- |
| Default Seimbang | 0.005945 | C1 | B2 | 0.571429 |
| Ekspansi Hemat Modal | 0.006665 | B3 | B3 | 0.976190 |
| Kejar Volume Mahasiswa | 0.003128 | B2 | B2 | 0.880952 |
