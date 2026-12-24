import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useLab } from '../lib/store';
import { Arrow, Link, Stand, Tag, useDrag } from '../three/parts';
import { f } from './kit';
import { GRAINS, boxOf, sampleOf, shapeOf, TUBE, centroid, field, tubeH, type DensitySim, type ElectroSim, type FloatSim, type IceSim, type MixSim, type PlumbSim, type RippleSim, type ThrowSim } from './defs7';
import { Ball, Box, Cyl, FlatRuler, Glass, Mov, P, Screen, Thermo, set, snap, type P3, type XScene } from './kit3d';
import type { Simulation } from '../engines/simulation/types';

type A<T> = { sim: T };
const up = (o: number) => 1 - (1 - o) ** 3;

// ── Қорапты өлшеу
function BoxScene() {
  const body = useLab((s) => s.params.body), edge = useLab((s) => s.params.edge), v = useLab((s) => s.params.v), d = boxOf({ body, v });
  const s: P3 = edge === 0 ? [d[0], d[2], d[1]] : edge === 1 ? [d[1], d[2], d[0]] : [d[2], d[1], d[0]];
  const bind = useDrag({ onDrag: (p) => snap('x', p.x + 0.075, 0, 0.15, 0.001) });
  return (
    <group>
      <Box at={[-0.075 + s[0] / 2, s[1] / 2, -s[2] / 2 - 0.004]} s={s} c={['#c0563a', '#3f7fae', '#5c9a62'][body]} rough={0.5} />
      <FlatRuler at={[-0.075, 0.012, 0.001]} len={0.15} w={0.028} />
      <Mov get={(q) => { q.position.x = -0.075 + P().x; }}>
        <group {...bind}>
          <mesh position={[0, 0.045, 0.002]}><boxGeometry args={[0.0009, 0.09, 0.001]} /><meshBasicMaterial color="#e5322b" /></mesh>
          <mesh position={[0, 0.095, 0.002]} castShadow><sphereGeometry args={[0.007, 24, 18]} /><meshStandardMaterial color="#e5322b" roughness={0.35} /></mesh>
          <mesh position={[0, 0.06, 0.004]} visible={false}><boxGeometry args={[0.03, 0.11, 0.03]} /></mesh>
        </group>
      </Mov>
    </group>
  );
}

// ── Қатарлап өлшеу
function RowScene() {
  const n = useLab((s) => s.params.n), k = useLab((s) => s.params.kind), dv = useLab((s) => s.params.dv), d = dv ?? GRAINS[k];
  const c = ['#b9c455', '#e0b04a', '#c23b56'][k];
  return (
    <group>
      <FlatRuler at={[-0.14, 0.006, 0.006]} len={0.28} w={0.024} major={5} />
      <Box at={[0, 0.0015, -0.006]} s={[0.29, 0.003, 0.022]} c="#33424a" />
      {Array.from({ length: n }, (_, i) => <mesh key={i} position={[-0.14 + d * (i + 0.5), 0.003 + d / 2, 0]} castShadow><sphereGeometry args={[d / 2, 20, 14]} /><meshStandardMaterial color={c} roughness={k === 2 ? 0.15 : 0.6} /></mesh>)}
      <Link get={() => [[-0.14 + n * d, 0, 0.006], [-0.14 + n * d, 0.022, 0.006]]} color="#e5322b" />
      {[0, 1, 2].map((j) => <group key={j} position={[0.02 + j * 0.055, 0, -0.1]}><Glass at={[0, 0, 0]} r={0.02} h={0.024} level={() => 0.014} color={['#b9c455', '#e0b04a', '#c23b56'][j]} op={1} /></group>)}
    </group>
  );
}

