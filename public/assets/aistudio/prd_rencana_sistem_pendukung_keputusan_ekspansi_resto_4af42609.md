# Dokumen Perencanaan & PRD: LokaRasa SPKC
**Sistem Pendukung Keputusan Cerdas (SPKC) Penentuan Lokasi Cabang Baru Restoran Mahasiswa Menggunakan Komparasi Hybrid AHP–TOPSIS dan AHP–SAW**

---

## 1. Ringkasan Eksekutif & Konteks Bisnis

### 1.1 Profil Studi Kasus
* **Nama Brand (Simulasi):** **KatsuNusa Bento & Grill** (Konsep kuliner *fusion* Indonesia–Jepang seperti *Chicken Katsu Sambal Matah*, *Beef Teriyaki Rendang*, dan paket hemat mahasiswa).
* **Segmentasi Pasar:** Mahasiswa aktif (rentang harga menu Rp15.000 – Rp28.000 per porsi) dengan kebutuhan makan cepat (*dine-in*), layanan pesan antar daring (*GoFood/GrabFood/ShopeeFood*), dan tempat nongkrong kasual.
* **Cabang Eksisting (*Benchmark* Sukses):** Kawasan Kampus **UNDIP Tembalang, Semarang** (terbukti memiliki okupansi tinggi dan *repeat order* kuat).
* **Tujuan Ekspansi:** Membuka **1 cabang baru** dari **8 titik kandidat ruko** yang tersebar di **3 kota pelajar** (4 kawasan kampus):
  1. **Semarang** — Kawasan Kampus **UNNES** (Sekaran, Gunungpati)
  2. **Yogyakarta** — Kawasan Kampus **UGM** (Pogung / Jl. Kaliurang Km 5) & **UII** (Jl. Kaliurang Km 14,5)
  3. **Surakarta (Solo)** — Kawasan Kampus **UNS** (Kentingan / Ngoresan, Jebres)

### 1.2 Tujuan Aplikasi
Aplikasi web ini dirancang sebagai **platform simulasi, demonstrasi, dan analisis keputusan transparan (*White-Box DSS*)** yang memungkinkan pengambil keputusan maupun audiens presentasi untuk:
1. Memahami konteks bisnis melalui alur pembuka bergaya **Slide Presentasi Interaktif (*Pitch Deck*)**.
2. Mengatur bobot kriteria secara fleksibel (*adjustable*), baik melalui matriks perbandingan berpasangan **AHP** maupun *slider* bobot langsung.
3. Menginspeksi kondisi fisik lingkungan ruko, lebar jalan, dan potensi parkir secara visual menggunakan **Google Maps & Street View $360^\circ$**.
4. Membandingkan hasil pemeringkatan dua model *Hybrid MCDM* (**AHP + TOPSIS** vs. **AHP + SAW**) secara *real-time* beserta penjelasan perbedaan hasilnya.
5. Membedah seluruh langkah perhitungan matematis dari matriks mentah hingga skor preferensi akhir.

---

## 2. Alur Narasi Slide Presentasi Pembuka (*Story Onboarding*)

Sebelum masuk ke ruang kerja (*dashboard*) SPKC, pengguna akan disambut oleh mode presentasi layar penuh (*4-Slide Interactive Deck*) dengan tombol navigasi `Lanjut`, `Kembali`, dan pintasan `Lewati ke Simulasi`.

