<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/71328132-4473-4cef-8f18-9598a2a83f23

## Run Locally

**Prerequisites:** Node.js 20.19+ (20.x) atau 22.12+ dan npm.


1. Install dependencies:
   `npm install`
2. Opsional: buat `.env.local` dan isi `VITE_GOOGLE_MAPS_API_KEY` untuk fitur Google Maps dan Street View. Simulasi dapat dijalankan tanpa API key. Kode aplikasi saat ini tidak menggunakan Gemini.
3. Run the app:
   `npm run dev`

Buka http://localhost:3000 setelah server berjalan.

Untuk instalasi ulang yang mengikuti versi di `package-lock.json`, gunakan `npm ci`.
Jika menggunakan Bun, jalankan `bun install --frozen-lockfile`.

## Pemeriksaan

- `npm run lint`: pemeriksaan tipe TypeScript.
- `npm test`: tes perhitungan SPKC.
- `npm run build`: membuat build produksi di `dist`.

Konflik `ERESOLVE` antara Vite 8 dan esbuild diperbaiki dengan esbuild 0.28.
Instalasi tidak memerlukan `--force` atau `--legacy-peer-deps`.

## Dokumentasi dan latihan presentasi

Mulai dari [panduan belajar BentoNusa](docs/README.md): penggunaan aplikasi, hubungan dengan materi kuliah, perhitungan lengkap, dan persiapan tanya jawab.

- Data latihan fiktif: http://localhost:3000/?autostart=1&dataset=latihan
- Hitung ulang contoh: `npm run contoh:hitung`
- Input: `examples/data-latihan.json`
- Hasil lengkap: `examples/hasil-latihan.json`

Data latihan terpisah dari delapan kandidat bawaan. Perubahan sesi belum tersimpan setelah refresh.
