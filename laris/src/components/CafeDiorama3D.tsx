import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import * as THREE from 'three';
import {
  ArrowRight,
  Coffee,
  Layers,
  Package,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  X,
} from 'lucide-react';
import { MagneticButton, MaskReveal, ScrollReveal, SpotlightCard } from './MotionPrimitives';

type StationId = 'pos' | 'inventory' | 'studio' | 'analytics';

interface StationMeta {
  id: StationId;
  code: string;
  label: string;
  shortLabel: string;
  accent: string;
  description: string;
  ctaLabel: string;
  ctaHref?: string;
  icon: React.ComponentType<{ className?: string }>;
  cameraTarget: [number, number, number];
  yaw: number;
  pitch: number;
  distance: number;
}

const STATIONS: StationMeta[] = [
  {
    id: 'pos',
    code: '01',
    label: 'Kasir POS Kilat',
    shortLabel: 'Kasir POS Kilat',
    accent: '#34D399',
    description:
      'Catat pesanan lewat suara/chat santai atau ketuk cepat, lengkap dengan validasi stok resep gabungan real-time, QRIS, struk thermal, dan mode offline-first.',
    ctaLabel: 'Coba di Sandbox',
    ctaHref: '#sandbox',
    icon: ShoppingBag,
    cameraTarget: [1.05, 0.95, 1.25],
    yaw: 0.44,
    pitch: 0.48,
    distance: 7.4,
  },
  {
    id: 'inventory',
    code: '02',
    label: 'Stok & SAK EMKM',
    shortLabel: 'Stok & SAK EMKM',
    accent: '#F59E0B',
    description:
      'Pantau sisa bahan baku, estimasi hari habis, dan scan foto nota AI OCR dengan cek ulang manusia — faktur tunai/kredit otomatis membentuk jurnal double-entry seimbang.',
    ctaLabel: 'Lihat Modul',
    ctaHref: '#modul',
    icon: Package,
    cameraTarget: [-1.55, 0.95, -0.2],
    yaw: -0.42,
    pitch: 0.52,
    distance: 8.2,
  },
  {
    id: 'studio',
    code: '03',
    label: 'Studio Grafis SVG',
    shortLabel: 'Studio Grafis SVG',
    accent: '#A78BFA',
    description:
      'Ubah kampanye promosi dan kartu menu menjadi poster vektor berlapis: atur urutan layer, sembunyikan elemen, edit teks langsung, ubah warna, lalu ekspor .svg.',
    ctaLabel: 'Lihat Modul',
    ctaHref: '#modul',
    icon: Layers,
    cameraTarget: [-1.7, 1.65, -2.15],
    yaw: -0.18,
    pitch: 0.36,
    distance: 7.3,
  },
  {
    id: 'analytics',
    code: '04',
    label: 'Analitik & Laba',
    shortLabel: 'Analitik & Laba',
    accent: '#38BDF8',
    description:
      'Ukur omzet, HPP, laba kotor, dan performa menu Top Gainer / Top Loser dibanding periode sebelumnya dengan grafik dual-axis tajam siap ekspor CSV.',
    ctaLabel: 'Mulai Sekarang',
    icon: TrendingUp,
    cameraTarget: [1.85, 1.35, -1.65],
    yaw: 0.58,
    pitch: 0.44,
    distance: 7.4,
  },
];

const DEFAULT_CAMERA = {
  target: new THREE.Vector3(0, 0.98, 0),
  yaw: 0.72,
  pitch: 0.56,
  distance: 10.6,
};

function setStationHighlight(group: THREE.Group, intensity: number) {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh && child.userData.highlightable) {
      const mat = child.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        const base = (child.userData.baseEmissiveIntensity as number) ?? 0;
        mat.emissiveIntensity = base + intensity;
      }
    }
  });
}

function buildBox(
  w: number,
  h: number,
  d: number,
  color: number,
  options?: {
    roughness?: number;
    metalness?: number;
    emissive?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    highlightable?: boolean;
  }
) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: options?.roughness ?? 0.62,
    metalness: options?.metalness ?? 0.08,
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = !options?.transparent;
  mesh.receiveShadow = true;
  if (options?.highlightable) {
    mesh.userData.highlightable = true;
    mesh.userData.baseEmissiveIntensity = options.emissiveIntensity ?? 0;
  }
  return mesh;
}

