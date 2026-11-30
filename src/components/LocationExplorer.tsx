/// <reference types="@types/google.maps" />
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Box,
  Compass,
  Edit3,
  Eye,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CityName,
  ComparisonAnalysis,
  Criterion,
  RukoCandidate,
} from '../types/dss';

interface LocationExplorerProps {
  candidates: RukoCandidate[];
  criteria: Criterion[];
  comparison: ComparisonAnalysis;
  selectedCandidateId: string;
  quotaExceeded: boolean;
  onSelectCandidate: (id: string) => void;
  onUpdateCandidateScore: (
    candidateId: string,
    criterionId: string,
    value: number
  ) => void;
  onAddCandidate: (candidate: RukoCandidate) => void;
  onDeleteCandidate: (candidateId: string) => void;
  onOpen3D: (candidateId: string) => void;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const Z_INDEX_SELECTED = 1000;
const Z_INDEX_HOVER = 999;

interface CandidateMarkerProps {
  candidate: RukoCandidate;
  topsisRank: number;
  sawRank: number;
  isSelected: boolean;
  isHovered: boolean;
  zIndex: number;
  onSelect: (
    id: string,
    marker: google.maps.marker.AdvancedMarkerElement | null
  ) => void;
  onHover: (id: string | null) => void;
}

function CandidateAdvancedMarker({
  candidate,
  topsisRank,
  isSelected,
  zIndex,
  onSelect,
  onHover,
}: CandidateMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const pinBg = isSelected
    ? '#D97706'
    : topsisRank === 1
    ? '#2563EB'
    : '#0F172A';
  const pinBorder = isSelected ? '#92400E' : '#FFFFFF';

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{lat: candidate.lat, lng: candidate.lng}}
      zIndex={zIndex}
      title={`${candidate.id} · ${candidate.name}`}
      onClick={() => onSelect(candidate.id, marker)}
      onMouseEnter={() => onHover(candidate.id)}
      onMouseLeave={() => onHover(null)}
    >
      <Pin
        background={pinBg}
        borderColor={pinBorder}
        glyphColor="#FFFFFF"
        glyphText={candidate.id}
        scale={isSelected ? 1.25 : 1}
      />
    </AdvancedMarker>
  );
}

function MapCameraSync({
  selectedCandidate,
}: {
  selectedCandidate: RukoCandidate | undefined;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedCandidate) return;
    map.panTo({lat: selectedCandidate.lat, lng: selectedCandidate.lng});
    if ((map.getZoom() ?? 0) < 14) {
      map.setZoom(16);
    }
  }, [map, selectedCandidate]);

  return null;
}

