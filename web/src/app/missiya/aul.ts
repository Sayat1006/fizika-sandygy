import * as THREE from 'three';
import { house, newMats } from '../el/kinds';
import type { Shot, Stage, World } from '../sahna/engine';
import { Dots, canvasTex, lathe, mesh, rnd, std } from '../sahna/gfx';
import { person } from '../sahna/people';
import { stars } from '../sahna/sky';
import { SQ, STREETS, amps, bright, stateOf, type State } from './ohm';

/* Түнгі ауыл: ортада алаң (сынып заңды сонда табады), төрт көше (төрт топтың есебі), төбеде күн станциясы */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), cl = (x: number) => Math.min(1, Math.max(0, x)), sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const cyl = (r: number, R: number, h: number, n = 16) => new THREE.CylinderGeometry(r, R, h, n), cube = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), ball = (r: number) => new THREE.SphereGeometry(r, 20, 14);
const CX = [-5.2, 5.2, -5.2, 5.2], CZ = [1.4, 1.4, -6, -6], SZ = 7.2;
const H = (x: number, z: number) => 1.7 * sm(-1.6, -3.8, z) + 1.9 * sm(-9, -12.5, z) + sm(10, 17, Math.abs(x)) * (0.5 + 0.7 * Math.sin(x * 0.4 + z * 0.3)) - 0.25 * sm(9.5, 15, z);

interface Line { goal: number; cur: number; I: number; t: number; state: State; lamps: { m: THREE.MeshBasicMaterial; pool: THREE.MeshBasicMaterial; p: THREE.Vector3; b: number; dead: boolean }[]; win: THREE.MeshBasicMaterial; w: number; light: THREE.PointLight; path: THREE.CurvePath<THREE.Vector3>; norm: number }
export interface Api {
  /** алаңның тізбегі */ sq(U: number, R: number): void; amps(): number;
  /** көшеге ток беру; null — өшіру (шамдарын ауыстырғанда) */ feed(i: number, I: number | null): void;
  /** миссияның барысы: қадам ауысса да сақталады */ mem: { up: number[]; dn: number[]; st: { v: number; I: number; state: State; tries: number }[]; end: number };
}

