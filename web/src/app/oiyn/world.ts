import * as THREE from 'three';
import { Dots, canvasTex, lathe, mesh, rnd, std } from '../sahna/gfx';
import { person } from '../sahna/people';
import type { Stage, World } from '../sahna/engine';
import { C, V, ball, cl, cube, cyl, field } from '../missiya/set';
import { BOAT, ROUNDS, WALL, type Flight } from './rounds';

/* Дала: сол жақта зеңбірек, оң жақта нысана. 1 м = 0,2 бірлік, бәрі нақты масштабта. */
const S = 0.2, X0 = -8, Z = 7.2, MAX = 40, TR = 46;
export interface Api { round(i: number): void; load(colors: string[]): void; fire(f: (Flight | null)[]): void; done(): boolean; calm(): void }

export function make(): Stage<Api> {
  const wheelM = std('#5a3b26', 0.85), iron = std('#3c4252', 0.35, 0.8), brass = std('#d8a23c', 0.35, 0.7), white = std('#f6f0e4', 0.8), red = std('#c8402f', 0.7), stone = std('#a89a8c', 0.95, 0, { flatShading: true }), wood = std('#8a5c38', 0.85);
  const g = new THREE.Group(), idle = { g: new THREE.Group(), top: 0, feed() {}, tick() {} };
  let tick: (t: number, dt: number) => void = () => {};
  const st = field({ mood: 'dawn', up: 0, bare: true }, (c) => (c.slot ? { ...idle, g: new THREE.Group() } : { g, top: 0, feed() {}, tick: (t, dt) => tick(t, dt) }));
  const world = st.worlds.m as World, A = world.anchors, O = g.position, P = (m: number, h: number, z = 0) => V(X0 + m * S, h * S, z), W = (m: number, h: number, z = 0) => P(m, h, z).add(O);

  // ── зеңбірек
  const gun = new THREE.Group(), barrel = new THREE.Group(), prof: [number, number][] = [[0, -0.42], [0.2, -0.4], [0.27, -0.24], [0.25, 0.1], [0.2, 0.75], [0.17, 1.05], [0.23, 1.1], [0.23, 1.2], [0.15, 1.22], [0.12, 1.1]];
  barrel.add(mesh(lathe(prof, 32), iron)); for (const y of [-0.1, 0.35, 0.75]) { const r = mesh(new THREE.TorusGeometry(0.255 - y * 0.055, 0.028, 8, 32).rotateX(Math.PI / 2), brass, 0, y); barrel.add(r); }
  for (const z of [-0.36, 0.36]) { const w = new THREE.Group(); w.add(mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 36), wheelM), mesh(cyl(0.09, 0.09, 0.14, 16).rotateX(Math.PI / 2), brass)); for (let i = 0; i < 4; i++) { const s = mesh(cube(0.78, 0.05, 0.05), wheelM); s.rotation.z = (i * Math.PI) / 4; w.add(s); } w.position.set(-0.05, 0.42, z); gun.add(w); }
  const tail = mesh(cube(1.15, 0.12, 0.3), wheelM, -0.6, 0.24); tail.rotation.z = 0.24; barrel.position.y = 0.46; gun.add(tail, barrel, mesh(cyl(0.05, 0.05, 0.8, 10).rotateX(Math.PI / 2), iron, -0.05, 0.42)); gun.position.set(X0 - 0.35, 0, 0); g.add(gun);
  for (let i = 0; i < 6; i++) g.add(mesh(ball(0.13), iron, X0 - 1.7 + (i % 3) * 0.26 + (i > 2 ? 0.13 : 0), 0.13 + (i > 2 ? 0.2 : 0), 0.9 - (i > 2 ? 0.08 : 0)));

  // ── раундтың заттары
  const props = ROUNDS.map(() => { const o = new THREE.Group(); g.add(o); return o; });
  const face = canvasTex(256, 256, (c) => { ['#c8402f', '#fff7ea', '#c8402f', '#fff7ea', '#ffb52e'].forEach((h, i) => { c.fillStyle = h; c.beginPath(); c.arc(128, 128, 126 - i * 26, 0, 7); c.fill(); }); });
  const disc = (m: number, k = 1) => { const o = new THREE.Group(), top = new THREE.Mesh(new THREE.CircleGeometry(0.95 * k, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: face, roughness: 0.8 })); top.position.y = 0.17; top.receiveShadow = true; const pole = mesh(cyl(0.03, 0.035, 1.5, 8), white, 0, 0.75, -0.95), fl = mesh(cube(0.62, 0.34, 0.02), red, 0.31, 1.32, -0.95); o.add(mesh(cyl(0.98 * k, 1.04 * k, 0.16, 40), wood, 0, 0.08), top, pole, fl); o.position.copy(P(m, 0)); return o; };
  props[0].add(disc(40)); props[1].add(disc(ROUNDS[1].target[0]));
  for (let r = 0; r < 8; r++) for (let i = 0; i < 9; i++) { const h = (WALL.h * S) / 8, b = mesh(cube(0.34, h * 0.95, 0.4), stone, X0 + WALL.x * S, h * (r + 0.5), (i - 4) * 0.42 + (r % 2 ? 0.2 : 0)); b.rotation.y = (rnd() - 0.5) * 0.06; props[1].add(b); }
  const ringM = new THREE.MeshBasicMaterial({ color: C('#ffd36b').multiplyScalar(1.5) });
  for (const [i, r] of [[2, 1], [3, 0.95]]) { const [x, y] = ROUNDS[i].target, t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.075, 12, 60), ringM); if (i === 3) t.rotation.y = Math.PI / 2.6; t.position.copy(P(x, y)); props[i].add(t); if (i === 3) for (const z of [-1, 1]) props[i].add(mesh(cyl(0.05, 0.08, y * S + 0.4, 10), wood, X0 + x * S, (y * S) / 2, z * 1.12)); else props[i].add(mesh(cyl(0.012, 0.012, y * S - r, 6), white, X0 + x * S, (y * S - r) / 2, 0, false)); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(13, 9, 60, 40).rotateX(-Math.PI / 2), std('#2f86b8', 0.18, 0.15, { flatShading: true, transparent: true, opacity: 0.94 })); water.position.set(X0 + 100 * S - 6.5 + 1.2, 0.13, -0.6); props[4].add(water);
  const wp = water.geometry.attributes.position, shore = mesh(cube(0.5, 0.3, 9.4), std('#d9bf8a', 1), water.position.x - 6.6, 0.02, -0.6); props[4].add(shore);
  const boat = new THREE.Group(), hull = new THREE.Shape(); hull.moveTo(-1.15, 0.42); hull.quadraticCurveTo(-0.8, -0.1, -0.3, -0.12); hull.lineTo(0.7, -0.12); hull.quadraticCurveTo(0.95, 0.1, 0.95, 0.38); hull.closePath();
  const hm = mesh(new THREE.ExtrudeGeometry(hull, { depth: 0.8, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.08, bevelSegments: 2 }).translate(0, 0, -0.4), wood), sail = new THREE.Shape(); sail.moveTo(0, 0); sail.quadraticCurveTo(-0.75, 0.6, 0, 1.6); sail.closePath();
  boat.add(hm, mesh(cyl(0.03, 0.04, 2, 8), wheelM, 0.1, 1.2), mesh(new THREE.ExtrudeGeometry(sail, { depth: 0.02, bevelEnabled: false }), white, 0.06, 0.5, 0), mesh(cube(2, 0.09, 0.98), red, -0.05, 0.36)); props[4].add(boat);
  // ── көрермендер
  const crowd = Array.from({ length: 7 }, (_, i) => { const q = person(['#d9543a', '#2f7dbd', '#e0a83a', '#6a9b4a'][i % 4], '#2c3550'); q.g.scale.setScalar(0.5); q.g.position.set(X0 - 2.6 + (i % 4) * 0.62, 0, -1.7 - (i % 2) * 0.55); q.g.rotation.y = Math.PI / 2; g.add(q.g); return q; });

  // ── доптар, іздері, шаң, жарқыл
  const balls = Array.from({ length: MAX }, () => { const m = new THREE.Mesh(ball(1), std('#fff', 0.35, 0.1)); m.castShadow = true; m.visible = false; g.add(m); return m; });
  const trail = new Dots(MAX * TR, false, 0.25), fx = new Dots(520, false, 1), glow = new Dots(420, true, 0.8), smoke = new Dots(40, false, 1), life = new Float32Array(520), gl = new Float32Array(420), fv = Array.from({ length: 520 }, () => V(0, 0, 0)), gv = Array.from({ length: 420 }, () => V(0, 0, 0)), sl = new Float32Array(40); let fi = 0, gi = 0;
  g.add(trail.obj, fx.obj, glow.obj, smoke.obj); world.dots!.push(trail, fx, glow, smoke);
  const puff = (p: THREE.Vector3, hex: string, n: number, up: number) => { const c = C(hex); for (let k = 0; k < n; k++) { const i = fi++ % 520; p.toArray(fx.pos, i * 3); c.toArray(fx.col, i * 3); fv[i].set((rnd() - 0.5) * 2.2, rnd() * up, (rnd() - 0.5) * 2); life[i] = 0.8 + rnd() * 0.5; } };
  const spark = (p: THREE.Vector3, hex: string, n: number, v: number) => { const c = C(hex).multiplyScalar(1.3); for (let k = 0; k < n; k++) { const i = gi++ % 420, a = rnd() * 6.283, b = rnd() * 2 - 1, r = Math.sqrt(1 - b * b); p.toArray(glow.pos, i * 3); c.toArray(glow.col, i * 3); gv[i].set(Math.cos(a) * r, b, Math.sin(a) * r).multiplyScalar(v * (0.75 + rnd() * 0.35)); gl[i] = 1 + rnd() * 0.5; } };
  const col = Array.from({ length: MAX }, () => new THREE.Color()); let n = 0, ri = 0, fl: (Flight | null)[] = [], T = -1, hit: boolean[] = [], last = 0, shot = new Set<number>(), size = 0.2;
  const lane = (i: number) => (n < 2 ? 0 : (i / (n - 1) - 0.5) * Math.min(1.9, 0.32 * n));
  const pos = (f: Flight, i: number, t: number) => P(f.v * f.cos * t, Math.max(0, f.v * f.sin * t - 5 * t * t), lane(i)).add(V(0, size * 0.8, 0));
  const wipe = () => { T = -1; fl = []; trail.alpha.fill(0); trail.flush(); balls.forEach((b) => { b.visible = false; }); for (let i = 0; i < MAX; i++) delete A['b' + i]; };
  const api: Api = {
    round(i) { ri = i; wipe(); props.forEach((p, k) => { p.visible = k === i; }); boat.position.set(X0 + BOAT.from * S, 0.22, 0); const r = ROUNDS[i], [x, y] = r.target;
      for (const k of ['target', 'wall', 'mid']) delete A[k];
      A.gun = W(0, 9); if (r.key === 'boat') A.boat = W(BOAT.from, 11); else { delete A.boat; A.target = r.key === 'dist' ? W(x, 8.6) : r.key === 'wall' ? W(x, 8.6) : r.key === 'ring' ? W(x + 7, 8) : W(x, y + 5.6); if (r.key === 'wall') A.wall = W(WALL.x, WALL.h + 0.6); } },
    load(cs) { n = Math.min(MAX, cs.length); size = n > 16 ? 0.13 : n > 8 ? 0.16 : 0.21; cs.slice(0, MAX).forEach((c, i) => { col[i].set(c); (balls[i].material as THREE.MeshStandardMaterial).color.set(c); balls[i].scale.setScalar(size); }); },
    fire(f) { wipe(); fl = f.slice(0, MAX); hit = fl.map((x) => !x); shot = new Set(); T = 0; last = Math.max(0.5, ...fl.map((x) => (x ? x.wait + x.t1 : 0))); if (ri === 4) last = Math.max(last, 6); last = Math.min(last, 14); },
    done: () => T > last + 0.9, calm: wipe,
  };
  tick = (t, dt) => {
    const r = ROUNDS[ri]; barrel.rotation.z += ((r.deg * Math.PI) / 180 - Math.PI / 2 - barrel.rotation.z) * (1 - Math.exp(-dt * 5)); gun.position.x += (X0 - 0.35 - gun.position.x) * (1 - Math.exp(-dt * 4));
    if (T >= 0) T += dt;
    fl.forEach((f, i) => {
      if (!f || T < f.wait) return; const q = Math.min(f.t1, T - f.wait), b = balls[i];
      if (!shot.has(Math.round(f.wait * 50))) { shot.add(Math.round(f.wait * 50)); gun.position.x -= 0.35; for (let k = 0; k < 14; k++) { const j = (k + shot.size * 14) % 40; P(3.5, 3.2).toArray(smoke.pos, j * 3); smoke.pos[j * 3] += k * 0.06; smoke.pos[j * 3 + 1] += k * 0.05 + rnd() * 0.1; sl[j] = 1.4 + rnd() * 0.5; } spark(P(4, 3.6), '#ffb14a', 14, 2.4); }
      const p = pos(f, i, q); b.position.copy(p); b.visible = !(ri === 2 && hit[i] && f.end[1] > 0); b.rotation.z -= dt * 6; A['b' + i] = p.clone().add(O).add(V(0, size, 0));
      for (let k = 0; k < TR; k++) { const tk = (k / (TR - 1)) * f.t1, j = i * TR + k, on = tk <= q; pos(f, i, tk).toArray(trail.pos, j * 3); col[i].toArray(trail.col, j * 3); trail.size[j] = n > 16 ? 0.1 : 0.17; trail.alpha[j] = on ? (n > 16 ? 0.6 : 0.85) : 0; }
      if (q >= f.t1 && !hit[i]) {
        hit[i] = true; const c = '#' + col[i].getHexString();
        if (ri === 2 && f.end[1] > 0) { spark(p, c, n > 12 ? 22 : 60, 3.4); b.visible = false; } else if (ri === 4) { puff(p, '#dff3ff', 26, 5); if (f.miss <= 1) spark(p.clone().add(V(0, 0.6, 0)), '#ffd36b', 40, 3); } else puff(p, f.how === 'wall' ? '#cfc2b2' : '#e0c79c', 16, 2.4);
        if (f.miss <= 1 && ri !== 2 && ri !== 3) spark(p.clone().add(V(0, 0.4, 0)), '#ffd36b', n > 12 ? 14 : 34, 2.6);
      }
      if (ri === 3 && f.miss <= 1 && q >= f.t1 / 2 && !shot.has(1000 + i)) { shot.add(1000 + i); spark(P(30, 20, lane(i)), '#ffe08a', 40, 2.6); }
    });
    if (ri === 4) { const tb = T < 0 ? 0 : Math.min(T, last), x = BOAT.from - BOAT.u * tb; boat.position.set(X0 + x * S, 0.24 + Math.sin(t * 1.7) * 0.04, 0); boat.rotation.z = Math.sin(t * 1.3) * 0.04; A.boat = W(x, 11.5); for (let i = 0; i < wp.count; i++) wp.setY(i, 0.05 * Math.sin(wp.getX(i) * 2.1 + t * 1.6) * Math.cos(wp.getZ(i) * 1.8 + t)); wp.needsUpdate = true; }
    const good = T > 0 && fl.some((f, i) => f && hit[i] && f.miss <= 1); crowd.forEach((q, i) => { q.g.position.y = good ? Math.abs(Math.sin(t * 6 + i)) * 0.22 : 0; });
    for (let i = 0; i < 520; i++) { life[i] = Math.max(0, life[i] - dt); fv[i].y -= dt * 7; for (let k = 0; k < 3; k++) fx.pos[i * 3 + k] += fv[i].getComponent(k) * dt; fx.pos[i * 3 + 1] = Math.max(0.05, fx.pos[i * 3 + 1]); fx.size[i] = 0.24 + (1.2 - life[i]) * 0.3; fx.alpha[i] = cl(life[i]) * 0.7; }
    for (let i = 0; i < 420; i++) { gl[i] = Math.max(0, gl[i] - dt); gv[i].multiplyScalar(1 - dt * 1.1); gv[i].y -= dt * 1.7; for (let k = 0; k < 3; k++) glow.pos[i * 3 + k] += gv[i].getComponent(k) * dt; glow.size[i] = 0.17; glow.alpha[i] = cl(gl[i] * 1.2); }
    for (let i = 0; i < 40; i++) { sl[i] = Math.max(0, sl[i] - dt); smoke.pos[i * 3 + 1] += dt * 0.25; smoke.size[i] = 0.35 + (1.9 - sl[i]) * 0.5; smoke.col.set([0.95, 0.92, 0.9], i * 3); smoke.alpha[i] = cl(sl[i] / 1.9) * 0.5; }
    trail.flush(); fx.flush(); glow.flush(); smoke.flush();
  };
  api.round(0);
  return { worlds: st.worlds, api, shots: { game: { w: 'm', p: [0.6, 4.6, Z + 20.5], at: [0.6, 4.1, Z] }, side: { w: 'm', p: [0.4, 6.4, Z + 33], at: [0.4, 3.4, Z], shift: 0.245 } } };
}
