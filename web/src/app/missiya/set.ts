import * as THREE from 'three';
import type { Shot, Stage, World } from '../sahna/engine';
import { Dots, NOISE, canvasTex, mesh, rnd, std } from '../sahna/gfx';
import { stars } from '../sahna/sky';
import type { Out, World4 } from './types';

/* Миссиялардың ортақ алаңы: ортада тәжірибе орны, артында төрт топтың төрт орны. Әр миссия тек «құралын» (Device) сипаттайды. */
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), TAU = Math.PI * 2;
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const cyl = (r: number, R: number, h: number, n = 18) => new THREE.CylinderGeometry(r, R, h, n), cube = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), ball = (r: number) => new THREE.SphereGeometry(r, 24, 16);
export const glowMat = (hex: string, k = 2) => new THREE.MeshBasicMaterial({ color: C(hex).multiplyScalar(k) });
export type Mood = 'dawn' | 'night' | 'sea' | 'space';
export interface Ctx { /** 0 — тәжірибе орны, 1…4 — топтар */ slot: number; dots: (d: Dots) => Dots; mood: Mood }
export interface Device { g: THREE.Object3D; /** құралды қатысты биіктік: жазуы тұратын жер */ top: number; feed: (k: number | null, o: Out) => void; lab?: (n: number, x: number | null) => void; tick: (t: number, dt: number, cam: THREE.Camera) => void }
const CX = [0.2, -5.2, 5.2, -5.2, 5.2], CZ = [7.2, 1.4, 1.4, -6, -6];
const LOOK: Record<Mood, { bg: string; sky: [string, string, string]; grass: string[]; way: string; key: [string, number]; hemi: [string, string, number]; hill: string; snow: string; tree: string; fog: string }> = {
  dawn: { bg: '#e7a987', sky: ['#51489a', '#e58f83', '#ffd59a'], grass: ['#94aa4c', '#b3aa52'], way: '#d9b07a', key: ['#ffdfb0', 2.9], hemi: ['#d6c6ff', '#7a5b45', 1.45], hill: '#8a6a96', snow: '#ffe6d6', tree: '#4d7a4c', fog: '#d99a8c' },
  night: { bg: '#121a46', sky: ['#0b1036', '#27307a', '#7a5a92'], grass: ['#3f5c4a', '#4a6a4c'], way: '#7d7282', key: ['#a9b8ff', 1.7], hemi: ['#8291ea', '#2c2748', 1.2], hill: '#39406f', snow: '#aab4dc', tree: '#2f5a45', fog: '#1b2255' },
  sea: { bg: '#0b4f74', sky: ['#7fe0ee', '#1a86a8', '#063a5c'], grass: ['#c9b17a', '#bda36c'], way: '#d8c48e', key: ['#d6fbff', 1.9], hemi: ['#9deaff', '#0c4a63', 1.5], hill: '#1a6480', snow: '#1a6480', tree: '#2f9a7a', fog: '#0d5f86' },
  space: { bg: '#05060f', sky: ['#05060f', '#0a0c22', '#05060f'], grass: ['#000', '#000'], way: '#000', key: ['#fff3dc', 2.9], hemi: ['#6a78c8', '#141226', 0.55], hill: '#000', snow: '#000', tree: '#000', fog: '#05060f' },
};
export interface Opts { mood: Mood; /** артқы қатардың биіктігі */ up?: number; trees?: boolean; /** ортадағы төрт орынның топырағы керек емес */ bare?: boolean; /** мекен маңы тазартылатын жарты ен */ shots?: Partial<Record<string, Shot>>; extra?: (g: THREE.Group, H: (x: number, z: number) => number) => void }

