# Panduan penggunaan BentoNusa

Tujuan aplikasi adalah memilih prioritas lokasi cabang restoran dari beberapa alternatif. Anda bisa mengubah data dan prioritas, melihat pengaruhnya pada hasil, lalu menelusuri perhitungannya.

## 1 Menjalankan aplikasi

Gunakan Node.js 20.19+ untuk seri 20, atau 22.12 ke atas. Jalankan dari folder proyek:

```bash
npm ci
npm run dev
```

Buka [localhost:3000](http://localhost:3000/). Presentasi pembuka berisi tujuh slide. Gunakan **Lanjut**, **Kembali**, nomor slide, atau tombol panah keyboard. **Lewati ke Simulasi** dan tombol Escape membuka ruang simulasi. **Buka Presentasi** mengembalikan Anda ke slide pembuka.

API key tidak diperlukan untuk perhitungan. Fitur Google Maps dan Street View memerlukan konfigurasi `VITE_GOOGLE_MAPS_API_KEY` di `.env.local` atau `.env` dan layanan yang sesuai pada akun Google Maps. Setelah mengubah variabel lingkungan, mulai ulang server. Apabila peta gagal, lanjutkan demo data dan rumus; peta bukan mesin pembobotan atau sumber skor otomatis.

## 2 Memahami lima menu

| Menu pada aplikasi | Kegunaan | Yang perlu diperhatikan |
| --- | --- | --- |
| Lokasi & Peta | Melihat kandidat, mengedit enam nilai, menambah ruko, melihat lingkungan | Filter kota hanya menyaring tampilan; perhitungan tetap memakai seluruh kandidat |
| Bobot AHP | Menentukan prioritas, memilih skenario, memeriksa CR | Bedakan mode AHP dari mode persentase cepat |
| Komparasi | Melihat pemenang, peringkat, kesamaan urutan, ekspor, cetak, reset | Bandingkan peringkat antarmetode, bukan besar skor antarmetode |
| Bedah Rumus | Melihat matriks dan hasil antara AHP, SAW, TOPSIS | Angka tampilan dibulatkan; perhitungan memakai presisi penuh |
| Koridor 3D | Melihat ilustrasi ruko dan skor | Ilustrasi tidak merupakan hasil pengukuran bangunan nyata |

## 3 Memahami input

| Kode | Faktor | Input dan rentang UI | Arah yang diinginkan |
| --- | --- | --- | --- |
| C1 | Sewa ruko | 20–130 juta rupiah per tahun; masukkan 55 untuk Rp55 juta | Rendah, cost |
| C2 | Kepadatan mahasiswa | Indeks 1–100, bukan jumlah orang | Tinggi, benefit |
| C3 | Parkir | Skor 1–10, bukan jumlah kendaraan | Tinggi, benefit |
| C4 | Daya beli | Skor kecocokan harga menu 1–10 | Tinggi, benefit |
| C5 | Akses dan keterlihatan | Skor 1–10 | Tinggi, benefit |
| C6 | Persaingan | Skor intensitas persaingan 1–10 | Rendah, cost |

Skor persaingan 9 artinya persaingan padat dan kurang disukai. Jangan memberi 9 untuk “persaingan bagus/ringan”, karena arah penilaiannya akan terbalik.

## 4 Mengedit dan menambah data

Untuk mengedit, buka **Lokasi & Peta**, temukan ruko, klik **Edit Nilai**, lalu geser pengatur nilai. Hasil langsung dihitung ulang. **Selesai** menutup editor; tidak menyimpan ke database.

Untuk menambah ruko:

1. Klik **Tambah Ruko**.
2. Isi nama ruko dan kawasan kampus; keduanya wajib.
3. Pilih Semarang, Yogyakarta, atau Surakarta.
4. Isi lintang dan bujur dengan angka desimal bertitik. Nilai harus berada pada rentang Indonesia yang diperiksa aplikasi.
5. Isi catatan lokasi dan nilai C1–C6 sesuai satuannya.
6. Klik **Simpan Kandidat**, lalu buka **Komparasi**.

ID dibuat otomatis oleh aplikasi. Penambahan kandidat memengaruhi pembagi normalisasi dan titik ideal, sehingga skor kandidat lama dapat berubah. Memilih sebuah ruko pada peta sendiri tidak mengubah bobot atau nilai.

## 5 Mengatur bobot

Di **Bobot AHP**, mulai dengan **Reset Bobot Default** agar enam faktor aktif dan skenario awal digunakan.

Dalam mode AHP, bandingkan dua faktor sekaligus. Contoh: “Kepadatan mahasiswa lebih penting daripada parkir.” Geser ke sisi faktor yang lebih penting. Nilai 1 berarti sama penting; 3, 5, 7, dan 9 menyatakan kepentingan yang makin kuat; 2, 4, 6, 8 adalah nilai antara. Pasangan kebalikannya diisi otomatis, misalnya 3 dan 1/3.

Periksa **CR**. Nilai ≤ 0,10 diterima sebagai cukup konsisten. Jika lebih besar, periksa pasangan yang bertentangan. Aplikasi masih menghitung peringkat saat CR tinggi, sehingga Anda perlu menjelaskan bahwa bobot tersebut belum layak dijadikan kesimpulan final.

Dalam **Mode Simulasi Cepat (%)**, Anda memasukkan proporsi bobot langsung. Angka dinormalisasi agar jumlah bobot aktif menjadi 100%. Input 20 dan 30 menjadi 40% dan 60% jika hanya dua faktor itu aktif. Jika semua bobot aktif nol, kode membaginya rata. CR matriks AHP tidak menguji bobot cepat tersebut.

Menonaktifkan kriteria mengeluarkannya dari perhitungan. UI mempertahankan minimal dua kriteria aktif. Pada mode AHP, bobot dihitung lagi dari submatriks kriteria yang aktif; bukan sekadar menghapus satu persentase dari hasil lama.

Tiga skenario tersedia: **Default Seimbang**, **Ekspansi Hemat Modal**, dan **Kejar Volume Mahasiswa**. Pemilihan skenario mengubah matriks bobot, tidak mengubah data ruko. Jika sebelumnya ada kriteria nonaktif, gunakan reset bobot terlebih dahulu untuk mereproduksi tabel dokumentasi.

## 6 Membaca dan menyimpan hasil

Peringkat 1 adalah prioritas tertinggi menurut metode tersebut. TOPSIS mengukur kedekatan relatif terhadap kondisi ideal; SAW menjumlahkan nilai normalisasi berbobot. Walaupun keduanya dapat memiliki skor 0–1, skala interpretasinya berbeda.

**Spearman ρ** membandingkan seluruh urutan: mendekati 1 berarti mirip, 0 berarti hubungan urutan lemah/tidak searah secara monoton, −1 berarti terbalik sempurna dalam kasus tanpa ties. Persentase kesamaan peringkat adalah ukuran lain: berapa kandidat berada di posisi yang sama persis.

Di **Komparasi**, gunakan **Ekspor JSON** atau **Cetak Ringkasan** sebelum mengakhiri demo. Ekspor aplikasi berisi ringkasan bobot dan peringkat, bukan seluruh nilai mentah, matriks AHP, dan sesi yang bisa diimpor kembali. Belum tersedia impor JSON pada UI. File `examples/hasil-latihan.json` yang dibuat skrip merupakan hasil perhitungan terpisah yang lebih lengkap.

**Reset Semua** mengembalikan data awal untuk dataset yang sedang dibuka beserta bobot default. **Reset Bobot Default** hanya mengembalikan bobot dan mengaktifkan kembali seluruh kriteria, tanpa menghapus perubahan nilai ruko.

Perubahan selama penggunaan disimpan di memori halaman. Refresh atau menutup halaman menghilangkannya. Berpindah menu tidak menghilangkan data. Membuka tautan dataset lain memuat halaman baru.

## 7 Latihan dengan empat data baru

Buka [dataset latihan](http://localhost:3000/?autostart=1&dataset=latihan). Banner menyatakan data fiktif. Dataset awal aplikasi tidak ditimpa.

| ID | Nama ringkas | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| L1 | Hemat | 40 | 75 | 5 | 7 | 6 | 4 |
| L2 | Ramai | 85 | 95 | 6 | 9 | 9 | 9 |
| L3 | Seimbang | 55 | 85 | 8 | 8 | 8 | 5 |
| L4 | Lapang | 60 | 70 | 9 | 8 | 7 | 3 |

Pada bobot default dan keenam kriteria aktif, TOPSIS mengurutkan **L3 > L1 > L4 > L2**, SAW mengurutkan **L3 > L2 > L4 > L1**, dan ρ = **0,20**.

Coba eksperimen berikut:

1. Catat hasil awal.
2. Edit C1 L3 dari 55 menjadi 90. Jangan mengubah faktor lain.
3. Buka Komparasi: TOPSIS memilih L1, SAW memilih L2, dan L3 turun ke peringkat 4 di kedua metode.
4. Jelaskan bahwa kenaikan sewa membuat profil L3 kurang menarik pada bobot yang sama.
5. Klik Reset Semua, lalu bandingkan tiga skenario bobot.

Untuk mencoba menambah data sendiri, setelah reset tambahkan **Latihan Ruko Baru**, Semarang, kampus **Ilustrasi UNNES**, koordinat −7.05 dan 110.39, nilai **52, 84, 7, 8, 8, 6**. Ini latihan input kelima yang fiktif; hasilnya tidak lagi sama dengan contoh empat ruko. Catat hasil sebelum dan sesudah, kemudian reset untuk kembali ke L1–L4.

## 8 Menyiapkan data survei sungguhan

Gunakan contoh ini sebagai rancangan pengumpulan, bukan rubrik yang sudah dibuktikan valid:

- C1: bukti penawaran sewa tahunan dan tanggal konfirmasi; pisahkan deposit/renovasi karena belum menjadi kriteria model.
- C2: tentukan metode indeks, batas wilayah, periode pencacahan, dan sumber jumlah mahasiswa/kos. Gunakan metode yang sama di semua lokasi.
- C3: dokumentasikan kapasitas, kemudahan keluar-masuk, dan antrean ojol. Tetapkan rubrik sebelum memberi skor.
- C4: cocokkan harga menu dengan survei pengeluaran makan mahasiswa, lalu tetapkan aturan konversi ke 1–10.
- C5: observasi keterlihatan dan akses pada jam yang sama di beberapa hari.
- C6: tentukan radius dan definisi pesaing sejenis, lalu konversikan jumlah/intensitas menjadi skor 1–10 secara konsisten.

Catat penilai, tanggal, bukti, dan alasan setiap nilai. Jika dua penilai berbeda jauh, lakukan peninjauan bersama. Angka pada data bawaan proyek adalah input studi kasus; jangan mengklaimnya sebagai survei terverifikasi tanpa bukti pendukung.

## 9 Jika hasil atau tampilan berbeda

| Gejala | Pemeriksaan |
| --- | --- |
| Peringkat tidak sama dengan dokumentasi | Pastikan dataset benar, empat ruko saja untuk latihan, mode AHP, preset default, semua kriteria aktif, data belum diedit |
| CR tinggi | Periksa perbandingan pasangan yang saling bertentangan; reset bobot untuk kembali ke contoh |
| Peta kosong | Periksa key/layanan/koneksi; lanjutkan perhitungan dan gunakan catatan lokasi |
| Data hilang setelah refresh | Ini perilaku saat ini; simpan catatan input dan ekspor sebelum refresh |
| Port 3000 sudah dipakai | Gunakan server yang sudah berjalan atau hentikan proses lama sebelum menjalankan server baru |
| Angka akhir berbeda sedikit | Cocokkan presisi penuh; jangan menghitung ulang dari tabel yang sudah dibulatkan |

Pemeriksaan proyek: `npm run lint`, `npm test`, `npm run build`. Menghitung ulang contoh: `npm run contoh:hitung`.
