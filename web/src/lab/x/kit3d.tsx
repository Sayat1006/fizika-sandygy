/* Жаңа тәжірибе көріністеріне ортақ бөлшектер. Бірлік — метр, үстел беті y = 0. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import type { Params, Simulation } from '../engines/simulation/types';
import { useLab } from '../lib/store';
import type { StageView } from '../three/LabStage';

export type P3 = [number, number, number];
export interface XScene { view: StageView; C: (p: { sim: Simulation }) => ReactNode }
export const P = (): Params => useLab.getState().params;
export const set = (k: string, v: number) => useLab.getState().setParam(k, v);
export const snap = (k: string, v: number, min: number, max: number, step: number) => set(k, Number((Math.round(Math.min(max, Math.max(min, v)) / step) * step).toFixed(6)));

export function Box({ at, s, c = '#d9d4c8', rough = 0.55, metal = 0, rot, map }: { at: P3; s: P3; c?: string; rough?: number; metal?: number; rot?: P3; map?: THREE.Texture }) {
  return <mesh position={at} rotation={rot} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={rough} metalness={metal} map={map} /></mesh>;
}
export function Cyl({ at, r, h, r2, c = '#b9bec8', rough = 0.3, metal = 0.85, rot, open }: { at: P3; r: number; h: number; r2?: number; c?: string; rough?: number; metal?: number; rot?: P3; open?: boolean }) {
  return <mesh position={at} rotation={rot} castShadow receiveShadow><cylinderGeometry args={[r2 ?? r, r, h, 40, 1, open]} /><meshStandardMaterial color={c} roughness={rough} metalness={metal} side={open ? THREE.DoubleSide : THREE.FrontSide} /></mesh>;
}
export function Ball({ at, r, c = '#c5cad2', rough = 0.2, metal = 0.9 }: { at: P3; r: number; c?: string; rough?: number; metal?: number }) {
  return <mesh position={at} castShadow><sphereGeometry args={[r, 32, 24]} /><meshStandardMaterial color={c} roughness={rough} metalness={metal} /></mesh>;
}
/** Әр кадрда орны жаңаратын топ */
export function Mov({ get, children }: { get: (g: THREE.Group, dt: number) => void; children: ReactNode }) {
  const r = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (r.current) get(r.current, Math.min(dt, 0.05)); });
  return <group ref={r}>{children}</group>;
}

/** Шыны ыдыс, ішінде деңгейі өзгеретін сұйық. `marks`: белгілер саны, `ml`: бір белгінің мәні */
export function Glass({ at, r, h, level, color = '#7cc0ee', op = 0.55, marks = 0, unit = 10, rim = true }: { at: P3; r: number; h: number; level: () => number; color?: string; op?: number; marks?: number; unit?: number; rim?: boolean }) {
  const liq = useRef<THREE.Mesh>(null);
  useFrame(() => { const m = liq.current; if (!m) return; const L = Math.max(1e-4, level()); m.visible = L > 0.0006; m.scale.y = L; m.position.y = 0.003 + L / 2; });
  const tex = useMemo(() => {
    if (!marks) return null;
    const c = document.createElement('canvas'); c.width = 128; c.height = 1024;
    const q = c.getContext('2d')!; q.fillStyle = q.strokeStyle = '#ffffff'; q.font = '700 44px Inter, sans-serif'; q.textBaseline = 'middle';
    for (let i = 1; i <= marks; i++) { const y = 1024 - (i / marks) * 1000, big = i % 5 === 0; q.lineWidth = big ? 6 : 3; q.beginPath(); q.moveTo(0, y); q.lineTo(big ? 44 : 26, y); q.stroke(); if (big) q.fillText(String(i * unit), 52, y); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [marks, unit]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return (
    <group position={at}>
      <mesh position={[0, 0.0015, 0]} castShadow><cylinderGeometry args={[r + 0.002, r + 0.002, 0.003, 48]} /><meshStandardMaterial color="#cfe6ee" transparent opacity={0.6} roughness={0.1} /></mesh>
      <mesh ref={liq} renderOrder={1}><cylinderGeometry args={[r - 0.0006, r - 0.0006, 1, 48]} /><meshStandardMaterial color={color} transparent opacity={op} roughness={0.08} depthWrite={false} /></mesh>
      <mesh position={[0, h / 2, 0]} renderOrder={2}><cylinderGeometry args={[r + 0.001, r + 0.001, h, 48, 1, true]} /><meshPhysicalMaterial color="#eaf6fa" transparent opacity={0.2} roughness={0.04} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {rim && <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={3}><torusGeometry args={[r + 0.001, 0.0012, 8, 48]} /><meshStandardMaterial color="#f4fbfd" transparent opacity={0.75} roughness={0.1} /></mesh>}
      {tex && <mesh position={[0, 0.003 + (h * 0.95) / 2, r + 0.0025]} renderOrder={4}><planeGeometry args={[h * 0.12, h * 0.95]} /><meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} /></mesh>}
    </group>
  );
}

/** Сандық көрсеткіші бар экран */
export function Screen({ at, w, h, text, rot, color = '#7dffb0', bg = '#0d1512' }: { at: P3; w: number; h: number; text: () => string; rot?: P3; color?: string; bg?: string }) {
  const [cv, tex] = useMemo(() => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * h) / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return [c, t]; }, [w, h]);
  const last = useRef('\0');
  useFrame(() => {
    const s = text(); if (s === last.current) return; last.current = s;
    const q = cv.getContext('2d')!; q.fillStyle = bg; q.fillRect(0, 0, cv.width, cv.height);
    q.fillStyle = color; q.textAlign = 'center'; q.textBaseline = 'middle';
    let z = cv.height * 0.66; q.font = `700 ${z}px Inter, sans-serif`; const m = q.measureText(s).width; if (m > 470) { z *= 470 / m; q.font = `700 ${z}px Inter, sans-serif`; }
    q.fillText(s, 256, cv.height * 0.54); tex.needsUpdate = true;
  });
  useEffect(() => () => tex.dispose(), [tex]);
  return <mesh position={at} rotation={rot}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}

