# Panduan belajar dan presentasi BentoNusa

BentoNusa membantu membandingkan lokasi cabang restoran menggunakan enam faktor. AHP menentukan tingkat kepentingan faktor, sedangkan TOPSIS dan SAW menghasilkan dua urutan rekomendasi. Pengguna tetap mengambil keputusan akhir.

Dokumentasi ini mengikuti materi kuliah dalam folder `materi` dan perilaku kode proyek. Nama folder proyek masih memakai LokaRasa; merek yang ditampilkan aplikasi adalah BentoNusa.

## Urutan belajar

| Bahan | Untuk apa | Waktu belajar perkiraan |
| --- | --- | --- |
| [Panduan penggunaan](01-panduan-penggunaan.md) | Menjalankan aplikasi, mengubah data, mencoba skenario, dan menyimpan ringkasan | 15 menit |
| [Memahami model dan proyek](02-model-dan-materi.md) | Menghubungkan konsep kuliah, rumus, dan kode | 20 menit |
| [Contoh perhitungan lengkap](03-contoh-perhitungan.md) | Mengikuti angka dari data mentah sampai peringkat | 30 menit |
| [Persiapan presentasi dan tanya jawab](04-presentasi-dan-tanya-jawab.md) | Narasi demo, jawaban pertanyaan, dan latihan mandiri | 20 menit |

## Coba langsung

Jalankan `npm run dev` dari folder proyek, lalu buka:

- [Data bawaan delapan ruko](http://localhost:3000/?autostart=1).
- [Data latihan empat ruko fiktif](http://localhost:3000/?autostart=1&dataset=latihan).

Data latihan sengaja dipisahkan agar contoh hitungan dapat direproduksi. Nilai dan koordinatnya adalah ilustrasi, bukan survei lokasi nyata. Presentasi pembuka tetap menggunakan contoh bawaan delapan ruko.

Jalankan `npm run contoh:hitung` untuk menghitung ulang [data latihan](../examples/data-latihan.json). Perintah ini membuat ulang contoh perhitungan dan [hasil lengkap JSON](../examples/hasil-latihan.json), termasuk matriks antara, tiga skenario, dan eksperimen kenaikan sewa.

## Tiga hal yang wajib diingat

1. Bobot menjawab **seberapa penting faktor ini**, skor data menjawab **bagaimana kondisi ruko ini**.
2. CR kecil berarti penilaian AHP cukup konsisten, bukan berarti survei benar atau bisnis pasti berhasil.
3. Skor akhir bukan peluang sukses. Skor TOPSIS 0,65 tidak berarti peluang usaha berhasil 65%.

## Memeriksa hasil secara independen

Setelah menjalankan `npm run contoh:hitung`, jalankan `python3 scripts/verify-contoh.py`. Pemeriksaan ini menghitung ulang bobot, CR, matriks normalisasi, ideal TOPSIS, jarak, skor, peringkat, dan Spearman tanpa mengimpor mesin TypeScript.
