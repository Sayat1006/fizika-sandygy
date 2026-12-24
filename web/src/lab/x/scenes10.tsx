import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import type { Simulation } from '../engines/simulation/types';
import { useLab } from '../lib/store';
import { Arrow, Link, Tag, useDrag } from '../three/parts';
import { Battery, Meter, Node, Resistor, Rheostat, Switch, WIRE_COLORS, Wire, batT, meterT, resT, rhT, swT } from '../three/scenes/CircuitScene';
import { FALL, FLUIDS, GASES, ISO, LASERS, N1S, NUC, OHMS, PARTS, RADII, TB, TV, cellOf, partOf, type DecaySim, type EmfSim, type ForceSim, type GratingSim, type IonSim, type MixedSim, type PolarSim, type SoundSim, type StokesSim, type VacSim } from './defs10';
import { f } from './kit';
import { Ball, Box, Cyl, FlatRuler, Glass, Mov, P, Screen, set, snap, type P3, type XScene } from './kit3d';

type A<T> = { sim: T };
const Board = ({ w = 0.92, d = 0.52 }) => <Box at={[0, 0.002, 0]} s={[w, 0.004, d]} c="#d9cfb8" rough={0.8} />;
const Wires = ({ list }: { list: [P3, P3][] }) => <>{list.map(([a, b], i) => <Wire key={i + a.join() + b.join()} a={a} b={b} color={WIRE_COLORS[i % WIRE_COLORS.length]} />)}</>;
/** Сурет салынған жазықтық */
function useCanvas(w: number, h: number, draw: (q: CanvasRenderingContext2D) => void, deps: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const t = useMemo(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; }, deps);
  useEffect(() => () => t.dispose(), [t]);
  return t;
}