| No. Slide | Judul Slide | Narasi & Konten Utama | Elemen Visual |
| :--- | :--- | :--- | :--- |
| **Slide 1** | **Jejak Sukses di UNDIP Tembalang** | Menceritakan keberhasilan cabang pertama *KatsuNusa* di sekitar UNDIP Tembalang. Kombinasi menu Nusantara + Bento Jepang dengan harga mahasiswa terbukti menghasilkan perputaran meja cepat dan volume pesanan daring tinggi. | Kartu statistik *benchmark* UNDIP (Rata-rata 220 porsi/hari, harga rata-rata Rp20.000). |
| **Slide 2** | **Tantangan Ekspansi Multi-Kota** | Ekspansi ke UNNES (Semarang), UGM & UII (Yogyakarta), serta UNS (Solo) memiliki karakteristik berbeda. Sewa ruko dekat UGM sangat mahal namun trafik tinggi; di Solo biaya hidup rendah namun harga jual harus sangat kompetitif; di UNNES lahan parkir sering menjadi kendala. | Peta ilustrasi segitiga emas Joglosemar (Semarang – Yogyakarta – Solo) dengan 8 pin kandidat lokasi. |
| **Slide 3** | **Solusi: SPKC Hybrid (AHP + TOPSIS & SAW)** | Keputusan investasi ruko bernilai puluhan juta per tahun tidak bisa hanya mengandalkan intuisi. Sistem menggunakan **AHP** untuk memvalidasi konsistensi bobot prioritas manajemen, lalu membandingkan **TOPSIS** (jarak ke solusi ideal) dan **SAW** (penjumlahan terbobot) agar keputusan lebih objektif. | Diagram alur sederhana: `Kriteria & Pakar` $\rightarrow$ `Bobot AHP` $\rightarrow$ `Komparasi TOPSIS vs SAW`. |
| **Slide 4** | **Simulasi Interaktif & Survei Virtual $360^\circ$** | Mengajak audiens mencoba sendiri skenario keputusan: mengubah prioritas bisnis, mengedit data lapangan ruko, meninjau lokasi nyata via Google Street View $360^\circ$, dan melihat perubahan peringkat secara instan. | Tombol Call-to-Action (CTA) besar: **`Mulai Simulasi SPKC`**. |

---

## 3. Rancangan Kriteria & Dataset Dummy (8 Kandidat Lokasi)

### 3.1 Definisi Kriteria Evaluasi
Sistem menggunakan **6 kriteria utama** yang merepresentasikan faktor penentu keberhasilan bisnis kuliner segmen mahasiswa:

| Kode | Nama Kriteria | Tipe | Satuan / Skala | Penjelasan Bisnis |
| :--- | :--- | :--- | :--- | :--- |
| $C_1$ | **Harga Sewa Ruko** | *Cost* | Juta Rp / Tahun | Biaya tetap tahunan sewa bangunan. Makin rendah makin menguntungkan arus kas awal. |
| $C_2$ | **Kepadatan Mahasiswa** | *Benefit* | Indeks ($1 - 100$) | Estimasi volume populasi mahasiswa aktif & kepadatan kos dalam radius $1,5\text{ km}$. |
| $C_3$ | **Kapasitas & Akses Parkir** | *Benefit* | Skala ($1 - 10$) | Ketersediaan lahan parkir motor mahasiswa, mobil, serta area tunggu pengemudi ojek daring. |
| $C_4$ | **Kesesuaian Daya Beli & Biaya Hidup** | *Benefit* | Skala ($1 - 10$) | Kecocokan *positioning* harga menu Rp15rb–28rb terhadap indeks biaya hidup dan uang saku mahasiswa setempat. |
| $C_5$ | **Visibilitas & Aksesibilitas Jalan** | *Benefit* | Skala ($1 - 10$) | Kemudahan ruko terlihat dari jalan utama, arus lalu lintas mahasiswa, dan kemudahan akses *driver* ojol. |
| $C_6$ | **Tingkat Kompetisi Sejenis** | *Cost* | Skala ($1 - 10$) | Kepadatan kompetitor langsung (kedai *katsu*, *rice bowl*, warung ayam geprek modern) di sekitar titik. |

> **Catatan Fleksibilitas:** Pengguna dapat mengubah nilai bobot, mengedit angka pada tabel kriteria di atas, atau menonaktifkan kriteria tertentu selama simulasi berlangsung.

### 3.2 Matriks Perbandingan Berpasangan Default (AHP)
Matriks awal berikut telah dikalibrasi sehingga menghasilkan **Rasio Konsistensi ($CR \approx 0,024 \le 0,10$)** yang dinyatakan **Konsisten**:

| Kriteria | $C_1$ (Sewa) | $C_2$ (Mahasiswa) | $C_3$ (Parkir) | $C_4$ (Daya Beli) | $C_5$ (Visibilitas) | $C_6$ (Kompetisi) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **$C_1$ (Sewa)** | $1$ | $1/2$ | $2$ | $1$ | $2$ | $3$ |
| **$C_2$ (Mahasiswa)** | $2$ | $1$ | $3$ | $2$ | $3$ | $4$ |
| **$C_3$ (Parkir)** | $1/2$ | $1/3$ | $1$ | $1/2$ | $1$ | $2$ |
| **$C_4$ (Daya Beli)** | $1$ | $1/2$ | $2$ | $1$ | $2$ | $3$ |
| **$C_5$ (Visibilitas)** | $1/2$ | $1/3$ | $1$ | $1/2$ | $1$ | $2$ |
| **$C_6$ (Kompetisi)** | $1/3$ | $1/4$ | $1/2$ | $1/3$ | $1/2$ | $1$ |

### 3.3 Dataset Dummy 8 Kandidat Ruko (Siap Google Maps & Street View)
Koordinat di bawah mengarah langsung ke koridor jalan komersial/kos mahasiswa nyata di masing-masing kampus agar tampilan **Street View $360^\circ$** memperlihatkan kondisi ruko dan jalanan yang relevan:

| ID | Nama Kandidat Ruko | Kota & Kawasan Kampus | Koordinat (`Lat, Lng`) | $C_1$ Sewa (Jt/Thn) | $C_2$ Mhs ($1-100$) | $C_3$ Parkir ($1-10$) | $C_4$ Daya Beli ($1-10$) | $C_5$ Akses ($1-10$) | $C_6$ Pesaing ($1-10$) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **A1** | **Ruko Simpang 7 Taman Siswa** | Semarang (UNNES) | `-7.0519, 110.3948` | $55$ | $86$ | $6$ | $8$ | $9$ | $8$ |
| **A2** | **Ruko Raya Banaran Timur** | Semarang (UNNES) | `-7.0548, 110.3992` | $48$ | $78$ | $8$ | $8$ | $7$ | $6$ |
| **A3** | **Ruko Patemon Gang Rambutan** | Semarang (UNNES) | `-7.0575, 110.3915` | $38$ | $82$ | $5$ | $9$ | $6$ | $7$ |
| **B1** | **Ruko Pogung Lor / Jakal Km 5** | Yogyakarta (UGM) | `-7.7618, 110.3765` | $95$ | $96$ | $5$ | $9$ | $9$ | $9$ |
| **B2** | **Ruko Jakal Km 14,5 Besi** | Yogyakarta (UII) | `-7.6875, 110.4138` | $65$ | $88$ | $8$ | $9$ | $9$ | $6$ |
| **B3** | **Ruko Degolan Umbulmartani** | Yogyakarta (UII) | `-7.6912, 110.4165` | $45$ | $80$ | $7$ | $8$ | $7$ | $5$ |
| **C1** | **Ruko Ngoresan Gerbang Belakang** | Surakarta (UNS) | `-7.5568, 110.8562` | $42$ | $89$ | $6$ | $7$ | $8$ | $8$ |
| **C2** | **Ruko Jl. Ir. Sutami Kentingan** | Surakarta (UNS) | `-7.5612, 110.8545` | $68$ | $85$ | $8$ | $7$ | $9$ | $7$ |

*Karakteristik menarik pada dataset dummy ini:*
* **B1 (UGM)** unggul mutlak di kepadatan mahasiswa ($96$), namun memiliki *penalti* berat pada biaya sewa ($95\text{ jt}$) dan parkir sempit ($5$).
* **B2 (UII Jakal Km 14,5)** memiliki profil seimbang di hampir semua kriteria tanpa kelemahan mencolok (parkir luas $8$, daya beli tinggi $9$, pesaing moderat $6$).
* **A3 (UNNES Patemon)** dan **C1 (UNS Ngoresan)** sangat menarik bagi skenario modal hemat, sehingga ketika bobot $C_1$ digeser naik oleh pengguna, peringkat papan atas akan berubah secara dinamis!

