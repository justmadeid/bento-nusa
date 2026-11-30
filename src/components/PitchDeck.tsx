import {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Calculator,
  GitCompare,
  MapPin,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BENCHMARK_UNDIP,
  DEFAULT_AHP_MATRIX,
  INITIAL_CANDIDATES,
  INITIAL_CRITERIA,
  SCENARIO_PRESETS,
} from '../data/katsuNusaData';
import {
  compareModels,
  computeAHP,
  computeSAW,
  computeTOPSIS,
} from '../engine/dss';
import {ExpansionMap} from './ExpansionMap';
import type {WorkspaceTab} from '../types/dss';

interface PitchDeckProps {
  onStartSimulation: (initialTab?: WorkspaceTab) => void;
}

interface SlideMeta {
  index: string;
  shortTitle: string;
  title: string;
}

const SLIDES: SlideMeta[] = [
  {
    index: '01',
    shortTitle: 'Jejak Sukses',
    title: 'Belajar dari Cabang UNDIP Tembalang',
  },
  {
    index: '02',
    shortTitle: 'Peta Ekspansi',
    title: 'Memilih Lokasi Cabang Baru di Tiga Kota',
  },
  {
    index: '03',
    shortTitle: '6 Faktor Penilaian',
    title: 'Apa yang Membuat Lokasi Layak Dipilih?',
  },
  {
    index: '04',
    shortTitle: '8 Kandidat Ruko',
    title: 'Membandingkan 8 Pilihan Ruko',
  },
  {
    index: '05',
    shortTitle: 'Cara Menghitung',
    title: 'Dari Prioritas ke Rekomendasi Lokasi',
  },
  {
    index: '06',
    shortTitle: 'Simulasi Hasil',
    title: 'Apa yang Terjadi Jika Prioritas Berubah?',
  },
  {
    index: '07',
    shortTitle: 'Mulai Simulasi',
    title: 'Sekarang, Coba Pilih Lokasi Anda',
  },
];

type CityFilter = 'Semua' | 'Semarang' | 'Yogyakarta' | 'Surakarta';
type CityKey = 'Semarang' | 'Yogyakarta' | 'Surakarta';

const CITY_DETAILS: Record<
  CityKey,
  {
    campus: string;
    codes: string;
    rentRange: string;
    densityRange: string;
    highlight: string;
    tradeOff: string;
    accentHex: string;
  }
> = {
  Semarang: {
    campus: 'UNNES Sekaran · Banaran · Patemon',
    codes: 'A1 · A2 · A3',
    rentRange: 'Rp38–55 jt/thn',
    densityRange: '78–86 / 100',
    highlight: 'Sewa lebih terjangkau untuk memulai cabang baru.',
    tradeOff: 'Namun, beberapa jalan sempit dan luas parkir berbeda-beda.',
    accentHex: '#2563EB',
  },
  Yogyakarta: {
    campus: 'UGM Pogung · UII Jalan Kaliurang',
    codes: 'B1 · B2 · B3',
    rentRange: 'Rp45–95 jt/thn',
    densityRange: '80–96 / 100',
    highlight: 'Kawasan kampus ramai dan daya beli mahasiswa tinggi.',
    tradeOff: 'Namun, ruko B1 dekat UGM memiliki sewa Rp95 juta per tahun dan banyak pesaing.',
    accentHex: '#0D9488',
  },
  Surakarta: {
    campus: 'UNS Ngoresan · Jl. Ir. Sutami Kentingan',
    codes: 'C1 · C2',
    rentRange: 'Rp42–68 jt/thn',
    densityRange: '85–89 / 100',
    highlight: 'Banyak mahasiswa berlalu-lalang di sekitar gerbang UNS.',
    tradeOff: 'Harga menu perlu disesuaikan dengan uang saku mahasiswa; skor daya beli 7/10.',
    accentHex: '#D97706',
  },
};

