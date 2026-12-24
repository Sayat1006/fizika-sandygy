import { OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface StageView {
  camera: [number, number, number];
  target: [number, number, number];
  /** үстелдің x бойынша шектері */
  table?: [number, number];
  /** қондырғысы енді: тар экранда камера көбірек алыстайды */
  wide?: boolean;
}

/** Желіден ештеңе жүктемей, процедуралық студия жарығын (шағылысулар үшін) жасайды. */
export function StudioEnvironment({ intensity = 0.55 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      tex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

/** Тек әзірлеу режимінде: автоматты сынақтар 3D нүктенің экрандағы орнын біле алуы үшін. */
function DevProbe() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__project = (x: number, y: number, z: number) => {
      const v = new THREE.Vector3(x, y, z).project(camera);
      const r = gl.domElement.getBoundingClientRect();
      return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
    };
  }, [camera, gl]);
  return null;
}

/** Тар экранда камераны алыстатады; астыңғы көрсетулер қондырғыны жаппауы үшін көріністі сәл жоғары жылжытады. */
function FitCamera({ view }: { view: StageView }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  const narrow = width / height < 1.35;
  useEffect(() => {
    const k = 1.02 * Math.min(2, Math.max(1, view.wide ? 1.55 / (width / height) : (1.4 / (width / height)) ** 0.8));
    const [tx, ty, tz] = view.target;
    const [cx, cy, cz] = view.camera;
    camera.position.set(tx + (cx - tx) * k, ty + (cy - ty) * k, tz + (cz - tz) * k);
    camera.lookAt(tx, ty, tz);
    // тек экран пішіні айтарлықтай өзгергенде қайта орналастырамыз
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow, camera, view]);
  useEffect(() => { camera.setViewOffset(width, height, 0, height * 0.055, width, height); }, [camera, width, height]);
  return null;
}

const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };

/** Ағаш үстел беті: тақтайлар мен талшықтар (желіден сурет жүктелмейді). */
function woodTexture() {
  const [c, g] = canvas(1024, 512), r = rnd(7);
  for (let b = 0; b < 4; b++) {
    const y0 = b * 128, l = 41 + r() * 7;
    g.fillStyle = `hsl(${25 + r() * 4} 38% ${l}%)`;
    g.fillRect(0, y0, 1024, 128);
    for (let k = 0; k < 70; k++) {
      const y = y0 + r() * 128, a = 1 + r() * 5, f = 0.002 + r() * 0.006, ph = r() * 6;
      g.strokeStyle = `hsla(${20 + r() * 8} 45% ${r() < 0.7 ? 22 : 62}% / ${0.05 + r() * 0.13})`;
      g.lineWidth = 0.6 + r() * 2;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, Math.min(y0 + 127, Math.max(y0 + 1, y + a * Math.sin(x * f * 6.28 + ph))));
      g.stroke();
    }
    g.fillStyle = 'rgba(30,14,4,.55)';
    g.fillRect(0, y0, 1024, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** Қабырға: ортасы жарық, шеттері қараңғы. */
function wallTexture() {
  const [c, g] = canvas(512, 512), r = rnd(3);
  const k = g.createRadialGradient(250, 215, 20, 256, 256, 330);
  k.addColorStop(0, '#6f9596'); k.addColorStop(0.35, '#4a7074'); k.addColorStop(1, '#1b3238');
  g.fillStyle = k; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.035})`; g.fillRect(r() * 512, r() * 512, 1.6, 1.6); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Ортақ зертхана сахнасы: ағаш үстел, жылы шам, қабырға, бейімделгіш сапа. */
export default function LabStage({ view, children }: { view: StageView; children: ReactNode }) {
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio, 1.75));
  const wood = useMemo(woodTexture, []), wall = useMemo(wallTexture, []);
  useEffect(() => () => { wood.dispose(); wall.dispose(); }, [wood, wall]);
  const [x0, x1] = view.table ?? [-1.6, 1.6];
  return (
    <Canvas
      shadows
      dpr={dpr}
      camera={{ position: view.camera, fov: 34, near: 0.03, far: 30 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-label="3D зертхана көрінісі"
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(window.devicePixelRatio, 1.75))} />
      {import.meta.env.DEV && <DevProbe />}
      <FitCamera view={view} />
      <StudioEnvironment intensity={0.42} />
      <color attach="background" args={['#1b3238']} />
      <hemisphereLight args={['#dcebee', '#4a3524', 0.55]} />
      <directionalLight
        position={[-0.9, 1.7, 1.3]}
        color="#ffe6c4"
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-1.3}
        shadow-camera-right={1.3}
        shadow-camera-top={1.3}
        shadow-camera-bottom={-1.3}
        shadow-camera-near={0.1}
        shadow-camera-far={6}
        shadow-bias={-0.0004}
        shadow-normalBias={0.004}
        shadow-radius={5}
      />
      <directionalLight position={[1.4, 0.7, 0.5]} color="#bfe0ea" intensity={0.5} />
      <mesh position={[(x0 + x1) / 2, -0.02, 0.1]} receiveShadow>
        <boxGeometry args={[x1 - x0, 0.04, 1.3]} />
        <meshStandardMaterial map={wood} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.25, -0.95]}>
        <planeGeometry args={[7, 4.6]} />
        <meshBasicMaterial map={wall} toneMapped={false} />
      </mesh>
      {children}
      <OrbitControls
        makeDefault
        target={view.target}
        enableDamping
        dampingFactor={0.12}
        enablePan={false}
        minDistance={0.35}
        maxDistance={2.6}
        minAzimuthAngle={-1.1}
        maxAzimuthAngle={1.1}
        maxPolarAngle={Math.PI / 2 - 0.02}
      />
    </Canvas>
  );
}