// ── Тығыздық
function DensityScene({ sim }: A<DensitySim>) {
  const i = useLab((s) => s.params.s), rho = useLab((s) => s.params.rho), s = sampleOf({ s: i, rho }), r = 0.0145, h = s.V / (Math.PI * r * r), R = 0.0185, AR = Math.PI * R * R;
  const spot = (y: number): P3 => {
    const base = s.solid ? h / 2 : 0;
    const a: P3 = [0, base, 0.1], b: P3 = [-0.14, 0.047 + base, 0], c: P3 = [0.12, 0.005 + base, 0];
    const mix = (u: P3, v: P3, k: number, lift: number): P3 => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k + Math.sin(k * Math.PI) * lift, u[2] + (v[2] - u[2]) * k];
    if (y <= 1) return mix(a, b, y, 0.05);
    const k = y - 1; // алдымен көтеріледі, содан кейін цилиндрге түседі
    return k < 0.6 ? [b[0] + (c[0] - b[0]) * (k / 0.6), b[1] + (0.24 - b[1]) * up(k / 0.6), 0] : [c[0], 0.24 + (c[1] - 0.24) * ((k - 0.6) / 0.4), 0];
  };
  const inside = () => Math.max(0, Math.min(1, (sim.y - 1.75) / 0.25));
  return (
    <group>
      <Box at={[-0.14, 0.018, 0]} s={[0.13, 0.036, 0.13]} c="#e6e8ea" rough={0.4} />
      <Cyl at={[-0.14, 0.0415, 0]} r={0.052} h={0.009} />
      <Screen at={[-0.14, 0.019, 0.0655]} w={0.075} h={0.022} text={() => `${f(sim.y > 0.9 && sim.y < 1.15 ? s.rho * s.V * 1000 : 0, 1)} g`} />
      <Glass at={[0.12, 0, 0]} r={R} h={0.21} marks={20} unit={10} level={() => (s.solid ? (100e-6 + s.V * inside()) / AR : (s.V * inside()) / AR)} color={s.solid ? '#7cc0ee' : s.c} />
      <Mov get={(q) => { q.position.set(...spot(sim.y)); if (!s.solid) { const k = Math.max(0, sim.y - 1.4) / 0.6; q.position.x = Math.min(q.position.x, 0.075); if (sim.y > 1.4) q.position.y = 0.23; q.rotation.z = -1.7 * k; q.visible = sim.y < 1.985; } else { q.rotation.z = 0; q.visible = true; } }}>
        {s.solid ? <Cyl at={[0, 0, 0]} r={r} h={h} c={s.c} rough={0.25} /> : <Glass at={[0, 0, 0]} r={0.026} h={0.062} level={() => (s.V * (1 - inside())) / (Math.PI * 0.026 ** 2)} color={s.c} />}
      </Mov>
    </group>
  );
}

// ── Жүзу шарты
function FloatScene({ sim }: A<FloatSim>) {
  const vec = useLab((s) => s.vectors), W = 0.17, X = 0.2;
  const y = () => { const top = 0.004 + W - sim.sub * tubeH; return top + (0.006 - top) * sim.y; };
  const cy = () => y() + tubeH / 2, m = () => TUBE.m0 + P().m;
  return (
    <group>
      <mesh position={[0, 0.004 + W / 2, 0]} renderOrder={1}><boxGeometry args={[X, W, 0.1]} /><meshStandardMaterial color="#6db4e0" transparent opacity={0.42} roughness={0.05} depthWrite={false} /></mesh>
      <mesh position={[0, 0.115, 0]} renderOrder={2}><boxGeometry args={[X + 0.006, 0.23, 0.106]} /><meshStandardMaterial color="#eaf6fa" transparent opacity={0.13} roughness={0.04} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <Box at={[0, 0.002, 0]} s={[X + 0.01, 0.004, 0.11]} c="#c9d6da" />
      <Mov get={(q) => { q.position.y = y(); }}>
        <mesh position={[0, 0.004 + tubeH / 2, 0]} renderOrder={3}><cylinderGeometry args={[TUBE.r, TUBE.r, tubeH, 32]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.33} roughness={0.05} depthWrite={false} /></mesh>
        <Cyl at={[0, tubeH + 0.006, 0]} r={0.0108} r2={0.0125} h={0.014} c="#9b6236" rough={0.8} metal={0} />
        <Mov get={(q) => { const h = Math.max(0.001, P().m * 1.75); q.scale.y = h; q.position.y = 0.002 + h / 2; }}><Cyl at={[0, 0, 0]} r={0.0099} h={1} c="#d2ac6b" rough={0.95} metal={0} /></Mov>
      </Mov>
      <Cyl at={[0.19, 0.02, 0.03]} r={0.03} r2={0.038} h={0.04} c="#8f98a3" />
      <mesh position={[0.19, 0.034, 0.03]}><sphereGeometry args={[0.034, 32, 12, 0, Math.PI * 2, 0, 0.9]} /><meshStandardMaterial color="#d2ac6b" roughness={0.95} /></mesh>
      {vec && <>
        <Arrow color="#DC5353" get={() => ({ o: [0.016, cy(), 0.02], v: [0, -m() * 9.81 * 0.24, 0], text: `mg = ${f(m() * 9.81, 2)} Н` })} />
        <Arrow color="#2F9BD6" get={() => ({ o: [-0.016, cy(), 0.02], v: [0, sim.rho(P()) * 9.81 * TUBE.V * sim.part(P()) * 0.24, 0], text: `F_A = ${f(sim.rho(P()) * 9.81 * TUBE.V * sim.part(P()), 2)} Н`.replace('_', '') })} />
      </>}
    </group>
  );
}