const WORKSPACE_MODULES: {
  id: WorkspaceTab;
  step: string;
  title: string;
  desc: string;
  icon: typeof MapPin;
  accentText: string;
}[] = [
  {
    id: 'explore',
    step: '01',
    title: 'Lihat Lokasi dan Sekitarnya',
    desc: 'Lihat peta dan foto jalan 360°, lalu sesuaikan data setiap ruko.',
    icon: MapPin,
    accentText: 'text-amber-700',
  },
  {
    id: 'weights',
    step: '02',
    title: 'Tentukan Prioritas Anda',
    desc: 'Pilih faktor yang lebih penting, atau geser pengatur bobot untuk mencoba dengan cepat.',
    icon: SlidersHorizontal,
    accentText: 'text-blue-700',
  },
  {
    id: 'compare',
    step: '03',
    title: 'Bandingkan Hasil Dua Metode',
    desc: 'Lihat urutan rekomendasi TOPSIS dan SAW, serta perbedaan hasilnya.',
    icon: GitCompare,
    accentText: 'text-teal-700',
  },
  {
    id: 'math',
    step: '04',
    title: 'Lihat Langkah Perhitungan',
    desc: 'Telusuri cara data diolah menjadi skor dan peringkat, langkah demi langkah.',
    icon: Calculator,
    accentText: 'text-slate-700',
  },
  {
    id: 'corridor3d',
    step: '05',
    title: 'Lihat Gambaran Ruko 3D',
    desc: 'Jelajahi ilustrasi ruko pada siang dan senja, serta lihat perbandingan skornya.',
    icon: Box,
    accentText: 'text-amber-700',
  },
];

const CRITERIA_COPY: Record<string, {name: string; description: string}> = {
  C1: {name: 'Biaya Sewa', description: 'Berapa biaya sewa ruko per tahun?'},
  C2: {name: 'Kepadatan Mahasiswa', description: 'Seberapa padat mahasiswa dan kos dalam jarak 1,5 km dari ruko?'},
  C3: {name: 'Kemudahan Parkir', description: 'Apakah tersedia tempat parkir dan ruang tunggu untuk pengemudi ojol?'},
  C4: {name: 'Kecocokan Harga Menu', description: 'Apakah harga Rp15.000–Rp28.000 sesuai uang saku mahasiswa sekitar?'},
  C5: {name: 'Kemudahan Akses', description: 'Apakah ruko mudah terlihat dan dijangkau dari jalan?'},
  C6: {name: 'Persaingan Usaha', description: 'Seberapa banyak pesaing dengan menu serupa di sekitar ruko?'},
};

const SCENARIO_COPY: Record<string, string> = {
  balanced: 'Seimbang: utamakan lokasi dengan banyak mahasiswa, sambil mempertimbangkan sewa dan daya beli.',
  frugal: 'Hemat modal: beri perhatian lebih besar pada biaya sewa dan tingkat persaingan.',
  volume: 'Kejar penjualan: utamakan potensi pelanggan dan daya beli untuk mendukung penjualan.',
};