---

## 4. Formulasi Matematis (White-Box Computation Engine)

Aplikasi harus menjalankan tiga modul perhitungan berantai di sisi klien (*client-side engine*) secara instan setiap kali ada perubahan input:

### 4.1 Tahap 1: Pembobotan Kriteria dengan AHP
1. **Matriks Perbandingan Berpasangan ($A$):** Berukuran $n \times n$ dengan elemen $a_{ij}$ berdasarkan skala Saaty ($1 - 9$), di mana $a_{ji} = \frac{1}{a_{ij}}$.
2. **Normalisasi Matriks AHP:**
   $$\bar{a}_{ij} = \frac{a_{ij}}{\sum_{k=1}^{n} a_{kj}}$$
3. **Vektor Bobot Prioritas ($w_j$):**
   $$w_j = \frac{1}{n} \sum_{i=1}^{n} \bar{a}_{ij}, \quad \text{dengan } \sum_{j=1}^{n} w_j = 1$$
4. **Uji Konsistensi:**
   $$\lambda_{\max} = \frac{1}{n} \sum_{i=1}^{n} \frac{(A \cdot w)_i}{w_i}$$
   $$CI = \frac{\lambda_{\max} - n}{n - 1}, \quad CR = \frac{CI}{RI_n}$$
   Untuk $n = 6$, nilai *Random Index* adalah $RI_6 = 1,24$. Penilaian dinyatakan **Konsisten** apabila $CR \le 0,10$.

### 4.2 Tahap 2A: Pemeringkatan Hybrid AHP + SAW
1. **Normalisasi Matriks Keputusan ($R^{\text{SAW}}$):**
   * Untuk kriteria **Benefit** ($C_2, C_3, C_4, C_5$):
     $$r_{ij} = \frac{x_{ij}}{\max_{i}(x_{ij})}$$
   * Untuk kriteria **Cost** ($C_1, C_6$):
     $$r_{ij} = \frac{\min_{i}(x_{ij})}{x_{ij}}$$
2. **Perhitungan Nilai Preferensi Akhir ($V_i^{\text{SAW}}$):**
   $$V_i^{\text{SAW}} = \sum_{j=1}^{n} w_j \cdot r_{ij}$$
   Alternatif dengan nilai $V_i^{\text{SAW}}$ terbesar menempati Peringkat 1.

### 4.3 Tahap 2B: Pemeringkatan Hybrid AHP + TOPSIS
1. **Normalisasi Euclidean ($R^{\text{TOPSIS}}$):**
   $$r_{ij} = \frac{x_{ij}}{\sqrt{\sum_{i=1}^{m} x_{ij}^2}}$$
2. **Matriks Keputusan Ternormalisasi Terbobot ($Y$):**
   $$y_{ij} = w_j \cdot r_{ij}$$
3. **Solusi Ideal Positif ($A^+$) dan Solusi Ideal Negatif ($A^-$):**
   $$A^+ = \left\{ \left(\max_i y_{ij} \mid j \in J_{\text{benefit}}\right), \left(\min_i y_{ij} \mid j \in J_{\text{cost}}\right) \right\} = \{y_1^+, y_2^+, \dots, y_n^+\}$$
   $$A^- = \left\{ \left(\min_i y_{ij} \mid j \in J_{\text{benefit}}\right), \left(\max_i y_{ij} \mid j \in J_{\text{cost}}\right) \right\} = \{y_1^-, y_2^-, \dots, y_n^-\}$$
4. **Jarak Euclidean ke Solusi Ideal ($D_i^+$ dan $D_i^-$):**
   $$D_i^+ = \sqrt{\sum_{j=1}^{n} (y_{ij} - y_j^+)^2}, \quad D_i^- = \sqrt{\sum_{j=1}^{n} (y_{ij} - y_j^-)^2}$$
5. **Nilai Preferensi Kedekatan Relatif ($V_i^{\text{TOPSIS}}$):**
   $$V_i^{\text{TOPSIS}} = \frac{D_i^-}{D_i^+ + D_i^-}, \quad 0 \le V_i^{\text{TOPSIS}} \le 1$$