// ── Масса центрі
function PlumbScene({ sim }: A<PlumbSim>) {
  const i = useLab((s) => s.params.s), u = useLab((s) => s.params.u), s = useMemo(() => shapeOf({ s: i, u }), [i, u]), Y = 0.3, c = centroid(s.p);
  const geo = useMemo(() => { const q = new THREE.Shape(s.p.map(([x, y]) => new THREE.Vector2(x, y))); s.h.forEach(([x, y]) => { const h = new THREE.Path(); h.absarc(x, y, 0.0028, 0, 7); q.holes.push(h); }); return new THREE.ExtrudeGeometry(q, { depth: 0.003, bevelEnabled: false }); }, [s]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group>
      <Stand x={-0.17} height={0.4} armY={() => Y} armTo={0} />
      <Cyl at={[0, Y, 0.012]} r={0.0022} h={0.04} rot={[Math.PI / 2, 0, 0]} />
      <Mov get={(q) => { const { h, a } = sim.eq(P()); const th = -a + sim.phi; q.rotation.z = th; q.position.set(-(h[0] * Math.cos(th) - h[1] * Math.sin(th)), Y - (h[0] * Math.sin(th) + h[1] * Math.cos(th)), 0.012); }}>
        <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color="#e9b949" roughness={0.75} /></mesh>
        {s.h.map(([x, y], k) => <PlumbLine key={`${i}${k}`} sim={sim} k={k} from={[x, y]} to={c} />)}
        <Mov get={(q) => { q.visible = sim.lines.length > 1; }}><mesh position={[c[0], c[1], 0.0045]}><sphereGeometry args={[0.0045, 20, 14]} /><meshBasicMaterial color="#d8342c" /></mesh></Mov>
      </Mov>
      <Link get={() => [[0, Y, 0.024], [0, Y - 0.22, 0.024]]} color="#1b1d23" />
      <mesh position={[0, Y - 0.23, 0.024]} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.008, 0.022, 24]} /><meshStandardMaterial color="#c79a3b" metalness={0.9} roughness={0.25} /></mesh>
    </group>
  );
}
function PlumbLine({ sim, k, from, to }: { sim: PlumbSim; k: number; from: [number, number]; to: [number, number] }) {
  const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) * 1.35;
  return <Mov get={(q) => { q.visible = sim.lines.includes(k); }}><mesh position={[from[0] + (dx * 1.35) / 2, from[1] + (dy * 1.35) / 2, 0.0036]} rotation={[0, 0, Math.atan2(dy, dx)]}><boxGeometry args={[L, 0.0011, 0.0004]} /><meshBasicMaterial color="#1b1d23" /></mesh></Mov>;
}