export function PitchDeck({onStartSimulation}: PitchDeckProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [activeCity, setActiveCity] = useState<CityKey>('Yogyakarta');
  const [tableCityFilter, setTableCityFilter] = useState<CityFilter>('Semua');
  const [previewScenarioId, setPreviewScenarioId] = useState<string>('balanced');
  const prefersReducedMotion = useReducedMotion();

  const totalSlides = SLIDES.length;

  // Live default AHP weights for Slide 03
  const defaultAhp = useMemo(
    () => computeAHP(DEFAULT_AHP_MATRIX, INITIAL_CRITERIA),
    []
  );

  // Live scenario comparison for Slide 06
  const scenarioAnalysis = useMemo(() => {
    const preset =
      SCENARIO_PRESETS.find((p) => p.id === previewScenarioId) ??
      SCENARIO_PRESETS[0];
    const ahp = computeAHP(preset.matrix, INITIAL_CRITERIA);
    const topsis = computeTOPSIS(
      INITIAL_CANDIDATES,
      INITIAL_CRITERIA,
      ahp.weights
    );
    const saw = computeSAW(INITIAL_CANDIDATES, INITIAL_CRITERIA, ahp.weights);
    const comp = compareModels(
      topsis,
      saw,
      INITIAL_CANDIDATES,
      INITIAL_CRITERIA,
      ahp.weights
    );
    return {preset, ahp, topsis, saw, comp};
  }, [previewScenarioId]);

  const filteredCandidates = useMemo(() => {
    if (tableCityFilter === 'Semua') return INITIAL_CANDIDATES;
    return INITIAL_CANDIDATES.filter((c) => c.city === tableCityFilter);
  }, [tableCityFilter]);

  const goToSlide = (target: number) => {
    const clamped = Math.max(0, Math.min(totalSlides - 1, target));
    if (clamped === slideIndex) return;
    setDirection(clamped > slideIndex ? 1 : -1);
    setSlideIndex(clamped);
  };

  const goNext = () => {
    if (slideIndex < totalSlides - 1) {
      setDirection(1);
      setSlideIndex((s) => s + 1);
    } else {
      onStartSimulation();
    }
  };

  const goPrev = () => {
    if (slideIndex > 0) {
      setDirection(-1);
      setSlideIndex((s) => s - 1);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setDirection(1);
        setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setDirection(-1);
        setSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape') {
        onStartSimulation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartSimulation, totalSlides]);

  const currentSlide = SLIDES[slideIndex];
  const progressPercent = ((slideIndex + 1) / totalSlides) * 100;

  return (
    <div
      className="pitch-deck-surface min-h-screen text-slate-900 flex flex-col justify-between"
      data-testid="pitch-deck"
      data-slide-index={slideIndex + 1}
    >
      <div className="pitch-deck-art" aria-hidden="true" />
      {/* Top Presentation Header (strict 3-zone editorial bar + thin progress rail) */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <header className="max-w-[1220px] w-full mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            BentoNusa
          </span>

          <div className="hidden sm:flex items-center gap-2.5 text-xs text-slate-500 whitespace-nowrap">
            <span className="font-mono-tabular font-semibold text-slate-900">
              {currentSlide.index} / 0{totalSlides}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-600">
              {currentSlide.shortTitle}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onStartSimulation()}
            className="text-sm font-medium text-slate-600 hover:text-amber-700 underline-offset-4 hover:underline whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-amber-600 rounded"
          >
            Lewati ke Simulasi
          </button>
        </header>

        {/* Subtle Editorial Progress Rail */}
        <div className="w-full h-[2px] bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-amber-600 transition-transform duration-200 origin-left"
            style={{transform: `scaleX(${progressPercent / 100})`}}
          />
        </div>
      </div>

      {/* Main Slide Canvas */}
      <main className="max-w-[1220px] w-full mx-auto px-6 py-7 lg:py-10 flex-1 flex items-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slideIndex}
            initial={
              prefersReducedMotion
                ? {opacity: 1}
                : {opacity: 0, x: direction * 20}
            }
            animate={{opacity: 1, x: 0}}
            exit={
              prefersReducedMotion
                ? {opacity: 1}
                : {opacity: 0, x: direction * -20}
            }
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            className="w-full"
          >
            {/* ============================================================= */}
            {/* SLIDE 01: JEJAK SUKSES BENTONUSA (UNDIP TEMBALANG)            */}
            {/* ============================================================= */}
            {slideIndex === 0 && (
              <section
                aria-label={SLIDES[0].title}
                className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
              >
                <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <p className="text-xs font-semibold text-amber-700">
                      01. Cerita Awal · {BENCHMARK_UNDIP.brandName}
                    </p>
                    <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.12]">
                      Dari Satu Cabang, ke Lokasi Berikutnya
                    </h1>
                    <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                      BentoNusa menawarkan menu perpaduan Indonesia dan Jepang, seperti katsu sambal matah, dengan harga{' '}
                      <strong className="font-semibold text-slate-900">
                        {BENCHMARK_UNDIP.priceRangeIdr}
                      </strong>
                      , untuk mahasiswa. Pengalaman cabang Tembalang menjadi acuan untuk memilih lokasi baru. Pertanyaannya: ruko mana yang paling sesuai?
                    </p>
                  </div>

                  {/* Full-width 4-KPI Benchmark Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-6 border-t border-slate-200">
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900">
                        {BENCHMARK_UNDIP.dailyPortions}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Porsi rata-rata / hari
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono-tabular text-amber-700">
                        Rp20rb
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Harga jual rata-rata
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900">
                        {BENCHMARK_UNDIP.occupancyRate}%
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Keterisian saat ramai
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono-tabular text-teal-700">
                        {BENCHMARK_UNDIP.repeatOrderRate}%
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Pemesanan ulang / bulan
                      </div>
                    </div>
                  </div>
                </div>

                {/* High-Contrast Dark Obsidian Executive Benchmark Panel */}
                <div className="lg:col-span-5 bg-slate-900 text-slate-100 rounded-xl p-7 flex flex-col justify-between">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between text-xs text-slate-400 pb-4 border-b border-slate-800">
                      <span>Profil Cabang Acuan</span>
                      <span className="font-mono-tabular text-amber-400 font-medium">
                        Tembalang · Semarang
                      </span>
                    </div>

                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        Apa yang Bisa Kita Pelajari?
                      </h2>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Tiga hal yang perlu diperhatikan saat memilih lokasi cabang berikutnya.
                      </p>
                    </div>

                    {/* Visual Channel Split Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">
                          Sumber Penjualan Harian
                        </span>
                        <span className="font-mono-tabular text-slate-400">
                          Makan di tempat 54% · Ojol {BENCHMARK_UNDIP.onlineDeliveryShare}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-amber-500"
                          style={{width: '54%'}}
                        />
                        <div
                          className="h-full bg-teal-400"
                          style={{
                            width: `${BENCHMARK_UNDIP.onlineDeliveryShare}%`,
                          }}
                        />
                      </div>
                    </div>

                    <dl className="space-y-3.5 text-sm border-t border-slate-800 pt-4">
                      <div>
                        <dt className="text-xs font-medium text-amber-400">
                          Dekat Kos Mahasiswa (&lt; 1 km)
                        </dt>
                        <dd className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                          Mudah dijangkau mahasiswa saat mencari makan siang atau malam.
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-teal-400">
                          Parkir dan Antrean Ojol Terpisah
                        </dt>
                        <dd className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                          Pelanggan tetap nyaman saat banyak pengemudi datang mengambil pesanan.
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-blue-400">
                          Sewa Sesuai Kemampuan Usaha
                        </dt>
                        <dd className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                          Biaya sewa perlu sebanding dengan penjualan agar tidak terlalu membebani usaha.
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>Tujuan Kita</span>
                    <span className="font-mono-tabular text-white font-semibold">
                      1 Cabang dari 8 Kandidat
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* SLIDE 02: DILEMA EKSPANSI MULTI-KOTA JOGLOSEMAR (INTERAKTIF)  */}
            {/* ============================================================= */}
            {slideIndex === 1 && (
              <section
                aria-label={SLIDES[1].title}
                className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
              >
                <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-amber-700">
                      02. Pilihan Kota · Semarang, Yogyakarta, Surakarta
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.15]">
                      Tiga Kota, Keunggulan yang Berbeda
                    </h1>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      Lokasi yang ramai belum tentu paling cocok. Klik sebuah kota untuk membandingkan biaya sewa, potensi pelanggan, dan tantangannya.
                    </p>
                  </div>

                  {/* Interactive City Selector Rows */}
                  <div className="space-y-2.5">
                    {(['Semarang', 'Yogyakarta', 'Surakarta'] as CityKey[]).map(
                      (city) => {
                        const info = CITY_DETAILS[city];
                        const selected = activeCity === city;
                        return (
                          <button
                            key={city}
                            type="button"
                            onClick={() => setActiveCity(city)}
                            className={`w-full text-left p-4 rounded-xl border transition-colors ${
                              selected
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-sm font-semibold">
                                {city}{' '}
                                <span
                                  className={`font-normal ${
                                    selected
                                      ? 'text-slate-300'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  · {info.campus}
                                </span>
                              </div>
                              <span
                                className={`text-xs font-mono-tabular whitespace-nowrap ${
                                  selected ? 'text-amber-300' : 'text-slate-600'
                                }`}
                              >
                                {info.codes}
                              </span>
                            </div>
                            <div
                              className={`mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-tabular ${
                                selected ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              <span>Sewa: {info.rentRange}</span>
                              <span aria-hidden="true">·</span>
                              <span>Kepadatan: {info.densityRange}</span>
                            </div>
                            <p
                              className={`mt-2 text-xs leading-relaxed ${
                                selected ? 'text-slate-200' : 'text-slate-600'
                              }`}
                            >
                              {info.highlight} {info.tradeOff}
                            </p>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Interactive Joglosemar Schematic Map */}
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="text-sm font-semibold text-slate-900">
                      Gambaran Lokasi di Tiga Kota
                    </span>
                    <span className="text-xs font-mono-tabular text-slate-500">
                      Fokus: {activeCity}
                    </span>
                  </div>

                  <ExpansionMap activeCity={activeCity} onSelectCity={setActiveCity} />

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-xs text-slate-600">
                    <div>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {INITIAL_CANDIDATES.length}
                      </span>{' '}
                      Pilihan Ruko
                    </div>
                    <div>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        4
                      </span>{' '}
                      Kawasan Kampus
                    </div>
                    <div>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        6
                      </span>{' '}
                      Faktor Penilaian
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* SLIDE 03: STRUKTUR 6 KRITERIA & BOBOT PRIORITAS AHP           */}
            {/* ============================================================= */}
            {slideIndex === 2 && (
              <section
                aria-label={SLIDES[2].title}
                className="w-full space-y-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <p className="text-xs font-semibold text-amber-700">
                      03. Dasar Penilaian · Prioritas Awal
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.15]">
                      Apa yang Membuat Lokasi Layak Dipilih?
                    </h1>
                  </div>
                  <div className="text-xs font-mono-tabular text-slate-600 whitespace-nowrap">
                    Cek konsistensi (CR) = {defaultAhp.cr.toFixed(3)} ·{' '}
                    <span className="text-teal-700 font-semibold">
                      Konsisten (≤ 0,10)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* Criteria Weight & Type List */}
                  <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {INITIAL_CRITERIA.map((crit) => {
                      const weightPct = (defaultAhp.weights[crit.id] ?? 0) * 100;
                      const isCost = crit.type === 'cost';
                      return (
                        <div
                          key={crit.id}
                          className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 text-sm">
                              <span className="font-mono-tabular font-bold text-slate-900">
                                {crit.code}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {CRITERIA_COPY[crit.id]?.name ?? crit.name}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span
                                className={`text-xs font-medium ${
                                  isCost ? 'text-rose-700' : 'text-teal-700'
                                }`}
                              >
                                {isCost ? 'Makin rendah makin baik' : 'Makin tinggi makin baik'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {CRITERIA_COPY[crit.id]?.description ?? crit.description}
                            </p>
                          </div>

                          <div className="sm:w-44 shrink-0 space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono-tabular">
                              <span className="text-slate-500">{crit.unit}</span>
                              <span className="font-bold text-slate-900">
                                {weightPct.toFixed(1)}%
                              </span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isCost ? 'bg-amber-600' : 'bg-blue-600'
                                }`}
                                style={{
                                  width: `${Math.min(100, weightPct * 2.6)}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right Summary: Cost vs Benefit Philosophy */}
                  <div className="lg:col-span-4 bg-slate-900 text-slate-100 rounded-xl p-6 flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <div className="text-xs font-mono-tabular text-amber-400">
                        Memahami Bobot
                      </div>
                      <h2 className="text-lg font-semibold text-white">
                        Mana yang Lebih Penting?
                      </h2>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Bobot menunjukkan seberapa penting suatu faktor. Semakin besar persentasenya, semakin besar pengaruhnya pada hasil. Kita mencari potensi pelanggan dan fasilitas yang baik, sambil mempertimbangkan sewa dan persaingan.
                      </p>

                      <div className="pt-4 border-t border-slate-800 space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            Bobot potensi & fasilitas
                          </span>
                          <span className="font-mono-tabular font-semibold text-teal-400">
                            {(
                              ((defaultAhp.weights.C2 ?? 0) +
                                (defaultAhp.weights.C3 ?? 0) +
                                (defaultAhp.weights.C4 ?? 0) +
                                (defaultAhp.weights.C5 ?? 0)) *
                              100
                            ).toFixed(1)}
                            %
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            Bobot sewa & persaingan
                          </span>
                          <span className="font-mono-tabular font-semibold text-amber-400">
                            {(
                              ((defaultAhp.weights.C1 ?? 0) +
                                (defaultAhp.weights.C6 ?? 0)) *
                              100
                            ).toFixed(1)}
                            %
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-800 text-xs text-slate-400 leading-relaxed">
                      AHP membantu menentukan bobot dengan membandingkan dua faktor sekaligus. CR memeriksa konsistensi pilihan itu; nilai ≤ 0,10 dianggap cukup konsisten. Bobot dapat diubah saat simulasi.
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* SLIDE 04: MATRIKS DATA LAPANGAN 8 KANDIDAT RUKO               */}
            {/* ============================================================= */}
            {slideIndex === 3 && (
              <section
                aria-label={SLIDES[3].title}
                className="w-full space-y-5"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-amber-700">
                      04. Data Lokasi · 8 Pilihan Ruko
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.15]">
                      Bandingkan Kelebihan Setiap Ruko
                    </h1>
                  </div>

                  {/* Interactive City Filter Segmented Control */}
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start md:self-auto"
                    role="group"
                    aria-label="Filter kota kandidat ruko"
                  >
                    {(
                      ['Semua', 'Semarang', 'Yogyakarta', 'Surakarta'] as CityFilter[]
                    ).map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setTableCityFilter(city)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          tableCityFilter === city
                            ? 'bg-white text-slate-900 font-semibold shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clean Tabular Matrix */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                        <th className="py-3 px-4 font-semibold">Kandidat</th>
                        <th className="py-3 px-3 font-semibold">Kota · Kampus</th>
                        <th className="py-3 px-3 font-semibold text-right">
                          C1 Sewa (jt/thn)
                        </th>
                        <th className="py-3 px-3 font-semibold text-right">
                          C2 Mahasiswa
                        </th>
                        <th className="py-3 px-3 font-semibold text-right">
                          C3 Parkir
                        </th>
                        <th className="py-3 px-3 font-semibold text-right">
                          C4 Daya Beli
                        </th>
                        <th className="py-3 px-3 font-semibold text-right">
                          C5 Akses
                        </th>
                        <th className="py-3 px-4 font-semibold text-right">
                          C6 Pesaing
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCandidates.map((cand) => (
                        <tr
                          key={cand.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-2.5 px-4">
                            <span className="font-mono-tabular font-bold text-slate-900 mr-2">
                              {cand.id}
                            </span>
                            <span className="font-medium text-slate-800">
                              {cand.name}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                            {cand.city} · {cand.campus}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono-tabular ${
                              cand.scores.C1 <= 42
                                ? 'text-teal-700 font-semibold'
                                : cand.scores.C1 >= 90
                                ? 'text-rose-700 font-semibold'
                                : 'text-slate-700'
                            }`}
                          >
                            Rp{cand.scores.C1}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono-tabular ${
                              cand.scores.C2 >= 89
                                ? 'text-blue-700 font-semibold'
                                : 'text-slate-700'
                            }`}
                          >
                            {cand.scores.C2}/100
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono-tabular ${
                              cand.scores.C3 >= 8
                                ? 'text-teal-700 font-semibold'
                                : 'text-slate-700'
                            }`}
                          >
                            {cand.scores.C3}/10
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                            {cand.scores.C4}/10
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                            {cand.scores.C5}/10
                          </td>
                          <td
                            className={`py-2.5 px-4 text-right font-mono-tabular ${
                              cand.scores.C6 <= 5
                                ? 'text-teal-700 font-semibold'
                                : cand.scores.C6 >= 9
                                ? 'text-rose-700 font-semibold'
                                : 'text-slate-700'
                            }`}
                          >
                            {cand.scores.C6}/10
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Concise Field Extremes Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-slate-500">Contoh Ruko dengan Sewa Rendah</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      A3 Patemon (Rp38 jt) &amp; C1 Ngoresan (Rp42 jt)
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-slate-500">Kepadatan Mahasiswa Tertinggi</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      B1 UGM Pogung (96/100), namun sewa Rp95 jt &amp; pesaing 9/10
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-slate-500">Contoh Ruko dengan Fasilitas Baik</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      B2 Jakal Km 14,5 (Parkir 8, Daya Beli 9, Akses 9, Pesaing 6)
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* SLIDE 05: ARSITEKTUR SPKC HYBRID (AHP + TOPSIS & SAW)         */}
            {/* ============================================================= */}
            {slideIndex === 4 && (
              <section
                aria-label={SLIDES[4].title}
                className="w-full space-y-6"
              >
                <div className="max-w-3xl space-y-3">
                  <p className="text-xs font-semibold text-amber-700">
                    05. Cara Menghitung · AHP, TOPSIS, dan SAW
                  </p>
                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.15]">
                    Dari Prioritas ke Rekomendasi Lokasi
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Kita memakai{' '}
                    <strong className="font-semibold text-slate-900">AHP</strong>{' '}
                    untuk menentukan prioritas. Lalu, TOPSIS dan SAW memakai data dan bobot yang sama untuk menyusun peringkat dengan dua cara berbeda.
                  </p>
                </div>

                {/* 3-Stage Architectural Pipeline */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="text-xs font-mono-tabular font-semibold text-amber-700">
                        Langkah 1 · Tentukan Prioritas
                      </div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        AHP: Menentukan Bobot
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Mana yang lebih penting: sewa murah atau dekat mahasiswa? AHP mengubah perbandingan seperti ini menjadi bobot untuk setiap faktor.
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-100 font-mono-tabular text-xs text-slate-700 space-y-1">
                      <div>Bobot lebih besar = pengaruh lebih besar</div>
                      <div className="text-amber-700 font-semibold">
                        CR ≤ 0,10: pilihan cukup konsisten
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-blue-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="text-xs font-mono-tabular font-semibold text-blue-700">
                        Langkah 2A · Bandingkan dengan Kondisi Ideal
                      </div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        TOPSIS: Mendekati Kondisi Ideal
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        TOPSIS menilai seberapa dekat setiap ruko dengan gabungan nilai terbaik, dan seberapa jauh dari gabungan nilai terburuk, setelah memperhitungkan bobot.
                      </p>
                    </div>
                    <div className="pt-4 border-t border-blue-100 font-mono-tabular text-xs text-slate-700 space-y-1">
                      <div>Contoh kondisi ideal: sewa rendah, lokasi ramai</div>
                      <div className="text-blue-700 font-semibold">
                        Skor lebih tinggi = peringkat lebih baik
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-teal-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="text-xs font-mono-tabular font-semibold text-teal-700">
                        Langkah 2B · Jumlahkan Nilai
                      </div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        SAW: Menjumlahkan Nilai Berbobot
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        SAW menyetarakan skala nilai, mengalikannya dengan bobot, lalu menjumlahkan hasilnya. Kelebihan pada satu faktor dapat mengimbangi kekurangan pada faktor lain.
                      </p>
                    </div>
                    <div className="pt-4 border-t border-teal-100 font-mono-tabular text-xs text-slate-700 space-y-1">
                      <div>Nilai tiap faktor × bobot, lalu dijumlahkan</div>
                      <div className="text-teal-700 font-semibold">
                        Skor lebih tinggi = peringkat lebih baik
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Synthesis Bar */}
                <div className="bg-slate-900 text-slate-100 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="text-slate-300">
                    <strong className="text-white font-semibold">
                      Langkah 3 · Bandingkan Urutan Hasil:
                    </strong>{' '}
                    Spearman (ρ) menunjukkan kemiripan urutan kedua metode. Nilai mendekati 1 berarti urutannya mirip. Hasil yang sama belum menjamin lokasi terbaik; tetap periksa data dan kondisi lapangan.
                  </div>
                  <span className="font-mono-tabular text-amber-400 font-semibold whitespace-nowrap">
                    Langkah hitung bisa ditelusuri
                  </span>
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* SLIDE 06: PRATINJAU HASIL & DIVERGENSI KEPUTUSAN (INTERAKTIF) */}
            {/* ============================================================= */}
            {slideIndex === 5 && (
              <section
                aria-label={SLIDES[5].title}
                className="w-full space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-amber-700">
                      06. Coba Ubah Prioritas · Lihat Hasilnya
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.15]">
                      Jika Prioritas Berubah, Pilihan Bisa Berubah
                    </h1>
                  </div>

                  {/* Live Interactive Scenario Switcher (single-line) */}
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start lg:self-auto shrink-0"
                    role="group"
                    aria-label="Pilih skenario simulasi pratinjau"
                  >
                    {SCENARIO_PRESETS.map((preset) => {
                      const shortLabel =
                        preset.id === 'balanced'
                          ? 'Seimbang'
                          : preset.id === 'frugal'
                          ? 'Hemat Modal'
                          : 'Kejar Penjualan';
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setPreviewScenarioId(preset.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            previewScenarioId === preset.id
                              ? 'bg-white text-slate-900 font-semibold shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Winner Cards + Spearman Strip */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                    <div className="bg-white border border-blue-200 rounded-xl p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-blue-700">
                          Rekomendasi #1 · AHP–TOPSIS
                        </span>
                        <span className="font-mono-tabular font-bold text-blue-700">
                          V ={' '}
                          {(
                            scenarioAnalysis.comp.rows.find(
                              (r) =>
                                r.candidate.id ===
                                scenarioAnalysis.comp.topsisWinner?.id
                            )?.topsisScore ?? 0
                          ).toFixed(3)}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-slate-900">
                        {scenarioAnalysis.comp.topsisWinner?.id} ·{' '}
                        {scenarioAnalysis.comp.topsisWinner?.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {scenarioAnalysis.comp.topsisWinner?.city} ·{' '}
                        {scenarioAnalysis.comp.topsisWinner?.campus} · Sewa Rp
                        {scenarioAnalysis.comp.topsisWinner?.scores.C1} jt/thn
                      </div>
                    </div>

                    <div className="bg-white border border-teal-200 rounded-xl p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-teal-700">
                          Rekomendasi #1 · AHP–SAW
                        </span>
                        <span className="font-mono-tabular font-bold text-teal-700">
                          S ={' '}
                          {(
                            scenarioAnalysis.comp.rows.find(
                              (r) =>
                                r.candidate.id ===
                                scenarioAnalysis.comp.sawWinner?.id
                            )?.sawScore ?? 0
                          ).toFixed(3)}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-slate-900">
                        {scenarioAnalysis.comp.sawWinner?.id} ·{' '}
                        {scenarioAnalysis.comp.sawWinner?.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {scenarioAnalysis.comp.sawWinner?.city} ·{' '}
                        {scenarioAnalysis.comp.sawWinner?.campus} · Sewa Rp
                        {scenarioAnalysis.comp.sawWinner?.scores.C1} jt/thn
                      </div>
                    </div>

                    <div className="bg-slate-900 text-slate-100 rounded-xl p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono-tabular">
                        <span className="text-slate-400">
                          Kemiripan peringkat (ρ)
                        </span>
                        <span className="text-amber-400 font-bold text-sm">
                          ρ = {scenarioAnalysis.comp.spearmanRho.toFixed(3)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {SCENARIO_COPY[scenarioAnalysis.preset.id] ?? scenarioAnalysis.preset.description}
                      </p>
                    </div>
                  </div>

                  {/* Top-5 Visual Comparison Chart */}
                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <span className="text-sm font-semibold text-slate-900">
                        Skor dan Peringkat 5 Ruko Pilihan
                      </span>
                      <div className="flex items-center gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
                          TOPSIS
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-teal-600 inline-block" />
                          SAW
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4 my-4">
                      {(() => {
                        const topRows = scenarioAnalysis.comp.rows.slice(0, 4);
                        const sawWinnerId = scenarioAnalysis.comp.sawWinner?.id;
                        const sawWinnerRow = scenarioAnalysis.comp.rows.find(
                          (r) => r.candidate.id === sawWinnerId
                        );
                        const displayRows =
                          sawWinnerRow &&
                          !topRows.some(
                            (r) => r.candidate.id === sawWinnerRow.candidate.id
                          )
                            ? [...topRows, sawWinnerRow]
                            : scenarioAnalysis.comp.rows.slice(0, 5);
                        return displayRows;
                      })().map((row) => (
                        <div key={row.candidate.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-800 truncate pr-2">
                              <strong className="font-mono-tabular text-slate-900 mr-1.5">
                                {row.candidate.id}
                              </strong>
                              {row.candidate.name}
                            </span>
                            <span className="font-mono-tabular text-slate-500 whitespace-nowrap">
                              TOPSIS #{row.topsisRank} ({row.topsisScore.toFixed(3)}) · SAW #{row.sawRank} ({row.sawScore.toFixed(3)})
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all duration-200"
                                style={{
                                  width: `${Math.max(4, row.topsisScore * 100)}%`,
                                }}
                              />
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-teal-600 rounded-full transition-all duration-200"
                                style={{
                                  width: `${Math.max(4, row.sawScore * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                      Pilih skenario di atas dan lihat perubahan peringkat. Bandingkan skor dalam metode yang sama; skor TOPSIS dan SAW dihitung dengan cara berbeda.
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ============================================================= */}
            {/* SLIDE 07: ALUR SIMULASI INTERAKTIF & LAUNCHPAD                */}
            {/* ============================================================= */}
            {slideIndex === 6 && (
              <section
                aria-label={SLIDES[6].title}
                className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-5 space-y-5">
                  <p className="text-xs font-semibold text-amber-700">
                    07. Saatnya Mencoba · Pilih Langkah Awal
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.12]">
                    Menurut Anda, Ruko Mana yang Paling Cocok?
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Mulai dengan melihat lokasi. Tentukan faktor yang paling penting bagi usaha Anda, lalu bandingkan rekomendasinya. Ubah data atau prioritas untuk melihat pengaruhnya pada hasil.
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onStartSimulation('explore')}
                      className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                    >
                      <span>Mulai Simulasi BentoNusa</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-500">
                    Anda juga bisa langsung memilih fitur yang ingin dicoba.
                  </p>
                </div>

                {/* 5 Clickable Direct-Launch Module Rows */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {WORKSPACE_MODULES.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => onStartSimulation(mod.id)}
                        className="w-full text-left p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors group"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span className="font-mono-tabular text-xs font-semibold text-slate-400 pt-1">
                            {mod.step}
                          </span>
                          <Icon
                            className={`w-4 h-4 shrink-0 mt-1 ${mod.accentText}`}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 group-hover:text-amber-700 transition-colors">
                              {mod.title}
                            </div>
                            <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                              {mod.desc}
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 shrink-0 transition-colors" />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Deck Navigation Controls */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-[1220px] w-full mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={goPrev}
            disabled={slideIndex === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          {/* Clickable Numbered Chapter Rail */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto"
            role="tablist"
            aria-label="Pilih Slide Presentasi"
          >
            {SLIDES.map((slide, idx) => {
              const isActive = slideIndex === idx;
              return (
                <button
                  key={slide.index}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${slide.index}: ${slide.title}`}
                  onClick={() => goToSlide(idx)}
                  className={`px-2.5 py-1.5 text-xs font-mono-tabular rounded-md transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{slide.index}</span>
                  {isActive && (
                    <span className="hidden md:inline font-sans font-medium ml-1.5">
                      {slide.shortTitle}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>{slideIndex === totalSlides - 1 ? 'Mulai Simulasi' : 'Lanjut'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