export function field(o: Opts, device: (c: Ctx) => Device): Stage<World4> {
  const K = LOOK[o.mood], up = o.up ?? 1.7, group = new THREE.Group(), dots: Dots[] = [], space = o.mood === 'space', sea = o.mood === 'sea', c = new THREE.Color(), anchors: Record<string, THREE.Vector3> = {};
  const H = (x: number, z: number) => (space ? 0 : up * sm(-1.8, -3.9, z) + (sea ? 0 : 1.5 * sm(-9.5, -13.5, z)) + sm(10.5, 18, Math.abs(x)) * (0.5 + 0.7 * Math.sin(x * 0.4 + z * 0.3)) - 0.25 * sm(10.5, 16, z));
  if (space) { const s = stars(1500, 130); dots.push(s); group.add(s.obj); }
  else {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: C(K.sky[0]) }, b: { value: C(K.sky[1]) }, c: { value: C(K.sky[2]) } }, vertexShader: 'varying float h;void main(){h=position.y/150.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,c;varying float h;void main(){gl_FragColor=vec4(mix(mix(c,b,smoothstep(-.02,.13,h)),a,smoothstep(.1,.42,h)),1.);}' })); group.add(dome);
    if (o.mood === 'night') { const s = stars(700, 130); dots.push(s); group.add(s.obj); }
    const geo = new THREE.PlaneGeometry(100, 70, 130, 90).rotateX(-Math.PI / 2).toNonIndexed(), P = geo.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) P.setY(i, H(P.getX(i), P.getZ(i)) + 0.05 * Math.sin(P.getX(i) * 3.1) * Math.cos(P.getZ(i) * 2.7));
    for (let i = 0; i < P.count; i += 3) { const x = P.getX(i), z = P.getZ(i), way = !o.bare && CX.some((q, k) => Math.abs(z - CZ[k]) < 2 && Math.abs(x - q) < 4 + Math.sin(z * 9) * 0.5); c.set(way ? K.way : K.grass[rnd() > 0.5 ? 0 : 1]); c.offsetHSL(0, 0, (rnd() - 0.5) * 0.045); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); land.receiveShadow = true; group.add(land);
    const mt = std(K.hill, 1, 0, { flatShading: true }), sn = std(K.snow, 1, 0, { flatShading: true }); for (let i = 0; i < 11; i++) { const h = 9 + 7 * Math.abs(Math.sin(i * 2.3)), x = (i - 5) * 9.5, z = -40 - 5 * Math.cos(i * 1.7), a = mesh(new THREE.ConeGeometry(h * 0.95, h, 7), mt, x, h / 2 - 1, z, false), b = mesh(new THREE.ConeGeometry(h * 0.3, h * 0.31, 7), sn, x, h * 0.86 - 1, z, false); a.rotation.y = b.rotation.y = i; group.add(a); if (!sea) group.add(b); }
    if (o.mood === 'dawn') { // шаңырақ-күн
      const g = new THREE.Group(), red = new THREE.MeshBasicMaterial({ color: '#a8402c' }); g.add(new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), new THREE.MeshBasicMaterial({ color: C('#fff0bf').multiplyScalar(1.25) })), new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.42, 8, 60), red)); for (const r of [0.7, -0.7]) for (const d of [-1.5, 0, 1.5]) { const b = new THREE.Mesh(cube(0.3, 11 - Math.abs(d) * 0.4, 0.1), red); b.rotation.z = r; b.position.set(d * Math.cos(r), d * Math.sin(r), 0.1); g.add(b); } g.position.set(9, 15, -62); group.add(g);
    }
    if (o.trees !== false) {
      const sp: [number, number, number][] = []; for (let i = 0; i < 900 && sp.length < 130; i++) { const x = (rnd() - 0.5) * 64, z = 9 - rnd() * 33; if (Math.abs(x) < 10.4 && z > -11) continue; sp.push([x, z, 0.8 + rnd() * 1.1]); }
      const ob = new THREE.Object3D(), tm = std(K.tree, 1, 0, { flatShading: true }); for (const [y, r, h] of sea ? [[0.9, 0.16, 2.2]] : [[0.75, 0.62, 1.3], [1.45, 0.46, 1.1]]) { const im = new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 7), tm, sp.length); sp.forEach(([x, z, s], i) => { ob.position.set(x, H(x, z) + y * s, z); ob.rotation.y = x; ob.scale.setScalar(s); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.castShadow = true; group.add(im); }
    }
  }
  const key = new THREE.DirectionalLight(...K.key); key.position.set(-10, 17, 13); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.05; Object.assign(key.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 2, far: 60 }); group.add(key, new THREE.HemisphereLight(...K.hemi));
  o.extra?.(group, H);
  const dev = CX.map((x, i) => { const d = device({ slot: i, mood: o.mood, dots: (q) => { dots.push(q); return q; } }), y = i > 2 && space ? up : H(x, CZ[i]); d.g.position.set(x, y + (space ? 1.6 : 0), CZ[i]); group.add(d.g); anchors[i ? 's' + (i - 1) : 'lab'] = V(x, d.g.position.y + d.top, CZ[i]); return d; });
  // жақыннан қарағанда алдыңғы қатар мен мәтін астындағы құралдар көрінбейді
  const world: World = { group, dots, anchors, bg: K.bg, fog: space ? undefined : [K.fog, sea ? 18 : 42, sea ? 62 : 130], shadows: 'live', minY: 1.1, update(t, dt, _f, cam) { dev.forEach((d, i) => { d.g.visible = !(cam.position.z - CZ[i] < 9 || (cam.position.z < 21 && cam.position.x > -3 && CX[i] < -3)); d.tick(t, dt, cam); }); } };
  const shots: Record<string, Shot> = { all: { w: 'm', p: [0, 10.5, 27], at: [0, 1.6 + up * 0.35, -0.5], shift: 0.19 }, lab: { w: 'm', p: [0.6, 4.4, 18.6], at: [0.2, 1.7, 7.2], shift: 0.2 }, wide: { w: 'm', p: [0, 5.6, 28], at: [0, 4.4 + up * 0.35, -1], shift: 0.19 } };
  for (let i = 1; i < 5; i++) { const y = i > 2 ? up : 0; shots['s' + (i - 1)] = { w: 'm', p: [CX[i] * 0.94, y + (i > 2 ? 4.6 : 4), CZ[i] + 12.4], at: [CX[i], y + 1.7, CZ[i]], shift: 0.2 }; }
  Object.assign(shots, o.shots);
  return { worlds: { m: world }, shots, api: { lab: (n, x) => dev[0].lab?.(n, x), feed: (i, k, q) => dev[i + 1].feed(k, q) } };
}
/** Тоқтап қалмайтын жұмсақ жылжу */
export const ease = (a: number, b: number, dt: number, s = 4) => a + (b - a) * (1 - Math.exp(-dt * s));
export { NOISE, canvasTex, mesh, rnd, std };
/** Құралдың жағдайын көрсететін шам: сұр — күтуде, жасыл — дәл, қызыл — қате */
export function beacon() {
  const m = new THREE.MeshBasicMaterial({ color: '#59607c' }), g = new THREE.Group(); g.add(mesh(cyl(0.05, 0.07, 1.5, 10), std('#2c2f3d', 0.7), 0, 0.75), mesh(ball(0.17), m, 0, 1.6, 0, false));
  return { g, set: (o: Out) => m.color.set(o === 'ok' ? '#63f28a' : o === 'off' ? '#59607c' : '#ff5a3c').multiplyScalar(o === 'off' ? 1 : 2.2) };
}