// ── Калориметр
function Calorimeter({ level, color }: { level: () => number; color?: string }) {
  return (
    <group>
      <mesh position={[0, 0.05, 0]} rotation={[0, 0.85, 0]} castShadow receiveShadow><cylinderGeometry args={[0.062, 0.062, 0.1, 48, 1, true, 0, Math.PI * 2 - 1.7]} /><meshStandardMaterial color="#aeb6bf" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} /></mesh><Cyl at={[0, 0.002, 0]} r={0.062} h={0.004} c="#aeb6bf" />
      <Glass at={[0, 0.008, 0]} r={0.046} h={0.105} level={level} color={color} op={0.7} />
    </group>
  );
}
const lvl = (kg: number, r = 0.046) => (kg / 1000 / (Math.PI * r * r)) * 1.5;
function MixScene({ sim }: A<MixSim>) {
  const k = () => (sim.phase === 'ready' ? 0 : Math.min(1, sim.t / 1.6));
  return (
    <group>
      <Calorimeter level={() => lvl(P().m1 + P().m2 * k())} />
      <Mov get={(q) => { const a = k(), go = Math.min(1, a * 3), back = Math.max(0, a * 4 - 3); q.position.set(0.17 - 0.075 * (go - back), 0.12 * (go - back), 0.02 * (1 - go + back)); q.rotation.z = 1.5 * (go - back); }}>
        <Glass at={[0, 0, 0]} r={0.034} h={0.1} level={() => lvl(P().m2, 0.034) * (1 - k()) * 0.62} color="#ef8a6a" op={0.6} />
      </Mov>
      <Steam sim={sim} />
      <Thermo at={[-0.02, 0.03, 0.01]} T={() => sim.T(P())} />
      <Screen at={[-0.16, 0.045, 0.02]} w={0.09} h={0.035} text={() => `${f(sim.T(P()), 1)} °C`} color="#ffd27a" /><Box at={[-0.16, 0.035, 0.013]} s={[0.1, 0.07, 0.012]} c="#2b2f3a" />
    </group>
  );
}
function Steam({ sim }: A<MixSim>) {
  return <>{[0, 1, 2, 3].map((i) => <Mov key={i} get={(q) => { const t = (performance.now() / 2600 + i / 4) % 1; q.position.set(0.17 + Math.sin(t * 5 + i) * 0.008, 0.1 + t * 0.09, 0.02); q.scale.setScalar(0.4 + t); q.visible = sim.phase === 'ready' && P().t2 > 55; ((q.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.1 * Math.sin(t * Math.PI); }}><mesh><sphereGeometry args={[0.013, 16, 12]} /><meshBasicMaterial color="#ffffff" transparent depthWrite={false} /></mesh></Mov>)}</>;
}
function IceScene({ sim }: A<IceSim>) {
  const cubes: P3[] = [[-0.012, 0, 0.012], [0.02, 0.002, -0.004], [0.002, -0.001, -0.022]];
  return (
    <group>
      <Calorimeter level={() => lvl(P().m1 + P().m * sim.k())} />
      {cubes.map((c, i) => <Mov key={i} get={(q) => {
        const inn = sim.phase === 'ready' ? 0 : Math.min(1, sim.t / 0.6), s = Math.cbrt((P().m / 3 / 917) * 1.5) * Math.cbrt(Math.max(0, 1 - sim.k())), top = 0.011 + lvl(P().m1) - s * 0.35;
        q.visible = s > 0.0015; q.scale.setScalar(s);
        q.position.set(0.17 + i * 0.012 + (c[0] - 0.17 - i * 0.012) * inn, 0.006 + s / 2 + (top - 0.006 - s / 2) * inn + Math.sin(inn * Math.PI) * 0.12, c[2] + Math.sin(performance.now() / 700 + i) * 0.001 * inn);
        q.rotation.set(0.1 * i, 0.5 + i, 0.08);
      }}><mesh castShadow><boxGeometry args={[1, 1, 1]} /><meshPhysicalMaterial color="#dff3ff" transparent opacity={0.82} roughness={0.15} /></mesh></Mov>)}
      <Cyl at={[0.18, 0.003, 0]} r={0.05} h={0.006} c="#e8ecef" rough={0.4} metal={0} />
      <Thermo at={[-0.025, 0.03, 0.02]} T={() => sim.T(P())} />
      <Screen at={[-0.16, 0.045, 0.02]} w={0.09} h={0.035} text={() => `${f(sim.T(P()), 1)} °C`} color="#ffd27a" /><Box at={[-0.16, 0.035, 0.013]} s={[0.1, 0.07, 0.012]} c="#2b2f3a" />
    </group>
  );
}

// ── Тұрақты магнит (жоғарыдан қарағанда x — магнит осі, −z — y осі)
function Compass({ get }: { get: () => number }) {
  return (
    <group>
      <Cyl at={[0, 0.004, 0]} r={0.02} h={0.008} c="#c79a3b" /><mesh position={[0, 0.0084, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.018, 40]} /><meshBasicMaterial color="#fbfaf5" /></mesh>
      <Mov get={(q, dt) => { let d = get() - q.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); q.rotation.y += d * Math.min(1, dt * 9); }}>
        {[1, -1].map((s) => <mesh key={s} position={[s * 0.0075, 0.0105, 0]} rotation={[0, 0, -s * Math.PI / 2]} scale={[1, 1, 0.35]}><coneGeometry args={[0.0042, 0.015, 4]} /><meshStandardMaterial color={s > 0 ? '#d8342c' : '#2f6fd6'} roughness={0.4} /></mesh>)}
      </Mov>
    </group>
  );
}
function MagnetScene() {
  const vec = useLab((s) => s.vectors);
  const ground = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const controls = useRef(false);
  const inst = useMemo(() => {
    const n = 1500, m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0075, 0.0006, 0.0007), new THREE.MeshStandardMaterial({ color: '#33383f', metalness: 0.6, roughness: 0.5 }), n), o = new THREE.Object3D();
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0; do { x = (r() - 0.5) * 0.5; y = (r() - 0.5) * 0.34; } while (Math.abs(x) < 0.05 && Math.abs(y) < 0.018);
      // үгінді магниттің екі полюсінің өрісі бойымен жатады
      const p = (sx: number) => { const dx = x - sx, d = Math.hypot(dx, y) ** 3; return [dx / d, y / d]; }, a = p(0.042), b = p(-0.042), k = 0.6 + r() * 0.8;
      o.position.set(x, 0.0025, -y); o.rotation.y = Math.atan2(a[1] - b[1], a[0] - b[0]) + (r() - 0.5) * 0.12; o.scale.set(k, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    return m;
  }, []);
  useEffect(() => () => { inst.geometry.dispose(); (inst.material as THREE.Material).dispose(); }, [inst]);
  const move = (e: { ray: THREE.Ray; stopPropagation: () => void }) => { if (!controls.current || !e.ray.intersectPlane(ground, hit)) return; e.stopPropagation(); snap('r', Math.hypot(hit.x, hit.z), 0.07, 0.2, 0.01); set('a', (Math.round((Math.atan2(-hit.z, hit.x) * 18) / Math.PI) * 10 + 360) % 360); };
  return (
    <group>
      <Box at={[0, 0.001, 0]} s={[0.54, 0.002, 0.38]} c="#f1efe8" rough={0.8} />
      {vec && <primitive object={inst} />}
      <Box at={[0.021, 0.0085, 0]} s={[0.042, 0.013, 0.02]} c="#d8342c" rough={0.35} /><Box at={[-0.021, 0.0085, 0]} s={[0.042, 0.013, 0.02]} c="#2f6fd6" rough={0.35} />
      <Tag position={[0.026, 0.02, 0]} text={() => 'N'} /><Tag position={[-0.026, 0.02, 0]} text={() => 'S'} />
      <Mov get={(q) => { const a = (P().a * Math.PI) / 180; q.position.set(Math.cos(a) * P().r, 0.002, -Math.sin(a) * P().r); }}>
        <group onPointerDown={(e) => { e.stopPropagation(); controls.current = true; (e.target as Element).setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={() => { controls.current = false; }}>
          <Compass get={() => { const a = (P().a * Math.PI) / 180, [bx, by] = field(Math.cos(a) * P().r, Math.sin(a) * P().r); return Math.atan2(by, bx); }} />
          <mesh visible={false}><cylinderGeometry args={[0.032, 0.032, 0.03, 16]} /></mesh>
        </group>
      </Mov>
    </group>
  );
}

// ── Электромагнит
function ElectroScene({ sim }: A<ElectroSim>) {
  const core = useLab((s) => s.params.core), n = useLab((s) => s.params.n), Y = 0.17, turns = [9, 16, 26][n];
  const coil = useMemo(() => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= turns * 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 0.017, -0.035 + (0.07 * i) / (turns * 20), Math.sin(a) * 0.017)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 20, 0.0012, 6); }, [turns]);
  useEffect(() => () => coil.dispose(), [coil]);
  return (
    <group>
      <Stand x={-0.18} height={0.28} armY={() => Y + 0.06} />
      <group position={[0, Y, 0]}>
        <Cyl at={[0, 0, 0]} r={0.0145} h={0.076} c="#efe9da" rough={0.6} metal={0} />
        {[-0.038, 0.038].map((y) => <Cyl key={y} at={[0, y, 0]} r={0.022} h={0.004} c="#2b2f3a" rough={0.5} metal={0} />)}
        <mesh geometry={coil} castShadow><meshStandardMaterial color="#c4713a" metalness={0.85} roughness={0.3} /></mesh>
        {core === 1 && <Cyl at={[0, 0.002, 0]} r={0.009} h={0.112} c="#7d848e" />}
      </group>
      <Link get={() => [[0.017, Y - 0.035, 0], [0.13, 0.05, 0.02]]} r={0.0014} color="#d63b3b" /><Link get={() => [[0.017, Y + 0.035, 0], [0.17, 0.05, 0.02]]} r={0.0014} color="#2f6fd6" />
      <Box at={[0.16, 0.03, 0]} s={[0.11, 0.06, 0.07]} c="#2b2f3a" /><Screen at={[0.16, 0.034, 0.0355]} w={0.08} h={0.028} text={() => `${f(P().I, 1)} A`} />
      {Array.from({ length: 24 }, (_, i) => <Clip key={i} i={i} sim={sim} Y={Y} />)}
    </group>
  );
}
function Clip({ i, sim, Y }: { i: number; sim: ElectroSim; Y: number }) {
  const col = i % 6, row = Math.floor(i / 6), a = (col / 6) * Math.PI * 2;
  const home: P3 = [Math.cos(a) * (0.014 + 0.007 * row) + 0.004 * Math.sin(i * 7), 0.0015 + 0.001 * (i % 3), Math.sin(a) * (0.012 + 0.006 * row) + 0.01];
  return (
    <Mov get={(q, dt) => {
      const on = sim.clips(P()) > i, bot = Y - (P().core ? 0.054 : 0.04), k = Math.min(1, dt * (on ? 9 : 6));
      const t: P3 = on ? [Math.cos(a) * 0.006 * (1 + row * 0.35), bot - 0.009 - row * 0.016, Math.sin(a) * 0.006 * (1 + row * 0.35)] : home;
      q.position.x += (t[0] - q.position.x) * k; q.position.y += (t[1] - q.position.y) * k; q.position.z += (t[2] - q.position.z) * k;
      q.rotation.x += ((on ? 0 : Math.PI / 2) - q.rotation.x) * k; q.rotation.y = a;
    }}>
      {[0.0032, 0.002].map((r, j) => <mesh key={j} position={[0, j * -0.001, 0]} scale={[1, 2.3, 1]}><torusGeometry args={[r, 0.0005, 6, 20]} /><meshStandardMaterial color={['#c5cad2', '#d8342c', '#3f7fae'][i % 3]} metalness={0.7} roughness={0.3} /></mesh>)}
    </Mov>
  );
}