export default function CafeDiorama3D({ onSignIn }: { onSignIn: () => void }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<StationId | null>(null);
  const [hovered, setHovered] = useState<{
    id: StationId;
    x: number;
    y: number;
  } | null>(null);
  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglError, setWebglError] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const stageY = useTransform(scrollYProgress, [0, 1], [28, -24]);
  const stageScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.975, 1, 0.985]);
  const glowY = useTransform(scrollYProgress, [0, 1], [-36, 36]);

  const selectedRef = useRef<StationId | null>(null);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const goalCamRef = useRef({
    target: DEFAULT_CAMERA.target.clone(),
    yaw: DEFAULT_CAMERA.yaw,
    pitch: DEFAULT_CAMERA.pitch,
    distance: DEFAULT_CAMERA.distance,
  });

  useEffect(() => {
    selectedRef.current = selectedId;
    if (selectedId) {
      const meta = STATIONS.find((s) => s.id === selectedId);
      if (meta) {
        goalCamRef.current = {
          target: new THREE.Vector3(...meta.cameraTarget),
          yaw: meta.yaw,
          pitch: meta.pitch,
          distance: meta.distance,
        };
      }
    }
  }, [selectedId]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  const handleReset = () => {
    setSelectedId(null);
    goalCamRef.current = {
      target: DEFAULT_CAMERA.target.clone(),
      yaw: DEFAULT_CAMERA.yaw,
      pitch: DEFAULT_CAMERA.pitch,
      distance: DEFAULT_CAMERA.distance,
    };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );

    const curCam = {
      target: DEFAULT_CAMERA.target.clone(),
      yaw: DEFAULT_CAMERA.yaw,
      pitch: DEFAULT_CAMERA.pitch,
      distance: DEFAULT_CAMERA.distance,
    };

    const applyCamera = () => {
      const cosP = Math.cos(curCam.pitch);
      camera.position.set(
        curCam.target.x + Math.sin(curCam.yaw) * cosP * curCam.distance,
        curCam.target.y + Math.sin(curCam.pitch) * curCam.distance,
        curCam.target.z + Math.cos(curCam.yaw) * cosP * curCam.distance
      );
      camera.lookAt(curCam.target);
    };
    applyCamera();

    // Lighting — warm cozy cafe interior against deep navy backdrop
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.58);
    rimLight.position.set(-7, 5, -5);
    scene.add(rimLight);

    const warmPendantLight = new THREE.PointLight(0xfbbf24, 1.15, 7.5, 1.6);
    warmPendantLight.position.set(0.6, 2.7, 0.8);
    scene.add(warmPendantLight);

    const root = new THREE.Group();
    scene.add(root);

    // Base beveled plinth
    const plinth = buildBox(6.4, 0.38, 5.4, 0x161b2b, { roughness: 0.78, metalness: 0.18 });
    plinth.position.set(0, -0.19, 0);
    root.add(plinth);

    const plinthTrim = buildBox(6.52, 0.08, 5.52, 0x334155, { roughness: 0.5, metalness: 0.35 });
    plinthTrim.position.set(0, -0.02, 0);
    root.add(plinthTrim);

    // Warm wood floor planks
    const floor = buildBox(6.0, 0.08, 5.0, 0x8b6240, { roughness: 0.75, metalness: 0.04 });
    floor.position.set(0, 0.04, 0);
    root.add(floor);

    for (let i = -2.2; i <= 2.2; i += 0.55) {
      const plankLine = buildBox(5.96, 0.012, 0.025, 0x6b472b, { roughness: 0.9 });
      plankLine.position.set(0, 0.086, i);
      plankLine.castShadow = false;
      root.add(plankLine);
    }

    // Back cutaway walls
    const backWall = buildBox(6.0, 2.85, 0.2, 0xe8dfd1, { roughness: 0.85 });
    backWall.position.set(0, 1.5, -2.4);
    root.add(backWall);

    const sideWall = buildBox(0.2, 2.85, 5.0, 0xdad0c1, { roughness: 0.85 });
    sideWall.position.set(-2.9, 1.5, 0);
    root.add(sideWall);

    // Dark espresso wainscoting strip
    const wainscotBack = buildBox(5.84, 0.65, 0.04, 0x262d3f, { roughness: 0.7 });
    wainscotBack.position.set(0.08, 0.41, -2.28);
    root.add(wainscotBack);

    const wainscotSide = buildBox(0.04, 0.65, 4.82, 0x262d3f, { roughness: 0.7 });
    wainscotSide.position.set(-2.78, 0.41, 0.08);
    root.add(wainscotSide);

    // Warm cafe window in center-back
    const windowFrame = buildBox(1.85, 1.18, 0.08, 0x1e293b, { roughness: 0.5 });
    windowFrame.position.set(0.2, 1.72, -2.28);
    root.add(windowFrame);

    const windowGlass = buildBox(1.68, 1.0, 0.04, 0xfde68a, {
      roughness: 0.2,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
    });
    windowGlass.position.set(0.2, 1.72, -2.25);
    root.add(windowGlass);

    // Pendant lamps
    for (const lx of [-0.2, 1.4]) {
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.72, 8),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      cord.position.set(lx, 2.72, 1.05);
      root.add(cord);

      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.4 })
      );
      shade.position.set(lx, 2.34, 1.05);
      root.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfbbf24,
          emissiveIntensity: 1.5,
        })
      );
      bulb.position.set(lx, 2.23, 1.05);
      root.add(bulb);
    }

    // Ambient Espresso Machine & Barista (central living cafe anchor)
    const barTable = buildBox(1.75, 0.84, 0.72, 0x334155, { roughness: 0.62 });
    barTable.position.set(0.35, 0.5, -0.62);
    root.add(barTable);

    const barTop = buildBox(1.84, 0.09, 0.8, 0xdfd3c3, { roughness: 0.45 });
    barTop.position.set(0.35, 0.96, -0.62);
    root.add(barTop);

    const espressoBody = buildBox(0.72, 0.5, 0.42, 0x1e293b, { roughness: 0.3, metalness: 0.55 });
    espressoBody.position.set(0.45, 1.26, -0.66);
    root.add(espressoBody);

    const espressoAccent = buildBox(0.66, 0.07, 0.44, 0xf97316, {
      emissive: 0xea580c,
      emissiveIntensity: 0.35,
    });
    espressoAccent.position.set(0.45, 1.5, -0.66);
    root.add(espressoAccent);

    const steamPuffs: THREE.Mesh[] = [];
    for (let si = 0; si < 3; si++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.45,
          roughness: 1,
        })
      );
      puff.position.set(0.45 + (si - 1) * 0.08, 1.65 + si * 0.16, -0.6);
      root.add(puff);
      steamPuffs.push(puff);
    }

    for (let ci = 0; ci < 2; ci++) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.055, 0.13, 12),
        new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.35 })
      );
      cup.position.set(-0.2 + ci * 0.2, 1.07, -0.5);
      cup.castShadow = true;
      root.add(cup);
    }

    const barista = new THREE.Group();
    barista.position.set(0.18, 0.08, 0.22);
    const torso = buildBox(0.4, 0.58, 0.24, 0x0f172a, { roughness: 0.7 });
    torso.position.set(0, 0.84, 0);
    barista.add(torso);
    const apron = buildBox(0.34, 0.48, 0.05, 0xc2410c, { roughness: 0.75 });
    apron.position.set(0, 0.76, 0.135);
    barista.add(apron);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 })
    );
    head.position.set(0, 1.34, 0);
    head.castShadow = true;
    barista.add(head);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.195, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    cap.position.set(0, 1.48, 0);
    barista.add(cap);
    const legs = buildBox(0.32, 0.5, 0.2, 0x334155, { roughness: 0.8 });
    legs.position.set(0, 0.29, 0);
    barista.add(legs);
    root.add(barista);

    // Potted corner plant
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.15, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
    );
    pot.position.set(2.48, 0.24, 1.65);
    pot.castShadow = true;
    root.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    const leaf1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), leafMat);
    leaf1.position.set(2.48, 0.58, 1.65);
    leaf1.castShadow = true;
    root.add(leaf1);

    // Interactive Station Groups — aligned 1:1 with Laris's 4 core modules
    const stationGroups: Record<StationId, THREE.Group> = {
      pos: new THREE.Group(),
      inventory: new THREE.Group(),
      studio: new THREE.Group(),
      analytics: new THREE.Group(),
    };

    const tagStation = (group: THREE.Group, id: StationId) => {
      group.userData.stationId = id;
      group.traverse((child) => {
        child.userData.stationId = id;
      });
      root.add(group);
    };

    // --- 01: Kasir POS Kilat (POS counter + voice rings + QRIS + offline LED) ---
    const posG = stationGroups.pos;
    const counterBase = buildBox(2.45, 0.86, 0.85, 0x3f2a1d, {
      roughness: 0.65,
      emissive: 0x10b981,
      emissiveIntensity: 0,
      highlightable: true,
    });
    counterBase.position.set(1.0, 0.51, 1.28);
    posG.add(counterBase);

    const counterTop = buildBox(2.58, 0.1, 0.96, 0xf3ece2, { roughness: 0.4 });
    counterTop.position.set(1.0, 0.99, 1.28);
    posG.add(counterTop);

    for (let sx = 0.0; sx <= 2.0; sx += 0.25) {
      const slat = buildBox(0.08, 0.68, 0.04, 0x7c5032, { roughness: 0.6 });
      slat.position.set(sx, 0.52, 1.72);
      posG.add(slat);
    }

    const posStand = buildBox(0.14, 0.24, 0.14, 0x1e293b, { metalness: 0.5 });
    posStand.position.set(1.18, 1.16, 1.3);
    posG.add(posStand);

    const tablet = buildBox(0.62, 0.42, 0.05, 0x0f172a, { metalness: 0.4 });
    tablet.position.set(1.18, 1.32, 1.28);
    tablet.rotation.x = -0.26;
    posG.add(tablet);

    const screen = buildBox(0.54, 0.34, 0.02, 0x34d399, {
      roughness: 0.2,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      highlightable: true,
    });
    screen.position.set(1.18, 1.32, 1.31);
    screen.rotation.x = -0.26;
    posG.add(screen);

    const qrisStand = buildBox(0.24, 0.3, 0.04, 0xf8fafc, { roughness: 0.4 });
    qrisStand.position.set(1.82, 1.19, 1.4);
    qrisStand.rotation.y = -0.25;
    posG.add(qrisStand);
    const qrisCode = buildBox(0.16, 0.16, 0.02, 0x0f172a, { roughness: 0.8 });
    qrisCode.position.set(1.82, 1.22, 1.425);
    qrisCode.rotation.y = -0.25;
    posG.add(qrisCode);

    // Offline-first status pill LED mounted on side of counter
    const syncLed = buildBox(0.28, 0.07, 0.05, 0x34d399, {
      emissive: 0x34d399,
      emissiveIntensity: 1.5,
      highlightable: true,
    });
    syncLed.position.set(0.35, 1.07, 1.55);
    posG.add(syncLed);

    // Pulsing voice wave rings above POS tablet
    const voiceRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.022, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x34d399,
        emissiveIntensity: 1.2,
        transparent: true,
        opacity: 0.9,
      })
    );
    voiceRing.position.set(1.18, 1.72, 1.28);
    voiceRing.rotation.x = Math.PI / 2;
    posG.add(voiceRing);
    const voiceRing2 = voiceRing.clone();
    voiceRing2.material = (voiceRing.material as THREE.MeshStandardMaterial).clone();
    posG.add(voiceRing2);

    tagStation(posG, 'pos');

    // --- 02: Stok & SAK EMKM (ingredient shelf + milk fridge + OCR invoice desk) ---
    const invG = stationGroups.inventory;

    const shelfFrame = buildBox(1.38, 1.78, 0.54, 0x4b3621, {
      roughness: 0.72,
      emissive: 0xf59e0b,
      emissiveIntensity: 0,
      highlightable: true,
    });
    shelfFrame.position.set(-2.0, 0.97, -0.78);
    invG.add(shelfFrame);

    const jarColors = [0x92400e, 0xd97706, 0xfef3c7, 0x78350f, 0x34d399];
    for (let row = 0; row < 2; row++) {
      const sy = 0.76 + row * 0.58;
      const shelfBoard = buildBox(1.46, 0.06, 0.58, 0x8b6240, { roughness: 0.6 });
      shelfBoard.position.set(-2.0, sy, -0.72);
      invG.add(shelfBoard);
      for (let col = 0; col < 3; col++) {
        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.26, 12),
          new THREE.MeshStandardMaterial({
            color: jarColors[(row * 2 + col) % jarColors.length],
            roughness: 0.4,
          })
        );
        jar.position.set(-2.36 + col * 0.36, sy + 0.16, -0.66);
        jar.castShadow = true;
        invG.add(jar);
      }
    }

    // Milk chiller fridge
    const fridge = buildBox(0.78, 1.56, 0.66, 0xe2e8f0, {
      roughness: 0.35,
      metalness: 0.22,
      emissive: 0xf59e0b,
      emissiveIntensity: 0,
      highlightable: true,
    });
    fridge.position.set(-0.92, 0.86, -1.56);
    invG.add(fridge);

    const fridgeDoor = buildBox(0.66, 1.24, 0.04, 0x93c5fd, {
      roughness: 0.18,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
    });
    fridgeDoor.position.set(-0.92, 0.88, -1.21);
    invG.add(fridgeDoor);

    const fridgeLed = buildBox(0.22, 0.05, 0.04, 0x34d399, {
      emissive: 0x34d399,
      emissiveIntensity: 1.6,
    });
    fridgeLed.position.set(-0.92, 1.56, -1.21);
    invG.add(fridgeLed);

    // Supplier invoice OCR desk in front-left
    const desk = buildBox(1.38, 0.72, 1.0, 0x2f3b52, {
      roughness: 0.65,
      emissive: 0xf59e0b,
      emissiveIntensity: 0,
      highlightable: true,
    });
    desk.position.set(-1.82, 0.44, 1.15);
    invG.add(desk);

    const deskTop = buildBox(1.48, 0.08, 1.1, 0xc9a982, { roughness: 0.55 });
    deskTop.position.set(-1.82, 0.84, 1.15);
    invG.add(deskTop);

    const receipt = buildBox(0.54, 0.02, 0.7, 0xf8fafc, {
      roughness: 0.9,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.12,
      highlightable: true,
    });
    receipt.position.set(-1.82, 0.9, 1.16);
    receipt.rotation.y = 0.08;
    invG.add(receipt);

    for (let li = -0.2; li <= 0.2; li += 0.1) {
      const line = buildBox(0.34, 0.01, 0.028, 0x64748b);
      line.position.set(-1.82, 0.916, 1.16 + li);
      line.rotation.y = 0.08;
      invG.add(line);
    }

    const phone = buildBox(0.3, 0.04, 0.48, 0x0f172a, { metalness: 0.5, roughness: 0.3 });
    phone.position.set(-1.82, 1.44, 1.16);
    phone.rotation.y = 0.08;
    invG.add(phone);

    const scanBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.024, 0.035),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.0,
        transparent: true,
        opacity: 0.92,
      })
    );
    scanBar.position.set(-1.82, 0.95, 1.16);
    scanBar.rotation.y = 0.08;
    invG.add(scanBar);

    tagStation(invG, 'inventory');

    // --- 03: Studio Grafis SVG (layered vector poster frame floating on back-left wall) ---
    const studioG = stationGroups.studio;
    const easelBack = buildBox(1.42, 1.24, 0.09, 0x1e293b, {
      roughness: 0.45,
      metalness: 0.4,
      emissive: 0x8b5cf6,
      emissiveIntensity: 0.15,
      highlightable: true,
    });
    easelBack.position.set(-1.75, 1.98, -2.22);
    studioG.add(easelBack);

    const svgLayerBase = buildBox(1.2, 0.96, 0.03, 0x312e81, {
      emissive: 0x6366f1,
      emissiveIntensity: 0.32,
      highlightable: true,
    });
    svgLayerBase.position.set(-1.75, 1.98, -2.14);
    studioG.add(svgLayerBase);

    // Floating vector layers oscillating in Z-depth
    const svgLayerMid = buildBox(0.86, 0.62, 0.025, 0xa78bfa, {
      emissive: 0x8b5cf6,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.85,
      highlightable: true,
    });
    svgLayerMid.position.set(-1.9, 1.95, -1.96);
    studioG.add(svgLayerMid);

    const svgLayerTop = buildBox(0.56, 0.24, 0.025, 0xf472b6, {
      emissive: 0xec4899,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.9,
      highlightable: true,
    });
    svgLayerTop.position.set(-1.56, 2.18, -1.8);
    studioG.add(svgLayerTop);

    const svgBadge = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.03, 10, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 1.1,
      })
    );
    svgBadge.position.set(-1.38, 1.72, -1.78);
    studioG.add(svgBadge);

    tagStation(studioG, 'studio');

    // --- 04: Analitik & Laba (floating 3D bar chart console on back-right) ---
    const analyticsG = stationGroups.analytics;
    const pedestal = buildBox(1.58, 0.94, 0.92, 0x1e293b, {
      roughness: 0.45,
      metalness: 0.4,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.12,
      highlightable: true,
    });
    pedestal.position.set(1.92, 0.55, -1.48);
    analyticsG.add(pedestal);

    const pedestalTop = buildBox(1.66, 0.07, 1.0, 0x38bdf8, {
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      highlightable: true,
    });
    pedestalTop.position.set(1.92, 1.05, -1.48);
    analyticsG.add(pedestalTop);

    // 4 animated glowing 3D profit/revenue bars
    const barSpecs = [
      { x: 1.42, h: 0.48, color: 0x64748b, emissive: 0x38bdf8 },
      { x: 1.76, h: 0.78, color: 0x38bdf8, emissive: 0x0ea5e9 },
      { x: 2.1, h: 1.02, color: 0x34d399, emissive: 0x10b981 },
      { x: 2.44, h: 1.32, color: 0x6ee7b7, emissive: 0x34d399 },
    ];
    const chartBars: Array<{ mesh: THREE.Mesh; baseH: number }> = [];
    for (const spec of barSpecs) {
      const bar = buildBox(0.22, spec.h, 0.22, spec.color, {
        roughness: 0.25,
        metalness: 0.2,
        emissive: spec.emissive,
        emissiveIntensity: 0.65,
        highlightable: true,
      });
      bar.position.set(spec.x, 1.09 + spec.h / 2, -1.48);
      analyticsG.add(bar);
      chartBars.push({ mesh: bar, baseH: spec.h });
    }

    // Floating KPI ring beacon above chart
    const trendRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.024, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.25,
        transparent: true,
        opacity: 0.85,
      })
    );
    trendRing.position.set(2.44, 2.66, -1.48);
    analyticsG.add(trendRing);

    tagStation(analyticsG, 'analytics');

    // Raycaster & Pointer Drag Interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let dragMoved = false;
    let lastX = 0;
    let lastY = 0;
    let hoveredId: StationId | null = null;

    const getHitStation = (clientX: number, clientY: number): StationId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(root.children, true);
      for (const hit of hits) {
        const sid = hit.object.userData?.stationId as StationId | undefined;
        if (sid) return sid;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
        lastX = e.clientX;
        lastY = e.clientY;
        goalCamRef.current.yaw -= dx * 0.008;
        goalCamRef.current.pitch = Math.max(
          0.26,
          Math.min(1.08, goalCamRef.current.pitch + dy * 0.006)
        );
        setHovered(null);
        return;
      }

      const sid = getHitStation(e.clientX, e.clientY);
      hoveredId = sid;
      renderer.domElement.style.cursor = sid ? 'pointer' : 'grab';
      if (sid) {
        setHovered({
          id: sid,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      } else {
        setHovered(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
      if (!dragMoved) {
        const sid = getHitStation(e.clientX, e.clientY);
        if (sid) setSelectedId(sid);
      }
    };

    const onPointerLeave = () => {
      hoveredId = null;
      setHovered(null);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    let inViewport = true;

    const io = new IntersectionObserver(
      (entries) => {
        inViewport = Boolean(entries[0]?.isIntersecting);
      },
      { rootMargin: '120px' }
    );
    if (sectionRef.current) io.observe(sectionRef.current);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !inViewport) return;
      const elapsed = clock.getElapsedTime();

      if (autoRotateRef.current && !isDragging && !selectedRef.current) {
        goalCamRef.current.yaw += 0.0022;
      }

      const ease = 0.08;
      curCam.yaw += (goalCamRef.current.yaw - curCam.yaw) * ease;
      curCam.pitch += (goalCamRef.current.pitch - curCam.pitch) * ease;
      curCam.distance += (goalCamRef.current.distance - curCam.distance) * ease;
      curCam.target.lerp(goalCamRef.current.target, ease);
      applyCamera();

      // 01 POS voice wave pulse
      const wave1 = (elapsed * 0.85) % 1;
      voiceRing.scale.setScalar(0.7 + wave1 * 1.15);
      (voiceRing.material as THREE.MeshStandardMaterial).opacity = (1 - wave1) * 0.85;
      const wave2 = (elapsed * 0.85 + 0.5) % 1;
      voiceRing2.scale.setScalar(0.7 + wave2 * 1.15);
      (voiceRing2.material as THREE.MeshStandardMaterial).opacity = (1 - wave2) * 0.85;

      // 02 Inventory OCR laser scan bar
      scanBar.position.z = 1.16 + Math.sin(elapsed * 2.8) * 0.28;

      // 03 Studio Grafis SVG layered float
      svgLayerMid.position.z = -1.96 + Math.sin(elapsed * 1.4) * 0.07;
      svgLayerTop.position.z = -1.78 + Math.sin(elapsed * 1.4 + 0.9) * 0.1;
      svgBadge.rotation.y = elapsed * 1.1;

      // 04 Analytics & Laba rising bars pulse
      chartBars.forEach(({ mesh, baseH }, idx) => {
        const scaleY = 0.88 + Math.sin(elapsed * 1.9 + idx * 0.7) * 0.14;
        mesh.scale.y = scaleY;
        mesh.position.y = 1.09 + (baseH * scaleY) / 2;
      });
      trendRing.rotation.y = elapsed * 1.25;
      trendRing.rotation.x = Math.sin(elapsed * 0.8) * 0.3;

      // Ambient cafe espresso steam & barista idle breathing
      steamPuffs.forEach((puff, idx) => {
        const phase = (elapsed * 0.55 + idx * 0.33) % 1;
        puff.position.y = 1.62 + phase * 0.7;
        puff.position.x = 0.45 + Math.sin(elapsed * 1.8 + idx) * 0.07;
        puff.scale.setScalar(0.65 + phase * 0.9);
        (puff.material as THREE.MeshStandardMaterial).opacity = (1 - phase) * 0.42;
      });
      barista.position.y = 0.08 + Math.sin(elapsed * 2.1) * 0.02;

      // Station hover/selected emissive highlight
      (Object.keys(stationGroups) as StationId[]).forEach((id) => {
        const targetGlow = selectedRef.current === id ? 0.55 : hoveredId === id ? 0.35 : 0;
        setStationHighlight(stationGroups[id], targetGlow);
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectedStation = STATIONS.find((s) => s.id === selectedId) || null;
  const hoveredStation = hovered ? STATIONS.find((s) => s.id === hovered.id) : null;

  return (
    <section
      id="diorama"
      ref={sectionRef}
      className="relative overflow-hidden px-5 py-20 sm:px-8 sm:py-24"
      style={{
        background: 'linear-gradient(180deg, #141622 0%, #0E101A 55%, #141622 100%)',
      }}
    >
      <motion.div
        style={{ y: glowY }}
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 h-[360px] w-[720px] -translate-x-1/2 rounded-full bg-[#38BDF8]/10 blur-[120px] will-change-transform"
      />
      <div className="relative z-10 mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <MaskReveal duration={0.7}>
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#9AA6C0]">
                <Coffee className="h-3.5 w-3.5" />
                Tur Kedai 3D Interaktif
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                4 Modul Utama Laris dalam Satu Kedai 3D
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#A9B5CC]">
                Seret untuk memutar kedai 3D, atau klik objek dan tombol di bawah untuk meninjau 4 modul utama: Kasir POS Kilat, Stok &amp; SAK EMKM, Studio Grafis SVG, serta Analitik &amp; Laba.
              </p>
            </div>
          </MaskReveal>

          <ScrollReveal delay={0.08} className="flex flex-wrap items-center gap-2">
            {STATIONS.map((station) => {
              const Icon = station.icon;
              const active = selectedId === station.id;
              return (
                <MagneticButton
                  key={station.id}
                  magneticStrength={6}
                  onClick={() => setSelectedId(active ? null : station.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-white/50 bg-white/15 text-white shadow-[0_6px_18px_rgba(255,255,255,0.1)]'
                      : 'border-white/14 bg-white/[0.04] text-[#CBD5E7] hover:bg-white/[0.1] hover:text-white'
                  }`}
                >
                  <span className="font-mono-num text-[10px] opacity-70">{station.code}</span>
                  <Icon className="h-3.5 w-3.5" />
                  {station.shortLabel}
                </MagneticButton>
              );
            })}
          </ScrollReveal>
        </div>

        <motion.div
          style={{ y: stageY, scale: stageScale }}
          className="will-change-transform"
        >
          <ScrollReveal delay={0.12}>
            <SpotlightCard className="relative overflow-hidden rounded-[28px] border border-white/15 bg-[radial-gradient(circle_at_50%_35%,rgba(56,189,248,0.12)_0%,rgba(20,22,34,0.88)_58%,rgba(9,11,18,0.96)_100%)] shadow-[0_32px_80px_rgba(0,0,0,0.55)]">
              {webglError ? (
                <div className="flex h-[380px] sm:h-[460px] flex-col items-center justify-center px-6 text-center">
                  <Coffee className="h-10 w-10 text-[#9AA6C0]" />
                  <p className="mt-3 text-sm font-bold text-white">
                    Browser ini belum mendukung tampilan 3D WebGL
                  </p>
                  <p className="mt-1 max-w-md text-xs text-[#9AA6C0]">
                    Pilih salah satu tombol modul di atas untuk melihat ringkasan setiap fitur Laris.
                  </p>
                </div>
              ) : (
                <div ref={mountRef} className="h-[380px] sm:h-[480px] w-full" />
              )}

              {/* Top overlay hint & camera controls */}
              <div className="pointer-events-none absolute top-4 inset-x-4 flex items-center justify-between gap-2">
                <span className="rounded-full border border-white/15 bg-[#0E101A]/75 px-3 py-1.5 text-[11px] font-medium text-[#CBD5E7] backdrop-blur-md">
                  Seret putar · Klik objek modul
                </span>
                <div className="pointer-events-auto flex items-center gap-1.5">
                  <MagneticButton
                    magneticStrength={5}
                    onClick={() => setAutoRotate((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0E101A]/80 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {autoRotate ? 'Hemat' : 'Putar'}
                  </MagneticButton>
                  <MagneticButton
                    magneticStrength={5}
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0E101A]/80 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </MagneticButton>
                </div>
              </div>

              {/* Floating 3D hover tooltip */}
              {hovered && hoveredStation && !selectedStation && (
                <div
                  className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-full border border-white/25 bg-[#0E101A]/90 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-md whitespace-nowrap"
                  style={{
                    left: Math.min(Math.max(hovered.x, 80), 820),
                    top: Math.max(hovered.y - 14, 52),
                  }}
                >
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                    style={{ backgroundColor: hoveredStation.accent }}
                  />
                  {hoveredStation.code} · {hoveredStation.label}
                </div>
              )}

              {/* Selected station detail card */}
              {selectedStation && (
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm rounded-2xl border border-white/20 bg-[#0E101A]/88 p-4 shadow-2xl backdrop-blur-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#0E101A]"
                        style={{ backgroundColor: selectedStation.accent }}
                      >
                        <selectedStation.icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#9AA6C0]">
                          Modul {selectedStation.code}
                        </p>
                        <h3 className="text-sm font-bold text-white">{selectedStation.label}</h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      aria-label="Tutup info modul"
                      className="rounded-lg p-1 text-[#9AA6C0] hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#CBD5E7]">
                    {selectedStation.description}
                  </p>
                  <div className="mt-3">
                    {selectedStation.ctaHref ? (
                      <a
                        href={selectedStation.ctaHref}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#0E101A] hover:bg-[#E2E8F0] transition-colors"
                      >
                        {selectedStation.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <MagneticButton
                        magneticStrength={6}
                        onClick={onSignIn}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#0E101A] hover:bg-[#E2E8F0] transition-colors cursor-pointer"
                      >
                        {selectedStation.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </MagneticButton>
                    )}
                  </div>
                </div>
              )}
            </SpotlightCard>
          </ScrollReveal>
        </motion.div>
      </div>
    </section>
  );
}
