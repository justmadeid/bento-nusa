import {useEffect, useRef, useState} from 'react';
import {APIProvider, APILoadingStatus, AdvancedMarker, Map as GoogleMap, Pin, useApiLoadingStatus, useMap} from '@vis.gl/react-google-maps';
import {INITIAL_CANDIDATES} from '../data/katsuNusaData';
import type {CityName} from '../types/dss';

const CITIES: {name: CityName; color: string; campus: string}[] = [
  {name: 'Semarang', color: '#2563eb', campus: 'UNNES · 3 ruko'},
  {name: 'Yogyakarta', color: '#0d9488', campus: 'UGM & UII · 3 ruko'},
  {name: 'Surakarta', color: '#d97706', campus: 'UNS · 2 ruko'},
];
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function FitLocations({city, overview}: {city: CityName; overview: boolean}) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const bounds = new google.maps.LatLngBounds();
    INITIAL_CANDIDATES.filter(c => overview || c.city === city).forEach(c => bounds.extend({lat:c.lat, lng:c.lng}));
    map.fitBounds(bounds, {top:70, right:60, bottom:70, left:60});
  }, [map, city, overview]);
  return null;
}

function FallbackMap({city, overview}: {city: CityName; overview: boolean}) {
  const points = INITIAL_CANDIDATES.filter(c => overview || c.city === city);
  const padding = overview ? 0.14 : 0.015;
  const bbox = [Math.min(...points.map(c=>c.lng))-padding, Math.min(...points.map(c=>c.lat))-padding, Math.max(...points.map(c=>c.lng))+padding, Math.max(...points.map(c=>c.lat))+padding].join(',');
  return <iframe title={`Peta OpenStreetMap ${overview ? 'Joglosemar' : city}`} src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik`} className="h-full w-full border-0" loading="lazy" />;
}

function MapContent({city, overview, onSelect}: {city: CityName; overview: boolean; onSelect: (city: CityName) => void}) {
  const status = useApiLoadingStatus();
  if (!API_KEY || status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return <FallbackMap city={city} overview={overview} />;
  }
  return <>
    <GoogleMap
      mapId="DEMO_MAP_ID" defaultCenter={{lat:-7.4,lng:110.55}} defaultZoom={8}
      gestureHandling="cooperative" streetViewControl={false} mapTypeControl={false}
      fullscreenControl zoomControl clickableIcons={false}
      style={{width:'100%',height:'100%'}}
    >
      <FitLocations city={city} overview={overview} />
      {overview ? CITIES.map(c => {
        const locations = INITIAL_CANDIDATES.filter(p=>p.city===c.name);
        const position = {
          lat: locations.reduce((s,p)=>s+p.lat,0)/locations.length,
          lng: locations.reduce((s,p)=>s+p.lng,0)/locations.length,
        };
        return <AdvancedMarker key={c.name} position={position} onClick={()=>onSelect(c.name)} title={`Lihat kandidat di ${c.name}`} zIndex={c.name===city ? 10 : 1}>
          <div className="rounded-xl border-2 bg-white px-3 py-2 shadow-lg text-left" style={{borderColor:c.color}}>
            <div className="text-sm font-bold" style={{color:c.color}}>{c.name}</div>
            <div className="text-[11px] text-slate-600">{c.campus}</div>
          </div>
        </AdvancedMarker>;
      }) : INITIAL_CANDIDATES.filter(c=>c.city===city).map(c => <AdvancedMarker key={c.id} position={{lat:c.lat,lng:c.lng}} title={`${c.id} · ${c.name} · Rp${c.scores.C1} jt/tahun`}>
        <div className="flex flex-col items-center gap-1">
          <div className="rounded-lg bg-white px-2.5 py-1.5 shadow-md text-xs font-semibold text-slate-800">{c.id} · Rp{c.scores.C1} jt/thn</div>
          <Pin background={CITIES.find(p=>p.name===city)!.color} borderColor="#fff" glyphColor="#fff" glyphText={c.id} />
        </div>
      </AdvancedMarker>)}
    </GoogleMap>
    {(status === APILoadingStatus.LOADING || status === APILoadingStatus.NOT_LOADED) && <div className="absolute inset-0 grid place-items-center bg-slate-100 text-sm text-slate-500">Memuat peta wilayah…</div>}
  </>;
}

export function ExpansionMap({activeCity, onSelectCity}: {activeCity: CityName; onSelectCity: (city: CityName)=>void}) {
  const [overview, setOverview] = useState(true);
  const previousCity = useRef(activeCity);
  useEffect(()=> {
    if (previousCity.current !== activeCity) setOverview(false);
    previousCity.current = activeCity;
  },[activeCity]);
  const selectCity = (city: CityName) => {setOverview(false); onSelectCity(city);};
  return <div className="my-3 space-y-3">
    <div className="relative h-[350px] sm:h-[420px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      {API_KEY ? <APIProvider apiKey={API_KEY} libraries={['marker', 'streetView']} language="id">
        <MapContent city={activeCity} overview={overview} onSelect={selectCity} />
      </APIProvider> : <FallbackMap city={activeCity} overview={overview} />}
      <div className="absolute top-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-[11px] font-medium text-slate-600 shadow-sm pointer-events-none">
        {overview ? 'JOGLOSEMAR · 3 KOTA' : `KANDIDAT RUKO · ${activeCity.toUpperCase()}`}
      </div>
      {!overview && <button type="button" onClick={()=>setOverview(true)} className="absolute bottom-8 left-3 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-md hover:bg-slate-50">← Lihat tiga kota</button>}
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Pilih kota pada peta">
      {CITIES.map(c=><button key={c.name} type="button" onClick={()=>selectCity(c.name)} aria-pressed={!overview && activeCity===c.name} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-slate-50" style={{borderColor:activeCity===c.name ? c.color : '#e2e8f0',color:activeCity===c.name ? c.color : '#475569'}}><span className="h-2 w-2 rounded-full" style={{background:c.color}} />{c.name}</button>)}
    </div>
    <p className="text-[11px] leading-relaxed text-slate-500">Pilih kota untuk mendekat ke lokasi ruko. Posisi mengikuti koordinat pada data studi kasus.</p>
  </div>;
}