// ── Горизонталь лақтыру
function ThrowScene({ sim }: A<ThrowSim>) {
  const H = useLab((s) => s.params.H), hr = useLab((s) => s.params.hr), x0 = -0.24, r = 0.009;
  const curve = useMemo(() => new THREE.CubicBezierCurve3(new THREE.Vector3(-0.17, hr, 0), new THREE.Vector3(-0.1, hr * 0.35, 0), new THREE.Vector3(-0.08, 0, 0), new THREE.Vector3(0, 0, 0)), [hr]);
  const rail = useMemo(() => new THREE.TubeGeometry(curve, 40, 0.0022, 8), [curve]);
  useEffect(() => () => rail.dispose(), [rail]);
  const pos = (): P3 => {
    const p = P(), t = sim.phase === 'ready' ? 0 : sim.t, q = Math.max(0, t - sim.roll);
    if (sim.phase === 'ready' || t < sim.roll) { const k = curve.getPoint(Math.min(1, (t / sim.roll) ** 1.6)); return [x0 + k.x, H + k.y + r + 0.002, 0]; }
    const tt = Math.min(q, sim.fall(p)); return [x0 + sim.v0(p) * tt, H + r + 0.002 - 0.5 * 9.81 * tt * tt, 0];
  };
  return (
    <group>
      <Box at={[x0 - 0.09, H - 0.006, 0]} s={[0.18, 0.012, 0.09]} c="#a56d3c" /><Box at={[x0 - 0.13, H / 2 - 0.006, 0]} s={[0.022, H - 0.012, 0.022]} c="#8f98a3" metal={0.7} /><Box at={[x0 - 0.13, 0.006, 0]} s={[0.1, 0.012, 0.1]} c="#2b2f3a" />
      {[-0.005, 0.005].map((z) => <mesh key={z} geometry={rail} position={[x0, H, z]} castShadow><meshStandardMaterial color="#c5cad2" metalness={0.85} roughness={0.25} /></mesh>)}
      <Box at={[0.13, 0.001, 0]} s={[0.56, 0.002, 0.1]} c="#f1efe8" rough={0.9} />
      <FlatRuler at={[x0, 0.006, 0.075]} len={0.6} w={0.03} major={5} minor={1} />
      <Mov get={(q) => { q.position.set(...pos()); }}><Ball at={[0, 0, 0]} r={r} /></Mov>
      {Array.from({ length: 11 }, (_, i) => <Mov key={i} get={(q) => { const p = P(), t = ((i + 1) / 11) * sim.fall(p); q.visible = sim.phase !== 'ready' && sim.t - sim.roll >= t - 1e-3; q.position.set(x0 + sim.v0(p) * t, H + r - 0.5 * 9.81 * t * t, 0); }}><mesh><sphereGeometry args={[0.0032, 12, 10]} /><meshBasicMaterial color="#ffb347" /></mesh></Mov>)}
      <Mov get={(q) => { q.visible = sim.phase === 'done'; q.position.set(x0 + sim.l(P()), 0.0026, 0); }}><mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.006, 24]} /><meshBasicMaterial color="#1b1d23" /></mesh><Box at={[0, 0, 0.045]} s={[0.0012, 0.001, 0.08]} c="#e5322b" /></Mov>
    </group>
  );
}