### 4.4 Tahap 3: Analisis Perbedaan Hasil (AHP–TOPSIS vs. AHP–SAW)
Sistem menampilkan analisis otomatis mengenai kesamaan atau perbedaan peringkat:
* **Tingkat Kesesuaian Peringkat (*Rank Agreement*):** Persentase kecocokan urutan peringkat dan indeks korelasi peringkat Spearman ($\rho$).
* **Penjelasan Kompensasi (*Insight Generator*):** Menjelaskan secara otomatis apabila Peringkat 1 berbeda—misalnya SAW bersifat **kompensatori penuh** (nilai sangat tinggi pada kepadatan mahasiswa dapat menutupi buruknya lahan parkir), sedangkan TOPSIS menghukum alternatif yang memiliki jarak jauh dari solusi ideal terburuk ($A^-$) pada salah satu kriteria penting.

---

## 5. Product Requirements Document (PRD)

### 5.1 Daftar Fitur Fungsional

| Kode | Nama Fitur | Deskripsi & Perilaku Sistem | Prioritas |
| :--- | :--- | :--- | :---: |
| **F-01** | **Interactive Pitch Deck Onboarding** | Tampilan pembuka 4 slide interaktif untuk menceritakan latar belakang bisnis UNDIP, masalah ekspansi 3 kota, dan solusi SPKC sebelum masuk ke aplikasi utama. Pengguna dapat membuka ulang slide kapan saja dari header. | Wajib (P0) |
| **F-02** | **Dual-Mode Weight Controller (AHP & Quick Slider)** | **Tab A (Mode AHP Standar):** Slider perbandingan berpasangan skala Saaty ($9 \leftarrow 1 \rightarrow 9$) antar kriteria dengan indikator status konsistensi ($CR$) *real-time* (Hijau jika $CR \le 0,10$, Merah dengan peringatan jika $CR > 0,10$).<br>**Tab B (Mode Simulasi Cepat):** Slider persentase bobot langsung ($0\% - 100\%$) yang otomatis menormalisasi total bobot menjadi $100\%$.<br>**Preset Skenario:** Tombol 1-klik (*Default Seimbang*, *Ekspansi Hemat Modal*, *Kejar Volume Mahasiswa*). | Wajib (P0) |
| **F-03** | **Editable Decision Matrix & Location Manager** | Tabel interaktif tempat pengguna dapat mengubah nilai kriteria $C_1 - C_6$ untuk setiap kandidat ruko secara langsung, memfilter berdasarkan kota (Semua / Semarang / Yogyakarta / Solo), atau menambah kandidat titik ruko baru. | Wajib (P0) |
| **F-04** | **Google Maps & $360^\circ$ Street View Inspector** | Panel peta interaktif menggunakan Google Maps JS API yang menampilkan seluruh pin ruko. Klik pada pin atau kartu ruko akan memicu *smooth pan* peta sekaligus membuka **Street View Panorama $360^\circ$** di bagian bawah/samping peta untuk mengamati kondisi fisik depan ruko, bahu jalan, dan parkir.<br>*Fallback Mode:* Jika API Key belum dimasukkan atau kuota habis, tampilkan modal input API Key cepat beserta peta simulasi koordinat statis agar aplikasi tetap berjalan mulus. | Wajib (P0) |
| **F-05** | **Side-by-Side Comparison Arena (AHP-TOPSIS vs AHP-SAW)** | Kartu juara (Peringkat 1 masing-masing model), tabel perbandingan peringkat berdampingan dengan lencana selisih peringkat (`= Sama`, `↑ +1`, `↓ -1`), grafik batang berkelompok (*Grouped Bar Chart*), dan grafik radar (*Radar Chart*) profil 3 kandidat teratas. | Wajib (P0) |
| **F-06** | **White-Box Math Step-by-Step Drawer** | Panel/Tab "Bedah Perhitungan" yang menampilkan seluruh langkah matematis dalam bentuk tabel matriks interaktif: (1) Matriks AHP & Eigen Vector, (2) Matriks Normalisasi SAW, (3) Matriks Terbobot $Y$, Solusi Ideal $A^+/A^-$, serta Jarak $D^+/D^-$ pada TOPSIS. | Wajib (P0) |
| **F-07** | **Export Simulasi & Reset Data** | Tombol untuk mereset seluruh bobot dan data ruko ke kondisi awal studi kasus, serta tombol cetak/ekspor ringkasan keputusan ke format JSON/PDF. | Pendukung (P1) |