// ── Күштерді қосу: тік тақтада сақина және үш динамометр
function ForceScene({ sim }: A<ForceSim>) {
  const vec = useLab((s) => s.vectors), K = 0.027, C: P3 = [0, 0.2, 0.012];
  /** F₁ пен F₂ тік оське қарағандағы бұрыштары: тең әрекетті күш дәл жоғары бағытталады */
  const dirs = () => { const p = P(), a = (p.a * Math.PI) / 180, F = sim.sum(p) || 1, b = Math.asin(Math.min(1, (p.F2 * Math.sin(a)) / F)), th = p.F1 + p.F2 * Math.cos(a) < 0 ? Math.PI - b : b; return [th, th - a, Math.PI]; };
  const force = (i: number) => (i === 0 ? P().F1 : i === 1 ? P().F2 : sim.sum(P()));
  const dir = (i: number): [number, number] => { const t = dirs()[i]; return [-Math.sin(t), Math.cos(t)]; };
  const tex = useCanvas(512, 512, (q) => { q.fillStyle = '#fbfaf5'; q.beginPath(); q.arc(256, 256, 250, 0, 7); q.fill(); q.strokeStyle = q.fillStyle = '#1b1d23'; q.font = '600 26px Inter, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; for (let d = 0; d < 360; d += 10) { const a = (d * Math.PI) / 180, b = d % 30 === 0; q.lineWidth = b ? 4 : 2; q.beginPath(); q.moveTo(256 + Math.sin(a) * 248, 256 - Math.cos(a) * 248); q.lineTo(256 + Math.sin(a) * (b ? 218 : 232), 256 - Math.cos(a) * (b ? 218 : 232)); q.stroke(); if (b) q.fillText(String(d > 180 ? 360 - d : d), 256 + Math.sin(a) * 192, 256 - Math.cos(a) * 192); } }, []);
  return (
    <group>
      <Box at={[0, 0.2, -0.006]} s={[0.46, 0.38, 0.012]} c="#2f4a45" rough={0.9} /><Box at={[0, 0.005, -0.01]} s={[0.5, 0.012, 0.09]} c="#8a5a34" />
      <mesh position={[0, 0.2, 0.001]}><circleGeometry args={[0.075, 64]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={C}><torusGeometry args={[0.008, 0.0016, 12, 32]} /><meshStandardMaterial color="#c5cad2" metalness={0.9} roughness={0.2} /></mesh>
      {[0, 1, 2].map((i) => <Mov key={i} get={(q) => { const [x, y] = dir(i); q.position.set(C[0], C[1], C[2]); q.rotation.z = Math.atan2(-x, y); }}>
        <Mov get={(q) => { q.position.y = 0.075 + force(i) * 0.0045; }}>
          <Cyl at={[0, 0.045, 0]} r={0.0105} h={0.07} c={['#3d59d9', '#20A477', '#e8703a'][i]} rough={0.35} metal={0.1} /><Screen at={[0, 0.045, 0.0112]} rot={[0, 0, Math.PI / 2]} w={0.052} h={0.015} text={() => `${f(force(i), 1)} N`} color="#1b1d23" bg="#fbfaf5" />
          <Cyl at={[0, 0.088, 0]} r={0.003} h={0.018} />
        </Mov>
        <Mov get={(q) => { const L = 0.077 + force(i) * 0.0045; q.scale.y = L; q.position.y = 0.008 + L / 2; }}><Cyl at={[0, 0, 0]} r={0.0011} h={1} /></Mov>
      </Mov>)}
      {vec && [0, 1].map((i) => <Arrow key={i} color={['#7f95ff', '#4fd6a4'][i]} get={() => { const [x, y] = dir(i), F = force(i); return { o: [C[0], C[1], 0.03], v: [x * F * K, y * F * K, 0], text: i ? 'F₂' : 'F₁' }; }} />)}
      {vec && <Arrow color="#ffb347" get={() => ({ o: [C[0], C[1], 0.032], v: [0, sim.sum(P()) * K, 0], text: 'F' })} />}
    </group>
  );
}

// ── Тұтқыр сұйық
function StokesScene({ sim }: A<StokesSim>) {
  const r = useLab((s) => s.params.r), q = useLab((s) => s.params.q), top = 0.262;
  return (
    <group>
      <Glass at={[0, 0, 0]} r={0.028} h={0.29} level={() => top} color={FLUIDS[q].c} op={0.5} />
      {[0.03, 0.03 + FALL].map((d, i) => <group key={i}><mesh position={[0, top - d, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.0296, 0.0011, 8, 48]} /><meshBasicMaterial color="#e5322b" /></mesh></group>)}
      <Link get={() => [[0.045, top - 0.03, 0], [0.045, top - 0.03 - FALL, 0]]} color="#e5322b" /><Tag position={[0.068, top - 0.13, 0]} text={() => '20 см'} />
      <Mov get={(g) => { g.position.set(sim.phase === 'ready' ? 0.004 : 0, sim.phase === 'ready' ? 0.315 : Math.max(top - sim.y, RADII[r] + 0.004), 0); }}><Ball at={[0, 0, 0]} r={RADII[r] * 1.5} c="#8f98a3" /></Mov>
      <Cyl at={[-0.13, 0.02, 0.02]} r={0.034} h={0.012} rot={[Math.PI / 2 - 0.35, 0, 0]} c="#c5cad2" /><Screen at={[-0.13, 0.0225, 0.0275]} rot={[-0.35, 0, 0]} w={0.05} h={0.024} text={() => f(sim.phase === 'done' ? sim.T : sim.t0 ? sim.t - sim.t0 : 0, 2)} />
      <Box at={[-0.13, 0.004, 0.02]} s={[0.05, 0.008, 0.04]} c="#2b2f3a" />
      {RADII.map((x, i) => <Ball key={i} at={[0.1 + i * 0.018, x * 1.5, 0.05]} r={x * 1.5} c="#8f98a3" />)}
    </group>
  );
}

// ── Тізбектер
function MixedScene({ sim }: A<MixedSim>) {
  const [a, b, c, U] = [useLab((s) => s.params.a), useLab((s) => s.params.b), useLab((s) => s.params.c), useLab((s) => s.params.U0)];
  const BT: P3 = [-0.36, 0, 0.12], SW: P3 = [-0.2, 0, 0.19], R1: P3 = [-0.06, 0, 0.02], R2: P3 = [0.16, 0, -0.04], R3: P3 = [0.16, 0, 0.08], N1: P3 = [0.05, 0.006, 0.02], N2: P3 = [0.28, 0.006, 0.02], AM: P3 = [-0.18, 0, -0.17], VM: P3 = [0.1, 0, -0.17];
  const w = useMemo(() => { const [bp, bm] = batT(BT), [s1, s2] = swT(SW), [x1, x2] = resT(R1), [y1, y2] = resT(R2), [z1, z2] = resT(R3), [a1, a2] = meterT(AM), [v1, v2] = meterT(VM); return [[bp, s1], [s2, a1], [a2, x1], [x2, N1], [N1, y1], [y2, N2], [N1, z1], [z2, N2], [N2, bm], [v1, x1], [v2, N2]] as [P3, P3][]; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <group><Board /><Battery at={BT} U={U} /><Switch at={SW} /><Resistor at={R1} R={OHMS[a]} name="R₁" /><Resistor at={R2} R={OHMS[b]} name="R₂" /><Resistor at={R3} R={OHMS[c]} name="R₃" /><Node p={N1} /><Node p={N2} /><Meter at={AM} kind="A" name="A" value={() => sim.I(P())} /><Meter at={VM} kind="V" name="V" value={() => sim.U(P())} /><Wires list={w} /></group>;
}
function EmfScene({ sim }: A<EmfSim>) {
  const c = useLab((s) => s.params.cell), e = useLab((s) => s.params.e);
  const BT: P3 = [-0.26, 0, 0.1], SW: P3 = [-0.05, 0, 0.17], RH: P3 = [0.24, 0, 0.1], AM: P3 = [0.16, 0, -0.15], VM: P3 = [-0.16, 0, -0.15];
  const w = useMemo(() => { const [bp, bm] = batT(BT), [s1, s2] = swT(SW), [r1, r2] = rhT(RH), [a1, a2] = meterT(AM), [v1, v2] = meterT(VM); return [[bm, s1], [s2, r1], [r2, a2], [a1, bp], [v1, bp], [v2, bm]] as [P3, P3][]; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <group><Board w={0.8} d={0.46} /><Battery at={BT} U={cellOf({ cell: c, e }).e} /><Switch at={SW} /><Rheostat at={RH} /><Meter at={AM} kind="A" name="A" value={() => sim.I(P())} /><Meter at={VM} kind="V" name="V" value={() => sim.U(P())} /><Wires list={w} /></group>;
}
function VacScene({ sim }: A<VacSim>) {
  const el = useLab((s) => s.params.el), glow = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => { if (glow.current) glow.current.emissiveIntensity = Math.abs(sim.I(P()) * P().U) * 1.6; });
  const S0: P3 = [-0.24, 0, 0], E: P3 = [0.04, 0, 0.09], AM: P3 = [0.24, 0, 0], a: P3 = [-0.2, 0.012, 0.055], b: P3 = [-0.28, 0.012, -0.05];
  const list: [P3, P3][] = [[a, [E[0] - 0.042, 0.022, E[2]]], [[E[0] + 0.042, 0.022, E[2]], [AM[0] - 0.035, 0.012, 0.055]], [[AM[0] + 0.035, 0.012, -0.05], b]];
  return (
    <group>
      <Board w={0.72} d={0.34} />
      {([[S0, '#2b2f3a', () => `${f(P().U, 1)} V`, '#ffd27a'], [AM, '#3d59d9', () => `${f(sim.I(P()) * 1000, 0)} mA`, '#7dffb0']] as [P3, string, () => string, string][]).map(([p, c, t, k], i) => <group key={i} position={p}><Box at={[0, 0.045, 0]} s={[0.15, 0.085, 0.08]} c={c} /><Screen at={[0, 0.054, 0.0405]} w={0.12} h={0.045} text={t} color={k} /></group>)}
      <Box at={[E[0], 0.009, E[2]]} s={[0.11, 0.01, 0.05]} c="#e9e4d8" />
      <Cyl at={[E[0], 0.022, E[2]]} r={0.0013} h={0.085} rot={[0, 0, Math.PI / 2]} />
      {el === 0 && <Cyl at={[E[0], 0.022, E[2]]} r={0.009} h={0.04} rot={[0, 0, Math.PI / 2]} c="#d9b873" rough={0.5} metal={0} />}
      {el === 1 && <group position={[E[0], 0.014, E[2]]}><Cyl at={[0, 0.012, 0]} r={0.013} h={0.024} /><mesh position={[0, 0.043, 0]}><sphereGeometry args={[0.022, 28, 20]} /><meshStandardMaterial ref={glow} color="#fff6d8" emissive="#ffcf6b" transparent opacity={0.6} roughness={0.1} /></mesh></group>}
      {el === 2 && <><Cyl at={[E[0], 0.022, E[2]]} r={0.0085} h={0.036} rot={[0, 0, Math.PI / 2]} c="#1b1d23" rough={0.4} metal={0} /><Cyl at={[E[0] + 0.011, 0.022, E[2]]} r={0.0088} h={0.005} rot={[0, 0, Math.PI / 2]} c="#e8ecef" metal={0} /></>}
      <Wires list={list} />
    </group>
  );
}
// ── Электролиз
function IonScene({ sim }: A<IonSim>) {
  const W = 0.16, vec = useLab((s) => s.vectors);
  const on = () => sim.phase === 'running' && !P().sol;
  return (
    <group>
      <mesh position={[0, 0.045, 0]} renderOrder={1}><boxGeometry args={[W, 0.082, 0.09]} /><meshStandardMaterial color="#a9d3e6" transparent opacity={0.38} roughness={0.05} depthWrite={false} /></mesh>
      <mesh position={[0, 0.055, 0]} renderOrder={2}><boxGeometry args={[W + 0.006, 0.11, 0.096]} /><meshStandardMaterial color="#eaf6fa" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <Box at={[-0.055, 0.075, 0]} s={[0.004, 0.11, 0.06]} c="#c5cad2" metal={0.9} rough={0.25} />
      <Box at={[0.055, 0.075, 0]} s={[0.004, 0.11, 0.06]} c="#5c626b" metal={0.6} rough={0.5} />
      <Mov get={(q) => { const m = sim.m(P()); q.visible = m > 1e-5; q.position.set(0.055, 0.052, 0); q.scale.x = 0.005 + m * 3; }}><Box at={[0, 0, 0]} s={[1, 0.066, 0.0615]} c="#f4f6f8" metal={0.75} rough={0.35} /></Mov>
      {vec && Array.from({ length: 16 }, (_, i) => <Mov key={i} get={(q) => { const pos = i % 2 === 0, t = ((performance.now() / (on() ? 3200 - P().I * 900 : 1e9) + i * 0.137) % 1), x = -0.046 + 0.092 * (pos ? t : 1 - t); q.visible = !P().sol; q.position.set(x, 0.014 + ((i * 37) % 64) / 1000, 0.034 - ((i * 23) % 40) / 1000); }}><Ball at={[0, 0, 0]} r={0.0042} c={i % 2 ? '#2f6fd6' : '#d8342c'} rough={0.4} metal={0} /></Mov>)}
      <Tag position={[-0.055, 0.143, 0]} text={() => '+'} /><Tag position={[0.055, 0.143, 0]} text={() => '−'} />
      <group position={[-0.2, 0, 0]}><Box at={[0, 0.035, 0]} s={[0.12, 0.07, 0.07]} c="#2b2f3a" /><Screen at={[0, 0.042, 0.0355]} w={0.09} h={0.034} text={() => `${f(on() ? P().I : 0, 1)} A`} /></group>
      <group position={[0.2, 0, 0]}><Box at={[0, 0.018, 0]} s={[0.12, 0.036, 0.1]} c="#e6e8ea" /><Cyl at={[0, 0.04, 0]} r={0.045} h={0.006} /><Screen at={[0, 0.019, 0.0505]} w={0.075} h={0.024} text={() => `${f(sim.m(P()) * 1000, 2)} g`} /></group>
      <Link get={() => [[-0.055, 0.13, 0], [-0.17, 0.07, 0]]} r={0.0015} color="#d63b3b" /><Link get={() => [[0.055, 0.13, 0], [-0.22, 0.07, -0.02]]} r={0.0015} color="#2f6fd6" />
    </group>
  );
}
// ── Резонанс түтігі
function SoundScene({ sim }: A<SoundSim>) {
  const H = 0.62, bind = useDrag({ onDrag: (p) => snap('L', H + 0.004 - p.y, 0.05, 0.6, 0.002) });
  return (
    <group>
      <Glass at={[0, 0, 0]} r={0.018} h={H} level={() => H - P().L} color="#4fa3dc" op={0.75} />
      <Mov get={(q) => { q.position.y = 0.003 + H - P().L; }}><group {...bind}><Box at={[0.034, 0, 0.004]} s={[0.026, 0.005, 0.01]} c="#e5322b" /><mesh visible={false}><boxGeometry args={[0.12, 0.07, 0.06]} /></mesh></group></Mov>
      <group position={[0.05, 0.003 + H, 0]} rotation={[0, 0, -Math.PI / 2]}><FlatRuler at={[0, 0, 0]} len={0.62} w={0.032} tilt={0} major={10} minor={1} /></group>
      <Mov get={(q) => { q.position.set(0, H + 0.035, 0); q.position.x = 0.0006 * Math.sin(performance.now() / 9); }}>
        {[-0.008, 0.008].map((y) => <Cyl key={y} at={[0, y, 0]} r={0.0028} h={0.075} rot={[0, 0, Math.PI / 2]} />)}<Cyl at={[-0.038, 0, 0]} r={0.0028} h={0.019} /><Cyl at={[-0.075, 0, 0]} r={0.004} h={0.075} rot={[0, 0, Math.PI / 2]} c="#2b2f3a" />
      </Mov>
      {[0, 1, 2].map((i) => <Mov key={i} get={(q) => { const t = (performance.now() / 900 + i / 3) % 1; q.position.y = H + 0.07 + t * 0.05; q.scale.setScalar(0.5 + t * 1.6); ((q.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = sim.loud(P()) * (1 - t); }}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.03, 0.0014, 8, 40]} /><meshBasicMaterial color="#ffd27a" transparent /></mesh></Mov>)}
      {Array.from({ length: 10 }, (_, i) => <Mov key={i} get={(q) => { q.visible = sim.loud(P()) * 10 > i + 0.2; }}><Box at={[-0.14, 0.06 + i * 0.022, 0]} s={[0.04, 0.016, 0.02]} c={i < 6 ? '#3fcf8e' : i < 8 ? '#ffd24a' : '#ff5a4a'} /></Mov>)}
      <Box at={[-0.14, 0.158, -0.014]} s={[0.056, 0.236, 0.008]} c="#2b2f3a" /><Box at={[-0.14, 0.02, -0.01]} s={[0.07, 0.04, 0.05]} c="#2b2f3a" />
      <Cyl at={[0, 0.006, 0]} r={0.05} h={0.012} c="#2b2f3a" />
    </group>
  );
}
// ── Трансформатор
function TrafoScene() {
  const N = useLab((s) => s.params.N), n1 = useLab((s) => s.params.n1), core = '#6b727c', turns = Math.round(N / 2.5);
  const coil = useMemo(() => { const pts: THREE.Vector3[] = []; const h = Math.min(0.075, turns * 0.0042); for (let i = 0; i <= turns * 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 0.021, h / 2 - (h * i) / (turns * 16), Math.sin(a) * 0.021)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 16, 0.0014, 6); }, [turns]);
  useEffect(() => () => coil.dispose(), [coil]);
  const box = (x: number, t: () => string, c: string) => <group position={[x, 0, 0.05]}><Box at={[0, 0.035, 0]} s={[0.11, 0.07, 0.06]} c={c} /><Screen at={[0, 0.042, 0.0305]} w={0.09} h={0.034} text={t} /></group>;
  return (
    <group>
      {[-0.06, 0.06].map((x) => <Box key={x} at={[x, 0.09, 0]} s={[0.026, 0.17, 0.028]} c={core} metal={0.5} />)}{[0.018, 0.162].map((y) => <Box key={y} at={[0, y, 0]} s={[0.146, 0.026, 0.028]} c={core} metal={0.5} />)}
      <Cyl at={[-0.06, 0.09, 0]} r={n1 ? 0.034 : 0.028} h={0.09} c="#b5602c" rough={0.35} metal={0.7} />{[0.044, 0.136].map((y) => <Cyl key={y} at={[-0.06, y, 0]} r={0.037} h={0.004} c="#2b2f3a" metal={0} />)}
      <mesh geometry={coil} position={[0.06, 0.09, 0]} castShadow><meshStandardMaterial color="#2a9d6a" roughness={0.4} /></mesh>
      {box(-0.22, () => `${f(P().U1, 0)} V`, '#3d59d9')}{box(0.22, () => `${f((P().U1 * P().N) / (P().N1 ?? N1S[P().n1]), 2)} V`, '#20A477')}
      {[[-0.034, 0.12, -0.24], [-0.034, 0.06, -0.2], [0.081, 0.11, 0.2], [0.081, 0.07, 0.24]].map(([a, y, b], i) => <Link key={i} get={() => [[i < 2 ? -0.09 : a, y, 0.01], [b, 0.07, 0.05]]} r={0.0015} color={i % 2 ? '#2f6fd6' : '#d63b3b'} />)}
      <Tag position={[-0.06, 0.2, 0]} text={() => 'N₁ = ?'} /><Tag position={[0.06, 0.2, 0]} text={() => `N = ${P().N}`} />
    </group>
  );
}
// ── Дифракциялық тор: лазер оңға қарай, экран оң жақта, максимумдар z бойымен
function GratingScene({ sim }: A<GratingSim>) {
  const c = useLab((s) => s.params.c), d = useLab((s) => s.params.d), L = useLab((s) => s.params.L), lam = useLab((s) => s.params.lam), x0 = -0.2, Y = 0.06, col = lam ? `rgb(${rgb(lam * 1e9).map((v) => Math.round(v * 255)).join()})` : LASERS[c].c, X = x0 + L;
  const ks = [-3, -2, -1, 0, 1, 2, 3].map((k) => ({ k, z: k ? Math.sign(k) * sim.x({ ...P(), c, d, L }, Math.abs(k)) : 0 })).filter((q) => Math.abs(q.z) < 0.235);
  const tex = useCanvas(128, 128, (q) => { q.fillStyle = '#dfe6ea'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#5c6670'; for (let i = 0; i < 128; i += [12, 8, 5][d]) q.fillRect(i, 0, 2, 128); }, [d]);
  const z1 = sim.x({ ...P(), c, d, L }, 1);
  return (
    <group>
      <Box at={[x0 - 0.13, Y, 0]} s={[0.11, 0.028, 0.028]} c="#2b2f3a" /><Box at={[x0 - 0.13, 0.024, 0]} s={[0.05, 0.048, 0.04]} c="#8f98a3" metal={0.6} />
      <Box at={[x0, 0.012, 0]} s={[0.03, 0.024, 0.06]} c="#2b2f3a" /><mesh position={[x0, Y, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.05, 0.06]} /><meshStandardMaterial map={tex} side={THREE.DoubleSide} transparent opacity={0.8} /></mesh>
      <Box at={[X + 0.004, 0.075, 0]} s={[0.006, 0.13, 0.5]} c="#f7f5ee" rough={0.95} /><Box at={[X + 0.008, 0.006, 0]} s={[0.04, 0.012, 0.3]} c="#2b2f3a" />
      <Link get={() => [[x0 - 0.075, Y, 0], [x0, Y, 0]]} r={0.0012} color={col} />
      {ks.map(({ k, z }) => <group key={k}><Link get={() => [[x0, Y, 0], [X, Y, z]]} r={0.0007} color={col} /><mesh position={[X + 0.0002, Y, z]}><sphereGeometry args={[0.0062 - Math.abs(k) * 0.0009, 18, 14]} /><meshBasicMaterial color={col} toneMapped={false} /></mesh></group>)}
      {z1 < 0.235 && <><Link get={() => [[X - 0.001, 0.1, 0], [X - 0.001, 0.1, -z1]]} color="#1b1d23" />{[0, -z1].map((z) => <Link key={z} get={() => [[X - 0.001, 0.105, z], [X - 0.001, Y + 0.01, z]]} r={0.0006} color="#1b1d23" />)}<Tag position={[X, 0.118, -z1 / 2]} text={() => `x = ${f(z1 * 100, 1)} см`} /></>}
      <FlatRuler at={[x0, 0.004, 0.14]} len={0.5} w={0.03} major={10} minor={1} />
    </group>
  );
}
// ── Поляризация
function Polaroid({ x, get, drag }: { x: number; get: () => number; drag?: object }) {
  const tex = useCanvas(256, 256, (q) => { q.fillStyle = '#4a5560'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#2f3740'; for (let i = 0; i < 256; i += 12) q.fillRect(i, 0, 4, 256); }, []);
  return (
    <group position={[x, 0.09, 0]}>
      <Box at={[0, -0.074, 0]} s={[0.05, 0.03, 0.05]} c="#2b2f3a" />
      <Mov get={(q) => { q.rotation.x = get(); }}><group {...drag}>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[0.048, 0.006, 14, 48]} /><meshStandardMaterial color={drag ? '#e8703a' : '#8f98a3'} roughness={0.35} metalness={0.3} /></mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.046, 48]} /><meshStandardMaterial map={tex} transparent opacity={0.62} side={THREE.DoubleSide} /></mesh>
        <Box at={[0, 0.062, 0]} s={[0.006, 0.018, 0.004]} c="#e5322b" />
      </group></Mov>
    </group>
  );
}
function PolarScene({ sim }: A<PolarSim>) {
  const beam = useRef<THREE.MeshBasicMaterial>(null), spot = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => { const k = sim.k(P()); if (beam.current) beam.current.opacity = 0.4 * k; if (spot.current) spot.current.color.setScalar(0.06 + 0.94 * k); });
  return (
    <group>
      <Box at={[-0.27, 0.09, 0]} s={[0.09, 0.07, 0.07]} c="#2b2f3a" /><Box at={[-0.27, 0.028, 0]} s={[0.05, 0.056, 0.05]} c="#8f98a3" metal={0.5} /><Cyl at={[-0.22, 0.09, 0]} r={0.027} h={0.014} rot={[0, 0, Math.PI / 2]} c="#c79a3b" />
      {[[-0.16, 0.12, 0.6], [-0.005, 0.18, 0.4]].map(([x, l, o]) => <mesh key={x} position={[x, 0.09, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.02, 0.02, l, 32, 1, true]} /><meshBasicMaterial color="#fff2b8" transparent opacity={o * 0.8} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      <mesh position={[0.165, 0.09, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.02, 0.02, 0.15, 32, 1, true]} /><meshBasicMaterial ref={beam} color="#fff2b8" transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <Polaroid x={-0.095} get={() => 0} /><Polaroid x={0.085} get={() => (P().a * Math.PI) / 180} drag={{ onClick: () => set('a', (P().a + 5) % 95) }} />
      <Box at={[0.255, 0.075, 0]} s={[0.02, 0.15, 0.13]} c="#2b2f3a" /><mesh position={[0.2445, 0.09, 0]} rotation={[0, -Math.PI / 2, 0]}><circleGeometry args={[0.022, 32]} /><meshBasicMaterial ref={spot} toneMapped={false} /></mesh>
      <Box at={[0.2, 0.022, 0.12]} s={[0.12, 0.044, 0.05]} c="#e6e8ea" /><Screen at={[0.2, 0.024, 0.1455]} w={0.09} h={0.03} text={() => `${f(sim.readings(P()).values.E, 0)} lx`} />
    </group>
  );
}
// ── Спектрлер
/** Толқын ұзындығының (нм) шамамен түсі */
function rgb(l: number): [number, number, number] {
  const [r, g, b] = l < 440 ? [(440 - l) / 60, 0, 1] : l < 490 ? [0, (l - 440) / 50, 1] : l < 510 ? [0, 1, (510 - l) / 20] : l < 580 ? [(l - 510) / 70, 1, 0] : l < 645 ? [1, (645 - l) / 65, 0] : [1, 0, 0];
  const k = l < 420 ? 0.35 + (0.65 * (l - 380)) / 40 : l > 660 ? 0.35 + (0.65 * (720 - l)) / 60 : 1; return [r * k, g * k, b * k];
}
function SpectraScene() {
  const src = useLab((s) => s.params.src), W = 0.48, xOf = (l: number) => -W / 2 + (W * (l - 400)) / 300;
  const tex = useCanvas(1800, 440, (q) => {
    q.fillStyle = '#07080c'; q.fillRect(0, 0, 1800, 440);
    const X = (l: number) => (l - 400) * 6;
    if (src === 4) for (let i = 0; i < 1800; i++) { const c = rgb(400 + i / 6); q.fillStyle = `rgb(${c.map((v) => v * 255).join()})`; q.fillRect(i, 20, 1.5, 310); }
    else GASES[src].l.forEach((l) => { const c = `rgb(${rgb(l).map((v) => Math.min(255, v * 255 + 30)).join()})`; q.shadowColor = c; q.shadowBlur = 26; q.fillStyle = c; q.fillRect(X(l) - 5, 20, 10, 310); q.shadowBlur = 0; });
    q.fillStyle = q.strokeStyle = '#ffffff'; q.font = '600 40px Inter, sans-serif'; q.textAlign = 'center';
    for (let l = 400; l <= 700; l += 10) { const b = l % 50 === 0; q.lineWidth = b ? 4 : 2; q.beginPath(); q.moveTo(X(l), 340); q.lineTo(X(l), b ? 372 : 358); q.stroke(); if (b) q.fillText(String(l), Math.min(1750, Math.max(50, X(l))), 418); }
  }, [src]);
  const glow = ['#ff7bb0', '#ffc98a', '#9fd0ff', '#ffc23a', '#ffe9b0'][src], bind = useDrag({ onDrag: (p) => snap('l', 400 + ((p.x + W / 2) / W) * 300, 400, 700, 1) });
  return (
    <group>
      <Box at={[0, 0.13, -0.012]} s={[W + 0.03, 0.147, 0.014]} c="#2b2f3a" /><Box at={[0, 0.028, -0.012]} s={[0.12, 0.056, 0.05]} c="#2b2f3a" />
      <mesh position={[0, 0.13, 0]}><planeGeometry args={[W, 0.117]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <Mov get={(q) => { q.position.x = xOf(P().l); }}><group {...bind}><Box at={[0, 0.144, 0.003]} s={[0.0012, 0.092, 0.001]} c="#ffffff" /><mesh position={[0, 0.215, 0.003]}><sphereGeometry args={[0.009, 24, 18]} /><meshStandardMaterial color="#e5322b" roughness={0.3} /></mesh><mesh visible={false} position={[0, 0.17, 0.01]}><boxGeometry args={[0.05, 0.15, 0.03]} /></mesh></group></Mov>
      <group position={[0.2, 0, 0.1]}><Cyl at={[0, 0.008, 0]} r={0.026} h={0.016} c="#2b2f3a" metal={0.2} /><mesh position={[0, 0.052, 0]}><capsuleGeometry args={[src === 4 ? 0.017 : 0.006, src === 4 ? 0.01 : 0.06, 8, 24]} /><meshBasicMaterial color={glow} toneMapped={false} /></mesh><pointLight position={[0, 0.06, 0.03]} color={glow} intensity={0.12} distance={0.5} /></group>
    </group>
  );
}
// ── Тректер
function TracksScene() {
  const k = useLab((s) => s.params.k), r = useLab((s) => s.params.r), sh = useLab((s) => s.params.sh), B = useLab((s) => s.params.B), W = 0.36, H = 0.26, SC = 1.1, x0 = -W / 2 + 0.012, y0 = -H / 2 + 0.012;
  const starts = [0, 0.045, 0.092, 0.14].map((d) => d);
  /** Трек солдан кіріп, жоғары қарай иіледі: центрі (x0, y+R) */
  const tex = useCanvas(1440, 1040, (q) => {
    const px = 4000; q.fillStyle = '#10151c'; q.fillRect(0, 0, 1440, 1040);
    let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { q.fillStyle = `rgba(220,235,255,${rnd() * 0.16})`; q.fillRect(rnd() * 1440, rnd() * 1040, 2, 2); }
    PARTS.forEach((_, i) => { const pt = partOf({ sh: sh ?? 0 }, i), R = (TV / ((B ?? TB) * pt.k)) * SC, Y = y0 + starts[i]; for (let a = 0; a < 1.7; a += 0.0035 / (R * 14)) { const x = x0 + Math.sin(a) * R, y = Y + R - Math.cos(a) * R; if (x > W / 2 || y > H / 2) break; const j = pt.thick ? 5 : 3.2; q.fillStyle = `rgba(235,244,255,${0.35 + rnd() * 0.6})`; q.beginPath(); q.arc((x + W / 2) * px + (rnd() - 0.5) * j * 1.6, 1040 - (y + H / 2) * px + (rnd() - 0.5) * j * 1.6, 1 + rnd() * j * 0.5, 0, 7); q.fill(); } });
    q.fillStyle = '#ffd27a'; q.font = '700 46px Inter, sans-serif'; PARTS.forEach((pt, i) => q.fillText(pt.n, 8, 1040 - (y0 + starts[i] + H / 2) * px - 14));
  }, [sh, B]);
  const arc = useMemo(() => { const R = r * SC, pts: THREE.Vector3[] = []; for (let i = 0; i <= 80; i++) { const a = (i / 80) * 1.5, x = x0 + Math.sin(a) * R, y = y0 + starts[k] + R - Math.cos(a) * R; if (x < W / 2 && y < H / 2) pts.push(new THREE.Vector3(x, y, 0.004)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.0013, 6); }, [r, k]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => arc.dispose(), [arc]);
  return (
    <group position={[0, 0.02, 0]} rotation={[-0.95, 0, 0]}>
      <group position={[0, 0.13, 0]}><Box at={[0, 0, -0.004]} s={[W + 0.02, H + 0.02, 0.006]} c="#f4f1e8" /><mesh><planeGeometry args={[W, H]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh><mesh geometry={arc}><meshBasicMaterial color="#ff5a3c" toneMapped={false} /></mesh></group>
    </group>
  );
}
// ── Ыдырау: 400 ядро 20 × 20
function DecayScene({ sim }: A<DecaySim>) {
  const iso = useLab((s) => s.params.iso), mesh = useRef<THREE.InstancedMesh>(null), n = 20, st = 0.0125;
  const cv = useMemo(() => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, t }; }, []), pts = useRef<[number, number][]>([]);
  useEffect(() => () => cv.t.dispose(), [cv]);
  useEffect(() => { const o = new THREE.Object3D(); for (let i = 0; i < NUC; i++) { o.position.set(((i % n) - 9.5) * st, 0.011, (Math.floor(i / n) - 9.5) * st); o.updateMatrix(); mesh.current!.setMatrixAt(i, o.matrix); mesh.current!.setColorAt(i, new THREE.Color('#ffb020')); } mesh.current!.instanceMatrix.needsUpdate = true; }, []);
  useFrame(() => {
    const m = mesh.current; if (!m) return; const t = sim.time(), a = new THREE.Color('#ffb020'), b = new THREE.Color('#4b535e'), w = new THREE.Color('#ffffff');
    for (let i = 0; i < NUC; i++) { const d = t - (sim.life[i] ?? 1e9); m.setColorAt(i, d < 0 ? a : d < 5 ? w : b); } if (m.instanceColor) m.instanceColor.needsUpdate = true;
    const T = (P().T ?? ISO[iso].T) * 4.2, p = pts.current; if (!t) p.length = 0; else if (sim.phase === 'running' && (!p.length || t - p[p.length - 1][0] > T / 200)) p.push([t, sim.left()]);
    const q = cv.c.getContext('2d')!; q.fillStyle = '#0d1512'; q.fillRect(0, 0, 640, 360); q.strokeStyle = '#5c6b64'; q.lineWidth = 2; q.strokeRect(50, 20, 570, 290); q.fillStyle = '#cfe6da'; q.font = '600 26px Inter, sans-serif'; q.fillText('N', 14, 40); q.fillText('t', 600, 344);
    q.setLineDash([8, 8]); q.beginPath(); q.moveTo(50, 165); q.lineTo(620, 165); q.stroke(); q.setLineDash([]); q.strokeStyle = '#ffb020'; q.lineWidth = 5; q.beginPath(); p.forEach(([x, y], i) => { const X = 50 + (570 * x) / T, Y = 310 - (290 * y) / NUC; if (i) q.lineTo(X, Y); else q.moveTo(X, Y); }); q.stroke(); cv.t.needsUpdate = true;
  });
  return (
    <group>
      <Box at={[-0.1, 0.003, 0]} s={[0.27, 0.006, 0.27]} c="#2b2f3a" /><group position={[-0.1, 0, 0]}><instancedMesh ref={mesh} args={[undefined, undefined, NUC]} castShadow><sphereGeometry args={[0.0047, 14, 10]} /><meshStandardMaterial roughness={0.35} /></instancedMesh></group>
      <Box at={[0.17, 0.085, -0.03]} s={[0.24, 0.145, 0.016]} c="#2b2f3a" rot={[-0.12, 0, 0]} /><mesh position={[0.17, 0.086, -0.0205]} rotation={[-0.12, 0, 0]}><planeGeometry args={[0.224, 0.126]} /><meshBasicMaterial map={cv.t} toneMapped={false} /></mesh>
      <Screen at={[0.17, 0.018, 0.075]} rot={[-0.5, 0, 0]} w={0.11} h={0.036} text={() => `N = ${sim.left()}`} color="#ffd27a" /><Box at={[0.17, 0.014, 0.066]} s={[0.125, 0.042, 0.012]} rot={[-0.5, 0, 0]} c="#1b1d23" />
    </group>
  );
}

const s = (view: XScene['view'], K: unknown): XScene => ({ view, C: K as (p: { sim: Simulation }) => ReactNode });
export const SCENES10: Record<string, XScene> = {
  'g10-force': s({ camera: [0.03, 0.26, 0.8], target: [0, 0.19, 0] }, ForceScene),
  'g10-stokes': s({ camera: [0.03, 0.24, 0.66], target: [0, 0.145, 0] }, StokesScene),
  'g10-mix': s({ camera: [0, 0.62, 0.78], target: [-0.02, 0, 0], wide: true }, MixedScene),
  'g10-emf': s({ camera: [0, 0.54, 0.7], target: [0, 0, 0], wide: true }, EmfScene),
  'g10-vac': s({ camera: [0.02, 0.38, 0.68], target: [0, 0.02, 0.02], wide: true }, VacScene),
  'g10-ion': s({ camera: [0, 0.22, 0.58], target: [0, 0.065, 0], wide: true }, IonScene),
  'g11-sound': s({ camera: [0.1, 0.44, 1.35], target: [0, 0.36, 0] }, SoundScene),
  'g11-trafo': s({ camera: [0.02, 0.28, 0.68], target: [0, 0.09, 0], wide: true }, TrafoScene),
  'g11-grating': s({ camera: [-0.3, 0.46, 0.7], target: [-0.03, 0.04, 0], wide: true }, GratingScene),
  'g11-polar': s({ camera: [-0.16, 0.3, 0.76], target: [-0.02, 0.07, 0.01], wide: true }, PolarScene),
  'g11-spectra': s({ camera: [0, 0.18, 0.64], target: [0, 0.12, 0], wide: true }, SpectraScene),
  'g11-tracks': s({ camera: [0, 0.4, 0.34], target: [0, 0.09, -0.09] }, TracksScene),
  'g11-decay': s({ camera: [0.03, 0.4, 0.52], target: [0.03, 0.04, 0], wide: true }, DecayScene),
};
