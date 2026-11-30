import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {ChevronDown, ChevronUp, Moon, RotateCcw, Sun} from 'lucide-react';
import type {ComparisonAnalysis, RukoCandidate} from '../types/dss';

interface Corridor3DViewProps {
  candidates: RukoCandidate[];
  comparison: ComparisonAnalysis;
  selectedCandidateId: string;
  onSelectCandidate: (id: string) => void;
}

type CameraPresetId = 'facade' | 'parking' | 'corridor' | 'pylons';
type LightingMood = 'day' | 'dusk';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'facade',
    label: 'Fasad Ruko',
    position: [8.6, 4.8, 15.0],
    target: [0.4, 2.9, -1.2],
  },
  {
    id: 'parking',
    label: 'Area Parkir',
    position: [-10.2, 4.6, 12.2],
    target: [-4.2, 1.1, 3.2],
  },
  {
    id: 'corridor',
    label: 'Koridor Jalan',
    position: [16.8, 8.8, 18.5],
    target: [0.2, 2.0, 1.5],
  },
  {
    id: 'pylons',
    label: 'Pilar Skor',
    position: [12.8, 5.6, 9.8],
    target: [6.8, 2.7, 0.8],
  },
];

// Reusable module-scope math scratch objects (zero GC in render loop)
const _scratchPos = new THREE.Vector3();
const _scratchTarget = new THREE.Vector3();
const _scratchDummy = new THREE.Object3D();
const _scratchColor = new THREE.Color();

function createTravertineTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d')!;

  // Warm honed Roman travertine base (rich enough to show architectural depth)
  ctx.fillStyle = '#EAE3D5';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal natural travertine veining
  for (let y = 0; y < 512; y += 3) {
    const tone = 222 + Math.round(Math.sin(y * 0.09) * 7 + Math.cos(y * 0.23) * 5);
    ctx.fillStyle = `rgba(${tone}, ${tone - 6}, ${tone - 16}, 0.34)`;
    ctx.fillRect(0, y, 512, 2);
  }

  // Fine mineral grain
  for (let i = 0; i < 2400; i++) {
    const x = (i * 97) % 512;
    const y = (i * 211) % 512;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(165,152,132,0.14)' : 'rgba(255,252,245,0.20)';
    ctx.fillRect(x, y, 3, 1);
  }

  // Crisp large-format architectural ashlar panel seams
  ctx.strokeStyle = 'rgba(128, 118, 102, 0.45)';
  ctx.lineWidth = 2.2;
  const rowH = 128;
  for (let row = 0; row < 4; row++) {
    const y = row * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    const offset = row % 2 === 0 ? 0 : 128;
    for (let x = offset; x < 512; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }

  // Matching grayscale bump canvas (linear space)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#D8D8D8';
  bCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) {
    const v = 205 + Math.round(Math.sin(y * 0.11) * 14);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(0, y, 512, 2);
  }
  bCtx.strokeStyle = '#606060';
  bCtx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const y = row * rowH;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(512, y);
    bCtx.stroke();
    const offset = row % 2 === 0 ? 0 : 128;
    for (let x = offset; x < 512; x += 256) {
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x, y + rowH);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAniso;

  return {map, bumpMap};
}

function createRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2B3038';
  ctx.fillRect(0, 0, 512, 512);

  // Fine dark asphalt aggregate
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197) % 512;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.10)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Clean subtle architectural road lane markings
  ctx.fillStyle = '#E5E7EB';
  for (let x = 20; x < 512; x += 72) {
    ctx.fillRect(x, 252, 36, 7);
  }

  // Crisp edge lines
  ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.fillRect(0, 14, 512, 5);
  ctx.fillRect(0, 493, 512, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createPromenadePavingTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Clean warm architectural granite pavers
  ctx.fillStyle = '#DDD9D0';
  ctx.fillRect(0, 0, 512, 512);

  const tile = 64;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const shade = 216 + ((r * 7 + c * 13) % 10) - 5;
      ctx.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade - 8})`;
      ctx.fillRect(c * tile + 1, r * tile + 1, tile - 2, tile - 2);
    }
  }

  // Subtle speckle
  for (let i = 0; i < 2400; i++) {
    const x = (i * 89) % 512;
    const y = (i * 157) % 512;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(60,55,48,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(130, 124, 114, 0.32)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 512; i += tile) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function createParkingBayTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3B414B';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle honed slate grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 61) % 512;
    const y = (i * 131) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp architectural parking stall lines
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);
  for (let x = 128; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x, 240);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createLuxurySignboardTexture(
  candidateCode: string,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 224;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian brushed-metal fascia background
  const grad = ctx.createLinearGradient(0, 0, 1024, 224);
  grad.addColorStop(0, '#14171C');
  grad.addColorStop(0.5, '#1D2129');
  grad.addColorStop(1, '#12151A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 224);

  // Hairline brushed champagne-gold double border
  ctx.strokeStyle = '#D6B16A';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 996, 196);
  ctx.strokeStyle = 'rgba(214, 177, 106, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 976, 176);

  // Minimalist geometric crest mark on left
  ctx.strokeStyle = '#E2C282';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(112, 112, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#E2C282';
  ctx.beginPath();
  ctx.arc(112, 112, 11, 0, Math.PI * 2);
  ctx.fill();

  // Brand title with wide luxury tracking
  ctx.fillStyle = '#F7E7C4';
  ctx.font = '600 62px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('B E N T O N U S A', 540, 106);

  // Subtitle + branch code
  ctx.fillStyle = '#C9A461';
  ctx.font = '500 26px "DM Sans", sans-serif';
  ctx.fillText(`KITCHEN  &  GRILL   ·   FLAGSHIP ${candidateCode}`, 540, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPylonPlaqueTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181B20';
  ctx.fillRect(0, 0, 512, 96);

  ctx.strokeStyle = 'rgba(214, 177, 106, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 88);

  ctx.fillStyle = '#60A5FA';
  ctx.font = '700 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TOPSIS', 140, 58);

  ctx.fillStyle = '#64748B';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('·', 256, 56);

  ctx.fillStyle = '#2DD4BF';
  ctx.font = '700 28px monospace';
  ctx.fillText('SAW', 372, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(15, 20, 28, 0.48)');
  grad.addColorStop(0.65, 'rgba(15, 20, 28, 0.18)');
  grad.addColorStop(1, 'rgba(15, 20, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a sleek 6-part procedural modern scooter grounded at bottom-center (y=0).
 */
function buildScooterModel(
  bodyMat: THREE.Material,
  darkMat: THREE.Material,
  metalMat: THREE.Material,
  headlightMat: THREE.Material
): THREE.Group {
  const scooter = new THREE.Group();

  const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const frontWheel = new THREE.Mesh(wheelGeo, darkMat);
  frontWheel.position.set(0, 0.2, 0.45);
  const rearWheel = new THREE.Mesh(wheelGeo, darkMat);
  rearWheel.position.set(0, 0.2, -0.45);

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.25, 0.96),
    bodyMat
  );
  chassis.position.set(0, 0.42, -0.04);

  const frontShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.56, 0.14),
    bodyMat
  );
  frontShield.position.set(0, 0.64, 0.38);
  frontShield.rotation.x = -0.18;

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.1, 0.54),
    darkMat
  );
  seat.position.set(0, 0.58, -0.18);

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.52, 8),
    metalMat
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.93, 0.31);

  const headlight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12),
    headlightMat
  );
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 0.86, 0.45);

  scooter.add(
    frontWheel,
    rearWheel,
    chassis,
    frontShield,
    seat,
    handlebar,
    headlight
  );
  scooter.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
    }
  });
  return scooter;
}

export function Corridor3DView({
  candidates,
  comparison,
  selectedCandidateId,
  onSelectCandidate,
}: Corridor3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('facade');
  const [lightingMood, setLightingMood] = useState<LightingMood>('day');
  const [contextLost, setContextLost] = useState(false);

  const selectedCandidate =
    candidates.find((c) => c.id === selectedCandidateId) ?? candidates[0];
  const selectedComparison = comparison.rows.find(
    (r) => r.candidate.id === selectedCandidate?.id
  );

  const presetTargetRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
  });

  const sceneUpdateRef = useRef<
    ((cand: RukoCandidate, topsis: number, saw: number) => void) | null
  >(null);
  const moodUpdateRef = useRef<((mood: LightingMood) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly via GPU renderer string
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    const scene = new THREE.Scene();
    const daySkyColor = new THREE.Color(0xe9e5dc);
    const duskSkyColor = new THREE.Color(0x141926);
    scene.background = daySkyColor.clone();
    scene.fog = new THREE.FogExp2(0xe9e5dc, 0.0115);

    // Mandatory studio environment reflection map (intensity scales with day/dusk)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.85;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 6;
    controls.maxDistance = 38;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    const onControlStart = () => {
      presetTargetRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Warm key sun light + cool sky / warm stone hemisphere fill + rim light
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x8a7f70, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.95);
    keyLight.position.set(16, 24, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 68;
    const d = 18;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.48);
    rimLight.position.set(-16, 12, -14);
    scene.add(rimLight);

    // Warm architectural hospitality PointLights (unshadowed, fast)
    const canopyGlowLight = new THREE.PointLight(0xffc978, 3.2, 14, 1.7);
    canopyGlowLight.position.set(0, 3.1, 2.2);
    scene.add(canopyGlowLight);

    const loungeGlowLight = new THREE.PointLight(0xffd28a, 2.6, 12, 1.7);
    loungeGlowLight.position.set(-1.1, 5.6, 1.6);
    scene.add(loungeGlowLight);

    const facadeWashLight = new THREE.PointLight(0xffcf87, 1.6, 14, 1.8);
    facadeWashLight.position.set(1.8, 4.9, 3.4);
    scene.add(facadeWashLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const {map: travertineTex, bumpMap: travertineBump} =
      createTravertineTexture(maxAniso);
    const roadTex = createRoadTexture(maxAniso);
    const pavingTex = createPromenadePavingTexture(maxAniso);
    const parkingTex = createParkingBayTexture(maxAniso);
    const plaqueTex = createPylonPlaqueTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    // =========================================================================
    // SHARED ARCHITECTURAL LUXURY PBR MATERIALS (distinct roughness/metalness)
    // =========================================================================
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xd6d2c8,
      roughness: 0.94,
      metalness: 0.02,
    });
    const promenadeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pavingTex,
      roughness: 0.84,
      metalness: 0.03,
    });
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roadTex,
      roughness: 0.82,
      metalness: 0.04,
    });
    const basaltMat = new THREE.MeshStandardMaterial({
      color: 0x2f333a,
      roughness: 0.62,
      metalness: 0.08,
    });
    const travertineMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: travertineTex,
      bumpMap: travertineBump,
      bumpScale: 0.03,
      roughness: 0.78,
      metalness: 0.02,
    });
    const warmPlasterMat = new THREE.MeshStandardMaterial({
      color: 0xf7f3eb,
      roughness: 0.82,
      metalness: 0.02,
    });
    const cedarLouverMat = new THREE.MeshStandardMaterial({
      color: 0x9c6639,
      roughness: 0.56,
      metalness: 0.05,
    });
    const darkBronzeMat = new THREE.MeshStandardMaterial({
      color: 0x1d2026,
      roughness: 0.34,
      metalness: 0.78,
    });
    const champagneBrassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8b46d,
      roughness: 0.22,
      metalness: 0.92,
      anisotropy: 0.75,
      clearcoat: 0.25,
    });
    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0x9aa3af,
      roughness: 0.26,
      metalness: 0.88,
    });
    const archGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbe4f2,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    });
    const glassBalustradeMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8eef8,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const warmInteriorMat = new THREE.MeshStandardMaterial({
      color: 0xfef3dc,
      roughness: 0.75,
      metalness: 0.02,
      emissive: 0xffd28c,
      emissiveIntensity: 0.45,
    });
    const warmLedStripMat = new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      roughness: 0.2,
      metalness: 0.0,
      emissive: 0xffc66d,
      emissiveIntensity: 1.25,
    });
    const shrubFoliageMat = new THREE.MeshStandardMaterial({
      color: 0x3f6246,
      roughness: 0.84,
      metalness: 0.02,
    });
    const topsisPylonMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.16,
      metalness: 0.55,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const sawPylonMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      roughness: 0.16,
      metalness: 0.55,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    });

    // =========================================================================
    // EXTENDED HORIZON TERRAIN, GRANITE PROMENADE & REFINED ROADWAY
    // =========================================================================
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      groundMat
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = 0;
    terrain.receiveShadow = true;
    scene.add(terrain);

    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(40, 0.16, 14.5),
      promenadeMat
    );
    sidewalk.position.set(0, 0.08, -1.5);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);

    // Honed basalt promenade curb edge
    const curbEdge = new THREE.Mesh(
      new THREE.BoxGeometry(40, 0.18, 0.28),
      basaltMat
    );
    curbEdge.position.set(0, 0.09, 5.78);
    curbEdge.receiveShadow = true;
    scene.add(curbEdge);

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(100, 0.06, 8.6),
      roadMat
    );
    road.position.set(0, 0.03, 10.2);
    road.receiveShadow = true;
    scene.add(road);

    // =========================================================================
    // 1. COMPOSITE HERO SUBJECT: CLEAN MODERN LUXURY BENTONUSA RUKO
    // =========================================================================
    const rukoGroup = new THREE.Group();
    rukoGroup.position.set(0, 0.16, -2.6);

    // A. Stepped Honed Basalt Entry Plinth + Recessed Warm LED Cove Strip
    const lowerPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.22, 7.2),
      basaltMat
    );
    lowerPlinth.position.set(0, 0.11, 0.2);
    lowerPlinth.receiveShadow = true;
    lowerPlinth.castShadow = true;

    const upperPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.22, 6.6),
      basaltMat
    );
    upperPlinth.position.set(0, 0.33, 0.0);
    upperPlinth.receiveShadow = true;
    upperPlinth.castShadow = true;

    const stepBrassTrim = new THREE.Mesh(
      new THREE.BoxGeometry(8.24, 0.04, 0.06),
      champagneBrassMat
    );
    stepBrassTrim.position.set(0, 0.43, 3.31);

    const stepLedStrip = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.035, 0.05),
      warmLedStripMat
    );
    stepLedStrip.position.set(0, 0.21, 3.81);

    rukoGroup.add(lowerPlinth, upperPlinth, stepBrassTrim, stepLedStrip);

    // B. Main Architectural Structural Shell (Travertine Left/Center + Recessed Glazed Core)
    const mainMass = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 6.8, 6.1),
      travertineMat
    );
    mainMass.position.set(0, 3.84, -0.15);
    mainMass.castShadow = true;
    mainMass.receiveShadow = true;
    rukoGroup.add(mainMass);

    // Side Vertical Architectural Piers framing the recessed facade
    for (const px of [-3.78, 3.78]) {
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 6.95, 6.42),
        travertineMat
      );
      pier.position.set(px, 3.9, 0.0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      rukoGroup.add(pier);

      // Hairline champagne brass vertical reveal along inner pier edge
      const brassReveal = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 6.6, 0.08),
        champagneBrassMat
      );
      brassReveal.position.set(px > 0 ? px - 0.28 : px + 0.28, 3.9, 3.2);
      rukoGroup.add(brassReveal);
    }

    // C. Ground Floor Warm Lit Hospitality Interior + Recessed Glass Storefront
    const groundInteriorBack = new THREE.Mesh(
      new THREE.BoxGeometry(6.9, 3.05, 0.14),
      warmInteriorMat
    );
    groundInteriorBack.position.set(0, 1.98, 2.38);

    // Warm oak sushi/bento bar counter silhouette inside ground glass
    const interiorCounter = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.95, 0.55),
      cedarLouverMat
    );
    interiorCounter.position.set(-0.9, 0.95, 2.68);

    // Warm glowing interior pendant light bar
    const interiorLightBar = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.08, 0.12),
      warmLedStripMat
    );
    interiorLightBar.position.set(0, 3.25, 2.65);

    const groundGlass = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 3.05, 0.08),
      archGlassMat
    );
    groundGlass.position.set(0, 1.98, 2.98);
    groundGlass.renderOrder = 2;

    rukoGroup.add(
      groundInteriorBack,
      interiorCounter,
      interiorLightBar,
      groundGlass
    );

    // Slim Anodized Bronze Storefront Mullions & Grand Double-Door Portal
    const topTransom = new THREE.Mesh(
      new THREE.BoxGeometry(7.1, 0.12, 0.18),
      darkBronzeMat
    );
    topTransom.position.set(0, 3.48, 2.98);
    rukoGroup.add(topTransom);

    for (const mx of [-3.48, -1.75, -0.02, 1.72, 3.48]) {
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 3.08, 0.18),
        darkBronzeMat
      );
      mullion.position.set(mx, 1.98, 2.98);
      mullion.castShadow = true;
      rukoGroup.add(mullion);
    }

    // Tall Brushed Champagne-Brass Door Pull Handles on Center-Right Entrance
    for (const hx of [0.76, 0.96]) {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 1.25, 10),
        champagneBrassMat
      );
      handle.position.set(hx, 1.68, 3.12);
      rukoGroup.add(handle);
    }

    // D. Floating Architectural Cantilevered Canopy with Warm Cedar Soffit & Downlights
    const canopyFascia = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.24, 2.15),
      darkBronzeMat
    );
    canopyFascia.position.set(0, 3.64, 3.92);
    canopyFascia.castShadow = true;
    canopyFascia.receiveShadow = true;

    const canopyCedarSoffit = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.05, 1.95),
      cedarLouverMat
    );
    canopyCedarSoffit.position.set(0, 3.51, 3.9);

    const canopyBrassTrim = new THREE.Mesh(
      new THREE.BoxGeometry(8.56, 0.055, 2.2),
      champagneBrassMat
    );
    canopyBrassTrim.position.set(0, 3.74, 3.92);

    // Recessed warm pinpoint downlights under canopy
    const downlightGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14);
    for (const dx of [-2.8, -1.0, 0.85, 2.8]) {
      const dl = new THREE.Mesh(downlightGeo, warmLedStripMat);
      dl.position.set(dx, 3.48, 4.15);
      rukoGroup.add(dl);
    }
    rukoGroup.add(canopyFascia, canopyCedarSoffit, canopyBrassTrim);

    // E. Luxury Backlit Obsidian & Brushed-Brass Brand Signboard
    let currentSignTex = createLuxurySignboardTexture(
      selectedCandidate?.id ?? 'B2',
      maxAniso
    );
    const signMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: currentSignTex,
      roughness: 0.28,
      metalness: 0.22,
      emissive: 0xd6b16a,
      emissiveIntensity: 0.14,
    });
    const signFrame = new THREE.Mesh(
      new THREE.BoxGeometry(5.55, 1.08, 0.2),
      champagneBrassMat
    );
    signFrame.position.set(0, 4.3, 4.02);
    signFrame.castShadow = true;

    const signHaloBack = new THREE.Mesh(
      new THREE.BoxGeometry(5.68, 1.18, 0.06),
      warmLedStripMat
    );
    signHaloBack.position.set(0, 4.3, 3.9);

    const signFace = new THREE.Mesh(
      new THREE.BoxGeometry(5.42, 0.96, 0.23),
      signMat
    );
    signFace.position.set(0, 4.3, 4.03);
    rukoGroup.add(signHaloBack, signFrame, signFace);

    // F. Second-Floor Asymmetric Luxury Facade:
    // Left Panoramic Glazed Dining Lounge + Right Vertical Warm-Cedar Louver Screen
    const upperFrameTop = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 0.26, 1.35),
      darkBronzeMat
    );
    upperFrameTop.position.set(0, 7.12, 3.02);
    upperFrameTop.castShadow = true;

    const upperBrassCrown = new THREE.Mesh(
      new THREE.BoxGeometry(8.56, 0.1, 6.56),
      champagneBrassMat
    );
    upperBrassCrown.position.set(0, 7.22, 0.05);

    const roofParapet = new THREE.Mesh(
      new THREE.BoxGeometry(8.48, 0.44, 6.48),
      darkBronzeMat
    );
    roofParapet.position.set(0, 7.46, 0.05);
    roofParapet.castShadow = true;
    rukoGroup.add(upperFrameTop, upperBrassCrown, roofParapet);

    // Left Panoramic Lounge Window (warm lit hospitality interior + pendant orbs + sleek glass)
    const upperInterior = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 2.35, 0.12),
      warmInteriorMat
    );
    upperInterior.position.set(-1.35, 5.75, 2.52);

    const upperLoungeCove = new THREE.Mesh(
      new THREE.BoxGeometry(3.85, 0.07, 0.1),
      warmLedStripMat
    );
    upperLoungeCove.position.set(-1.35, 6.76, 2.7);

    // Three warm minimalist glass pendant lamps visible inside 2nd-floor dining lounge
    const pendantCordGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6);
    const pendantOrbGeo = new THREE.SphereGeometry(0.11, 10, 10);
    for (const px of [-2.4, -1.35, -0.3]) {
      const cord = new THREE.Mesh(pendantCordGeo, darkBronzeMat);
      cord.position.set(px, 6.56, 2.75);
      const orb = new THREE.Mesh(pendantOrbGeo, warmLedStripMat);
      orb.position.set(px, 6.32, 2.75);
      rukoGroup.add(cord, orb);
    }

    const upperGlass = new THREE.Mesh(
      new THREE.BoxGeometry(4.15, 2.35, 0.08),
      archGlassMat
    );
    upperGlass.position.set(-1.35, 5.75, 2.94);
    upperGlass.renderOrder = 2;

    const upperWinFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.32, 2.52, 0.16),
      darkBronzeMat
    );
    upperWinFrame.position.set(-1.35, 5.75, 2.86);

    for (const umx of [-2.35, -0.35]) {
      const uMullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 2.36, 0.14),
        darkBronzeMat
      );
      uMullion.position.set(umx, 5.75, 2.96);
      rukoGroup.add(uMullion);
    }

    // Frameless Glass Balcony Balustrade + Champagne Brass Handrail
    const balconyGlass = new THREE.Mesh(
      new THREE.BoxGeometry(4.3, 0.82, 0.05),
      glassBalustradeMat
    );
    balconyGlass.position.set(-1.35, 4.94, 3.55);
    balconyGlass.renderOrder = 3;

    const balconyRail = new THREE.Mesh(
      new THREE.BoxGeometry(4.34, 0.05, 0.07),
      champagneBrassMat
    );
    balconyRail.position.set(-1.35, 5.36, 3.55);
    rukoGroup.add(
      upperWinFrame,
      upperInterior,
      upperLoungeCove,
      upperGlass,
      balconyGlass,
      balconyRail
    );

    // Right Architectural Vertical Timber Louver Screen (11 sculpted 3D slats)
    const louverBackdrop = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 2.55, 0.16),
      darkBronzeMat
    );
    louverBackdrop.position.set(2.15, 5.75, 2.92);
    rukoGroup.add(louverBackdrop);

    const slatGeo = new THREE.BoxGeometry(0.11, 2.48, 0.24);
    for (let s = 0; s < 11; s++) {
      const slat = new THREE.Mesh(slatGeo, cedarLouverMat);
      slat.position.set(1.05 + s * 0.22, 5.75, 3.04);
      slat.castShadow = true;
      rukoGroup.add(slat);
    }

    // Warm LED linear cove accent behind louvers
    const louverAccentLed = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.05, 0.05),
      warmLedStripMat
    );
    louverAccentLed.position.set(2.15, 7.0, 3.02);
    rukoGroup.add(louverAccentLed);

    // G. Discreet Screened Rooftop Mechanical Enclosure
    const hvacScreen = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.72, 1.3),
      darkBronzeMat
    );
    hvacScreen.position.set(-1.6, 8.0, -1.6);
    hvacScreen.castShadow = true;
    rukoGroup.add(hvacScreen);

    // H. Flanking Architectural Stone Planters + Sculpted Ornamental Greenery
    for (const px of [-3.35, 3.35]) {
      const planterBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.56, 0.75),
        basaltMat
      );
      planterBox.position.set(px, 0.28, 4.3);
      planterBox.castShadow = true;
      planterBox.receiveShadow = true;

      const planterTrim = new THREE.Mesh(
        new THREE.BoxGeometry(1.19, 0.04, 0.79),
        champagneBrassMat
      );
      planterTrim.position.set(px, 0.57, 4.3);

      const bushMain = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42, 1),
        shrubFoliageMat
      );
      bushMain.position.set(px, 0.85, 4.3);
      bushMain.scale.set(1.15, 0.9, 0.85);
      bushMain.castShadow = true;

      const bushTop = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 1),
        shrubFoliageMat
      );
      bushTop.position.set(px + (px > 0 ? -0.14 : 0.14), 1.15, 4.3);
      bushTop.castShadow = true;

      rukoGroup.add(planterBox, planterTrim, bushMain, bushTop);
    }

    // I. Minimalist Luxury Terrace Dining Sets + Brass Bollard Pathway Lights
    for (const tx of [-1.75, 2.05]) {
      const tableBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.28, 0.05, 16),
        darkBronzeMat
      );
      tableBase.position.set(tx, 0.25, 4.45);
      const tableStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.72, 12),
        darkBronzeMat
      );
      tableStem.position.set(tx, 0.62, 4.45);
      const tableTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.055, 20),
        warmPlasterMat
      );
      tableTop.position.set(tx, 0.98, 4.45);
      tableTop.castShadow = true;

      // Subtle brass rim around limestone table top
      const tableRim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.475, 0.475, 0.03, 20),
        champagneBrassMat
      );
      tableRim.position.set(tx, 0.97, 4.45);

      // Pair of refined terrace stools
      for (const sx of [-0.62, 0.62]) {
        const stoolSeat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.18, 0.07, 14),
          cedarLouverMat
        );
        stoolSeat.position.set(tx + sx, 0.62, 4.45);
        stoolSeat.castShadow = true;
        const stoolLeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.12, 0.42, 10),
          darkBronzeMat
        );
        stoolLeg.position.set(tx + sx, 0.4, 4.45);
        rukoGroup.add(stoolSeat, stoolLeg);
      }

      rukoGroup.add(tableBase, tableStem, tableTop, tableRim);
    }

    // Architectural brass bollard lights flanking the promenade edge
    for (const bx of [-4.2, -0.35, 4.2]) {
      const bollardBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.075, 0.68, 12),
        darkBronzeMat
      );
      bollardBody.position.set(bx, 0.34, 5.25);
      const bollardGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.14, 12),
        warmLedStripMat
      );
      bollardGlow.position.set(bx, 0.62, 5.25);
      const bollardCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.05, 12),
        champagneBrassMat
      );
      bollardCap.position.set(bx, 0.71, 5.25);
      rukoGroup.add(bollardBody, bollardGlow, bollardCap);
    }

    // Contact Shadow Grounding Plane under Ruko
    const rukoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 10.2),
      contactShadowMat
    );
    rukoShadow.rotation.x = -Math.PI / 2;
    rukoShadow.position.set(0, 0.02, 0.25);
    rukoGroup.add(rukoShadow);

    scene.add(rukoGroup);

    // =========================================================================
    // 2. DYNAMIC PARKING BAY & SLEEK SCOOTERS (Scales with C3 Parkir)
    // =========================================================================
    const parkingBayMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: parkingTex,
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const parkingBay = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.04, 3.8),
      parkingBayMat
    );
    parkingBay.position.set(-8.2, 0.18, 3.15);
    parkingBay.receiveShadow = true;
    scene.add(parkingBay);

    // Honed basalt wheel-stop curb cleanly separating parking bay from neighbor facade
    const parkingCurb = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.14, 0.18),
      basaltMat
    );
    parkingCurb.position.set(-8.2, 0.23, 1.25);
    scene.add(parkingCurb);

    const scooterPool: THREE.Group[] = [];
    const scooterBodyColors = [
      0x1e293b,
      0xf8fafc,
      0x7c2d12,
      0x334155,
      0x0f766e,
    ];
    for (let i = 0; i < 8; i++) {
      const sMat = new THREE.MeshPhysicalMaterial({
        color: scooterBodyColors[i % scooterBodyColors.length],
        roughness: 0.26,
        metalness: 0.35,
        clearcoat: 0.8,
      });
      const scooter = buildScooterModel(
        sMat,
        darkBronzeMat,
        brushedSteelMat,
        warmLedStripMat
      );
      const col = i % 4;
      const row = Math.floor(i / 4);
      scooter.position.set(-10.1 + col * 1.26, 0.2, 2.25 + row * 1.75);
      scooter.rotation.y = Math.PI * 0.07;
      scene.add(scooter);
      scooterPool.push(scooter);
    }

    // =========================================================================
    // 3. GROUNDED NEIGHBORING BOUTIQUE SHOPLOTS (Scales with C6 Kompetisi)
    // =========================================================================
    const competitorGroup = new THREE.Group();
    const neighborWallColors = [0xd4cfc5, 0xc8c2b7, 0xcfcac0];
    const compStalls: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const stall = new THREE.Group();
      const xPos = i < 2 ? -10.8 - i * 4.8 : 12.2 + (i - 2) * 4.8;
      stall.position.set(xPos, 0.16, -3.2);

      // Grounded dark honed basalt base plinth so building sits firmly on promenade
      const stallPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(4.44, 0.36, 5.44),
        basaltMat
      );
      stallPlinth.position.y = 0.18;
      stallPlinth.receiveShadow = true;

      // Ground contact shadow plane under neighbor shoplot
      const stallShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(5.4, 6.2),
        contactShadowMat
      );
      stallShadow.rotation.x = -Math.PI / 2;
      stallShadow.position.set(0, 0.02, 0.2);

      const stallBody = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 5.2, 5.2),
        new THREE.MeshStandardMaterial({
          color: neighborWallColors[i % neighborWallColors.length],
          roughness: 0.86,
          metalness: 0.02,
        })
      );
      stallBody.position.y = 2.92;
      stallBody.castShadow = true;
      stallBody.receiveShadow = true;

      const stallCrown = new THREE.Mesh(
        new THREE.BoxGeometry(4.38, 0.28, 5.38),
        darkBronzeMat
      );
      stallCrown.position.y = 5.62;

      // Full-height grounded storefront glass sitting directly on plinth
      const stallGlass = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 2.25, 0.12),
        new THREE.MeshStandardMaterial({
          color: 0x263140,
          roughness: 0.22,
          metalness: 0.45,
        })
      );
      stallGlass.position.set(0, 1.48, 2.62);

      const stallFrame = new THREE.Mesh(
        new THREE.BoxGeometry(3.56, 2.38, 0.1),
        darkBronzeMat
      );
      stallFrame.position.set(0, 1.48, 2.59);

      const stallUpperWin = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 1.28, 0.12),
        new THREE.MeshStandardMaterial({
          color: 0x384659,
          roughness: 0.24,
          metalness: 0.4,
        })
      );
      stallUpperWin.position.set(0, 4.2, 2.62);

      const stallAwning = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.14, 1.05),
        darkBronzeMat
      );
      stallAwning.position.set(0, 2.72, 3.02);

      // Refined architectural slate-bronze competitor fascia band with thin warm bar
      const stallSign = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.36, 0.12),
        new THREE.MeshStandardMaterial({
          color: 0x3f4754,
          roughness: 0.44,
          metalness: 0.25,
        })
      );
      stallSign.position.set(0, 3.12, 2.66);

      const stallSignAccent = new THREE.Mesh(
        new THREE.BoxGeometry(2.56, 0.05, 0.14),
        new THREE.MeshStandardMaterial({
          color: 0xb45309,
          roughness: 0.38,
          metalness: 0.45,
        })
      );
      stallSignAccent.position.set(0, 3.31, 2.66);

      stall.add(
        stallShadow,
        stallPlinth,
        stallBody,
        stallCrown,
        stallFrame,
        stallGlass,
        stallUpperWin,
        stallAwning,
        stallSign,
        stallSignAccent
      );
      competitorGroup.add(stall);
      compStalls.push(stall);
    }
    scene.add(competitorGroup);

    // =========================================================================
    // 4. SCULPTED STREET TREES & ARCHITECTURAL SCALE FIGURES (Scales with C2)
    // =========================================================================
    // Keep hero frontage (-7..10.5) open so facade & score monument stay crystal-clear
    const treePositions: [number, number][] = [
      [-24, 5.0],
      [-18.2, 5.0],
      [-12.8, 5.0],
      [12.2, 5.0],
      [18.0, 5.0],
      [23.5, 5.0],
      [-22, 15.6],
      [-14.5, 15.6],
      [-7.0, 15.6],
      [0.5, 15.6],
      [8.0, 15.6],
      [15.5, 15.6],
      [23.0, 15.6],
    ];
    const treeCount = treePositions.length;
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.17, 2.25, 10);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
    });
    const lowerCanopyGeo = new THREE.DodecahedronGeometry(1.05, 1);
    const upperCanopyGeo = new THREE.DodecahedronGeometry(0.76, 1);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
    });
    const treeTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const treeCanopiesLower = new THREE.InstancedMesh(
      lowerCanopyGeo,
      canopyMat,
      treeCount
    );
    const treeCanopiesUpper = new THREE.InstancedMesh(
      upperCanopyGeo,
      canopyMat,
      treeCount
    );
    treeTrunks.castShadow = true;
    treeCanopiesLower.castShadow = true;
    treeCanopiesUpper.castShadow = true;

    for (let i = 0; i < treeCount; i++) {
      const [x, z] = treePositions[i];
      const scale = 0.88 + ((i * 19) % 24) / 100;
      _scratchDummy.position.set(x, 1.12 * scale, z);
      _scratchDummy.scale.setScalar(scale);
      _scratchDummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
      _scratchDummy.updateMatrix();
      treeTrunks.setMatrixAt(i, _scratchDummy.matrix);

      _scratchDummy.position.set(x, 2.45 * scale, z);
      _scratchDummy.scale.set(scale * 1.12, scale * 0.82, scale * 1.12);
      _scratchDummy.updateMatrix();
      treeCanopiesLower.setMatrixAt(i, _scratchDummy.matrix);

      _scratchDummy.position.set(x, 3.2 * scale, z);
      _scratchDummy.scale.setScalar(scale * 0.94);
      _scratchDummy.updateMatrix();
      treeCanopiesUpper.setMatrixAt(i, _scratchDummy.matrix);

      // Refined natural olive-sage foliage palette
      _scratchColor.setHSL(0.32 + (i % 4) * 0.015, 0.28, 0.34 + (i % 3) * 0.03);
      treeCanopiesLower.setColorAt(i, _scratchColor);
      _scratchColor.setHSL(0.32 + (i % 4) * 0.015, 0.3, 0.4 + (i % 3) * 0.03);
      treeCanopiesUpper.setColorAt(i, _scratchColor);
    }
    treeTrunks.instanceMatrix.needsUpdate = true;
    treeCanopiesLower.instanceMatrix.needsUpdate = true;
    treeCanopiesUpper.instanceMatrix.needsUpdate = true;
    if (treeCanopiesLower.instanceColor)
      treeCanopiesLower.instanceColor.needsUpdate = true;
    if (treeCanopiesUpper.instanceColor)
      treeCanopiesUpper.instanceColor.needsUpdate = true;
    treeTrunks.computeBoundingSphere();
    treeCanopiesLower.computeBoundingSphere();
    treeCanopiesUpper.computeBoundingSphere();
    scene.add(treeTrunks, treeCanopiesLower, treeCanopiesUpper);

    // Minimalist monochrome architectural maquette scale figures (2-part: slim body + matching head)
    const maxStudents = 24;
    const personBodyGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.1, 10);
    const personHeadGeo = new THREE.SphereGeometry(0.115, 10, 10);
    const personMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.08,
    });
    const studentBodies = new THREE.InstancedMesh(
      personBodyGeo,
      personMat,
      maxStudents
    );
    const studentHeads = new THREE.InstancedMesh(
      personHeadGeo,
      personMat,
      maxStudents
    );
    studentBodies.castShadow = true;
    studentHeads.castShadow = true;

    // Architectural maquette tones (warm charcoal, brushed slate, sandstone)
    const architecturalFigureTones = [0x3b4252, 0x525a69, 0x6b655c, 0x475569];
    for (let i = 0; i < maxStudents; i++) {
      // Keep direct BENTONUSA terrace entrance clear; stroll along outer promenade curb & flanking walks
      const zone = i % 4;
      const x =
        zone === 0
          ? -4.8 + ((i * 0.91) % 2.4)
          : zone === 1
          ? 2.8 + ((i * 0.87) % 2.5)
          : zone === 2
          ? 9.6 + ((i * 1.19) % 6.2)
          : -15.8 + ((i * 1.07) % 4.6);
      const z =
        zone < 2 ? 4.45 + ((i * 0.37) % 0.85) : 3.2 + ((i * 0.53) % 1.9);
      const scale = 0.86 + (i % 3) * 0.05;

      _scratchDummy.position.set(x, 0.16 + 0.55 * scale, z);
      _scratchDummy.scale.setScalar(scale);
      _scratchDummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
      _scratchDummy.updateMatrix();
      studentBodies.setMatrixAt(i, _scratchDummy.matrix);

      _scratchDummy.position.set(x, 0.16 + 1.24 * scale, z);
      _scratchDummy.scale.setScalar(scale);
      _scratchDummy.updateMatrix();
      studentHeads.setMatrixAt(i, _scratchDummy.matrix);

      _scratchColor.setHex(
        architecturalFigureTones[i % architecturalFigureTones.length]
      );
      studentBodies.setColorAt(i, _scratchColor);
      studentHeads.setColorAt(i, _scratchColor);
    }
    studentBodies.instanceMatrix.needsUpdate = true;
    studentHeads.instanceMatrix.needsUpdate = true;
    if (studentBodies.instanceColor) studentBodies.instanceColor.needsUpdate = true;
    if (studentHeads.instanceColor) studentHeads.instanceColor.needsUpdate = true;
    studentBodies.computeBoundingSphere();
    studentHeads.computeBoundingSphere();
    scene.add(studentBodies, studentHeads);

    // =========================================================================
    // 5. LUXURY ARCHITECTURAL SCORE MONUMENT (TOPSIS Sapphire vs SAW Emerald)
    // =========================================================================
    const pylonGroup = new THREE.Group();
    pylonGroup.position.set(6.9, 0.16, 0.9);

    const pylonPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.34, 1.95),
      basaltMat
    );
    pylonPlinth.position.y = 0.17;
    pylonPlinth.castShadow = true;
    pylonPlinth.receiveShadow = true;

    const pylonPlinthTrim = new THREE.Mesh(
      new THREE.BoxGeometry(3.36, 0.05, 2.01),
      champagneBrassMat
    );
    pylonPlinthTrim.position.y = 0.35;

    const pylonPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.34, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: plaqueTex,
        roughness: 0.35,
        metalness: 0.25,
      })
    );
    pylonPlaque.position.set(0, 0.18, 0.99);

    pylonGroup.add(pylonPlinth, pylonPlinthTrim, pylonPlaque);

    const unitBarGeo = new THREE.BoxGeometry(0.92, 1, 0.92);
    unitBarGeo.translate(0, 0.5, 0);

    const topsisPylon = new THREE.Mesh(unitBarGeo, topsisPylonMat);
    topsisPylon.position.set(-0.75, 0.38, 0);
    topsisPylon.castShadow = true;

    const sawPylon = new THREE.Mesh(unitBarGeo, sawPylonMat);
    sawPylon.position.set(0.75, 0.38, 0);
    sawPylon.castShadow = true;

    const capGeo = new THREE.BoxGeometry(1.0, 0.09, 1.0);
    const topsisCap = new THREE.Mesh(capGeo, champagneBrassMat);
    topsisCap.position.set(-0.75, 0.38 + 3.5, 0);
    const sawCap = new THREE.Mesh(capGeo, champagneBrassMat);
    sawCap.position.set(0.75, 0.38 + 3.8, 0);

    pylonGroup.add(topsisPylon, sawPylon, topsisCap, sawCap);
    scene.add(pylonGroup);

    // Target heights for smooth damping (snap cleanly on first mount)
    let pylonInitialized = false;
    const targetMetrics = {
      topsisHeight: 3.5,
      sawHeight: 3.8,
    };

    sceneUpdateRef.current = (
      cand: RukoCandidate,
      topsisScore: number,
      sawScore: number
    ) => {
      const nextTex = createLuxurySignboardTexture(cand.id, maxAniso);
      signMat.map = nextTex;
      signMat.needsUpdate = true;
      currentSignTex.dispose();
      currentSignTex = nextTex;

      // Parking bay scale & visible scooters (C3)
      const c3 = Math.max(1, Math.min(10, cand.scores.C3 ?? 6));
      parkingBay.scale.x = 0.58 + (c3 / 10) * 0.65;
      const visibleScooters = Math.max(2, Math.round((c3 / 10) * 8));
      scooterPool.forEach((s, idx) => {
        s.visible = idx < visibleScooters;
      });

      // Student pedestrian density (C2)
      const c2 = Math.max(1, Math.min(100, cand.scores.C2 ?? 80));
      const count = Math.max(4, Math.round((c2 / 100) * maxStudents));
      studentBodies.count = count;
      studentHeads.count = count;

      // Neighboring competitor density (C6)
      const c6 = Math.max(1, Math.min(10, cand.scores.C6 ?? 6));
      const visibleStalls = Math.max(1, Math.round((c6 / 10) * 4));
      compStalls.forEach((st, idx) => {
        st.visible = idx < visibleStalls;
      });

      // Road width (C5)
      const c5 = Math.max(1, Math.min(10, cand.scores.C5 ?? 8));
      road.scale.z = 0.78 + (c5 / 10) * 0.42;

      // Score monument heights
      targetMetrics.topsisHeight = Math.max(0.8, topsisScore * 6.4);
      targetMetrics.sawHeight = Math.max(0.8, sawScore * 6.4);
      if (!pylonInitialized) {
        pylonInitialized = true;
        topsisPylon.scale.y = targetMetrics.topsisHeight;
        sawPylon.scale.y = targetMetrics.sawHeight;
        topsisCap.position.y = 0.38 + targetMetrics.topsisHeight + 0.045;
        sawCap.position.y = 0.38 + targetMetrics.sawHeight + 0.045;
      }

      requestRender();
    };

    moodUpdateRef.current = (mood: LightingMood) => {
      if (mood === 'dusk') {
        scene.background = duskSkyColor.clone();
        scene.fog = new THREE.FogExp2(0x141926, 0.0145);
        scene.environmentIntensity = 0.22;
        hemiLight.color.setHex(0x475569);
        hemiLight.groundColor.setHex(0x1a1714);
        hemiLight.intensity = 0.26;
        keyLight.color.setHex(0xffa857);
        keyLight.intensity = 0.42;
        rimLight.color.setHex(0x60a5fa);
        rimLight.intensity = 0.38;
        canopyGlowLight.intensity = 10.5;
        loungeGlowLight.intensity = 8.5;
        facadeWashLight.intensity = 5.4;
        warmInteriorMat.emissiveIntensity = 1.45;
        warmLedStripMat.emissiveIntensity = 2.6;
        signMat.emissiveIntensity = 0.52;
        renderer.toneMappingExposure = 1.16;
      } else {
        scene.background = daySkyColor.clone();
        scene.fog = new THREE.FogExp2(0xe9e5dc, 0.0115);
        scene.environmentIntensity = 0.85;
        hemiLight.color.setHex(0xdbeafe);
        hemiLight.groundColor.setHex(0x8a7f70);
        hemiLight.intensity = 0.72;
        keyLight.color.setHex(0xfff1d6);
        keyLight.intensity = 1.95;
        rimLight.color.setHex(0xbfdbfe);
        rimLight.intensity = 0.48;
        canopyGlowLight.intensity = 3.2;
        loungeGlowLight.intensity = 2.6;
        facadeWashLight.intensity = 1.6;
        warmInteriorMat.emissiveIntensity = 0.45;
        warmLedStripMat.emissiveIntensity = 1.25;
        signMat.emissiveIntensity = 0.14;
        renderer.toneMappingExposure = 1.06;
      }
      requestRender();
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Coalesced on-demand render loop + afterDraw() pacing on software WebGL
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        let needsAnotherFrame = false;

        const hT = THREE.MathUtils.damp(
          topsisPylon.scale.y,
          targetMetrics.topsisHeight,
          6,
          dt
        );
        const hS = THREE.MathUtils.damp(
          sawPylon.scale.y,
          targetMetrics.sawHeight,
          6,
          dt
        );
        if (
          Math.abs(hT - targetMetrics.topsisHeight) > 0.01 ||
          Math.abs(hS - targetMetrics.sawHeight) > 0.01
        ) {
          topsisPylon.scale.y = hT;
          sawPylon.scale.y = hS;
          topsisCap.position.y = 0.38 + hT + 0.045;
          sawCap.position.y = 0.38 + hS + 0.045;
          needsAnotherFrame = true;
        } else {
          topsisPylon.scale.y = targetMetrics.topsisHeight;
          sawPylon.scale.y = targetMetrics.sawHeight;
          topsisCap.position.y = 0.38 + targetMetrics.topsisHeight + 0.045;
          sawCap.position.y = 0.38 + targetMetrics.sawHeight + 0.045;
        }

        if (presetTargetRef.current.active) {
          const alpha = 1 - Math.exp(-6.5 * dt);
          _scratchPos.copy(presetTargetRef.current.pos);
          _scratchTarget.copy(presetTargetRef.current.target);
          camera.position.lerp(_scratchPos, alpha);
          controls.target.lerp(_scratchTarget, alpha);

          if (
            camera.position.distanceTo(_scratchPos) < 0.05 &&
            controls.target.distanceTo(_scratchTarget) < 0.05
          ) {
            camera.position.copy(_scratchPos);
            controls.target.copy(_scratchTarget);
            presetTargetRef.current.active = false;
          } else {
            needsAnotherFrame = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsAnotherFrame) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      travertineTex.dispose();
      travertineBump.dispose();
      roadTex.dispose();
      pavingTex.dispose();
      parkingTex.dispose();
      plaqueTex.dispose();
      contactShadowTex.dispose();
      currentSignTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Mount WebGLRenderer once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedCandidate || !sceneUpdateRef.current) return;
    sceneUpdateRef.current(
      selectedCandidate,
      selectedComparison?.topsisScore ?? 0.5,
      selectedComparison?.sawScore ?? 0.5
    );
  }, [selectedCandidate, selectedComparison]);

  useEffect(() => {
    moodUpdateRef.current?.(lightingMood);
  }, [lightingMood]);

  const handleSelectCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset.id);
    presetTargetRef.current = {
      active: true,
      pos: new THREE.Vector3(...preset.position),
      target: new THREE.Vector3(...preset.target),
    };
    requestRenderRef.current?.();
  };

  return (
    <div
      className="relative w-full h-[calc(100vh-110px)] min-h-[540px] rounded-xl overflow-hidden border border-slate-200 bg-stone-200"
      data-testid="corridor-3d-viewport"
      data-candidate={selectedCandidate?.id ?? ''}
      data-lighting={lightingMood}
    >
      {/* Dedicated empty canvas mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 bg-slate-900/90 text-white flex flex-col items-center justify-center p-6 text-center z-30">
          <p className="text-base font-semibold">
            Konteks WebGL 3D Terputus Sementara
          </p>
          <p className="text-xs text-slate-300 mt-1">
            Muat ulang halaman atau buka kembali tab untuk memulihkan tampilan
            3D.
          </p>
        </div>
      )}

      {/* Minimal Top-Left Architectural Spec Readout (no backdrop-filter over WebGL) */}
      <div className="absolute top-4 left-4 z-10 bg-stone-950/92 text-white px-4 py-2.5 rounded-lg border border-amber-500/30 pointer-events-none max-w-xs sm:max-w-md shadow-sm">
        <div className="text-[11px] font-mono-tabular text-amber-300">
          Arsitektur Ruko 3D · {selectedCandidate?.city}
        </div>
        <div className="text-sm font-semibold truncate">
          {selectedCandidate?.id} · {selectedCandidate?.name}
        </div>
        <div className="mt-1 flex items-center gap-3 text-[11px] font-mono-tabular text-stone-200">
          <span className="text-blue-300">
            TOPSIS #{selectedComparison?.topsisRank ?? '-'} (
            {(selectedComparison?.topsisScore ?? 0).toFixed(3)})
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-teal-300">
            SAW #{selectedComparison?.sawRank ?? '-'} (
            {(selectedComparison?.sawScore ?? 0).toFixed(3)})
          </span>
        </div>
      </div>

      {/* Collapsible Unified Bottom Control Dock (solid/rgba, ZERO backdrop-filter) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(980px,94%)]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold bg-stone-900/95 text-white rounded-full border border-stone-700 hover:bg-stone-800 transition-colors"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Tampilkan Kontrol 3D</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Sembunyikan Kontrol</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full bg-white/95 border border-stone-300 rounded-xl px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
            {/* Candidate Switcher */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="corridor-3d-candidate"
                className="text-xs font-semibold text-slate-700 whitespace-nowrap"
              >
                Kandidat:
              </label>
              <select
                id="corridor-3d-candidate"
                value={selectedCandidate?.id ?? ''}
                onChange={(e) => onSelectCandidate(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-medium bg-stone-50 border border-stone-300 rounded-lg text-slate-900 focus:outline-none focus:border-amber-600"
              >
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            {/* Lighting Mood & Camera Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setLightingMood((m) => (m === 'day' ? 'dusk' : 'day'))
                }
                aria-label="Ubah pencahayaan siang atau senja"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  lightingMood === 'dusk'
                    ? 'bg-stone-900 text-amber-300 border-stone-800'
                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
              >
                {lightingMood === 'dusk' ? (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span>Senja Mewah</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5" />
                    <span>Siang Cerah</span>
                  </>
                )}
              </button>

              <span aria-hidden="true" className="text-stone-300 mx-0.5">
                |
              </span>

              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectCameraPreset(preset)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    activePreset === preset.id
                      ? 'bg-amber-600 text-white font-semibold'
                      : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleSelectCameraPreset(CAMERA_PRESETS[0])}
                aria-label="Reset Kamera 3D"
                className="p-1.5 text-slate-600 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