// ── Толқын ваннасы
function RippleScene({ sim }: A<RippleSim>) {
  const W = 0.5, D = 0.26, geo = useMemo(() => { const q = new THREE.PlaneGeometry(W, D, 260, 1); q.rotateX(-Math.PI / 2); return q; }, []), t = useRef(0);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((_, dt) => {
    const p = P(), lam = sim.v(p) / p.nu, a = geo.attributes.position; t.current += Math.min(dt, 0.05) * 0.7;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i) + W / 2; a.setY(i, 0.0024 * Math.min(1, lam / 0.05) * Math.sin(2 * Math.PI * (x / lam - t.current * Math.max(0.6, p.nu / 6)))); }
    a.needsUpdate = true; geo.computeVertexNormals();
  });
  const lam = () => sim.v(P()) / P().nu;
  return (
    <group>
      <Box at={[0, 0.006, 0]} s={[W + 0.02, 0.004, D + 0.02]} c="#dfe9ec" /><Box at={[0, 0.016, -D / 2 - 0.006]} s={[W + 0.02, 0.024, 0.006]} c="#c9d6da" /><Box at={[0, 0.013, D / 2 + 0.006]} s={[W + 0.02, 0.018, 0.006]} c="#c9d6da" />
      {[-1, 1].map((s) => <Box key={s} at={[s * (W / 2 + 0.006), 0.016, 0]} s={[0.006, 0.024, D]} c="#c9d6da" />)}
      <mesh geometry={geo} position={[0, 0.018, 0]} receiveShadow><meshStandardMaterial color="#3f9bc9" metalness={0.25} roughness={0.12} side={THREE.DoubleSide} /></mesh>
      <Mov get={(q) => { q.position.y = 0.024 + 0.0025 * Math.sin(-2 * Math.PI * t.current * Math.max(0.6, P().nu / 6)); }}><Box at={[-W / 2 + 0.006, 0, 0]} s={[0.006, 0.02, D - 0.02]} c="#d8342c" /><Box at={[-W / 2 - 0.02, 0.03, 0]} s={[0.05, 0.03, 0.05]} c="#2b2f3a" /></Mov>
      <FlatRuler at={[-W / 2 + 0.03, 0.026, D / 2 + 0.012]} len={0.4} w={0.03} major={5} minor={1} />
      <Mov get={(q) => { const L = 3 * lam(); q.position.x = -W / 2 + 0.03 + L / 2; q.children[0].scale.x = L; q.children[1].position.x = -L / 2; q.children[2].position.x = L / 2; }}>
        <mesh position={[0, 0.034, D / 2 + 0.012]}><boxGeometry args={[1, 0.0022, 0.0022]} /><meshBasicMaterial color="#e5322b" /></mesh>
        {[0, 1].map((k) => <mesh key={k} position={[0, 0.034, D / 2 - 0.02]}><boxGeometry args={[0.0018, 0.002, 0.07]} /><meshBasicMaterial color="#e5322b" /></mesh>)}
      </Mov>
    </group>
  );
}

