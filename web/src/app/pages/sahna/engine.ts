import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { K, THERMOS, buildKitchen } from './kitchen';
import { buildSpace } from './space';

export interface Shot { w: 'k' | 's'; p: [number, number, number]; at: [number, number, number]; shift?: number; down?: number; micro?: number; flow?: number; air?: number; part?: number; rays?: number; plates?: number }
type V3 = [number, number, number];
const EXIT: [V3, V3] = [[-4.9, 3.3, -5], [-9.5, 8.4, -26]];   // терезеден шығып, айға қарай
const ENTER: [V3, V3] = [[2, 6, 34], [-2, 0, 0]];             // ғарышқа алыстан кіру
const FX = ['micro', 'flow', 'air', 'part', 'rays', 'plates'] as const;
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);

/** Бір камера, екі әлем (ас үй мен ғарыш). Қадам ауысқанда камера ұшып барады, слайд ауыспайды */
export class Engine {
  r: THREE.WebGLRenderer; cam = new THREE.PerspectiveCamera(34, 1, 0.05, 260); k = buildKitchen(); s = buildSpace();
  private sk = new THREE.Scene(); private ss = new THREE.Scene(); private comp: EffectComposer; private pass: RenderPass; private bloom: UnrealBloomPass;
  private world: 'k' | 's' = 'k'; private legs: { w: 'k' | 's'; a: [THREE.Vector3, THREE.Vector3]; b: [THREE.Vector3, THREE.Vector3]; d: number }[] = []; private lt = 0;
  private pos = new THREE.Vector3(); private at = new THREE.Vector3(); private shift = 0; private down = 0; private shot!: Shot;
  private f = { micro: 0, flow: 0, air: 0, part: 0, rays: 0, plates: 0 };
  private labels = new Map<string, HTMLElement>(); private raf = 0; private last = 0; private t = 0; private slow = 0; private dpr = Math.min(devicePixelRatio || 1, 2); private useBloom = true; private portrait = false;
  onFrame?: () => void; private ro: ResizeObserver; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private host: HTMLElement, canvas: HTMLCanvasElement, private veil: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 0.98; this.r.shadowMap.enabled = true; this.r.shadowMap.autoUpdate = false; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    const pm = new THREE.PMREMGenerator(this.r), env = pm.fromScene(new RoomEnvironment(), 0.03).texture; this.sk.environment = env; this.sk.environmentIntensity = 0.22; pm.dispose();
    this.sk.background = new THREE.Color('#050a1a'); this.ss.background = new THREE.Color('#02030a'); this.ss.add(new THREE.AmbientLight('#5870a8', 0.35));
    this.sk.add(this.k.group); this.ss.add(this.s.group);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.r, rt);
    this.pass = new RenderPass(this.sk, this.cam); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1.15); this.comp.addPass(this.pass); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host); this.size();
  }
  private size() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight); this.portrait = w / h < 0.95;
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.comp.setPixelRatio(this.dpr); this.comp.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const d of [...this.k.dots, ...this.s.dots]) d.mat.uniforms.h.value = h * this.dpr;
    if (this.shot) this.go(this.shot, true);
  }
  /** Экран тар болса, камера алысырақ тұрады (зат толық көрінсін) */
  private fit(p: V3, at: V3): [THREE.Vector3, THREE.Vector3] {
    const A = new THREE.Vector3(...at), P = new THREE.Vector3(...p), k = this.portrait ? Math.min(2.1, Math.max(1, 1.25 / this.cam.aspect)) * (this.shot?.w === 's' ? 1.35 : 1) : Math.min(1.5, Math.max(1, 1.6 / this.cam.aspect));
    P.sub(A).multiplyScalar(k).add(A); if (this.shot?.w === 'k') P.y = Math.max(P.y, -4.6); return [P, A];
  }
  go(s: Shot, jump = false) {
    const from = this.shot; this.shot = s; const b = this.fit(s.p, s.at), cur: [THREE.Vector3, THREE.Vector3] = [this.pos.clone(), this.at.clone()]; const v = (x: [V3, V3]): [THREE.Vector3, THREE.Vector3] => [new THREE.Vector3(...x[0]), new THREE.Vector3(...x[1])];
    this.lt = 0;
    if (!from || jump || this.calm) { this.world = s.w; this.legs = []; this.pos.copy(b[0]); this.at.copy(b[1]); for (const k of FX) this.f[k] = s[k] || 0; this.shift = s.shift || 0; this.down = s.down || 0; return; }
    if (this.world === s.w) this.legs = [{ w: s.w, a: cur, b, d: 2.3 }];
    else { const [o, i] = s.w === 's' ? [v(EXIT), v(ENTER)] : [v(ENTER), v(EXIT)]; this.legs = [{ w: this.world, a: cur, b: o, d: 1.9 }, { w: s.w, a: i, b, d: 2.5 }]; }
  }
  bind(name: string, el: HTMLElement | null) { if (el) this.labels.set(name, el); else this.labels.delete(name); }
  start() { this.last = performance.now(); const loop = (n: number) => { this.raf = requestAnimationFrame(loop); const raw = (n - this.last) / 1000; this.last = n; if (document.hidden) return; this.adapt(raw); this.frame(Math.min(0.05, raw)); }; this.raf = requestAnimationFrame(loop); }
  /** Әлсіз тақта: алдымен айқындық, кейін жарқыл азаяды */
  private adapt(dt: number) {
    if (dt > 0.5) return; this.slow = this.slow * 0.97 + (dt > 1 / 32 ? 0.03 : 0);
    if (this.slow > 0.6 && this.t > 1.5) { this.slow = 0; if (this.dpr > 0.8) { this.dpr = Math.max(0.75, this.dpr * 0.75); this.size2(); } else if (this.useBloom) { this.useBloom = false; this.bloom.enabled = false; } }
  }
  private size2() { const w = this.host.clientWidth, h = this.host.clientHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.comp.setPixelRatio(this.dpr); this.comp.setSize(w, h); for (const d of [...this.k.dots, ...this.s.dots]) d.mat.uniforms.h.value = h * this.dpr; }
  frame(dt: number) {
    this.t += dt; const g = this.legs[0]; let veil = 0;
    if (g) {
      this.lt = Math.min(1, this.lt + dt / g.d); const two = this.legs.length > 1; const e = two ? this.lt ** 2 * (3 - 2 * this.lt) : ease(this.lt);
      this.world = g.w; this.pos.lerpVectors(g.a[0], g.b[0], e); this.at.lerpVectors(g.a[1], g.b[1], Math.min(1, e * 1.08));
      if (two) veil = Math.max(0, (this.lt - 0.78) / 0.22); else if (g.d === 2.5) veil = Math.max(0, 1 - this.lt / 0.16);
      if (this.lt >= 1) { this.legs.shift(); this.lt = 0; }
    }
    this.veil.style.opacity = String(veil);
    const q = 1 - Math.exp(-dt * 2.6); for (const k of FX) this.f[k] += ((this.shot[k] || 0) - this.f[k]) * q; this.shift += ((this.shot.shift || 0) - this.shift) * q; this.down += ((this.shot.down || 0) - this.down) * q;
    const m = this.calm ? 0 : this.pos.distanceTo(this.at) * 0.012; this.cam.position.copy(this.pos); this.cam.position.x += Math.sin(this.t * 0.32) * m; this.cam.position.y += Math.sin(this.t * 0.24 + 1) * m * 0.6; this.cam.lookAt(this.at);
    const w = this.host.clientWidth, h = this.host.clientHeight; if (this.portrait) this.cam.setViewOffset(w, h, 0, h * 0.17, w, h); else this.cam.setViewOffset(w, h, -this.shift * w, -this.down * h, w, h);
    this.cam.updateMatrixWorld();
    if (this.world === 'k') this.k.update(this.t, dt, this.f); else this.s.update(this.t, dt, this.f, this.cam);
    // көлеңке тек сахна жаңа ашылғанда және камера ұшқанда есептеледі: әлсіз тақтаға жеңіл
    this.r.shadowMap.needsUpdate = this.world === 'k' && (this.t < 0.5 || (this.legs.length > 0 && this.lt > 0.9));
    this.pass.scene = this.world === 'k' ? this.sk : this.ss; this.comp.render(dt);
    const A = this.world === 'k' ? this.k.anchors : this.s.anchors, v = new THREE.Vector3(), calm = this.legs.length === 0 || (this.legs.length === 1 && this.lt > 0.8);
    this.labels.forEach((el, n) => { const a = A[n]; if (!a) { el.style.opacity = '0'; return; } v.copy(a).project(this.cam); const ok = calm && v.z < 1; el.style.opacity = ok ? '1' : '0'; el.style.pointerEvents = ok ? '' : 'none'; el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`; });
    this.onFrame?.();
  }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); for (const s of [this.sk, this.ss]) s.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); }); }); this.comp.dispose(); this.r.dispose(); }
}

const at = (dx: number, dy: number, dz = 0): V3 => [K.x + dx, K.y + dy, K.z + dz];
export const SHOTS: Record<string, Shot> = {
  wide: { w: 'k', p: [0.4, 2.5, 14.6], at: [-0.1, 1.55, -1] },
  three: { w: 'k', p: [1.6, 2.7, 9.4], at: [2.3, 1.75, 0], shift: 0.2 },
  rod: { w: 'k', p: at(-0.5, 3.0, 2.7), at: at(-0.44, 2.72), shift: 0.19, micro: 1 },
  water: { w: 'k', p: at(0, 1.2, 5.9), at: at(0, 0.95), shift: 0.16, flow: 1 },
  sun: { w: 's', p: [0.2, 1.4, 17.5], at: [-2.1, 0.2, 0], down: 0.15, rays: 1 },
  plates: { w: 's', p: [2.8, 1, 14], at: [1.6, 0.25, 3], shift: 0.17, plates: 1 },
  room: { w: 'k', p: [-0.6, 1.4, 17.8], at: [-0.9, 1.0, -1], shift: 0.1, air: 1 },
  thermos: { w: 'k', p: [THERMOS.x - 0.1, 2.3, 7.4], at: [THERMOS.x, 1.55, 0.5], shift: 0.2, part: 1 },
  answer: { w: 'k', p: at(-0.5, 3.1, 6.6), at: at(0.1, 1.9), shift: 0.2 },
};