/** Жатқан сызғыш: x бойымен оңға қарай, нөлі `at` нүктесінде, см */
export function FlatRuler({ at, len, w = 0.026, tilt = -1.15, minor = 0.1, major = 1 }: { at: P3; len: number; w?: number; tilt?: number; minor?: number; major?: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'), px = 2048 / len; c.width = 2048; c.height = Math.round(w * px);
    const q = c.getContext('2d')!, H = c.height; q.fillStyle = '#f2e2ab'; q.fillRect(0, 0, 2048, H); q.strokeStyle = q.fillStyle = '#1b1d23';
    q.font = `600 ${Math.round(H * 0.27)}px Inter, sans-serif`; q.textAlign = 'center';
    const n = Math.round((len * 100) / minor);
    for (let i = 0; i <= n; i++) { const x = (i / n) * 2048, v = i * minor, big = Math.abs(v / major - Math.round(v / major)) < 1e-6, mid = major > 1 ? Math.abs(v - Math.round(v)) < 1e-6 : Math.abs((2 * v) / major - Math.round((2 * v) / major)) < 1e-6; q.lineWidth = big ? 3 : 1.6; q.beginPath(); q.moveTo(x, 0); q.lineTo(x, H * (big ? 0.42 : mid ? 0.32 : 0.22)); q.stroke(); if (big && i && i < n) q.fillText(String(Math.round(v)), x, H * 0.8); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [len, w, minor, major]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group position={at} rotation={[tilt, 0, 0]}>
      <mesh position={[len / 2, -w / 2, -0.0012]} castShadow><boxGeometry args={[len + 0.006, w, 0.002]} /><meshStandardMaterial color="#d9c489" roughness={0.5} /></mesh>
      <mesh position={[len / 2, -w / 2, 0]}><planeGeometry args={[len, w]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
}

/** Термометр: колбасы `at` нүктесінде, 0–100 °C */
export function Thermo({ at, T, h = 0.2 }: { at: P3; T: () => number; h?: number }) {
  const m = useRef<THREE.Mesh>(null);
  useFrame(() => { if (m.current) { const L = 0.02 + (h - 0.03) * (T() / 100); m.current.scale.y = L; m.current.position.y = L / 2; } });
  return (
    <group position={at}>
      <mesh position={[0, 0, 0]}><sphereGeometry args={[0.006, 20, 16]} /><meshStandardMaterial color="#d8342c" roughness={0.3} /></mesh>
      <mesh ref={m}><cylinderGeometry args={[0.0021, 0.0021, 1, 12]} /><meshBasicMaterial color="#e23a31" /></mesh>
      <mesh position={[0, h / 2 + 0.004, 0]}><cylinderGeometry args={[0.0055, 0.0055, h, 20]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.3} roughness={0.05} depthWrite={false} /></mesh>
      {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0.0045, 0.02 + (h - 0.03) * (i / 10), 0.004]}><boxGeometry args={[0.005, 0.0008, 0.0004]} /><meshBasicMaterial color="#1b1d23" /></mesh>)}
    </group>
  );
}