const s = (view: XScene['view'], K: unknown): XScene => ({ view, C: K as (p: { sim: Simulation }) => ReactNode });
export const SCENES7: Record<string, XScene> = {
  'g7-1': s({ camera: [0.05, 0.19, 0.36], target: [0, 0.035, 0] }, BoxScene),
  'g7-2': s({ camera: [0, 0.2, 0.36], target: [0, 0.0, -0.01] }, RowScene),
  'g7-3': s({ camera: [0.02, 0.24, 0.66], target: [-0.01, 0.1, 0] }, DensityScene),
  'g7-7': s({ camera: [0.08, 0.2, 0.62], target: [0.03, 0.105, 0] }, FloatScene),
  'g7-8': s({ camera: [0.12, 0.27, 0.78], target: [-0.01, 0.2, 0] }, PlumbScene),
  'g8-1': s({ camera: [0.02, 0.27, 0.58], target: [0.01, 0.085, 0] }, MixScene),
  'g8-2': s({ camera: [0.02, 0.27, 0.58], target: [0.01, 0.085, 0] }, IceScene),
  'g8-8': s({ camera: [0, 0.5, 0.32], target: [0, 0, 0.005] }, MagnetScene),
  'g8-9': s({ camera: [0.06, 0.24, 0.6], target: [0.02, 0.12, 0], wide: true }, ElectroScene),
  'g9-2': s({ camera: [0.05, 0.38, 1.15], target: [-0.02, 0.23, 0] }, ThrowScene),
  'g9-4': s({ camera: [0, 0.36, 0.56], target: [0, 0.01, 0.02], wide: true }, RippleScene),
};