export function make(): Stage<Api> {
  const M = newMats(), group = new THREE.Group(), off = C('#20284a'), warm = C('#ffc05c'), c = new THREE.Color(), anchors: Record<string, THREE.Vector3> = {};
  // ── жер
  const geo = new THREE.PlaneGeometry(90, 64, 120, 84).rotateX(-Math.PI / 2).toNonIndexed(), P = geo.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) P.setY(i, H(P.getX(i), P.getZ(i)) + 0.05 * Math.sin(P.getX(i) * 3.1) * Math.cos(P.getZ(i) * 2.7));
  for (let i = 0; i < P.count; i += 3) { const x = P.getX(i), z = P.getZ(i), way = (Math.abs(x) < 0.95 && z > -10.5 && z < 12) || CZ.some((q) => Math.abs(z - q - 1.15) < 0.7 && Math.abs(x) < 9) || Math.hypot(x, z - SZ) < 3; c.set(way ? '#8d7a68' : rnd() > 0.5 ? '#55703f' : '#4a6640'); c.offsetHSL(0, 0, (rnd() - 0.5) * 0.035); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); land.receiveShadow = true; group.add(land);
  // ── таулар, ай, жұлдыздар
  const mt = std('#39406f', 1, 0, { flatShading: true }), sn = std('#aab4dc', 1, 0, { flatShading: true }); for (let i = 0; i < 11; i++) { const h = 9 + 7 * Math.abs(Math.sin(i * 2.3)), x = (i - 5) * 9.5, z = -38 - 5 * Math.cos(i * 1.7), a = mesh(new THREE.ConeGeometry(h * 0.95, h, 7), mt, x, h / 2 - 1, z, false), b = mesh(new THREE.ConeGeometry(h * 0.3, h * 0.31, 7), sn, x, h * 0.86 - 1, z, false); a.rotation.y = b.rotation.y = i; group.add(a, b); }
  const st = stars(900, 120); group.add(st.obj); const moon = new THREE.Mesh(ball(2.3), new THREE.MeshBasicMaterial({ color: C('#fff1cf').multiplyScalar(1.25) })); moon.position.set(17, 21, -58); group.add(moon);
  const key = new THREE.DirectionalLight('#9db0ff', 1.5); key.position.set(14, 20, 12); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.05; Object.assign(key.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, near: 4, far: 60 }); group.add(key, new THREE.HemisphereLight('#6f80d8', '#2a2748', 1.15));
  const put = (o: THREE.Object3D, x: number, z: number, k = 1, ry = 0) => { o.position.set(x, H(x, z), z); o.scale.setScalar(k); o.rotation.y = ry; group.add(o); return o; };
  // ── шам бағаны
  const spot = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const lamp = (x: number, z: number, k = 1): Line['lamps'][0] => {
    const o = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: off }), pool = new THREE.MeshBasicMaterial({ map: spot, color: C('#ffb65a'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    o.add(mesh(cyl(0.05, 0.08, 2.1, 10), M.dark, 0, 1.05), mesh(cyl(0.16, 0.16, 0.12, 12), M.dark, 0, 0.06), mesh(ball(0.21), m, 0, 2.28, 0, false), mesh(new THREE.ConeGeometry(0.3, 0.17, 18), M.dark, 0, 2.52)); put(o, x, z, k);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), pool); g.position.set(x, H(x, z) + 0.14, z); group.add(g); return { m, pool, p: V(x, H(x, z) + 2.28 * k, z), b: 0, dead: false };
  };
  // ── тоқ желісі: станциядан ортамен түседі, әр көшеге тарайды
  const poles = [-10.6, -7.2, -3.6, 0.2, 4].map((z) => V(-1.35, H(-1.35, z) + 2.9, z)); poles.forEach((p) => { const o = new THREE.Group(); o.add(mesh(cyl(0.06, 0.09, 3, 8), M.brown, 0, 1.5), mesh(cube(0.9, 0.08, 0.08), M.brown, 0, 2.8)); put(o, p.x, p.z); });
  const sag = (a: THREE.Vector3, b: THREE.Vector3) => { const m = a.clone().lerp(b, 0.5); m.y -= a.distanceTo(b) * 0.07; return new THREE.QuadraticBezierCurve3(a, m, b); };
  const wire = (pts: THREE.Vector3[], from: number) => { const q = new THREE.CurvePath<THREE.Vector3>(); for (let i = 0; i < pts.length - 1; i++) { const s = sag(pts[i], pts[i + 1]); q.add(s); if (i >= from) group.add(new THREE.Mesh(new THREE.TubeGeometry(s, 14, 0.022, 5), M.dark)); } return q; };
  const win = () => new THREE.MeshBasicMaterial({ color: off });
  const line = (lamps: Line['lamps'], w: THREE.MeshBasicMaterial, at: THREE.Vector3, path: Line['path'], norm: number): Line => { const light = new THREE.PointLight('#ffb866', 0, 13, 1.3); light.position.copy(at); group.add(light); return { goal: 0, cur: 0, I: 0, t: 9, state: 'off', lamps, win: w, w: 0, light, path, norm }; };
  // ── алаң: шаңырақ ескерткіші, реттегіш қорап
  const lines: Line[] = [], ring = new THREE.Group(), gold = std('#c98a2c', 0.4, 0.5); ring.add(mesh(new THREE.TorusGeometry(0.85, 0.08, 10, 40), gold)); for (const d of [-0.28, 0, 0.28]) for (const r of [0.6, -0.6]) { const b = mesh(cyl(0.03, 0.03, 1.62 - Math.abs(d), 6), gold, d * Math.cos(r), d * Math.sin(r) * -1); b.rotation.z = r; ring.add(b); } const mon = new THREE.Group(); ring.position.y = 2.15; mon.add(mesh(cyl(0.9, 1.1, 0.3, 28), M.white, 0, 0.15), mesh(cyl(0.16, 0.3, 1.1, 16), M.white, 0, 0.8), ring); put(mon, 0.2, SZ);
  const cab = new THREE.Group(), cw = win(); cab.add(mesh(cube(0.95, 1.25, 0.5), std('#2f6d5c', 0.6), 0, 0.72), mesh(cube(0.6, 0.36, 0.04), cw, 0, 1.02, 0.26, false), mesh(cyl(0.14, 0.14, 0.08, 20).rotateX(Math.PI / 2), M.red, 0, 0.52, 0.28)); put(cab, 2.7, SZ + 1.2, 1, -0.2); anchors.box = V(2.7, H(2.7, SZ) + 1.5, SZ + 1.2);
  { const ls = [lamp(-2.4, SZ + 0.6), lamp(-1.3, SZ - 1.6), lamp(1.7, SZ - 1.5), lamp(2.6, SZ + 0.1)]; lines.push(line(ls, cw, V(0.2, 3, SZ + 1.6), wire([...poles, ls[1].p.clone().setY(ls[1].p.y + 0.3), ls[0].p.clone().setY(ls[0].p.y + 0.3)], poles.length - 1), SQ.norm)); wire([ls[1].p, ls[2].p, ls[3].p].map((p) => p.clone().setY(p.y + 0.3)), 0); anchors.sq = V(0.2, 3.4, SZ); }
  // ── төрт көше
  const walls = ['#e8dcc6', '#c9d6dd', '#e2c3a4', '#d5cfe0'].map((x) => std(x, 0.85)), roofs = ['#9c3f33', '#3f5c7d', '#6b4a3a'].map((x) => std(x, 0.8)), folk: { q: ReturnType<typeof person>; s: number; x: number; z: number; o: number }[] = [];
  const yurt = (w: THREE.Material) => { const o = new THREE.Group(); o.add(mesh(cyl(1, 1, 0.8, 28), M.white, 0, 0.4), mesh(lathe([[1.06, 0.78], [0.86, 1.02], [0.55, 1.28], [0.24, 1.42], [0, 1.44]], 28), std('#efe2cd', 0.85)), mesh(cyl(1.03, 1.03, 0.12, 28), M.red, 0, 0.76), mesh(cube(0.42, 0.58, 0.06), w, 0, 0.3, 0.99, false)); return o; };
  STREETS.forEach((S, i) => {
    const x = CX[i], z = CZ[i], w = win(), dir = Math.sign(x), hs = (n: number, dx: number, k = 1.15) => put(house(w, walls[(n + i) % 4], roofs[(n + i) % 3], n % 2 === 0), x + dx, z - 1.1 + Math.sin(n * 5 + i) * 0.2, k, Math.sin(n * 7 + i) * 0.15);
    if (i === 0) { const o = new THREE.Group(); o.add(mesh(cube(3.5, 1.7, 1.5), walls[0], 0, 0.85), mesh(cube(3.7, 0.16, 1.7), M.red, 0, 1.76), mesh(cube(1, 0.65, 1.6), walls[0], 0, 2.1), mesh(cube(1.15, 0.12, 1.75), M.red, 0, 2.46), mesh(cube(0.55, 0.85, 0.05), w, 0, 0.45, 0.77, false), mesh(cyl(0.02, 0.02, 1.2, 6), M.steel, 0, 3), mesh(cube(0.6, 0.32, 0.02), std('#2aa9c9', 0.7), 0.31, 3.42)); for (const a of [-1.4, -0.8, 0.8, 1.4]) for (const b of [0.5, 1.2]) o.add(mesh(cube(0.34, 0.36, 0.05), w, a, b, 0.77, false)); put(o, x - 0.8, z - 1.2); hs(1, 2.4); }
    else if (i === 1) { const o = new THREE.Group(); o.add(mesh(cube(3, 1.7, 1.5), M.white, 0, 0.85), mesh(cube(3.2, 0.14, 1.7), M.blue, 0, 1.76), mesh(cube(0.6, 0.85, 0.05), w, 0, 0.45, 0.77, false), mesh(cube(0.2, 0.62, 0.08), M.red, 0, 2.16, 0.6), mesh(cube(0.62, 0.2, 0.08), M.red, 0, 2.16, 0.6)); for (const a of [-1.05, 1.05]) for (const b of [0.5, 1.2]) o.add(mesh(cube(0.5, 0.36, 0.05), w, a, b, 0.77, false)); put(o, x + 0.7, z - 1.2); hs(2, -2.2); }
    else if (i === 2) for (let n = 0; n < 3; n++) put(yurt(w), x + (n - 1) * 2.5, z - 1.1 - (n % 2) * 0.4, 1.05, (n - 1) * -0.12);
    else for (let n = 0; n < 3; n++) hs(n, (n - 1) * 2.4);
    const ls = [0, 1, 2, 3].map((n) => lamp(x - dir * (3.1 - n * 2.05), z + 2.05)), top = ls.map((l) => l.p.clone().setY(l.p.y + 0.3)), k = i < 2 ? 3 : 1, feeder = poles.slice(0, k + 1);
    lines.push(line(ls, w, V(x, H(x, z) + 2.9, z + 1.6), wire([...feeder, ...top], k), S.norm)); anchors['s' + i] = V(x, H(x, z) + 3.4, z - 0.8);
    for (let n = 0; n < 3; n++) { const q = person(['#d9543a', '#2f7dbd', '#e0a83a', '#6a9b4a'][(n + i) % 4], '#2c3550'); q.g.scale.setScalar(0.52); group.add(q.g); folk.push({ q, s: i + 1, x: x + (n - 1) * 1.7, z: z + 1.2, o: n * 0.5 + i }); }
  });
  // ── күн станциясы
  for (let i = 0; i < 8; i++) { const o = new THREE.Group(), p = mesh(cube(1.9, 0.07, 1.2), std('#1d3f7a', 0.25, 0.5), 0, 0.85); p.rotation.x = 0.6; o.add(p, mesh(cyl(0.05, 0.05, 0.8, 8), M.steel, 0, 0.4)); put(o, (i % 4) * 2.3 - 5.6 + (i % 4 > 1 ? 4.2 : 0), -13 - Math.floor(i / 4) * 1.9); }
  const hut = win(); hut.color.copy(C('#7fd0ff').multiplyScalar(1.4)); put(house(hut, walls[1], roofs[1], false), 0.6, -12.3, 1.2); anchors.plant = V(0, H(0, -12.5) + 2.6, -12.5);
  // ── шыршалар
  const sp: [number, number, number][] = []; for (let i = 0; i < 900 && sp.length < 120; i++) { const x = (rnd() - 0.5) * 60, z = 10 - rnd() * 32; if (Math.abs(x) < 9.6 && z > -17) continue; sp.push([x, z, 0.8 + rnd() * 1.1]); } sp.push([-9.1, 3.5, 0.7], [9.2, 3.2, 0.8], [-6.6, 6.6, 0.6], [4.6, 5.8, 0.6], [2.2, -3.2, 0.6]);
  const ob = new THREE.Object3D(), tm = std('#2f5a45', 1, 0, { flatShading: true }); for (const [y, r, h] of [[0.75, 0.62, 1.3], [1.45, 0.46, 1.1]]) { const im = new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 7), tm, sp.length); sp.forEach(([x, z, s], i) => { ob.position.set(x, H(x, z) + y * s, z); ob.rotation.y = x; ob.scale.setScalar(s); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.castShadow = true; group.add(im); }
  // ── ток, шам сәулесі, ұшқын
  const PN = 26, run = new Dots(PN * 5, true, 0.6), ph = lines.map(() => 0), all = lines.flatMap((l) => l.lamps), halo = new Dots(all.length, true, 1), spark = new Dots(140, true, 0.7), sv = Array.from({ length: 140 }, () => V(0, 0, 0)), life = new Float32Array(140); let si = 0;
  all.forEach((l, i) => l.p.toArray(halo.pos, i * 3)); group.add(run.obj, halo.obj, spark.obj);
  const burst = (p: THREE.Vector3, n: number) => { for (let k = 0; k < n; k++) { const i = si++ % 140; p.toArray(spark.pos, i * 3); sv[i].set(rnd() - 0.5, rnd() * 0.9 + 0.1, rnd() - 0.5).multiplyScalar(4.6); life[i] = 0.7 + rnd() * 0.7; } };

  const setI = (l: Line, I: number) => { l.goal = Number.isFinite(I) ? I : 1e6; l.state = stateOf(l.goal, l.norm); l.t = 0; l.lamps.forEach((x) => { x.dead = false; }); };
  const world: World = { group, dots: [run, halo, spark, st], anchors, bg: '#0b1030', fog: ['#141a42', 40, 120], shadows: 'once', minY: 1.2, update(t, dt) {
    lines.forEach((l, li) => {
      l.t += dt; l.cur += (l.goal - l.cur) * (1 - Math.exp(-dt * 5)); let sum = 0;
      l.lamps.forEach((x, n) => {
        const T = l.t - n * 0.22; let b = T < 0 ? x.b : bright(l.goal, l.norm);
        if (l.state === 'burn') { b = T < 0 ? 0 : 1 + T * 2.6; if (T > 0.55 && !x.dead) { x.dead = true; burst(x.p, 16); } if (x.dead) b = 0; } // алдымен жарқ етеді, сосын күйеді
        if (l.state === 'hot') b *= 1 + 0.08 * Math.sin(t * 23 + n);
        x.b += (b - x.b) * (1 - Math.exp(-dt * (x.dead ? 30 : 7))); sum += x.b / l.lamps.length;
        const k = x.b; c.copy(off).lerp(warm, cl(k * 1.6)).multiplyScalar(1 + 1.9 * k); if (k < 0.5) c.lerp(C('#b8401a'), cl(k * 5) * (1 - k * 2)); if (k > 1.15) c.lerp(C('#dfe9ff').multiplyScalar(4), cl((k - 1.15) * 2)); if (x.dead) c.set('#120d0c'); x.m.color.copy(c); x.pool.opacity = cl(k * 0.62);
        const h = all.indexOf(x); halo.size[h] = 1.3 + k * 1.1; warm.toArray(halo.col, h * 3); halo.alpha[h] = Math.min(0.85, k * 0.5);
      });
      const wOn = l.state === 'ok' ? sm(0.9, 1.8, l.t) : l.state === 'hot' ? 1 : l.state === 'dim' ? 0.45 * cl(sum) : 0; l.w += (wOn - l.w) * (1 - Math.exp(-dt * 6)); l.win.color.copy(off).lerp(C('#ffca6e').multiplyScalar(2.1), l.w); l.light.intensity = Math.min(1.8, sum) * 17 + l.w * 5;
      const q = l.state === 'burn' && l.lamps[3].dead ? 0 : Math.min(1.5, l.cur / l.norm); ph[li] = (ph[li] + dt * 0.16 * Math.min(1.5, q)) % 1;
      for (let i = 0; i < PN; i++) { const j = li * PN + i, u = (i / PN + ph[li]) % 1; l.path.getPointAt(u, ob.position); ob.position.toArray(run.pos, j * 3); run.size[j] = 0.18; run.col.set([1, 0.85, 0.4], j * 3); run.alpha[j] = cl(q * 2.5) * 0.95; }
    });
    folk.forEach((f) => { const l = lines[f.s], k = l.state === 'ok' ? sm(1.4, 2.6, l.t) : 0; f.q.g.visible = k > 0.01; const z = f.z - 1.3 * (1 - k); f.q.g.position.set(f.x, H(f.x, f.z) + Math.abs(Math.sin(t * 5 + f.o)) * 0.14 * k, z); f.q.g.rotation.y = -Math.PI / 2 + 0.2 * Math.sin(f.o * 3); f.q.a.forEach((a, n) => { a.rotation.x = 0.3 * k * (n ? -1 : 1); a.rotation.z = Math.PI * 0.84 * k * (0.9 + 0.12 * Math.sin(t * 9 + f.o + n)); }); });
    for (let i = 0; i < 140; i++) { life[i] = Math.max(0, life[i] - dt); sv[i].y -= dt * 6; for (let k = 0; k < 3; k++) spark.pos[i * 3 + k] += sv[i].getComponent(k) * dt; spark.size[i] = 0.13; spark.col.set([1, 0.62, 0.2], i * 3); spark.alpha[i] = cl(life[i] * 2); }
    run.flush(); halo.flush(); spark.flush(); ring.rotation.y = Math.sin(t * 0.3) * 0.25;
  } };
  const shots: Record<string, Shot> = { all: { w: 'v', p: [0, 11.5, 27], at: [0, 0.8, -0.5], shift: 0.19 }, sq: { w: 'v', p: [0.4, 4, SZ + 11], at: [0.2, 1.5, SZ], shift: 0.2 }, wide: { w: 'v', p: [0, 9, 29], at: [0, 2.6, -1], shift: 0.19 } };
  STREETS.forEach((_, i) => { const y = H(CX[i], CZ[i]); shots['s' + i] = { w: 'v', p: [CX[i] * 0.94, y + (i > 1 ? 4.9 : 4.3), CZ[i] + (i > 1 ? 12.4 : 13.2)], at: [CX[i], y + 1.3, CZ[i]], shift: 0.2 }; });
  setI(lines[0], amps(SQ.U, SQ.stuck));
  return { worlds: { v: world }, shots, api: { sq: (U, R) => setI(lines[0], amps(U, R)), amps: () => lines[0].cur, feed: (i, I) => setI(lines[i + 1], I ?? 0), mem: { up: [], dn: [], st: STREETS.map(() => ({ v: 0, I: 0, state: 'off' as State, tries: 0 })), end: 0 } } };
}