### 5.2 Kebutuhan Non-Fungsional
* **Performa Komputasi:** Seluruh kalkulasi ulang AHP, TOPSIS, dan SAW harus selesai di bawah $50\text{ ms}$ saat pengguna menggeser *slider*.
* **Keamanan API Key (Demo Mode):** Menyediakan kolom konfigurasi Google Maps API Key di dalam aplikasi (disimpan sementara di `localStorage` browser) sehingga penguji/dosen dapat memasukkan atau mengganti API Key tanpa perlu membongkar kode sumber.
* **Responsivitas:** Optimal pada layar laptop presentasi ($1280\times 720$ ke atas) dan tetap rapi pada layar tablet.

---

## 6. Alur Pengguna (*User Flow*) & Struktur Navigasi

```text
[Mulai Buka Aplikasi]
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  MODE PRESENTASI PEMBUKA (4-Slide Pitch Deck)               │
│  Slide 1: Sukses UNDIP ──► Slide 2: Dilema 3 Kota           │
│  ──► Slide 3: Solusi Hybrid SPKC ──► Slide 4: Mulai Demo    │
└──────────────────────────────┬──────────────────────────────┘
                               │ Klik "Mulai Simulasi SPKC"
                               ▼
┌─────────────────────────────────────────────────────────────┐
│  WORKSPACE UTAMA SPKC (4 Tab / Modul Terintegrasi)          │
│                                                             │
│  1. [Eksplorasi Lokasi & Street View 360°]                  │
│     • Lihat 8 kandidat di Google Maps                       │
│     • Klik lokasi ──► Putar kamera 360° kondisi ruko        │
│     • Edit nilai skor lapangan ruko jika diperlukan         │
│                               │                             │
│  2. [Konfigurasi Bobot & Kriteria (AHP)]                    │
│     • Atur perbandingan berpasangan / Quick Slider          │
│     • Pantau indikator Rasio Konsistensi (CR <= 0.10)       │
│     • Coba preset skenario bisnis                           │
│                               │                             │
│  3. [Arena Komparasi: AHP-TOPSIS vs AHP-SAW]                │
│     • Bandingkan Peringkat 1 & urutan lengkap kedua model   │
│     • Analisis grafik perbandingan & alasan selisih rank    │
│                               │                             │
│  4. [Bedah Perhitungan Matematis (White-Box)]               │
│     • Inspeksi matriks normalisasi, A+, A-, D+, D-, dan V   │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Panduan Desain UI/UX (*Look & Feel*)

### 7.1 Identitas Visual & Palet Warna
Menggabungkan nuansa **Kuliner Modern (Hangat)** dengan **Analitik Cerdas (Presisi)**:
* **Primary Brand Color:** `#D97706` (*Warm Amber / Katsu Gold*) — merepresentasikan identitas bisnis kuliner.
* **Model A Accent (AHP + TOPSIS):** `#2563EB` (*Royal Analytics Blue*) — untuk seluruh grafik, lencana, dan skor TOPSIS.
* **Model B Accent (AHP + SAW):** `#0D9488` (*Emerald Teal*) — untuk seluruh grafik, lencana, dan skor SAW.
* **Background Surface:** `#F8FAFC` (*Clean Slate Off-White*) dengan kartu putih `#FFFFFF` dan border halus `#E2E8F0` agar matriks angka mudah dibaca saat diproyeksikan di kelas/ruang sidang.
* **Status Konsistensi AHP:** `#16A34A` (Hijau untuk $CR \le 0,10$) dan `#DC2626` (Merah untuk $CR > 0,10$).