function StreetViewPanel({
  candidate,
  quotaExceeded,
  onOpen3D,
}: {
  candidate: RukoCandidate | undefined;
  quotaExceeded: boolean;
  onOpen3D: (id: string) => void;
}) {
  const streetViewLib = useMapsLibrary('streetView');
  const apiStatus = useApiLoadingStatus();
  const panoContainerRef = useRef<HTMLDivElement | null>(null);
  const panoInstanceRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [svState, setSvState] = useState<'loading' | 'ready' | 'unavailable'>(
    'loading'
  );

  useEffect(() => {
    if (
      quotaExceeded ||
      !MAPS_API_KEY ||
      apiStatus === APILoadingStatus.FAILED ||
      apiStatus === APILoadingStatus.AUTH_FAILURE
    ) {
      setSvState('unavailable');
      return;
    }
    if (!streetViewLib || !candidate || !panoContainerRef.current) {
      return;
    }

    let cancelled = false;
    setSvState('loading');

    const service = new streetViewLib.StreetViewService();
    service.getPanorama(
      {
        location: {lat: candidate.lat, lng: candidate.lng},
        radius: 150,
      },
      (data, status) => {
        if (cancelled) return;
        if (String(status) === 'OVER_QUERY_LIMIT') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setSvState('unavailable');
          return;
        }
        if (
          status !== google.maps.StreetViewStatus.OK ||
          !data?.location?.pano ||
          !panoContainerRef.current
        ) {
          setSvState('unavailable');
          return;
        }

        if (!panoInstanceRef.current) {
          panoInstanceRef.current = new streetViewLib.StreetViewPanorama(
            panoContainerRef.current,
            {
              pano: data.location.pano,
              pov: {heading: candidate.heading, pitch: 0},
              zoom: 1,
              addressControl: true,
              linksControl: true,
              panControl: true,
              enableCloseButton: false,
            }
          );
        } else {
          panoInstanceRef.current.setPano(data.location.pano);
          panoInstanceRef.current.setPov({heading: candidate.heading, pitch: 0});
          panoInstanceRef.current.setVisible(true);
        }
        setSvState('ready');
      }
    );

    return () => {
      cancelled = true;
    };
  }, [streetViewLib, candidate, quotaExceeded, apiStatus]);

  if (!candidate) return null;

  return (
    <div className="w-full h-full min-h-[300px] bg-slate-900 rounded-xl overflow-hidden border border-slate-200 flex flex-col">
      {svState === 'ready' && (
        <div className="bg-slate-900 text-white px-3.5 py-2 border-b border-slate-800 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-tabular font-semibold text-amber-400 shrink-0">
              {candidate.id}
            </span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span className="font-medium truncate">{candidate.name}</span>
          </div>
          <span className="text-[11px] font-mono-tabular text-slate-300 shrink-0">
            Street View 360°
          </span>
        </div>
      )}

      <div className="relative flex-1 min-h-[260px] w-full">
        {/* Keep StreetViewPanorama DOM node mounted cleanly */}
        <div
          ref={panoContainerRef}
          className={`w-full h-full ${svState === 'ready' ? 'block' : 'hidden'}`}
        />

        {svState !== 'ready' && (
          <div className="w-full h-full flex flex-col justify-between p-5 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono-tabular text-amber-400">
                  {svState === 'loading'
                    ? 'Memuat Panorama Street View 360°...'
                    : 'Pratinjau Lapangan Koridor'}
                </div>
                <h3 className="text-base font-semibold text-white mt-1">
                  {candidate.id} · {candidate.name}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  {candidate.city} · {candidate.campus}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-slate-300">
                <Compass className="w-3.5 h-3.5 text-amber-400" />
                {candidate.lat.toFixed(4)}, {candidate.lng.toFixed(4)}
              </span>
            </div>

            <div className="my-4 p-4 rounded-lg bg-white/5 border border-white/10 space-y-2">
              <div className="text-xs font-medium text-slate-300">
                Catatan Survei Koridor &amp; Akses
              </div>
              <p className="text-sm text-slate-100 leading-relaxed">
                {candidate.addressNote}
              </p>
              <div className="pt-2 grid grid-cols-3 gap-2 text-xs font-mono-tabular text-slate-300 border-t border-white/10">
                <div>Sewa: Rp{candidate.scores.C1}jt/thn</div>
                <div>Parkir: {candidate.scores.C3}/10</div>
                <div>Akses: {candidate.scores.C5}/10</div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                {svState === 'loading'
                  ? 'Mengambil titik panorama terdekat...'
                  : 'Street View tidak tersedia untuk titik ini; inspeksi tersedia dalam simulasi 3D.'}
              </span>
              <button
                type="button"
                onClick={() => onOpen3D(candidate.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Box className="w-3.5 h-3.5" />
                <span>Buka Koridor 3D</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InteractiveGoogleMapPane({
  candidates,
  comparison,
  selectedCandidate,
  hoveredId,
  quotaExceeded,
  onSelectCandidate,
  onHoverCandidate,
}: {
  candidates: RukoCandidate[];
  comparison: ComparisonAnalysis;
  selectedCandidate: RukoCandidate | undefined;
  hoveredId: string | null;
  quotaExceeded: boolean;
  onSelectCandidate: (id: string) => void;
  onHoverCandidate: (id: string | null) => void;
}) {
  const apiStatus = useApiLoadingStatus();
  const [infoAnchor, setInfoAnchor] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const compById = useMemo(() => {
    const map: Record<string, {topsisRank: number; sawRank: number; topsisScore: number}> = {};
    comparison.rows.forEach((r) => {
      map[r.candidate.id] = {
        topsisRank: r.topsisRank,
        sawRank: r.sawRank,
        topsisScore: r.topsisScore,
      };
    });
    return map;
  }, [comparison]);

  const sortedForZ = useMemo(() => {
    return [...candidates].sort((a, b) => b.lat - a.lat);
  }, [candidates]);

  const handleMarkerSelect = useCallback(
    (id: string, marker: google.maps.marker.AdvancedMarkerElement | null) => {
      onSelectCandidate(id);
      if (marker) {
        setInfoAnchor(marker);
        setInfoOpen(true);
      }
    },
    [onSelectCandidate]
  );

  const mapUnavailable =
    !MAPS_API_KEY ||
    quotaExceeded ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  if (mapUnavailable) {
    // Clean interactive schematic Joglosemar fallback map
    const minLat = -7.82;
    const maxLat = -6.98;
    const minLng = 110.33;
    const maxLng = 110.91;

    return (
      <div className="w-full h-full min-h-[260px] bg-slate-100 border border-slate-200 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden">
        <div className="flex items-center justify-between text-xs text-slate-600 z-10">
          <span className="font-semibold text-slate-900">
            Peta Koordinat Kandidat (Joglosemar)
          </span>
          <span className="font-mono-tabular">
            {selectedCandidate
              ? `${selectedCandidate.lat.toFixed(4)}, ${selectedCandidate.lng.toFixed(4)}`
              : ''}
          </span>
        </div>

        <svg
          viewBox="0 0 600 240"
          className="w-full h-44 sm:h-52"
          role="img"
          aria-label={`Peta interaktif koordinat ${candidates.length} kandidat ruko`}
        >
          <rect x="0" y="0" width="600" height="240" rx="8" fill="#F8FAFC" />
          {/* Subtle grid */}
          <g stroke="#E2E8F0" strokeWidth="1">
            <line x1="0" y1="60" x2="600" y2="60" />
            <line x1="0" y1="120" x2="600" y2="120" />
            <line x1="0" y1="180" x2="600" y2="180" />
            <line x1="150" y1="0" x2="150" y2="240" />
            <line x1="300" y1="0" x2="300" y2="240" />
            <line x1="450" y1="0" x2="450" y2="240" />
          </g>

          {candidates.map((cand) => {
            const x = 50 + ((cand.lng - minLng) / (maxLng - minLng)) * 500;
            const y = 30 + ((maxLat - cand.lat) / (maxLat - minLat)) * 180;
            const active = selectedCandidate?.id === cand.id;
            const rank = compById[cand.id]?.topsisRank ?? 0;
            return (
              <g
                key={cand.id}
                onClick={() => onSelectCandidate(cand.id)}
                className="cursor-pointer"
              >
                {active && (
                  <circle
                    cx={x}
                    cy={y}
                    r="16"
                    fill="#D97706"
                    fillOpacity="0.18"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={active ? 9 : 7}
                  fill={active ? '#D97706' : rank === 1 ? '#2563EB' : '#0F172A'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={x}
                  y={y - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={active ? '#B45309' : '#334155'}
                >
                  {cand.id} (#{rank})
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>Klik pin kandidat untuk sinkronisasi skor &amp; pratinjau lokasi.</span>
          <span>Semarang · Yogyakarta · Surakarta</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{
          lat: selectedCandidate?.lat ?? -7.45,
          lng: selectedCandidate?.lng ?? 110.55,
        }}
        defaultZoom={15}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{width: '100%', height: '100%'}}
      >
        <MapCameraSync selectedCandidate={selectedCandidate} />

        {sortedForZ.map((cand, idx) => {
          const isSelected = selectedCandidate?.id === cand.id;
          const isHovered = hoveredId === cand.id;
          const zIndex = isSelected
            ? Z_INDEX_SELECTED
            : isHovered
            ? Z_INDEX_HOVER
            : idx + 1;
          const meta = compById[cand.id] ?? {topsisRank: 0, sawRank: 0};

          return (
            <CandidateAdvancedMarker
              key={cand.id}
              candidate={cand}
              topsisRank={meta.topsisRank}
              sawRank={meta.sawRank}
              isSelected={isSelected}
              isHovered={isHovered}
              zIndex={zIndex}
              onSelect={handleMarkerSelect}
              onHover={onHoverCandidate}
            />
          );
        })}

        {infoOpen && infoAnchor && selectedCandidate && (
          <InfoWindow
            anchor={infoAnchor}
            onCloseClick={() => setInfoOpen(false)}
          >
            <div className="p-1 max-w-[220px]">
              <div className="text-xs font-bold text-slate-900">
                {selectedCandidate.id} · {selectedCandidate.name}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                {selectedCandidate.campus} · {selectedCandidate.city}
              </div>
              <div className="text-[11px] font-mono-tabular text-blue-700 mt-1">
                TOPSIS #{compById[selectedCandidate.id]?.topsisRank} · SAW #
                {compById[selectedCandidate.id]?.sawRank}
              </div>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function LocationExplorer({
  candidates,
  criteria,
  comparison,
  selectedCandidateId,
  quotaExceeded,
  onSelectCandidate,
  onUpdateCandidateScore,
  onAddCandidate,
  onDeleteCandidate,
  onOpen3D,
}: LocationExplorerProps) {
  const [cityFilter, setCityFilter] = useState<'Semua' | CityName>('Semua');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Candidate Form State
  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState<CityName>('Semarang');
  const [newCampus, setNewCampus] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newLat, setNewLat] = useState('-7.0535');
  const [newLng, setNewLng] = useState('110.3960');
  const [newScores, setNewScores] = useState<Record<string, number>>({
    C1: 52,
    C2: 84,
    C3: 7,
    C4: 8,
    C5: 8,
    C6: 6,
  });
  const [formError, setFormError] = useState<string | null>(null);

  const filteredCandidates = useMemo(() => {
    if (cityFilter === 'Semua') return candidates;
    return candidates.filter((c) => c.city === cityFilter);
  }, [candidates, cityFilter]);

  const selectedCandidate = useMemo(
    () =>
      candidates.find((c) => c.id === selectedCandidateId) ??
      filteredCandidates[0] ??
      candidates[0],
    [candidates, filteredCandidates, selectedCandidateId]
  );

  const compById = useMemo(() => {
    const map: Record<
      string,
      {topsisRank: number; topsisScore: number; sawRank: number; sawScore: number}
    > = {};
    comparison.rows.forEach((r) => {
      map[r.candidate.id] = {
        topsisRank: r.topsisRank,
        topsisScore: r.topsisScore,
        sawRank: r.sawRank,
        sawScore: r.sawScore,
      };
    });
    return map;
  }, [comparison]);

  const handleCreateCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedCampus = newCampus.trim();
    const parsedLat = Number(newLat);
    const parsedLng = Number(newLng);

    if (!trimmedName || !trimmedCampus) {
      setFormError('Nama kandidat ruko dan nama kawasan kampus wajib diisi.');
      return;
    }
    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -11 ||
      parsedLat > 6 ||
      parsedLng < 95 ||
      parsedLng > 141
    ) {
      setFormError('Koordinat lintang/bujur harus valid untuk wilayah Indonesia.');
      return;
    }

    const nextNumber = candidates.length + 1;
    const prefix = newCity === 'Semarang' ? 'A' : newCity === 'Yogyakarta' ? 'B' : 'C';
    const nextId = `${prefix}${nextNumber}`;

    onAddCandidate({
      id: nextId,
      name: trimmedName,
      city: newCity,
      campus: trimmedCampus,
      addressNote:
        newNote.trim() ||
        `Kandidat ruko baru di kawasan ${trimmedCampus}, ${newCity}.`,
      lat: parsedLat,
      lng: parsedLng,
      heading: 165,
      scores: {...newScores},
    });

    setNewName('');
    setNewCampus('');
    setNewNote('');
    setFormError(null);
    setShowAddForm(false);
    onSelectCandidate(nextId);
  };

  const spatialContent = (
    <div className="flex flex-col gap-4 h-full min-h-[600px]">
      <div className="h-[44%] min-h-[260px]">
        <InteractiveGoogleMapPane
          candidates={candidates}
          comparison={comparison}
          selectedCandidate={selectedCandidate}
          hoveredId={hoveredId}
          quotaExceeded={quotaExceeded}
          onSelectCandidate={onSelectCandidate}
          onHoverCandidate={setHoveredId}
        />
      </div>
      <div className="h-[56%] min-h-[300px]">
        <StreetViewPanel
          candidate={selectedCandidate}
          quotaExceeded={quotaExceeded}
          onOpen3D={onOpen3D}
        />
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left 45% (5 of 12 cols): Candidate Controls & Matrix Editor */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Eksplorasi {candidates.length} Kandidat Ruko
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik kandidat untuk mengarahkan peta &amp; Street View 360°,
                atau sunting skor lapangan secara langsung.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAddForm((v) => !v);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {showAddForm ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>Tutup</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Ruko</span>
                </>
              )}
            </button>
          </div>

          {/* City Segmented Filter */}
          <div
            role="group"
            aria-label="Filter Kota"
            className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(['Semua', 'Semarang', 'Yogyakarta', 'Surakarta'] as const).map(
              (city) => {
                const count =
                  city === 'Semua'
                    ? candidates.length
                    : candidates.filter((c) => c.city === city).length;
                const active = cityFilter === city;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setCityFilter(city)}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {city} ({count})
                  </button>
                );
              }
            )}
          </div>

          {/* Add Candidate Form */}
          {showAddForm && (
            <form
              onSubmit={handleCreateCandidate}
              className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
            >
              <div className="text-sm font-semibold text-slate-900">
                Tambah Kandidat Lokasi Baru
              </div>
              {formError && (
                <div className="p-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-ruko-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Nama Ruko
                  </label>
                  <input
                    id="new-ruko-name"
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Ruko Seturan Jaya"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-ruko-city"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Kota
                  </label>
                  <select
                    id="new-ruko-city"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value as CityName)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-amber-600"
                  >
                    <option value="Semarang">Semarang</option>
                    <option value="Yogyakarta">Yogyakarta</option>
                    <option value="Surakarta">Surakarta</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="new-ruko-campus"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Kawasan Kampus
                  </label>
                  <input
                    id="new-ruko-campus"
                    type="text"
                    value={newCampus}
                    onChange={(e) => setNewCampus(e.target.value)}
                    placeholder="Contoh: UPN / Atma Jaya"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="new-ruko-lat"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Latitude
                    </label>
                    <input
                      id="new-ruko-lat"
                      type="text"
                      value={newLat}
                      onChange={(e) => setNewLat(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-ruko-lng"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Longitude
                    </label>
                    <input
                      id="new-ruko-lng"
                      type="text"
                      value={newLng}
                      onChange={(e) => setNewLng(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-ruko-note"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Catatan Koridor (Opsional)
                </label>
                <input
                  id="new-ruko-note"
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Deskripsi lebar jalan, parkir, atau akses"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {criteria.map((c) => (
                  <div key={c.id}>
                    <label
                      htmlFor={`new-score-${c.id}`}
                      className="block text-[11px] text-slate-600 mb-0.5 truncate"
                    >
                      {c.code} · {c.shortName}
                    </label>
                    <input
                      id={`new-score-${c.id}`}
                      type="number"
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      value={newScores[c.id] ?? c.min}
                      onChange={(e) =>
                        setNewScores((prev) => ({
                          ...prev,
                          [c.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2 py-1 text-xs font-mono-tabular bg-white border border-slate-300 rounded"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-md"
                >
                  Simpan Kandidat
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Candidate List */}
        <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
          {filteredCandidates.map((cand) => {
            const isSelected = selectedCandidate?.id === cand.id;
            const isEditing = editingId === cand.id;
            const stats = compById[cand.id];
            const isCustom = !['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2'].includes(
              cand.id
            );

            return (
              <div
                key={cand.id}
                onMouseEnter={() => setHoveredId(cand.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`bg-white rounded-xl border transition-colors p-4 space-y-3 ${
                  isSelected
                    ? 'border-amber-500 ring-1 ring-amber-500/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectCandidate(cand.id)}
                    className="text-left flex-1 focus-visible:outline-2 focus-visible:outline-amber-600 rounded"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-tabular font-bold text-slate-900">
                        {cand.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{cand.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{cand.campus}</span>
                    </div>
                    <h2 className="text-sm sm:text-base font-semibold text-slate-900 mt-1">
                      {cand.name}
                    </h2>
                  </button>

                  {stats && (
                    <div className="text-right font-mono-tabular shrink-0">
                      <div className="text-xs font-semibold text-blue-700">
                        TOPSIS #{stats.topsisRank} ({stats.topsisScore.toFixed(3)})
                      </div>
                      <div className="text-xs font-semibold text-teal-700 mt-0.5">
                        SAW #{stats.sawRank} ({stats.sawScore.toFixed(3)})
                      </div>
                    </div>
                  )}
                </div>

                {/* Unboxed tabular summary metrics */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500">Sewa:</span>{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      Rp{cand.scores.C1}jt
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Mhs:</span>{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {cand.scores.C2}/100
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Parkir:</span>{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {cand.scores.C3}/10
                    </span>
                  </div>
                </div>

                {/* Inline Field Score Editor */}
                {isEditing && (
                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-800">
                      Sunting Data Lapangan ({cand.id})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {criteria.map((c) => (
                        <div key={c.id} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <label
                              htmlFor={`edit-${cand.id}-${c.id}`}
                              className="text-slate-600"
                            >
                              {c.code} · {c.shortName}
                            </label>
                            <span className="font-mono-tabular font-semibold text-slate-900">
                              {cand.scores[c.id]}
                            </span>
                          </div>
                          <input
                            id={`edit-${cand.id}-${c.id}`}
                            type="range"
                            min={c.min}
                            max={c.max}
                            step={c.step}
                            value={cand.scores[c.id] ?? c.min}
                            onChange={(e) =>
                              onUpdateCandidateScore(
                                cand.id,
                                c.id,
                                Number(e.target.value)
                              )
                            }
                            className="w-full dss-slider"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCandidate(cand.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat 360°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCandidate(cand.id);
                        onOpen3D(cand.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>Koridor 3D</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingId(isEditing ? null : cand.id)
                      }
                      aria-expanded={isEditing}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isEditing ? 'Selesai' : 'Edit Nilai'}</span>
                    </button>
                    {isCustom && candidates.length > 2 && (
                      <button
                        type="button"
                        onClick={() => onDeleteCandidate(cand.id)}
                        aria-label={`Hapus kandidat ${cand.name}`}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right 55% (7 of 12 cols): Stacked Google Maps + Street View 360 */}
      <div className="lg:col-span-7">
        {MAPS_API_KEY && !quotaExceeded ? (
          <APIProvider
            apiKey={MAPS_API_KEY}
            libraries={['marker', 'streetView']}
            language="id"
            region="ID"
          >
            {spatialContent}
          </APIProvider>
        ) : (
          <div className="flex flex-col gap-4 h-full min-h-[600px]">
            <div className="h-[44%] min-h-[260px]">
              <InteractiveGoogleMapPane
                candidates={candidates}
                comparison={comparison}
                selectedCandidate={selectedCandidate}
                hoveredId={hoveredId}
                quotaExceeded={true}
                onSelectCandidate={onSelectCandidate}
                onHoverCandidate={setHoveredId}
              />
            </div>
            <div className="h-[56%] min-h-[300px]">
              <div className="w-full h-full bg-slate-900 rounded-xl p-6 text-white flex flex-col justify-between border border-slate-200">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono-tabular text-amber-400">
                      Survei Virtual Lingkungan Ruko
                    </div>
                    <h3 className="text-lg font-bold mt-1">
                      {selectedCandidate?.id} · {selectedCandidate?.name}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1">
                      {selectedCandidate?.city} · {selectedCandidate?.campus}
                    </p>
                  </div>
                  <MapPin className="w-5 h-5 text-amber-400 shrink-0" />
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {selectedCandidate?.addressNote}
                </p>
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="text-xs font-mono-tabular text-slate-300">
                    Koordinat: {selectedCandidate?.lat.toFixed(4)},{' '}
                    {selectedCandidate?.lng.toFixed(4)}
                  </span>
                  {selectedCandidate && (
                    <button
                      type="button"
                      onClick={() => onOpen3D(selectedCandidate.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors"
                    >
                      <Box className="w-4 h-4" />
                      <span>Inspeksi Koridor 3D</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