### 7.2 Tata Letak Split-Screen Spasial
Pada halaman eksplorasi lokasi, gunakan tata letak **2 kolom asimetris ($45\% : 55\%$)**:
* **Panel Kiri (Daftar & Kontrol Kandidat):** Kartu kandidat ruko dikelompokkan berdasarkan kota (Semarang – UNNES, Yogyakarta – UGM/UII, Solo – UNS). Setiap kartu menampilkan ringkasan biaya sewa, skor kriteria, serta tombol `Lihat 360°`.
* **Panel Kanan (Visualisasi Spasial Bertingkat):**
  * **Bagian Atas ($45\%$ tinggi):** Peta interaktif Google Maps dengan pin kustom dan info lokasi.
  * **Bagian Bawah ($55\%$ tinggi):** *Viewport* **Google Street View $360^\circ$** interaktif lengkap dengan kontrol kompas/arah pandang sehingga pengguna seolah berdiri langsung di depan ruko kandidat.

---

## 8. Arsitektur Teknis & Integrasi Google Maps API

### 8.1 Rekomendasi Tech Stack
* **Frontend Framework:** React (Vite) atau Single-File HTML + React/Tailwind CDN (memudahkan portabilitas untuk demo tugas).
* **Styling & Ikon:** Tailwind CSS + Lucide Icons.
* **Visualisasi Data:** Chart.js atau Recharts (*Grouped Bar Chart* untuk skor komparasi dan *Radar Chart* untuk profil kriteria).
* **Peta & Street View:** Google Maps JavaScript API (`maps` library + `StreetViewService` & `StreetViewPanorama`).

### 8.2 Alur Teknis Google Maps & Street View $360^\circ$
1. **Inisialisasi Dinamis:** Aplikasi membaca API Key dari variabel konfigurasi atau input modal pengguna, lalu memuat skrip `https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&v=weekly`.
2. **Sinkronisasi Pin & Panorama:**
   * Saat pengguna memilih lokasi $L_i$ dengan koordinat $(\text{lat}_i, \text{lng}_i)$:
   * Peta memanggil `map.panTo({ lat, lng })` dan `map.setZoom(16)`.
   * Layanan `StreetViewService.getPanorama({ location: { lat, lng }, radius: 100 })` mencari titik kamera $360^\circ$ terdekat dari ruko tersebut, lalu merendernya ke dalam `new google.maps.StreetViewPanorama(container, { position, pov: { heading: 165, pitch: 0 } })`.
3. **Penanganan Error / Tanpa API Key:** Jika pengguna belum memasukkan API Key atau terjadi `gm_authFailure`, sistem otomatis menampilkan pemberitahuan ramah dengan tombol *"Masukkan Google Maps API Key"* serta mode pratinjau kartu lingkungan berbasis data agar fungsi perhitungan SPKC tetap 100% berjalan.

---

## 9. Rencana Implementasi Bertahap (*Development Roadmap*)

* **Fase 1 — Mesin Komputasi & Validasi Matematis:** Membangun fungsi murni (*pure functions*) untuk kalkulasi AHP (termasuk eigen vector dan $CR$), SAW, dan TOPSIS, lalu memverifikasi akurasinya terhadap perhitungan manual/Excel menggunakan dataset 8 ruko.
* **Fase 2 — Antarmuka Slide Presentasi & Workspace Dasar:** Membangun *4-Slide Pitch Deck* pembuka, navigasi tab utama, serta *Dual-Mode Weight Controller* (AHP Pairwise & Quick Slider).
* **Fase 3 — Integrasi Google Maps & Street View $360^\circ$:** Menghubungkan daftar 8 kandidat ruko dengan peta interaktif dan panorama $360^\circ$, termasuk fitur manajemen/edit nilai kriteria alternatif.
* **Fase 4 — Arena Komparasi, Grafik & White-Box Math Drawer:** Menyelesaikan tampilan perbandingan *side-by-side* AHP–TOPSIS vs. AHP–SAW, indikator selisih peringkat, serta panel bedah matriks perhitungan langkah demi langkah.