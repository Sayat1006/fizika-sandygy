import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Dots } from './gfx';
import { LEVELS, Pace, ratio, recall, remember } from './quality';

export type V3 = [number, number, number];
export type Fx = Record<string, number>;
/** Камераның бір тұрысы. fx — осы көріністе не көрінеді (0…1), біртіндеп қосылады */
export interface Shot { w: string; p: V3; at: V3; /** зат мәтіннің оң жағында тұруы үшін жылжыту (экранның үлесі) */ shift?: number; down?: number; fx?: Fx }
export interface World {
  group: THREE.Object3D; dots?: Dots[]; anchors: Record<string, THREE.Vector3>; bg: string; env?: number; ambient?: [string, number]; fog?: [string, number, number]; shadows?: 'once' | 'live';
  /** басқа әлемге осы жерден шығып, осы жерден кіреді */ door?: [V3, V3]; minY?: number;
  update(t: number, dt: number, f: Fx, cam: THREE.Camera): void;
}
export interface Stage<A> { worlds: Record<string, World>; shots: Record<string, Shot>; api: A }
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);

/** Бір камера, бірнеше әлем. Қадам ауысқанда камера ұшып барады, слайд ауыспайды */
export class Engine<A> {
  r: THREE.WebGLRenderer; cam = new THREE.PerspectiveCamera(34, 1, 0.05, 260); api: A; private shots: Record<string, Shot>; private worlds: Record<string, World>;
  private scenes: Record<string, THREE.Scene> = {}; private dots: Dots[] = []; private comp: EffectComposer; private pass: RenderPass; private bloom: UnrealBloomPass;
  private world = ''; private legs: { w: string; a: [THREE.Vector3, THREE.Vector3]; b: [THREE.Vector3, THREE.Vector3]; d: number }[] = []; private lt = 0;
  private pos = new THREE.Vector3(); private at = new THREE.Vector3(); private shift = 0; private down = 0; private shot!: Shot;
  private f: Fx = {}; private settle = 0;
  private labels = new Map<string, HTMLElement>(); private raf = 0; private last = 0; private t = 0; private rate = 1; private want = 1; /** сахнаның өз уақыты */ wt = 0; /** сахна уақытының жүрісі: 0 — бәрі қатып қалады, камера ғана жүреді */ flow(x: number, now = false) { this.want = x; if (now) this.rate = x; } private pace = new Pace(recall()); private dpr = 1; private frames = 0; /** ең жеңіл деңгейде де баяу жүріп тұр */ onPoor?: () => void; private portrait = false;
  private subs = new Set<() => void>(); /** әр кадрда шақырылады; қайтарғаны — тоқтату */ each(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } private ro: ResizeObserver; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(make: () => Stage<A>, private host: HTMLElement, canvas: HTMLCanvasElement, private veil: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 0.98; this.r.shadowMap.enabled = true; this.r.shadowMap.autoUpdate = false; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    const st = make(); this.api = st.api; this.shots = st.shots; this.worlds = st.worlds; for (const x of Object.values(st.shots)) for (const k in x.fx) this.f[k] = 0;
    const pm = new THREE.PMREMGenerator(this.r), env = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose();
    for (const [k, w] of Object.entries(st.worlds)) {
      const s = (this.scenes[k] = new THREE.Scene()); s.background = new THREE.Color(w.bg); if (w.env) { s.environment = env; s.environmentIntensity = w.env; }
      if (w.ambient) s.add(new THREE.AmbientLight(...w.ambient)); if (w.fog) s.fog = new THREE.Fog(...w.fog); s.add(w.group); this.dots.push(...(w.dots || []));
    }
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.r, rt);
    this.pass = new RenderPass(Object.values(this.scenes)[0], this.cam); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1.15); this.comp.addPass(this.pass); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
    this.level(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host); this.size();
  }
  private size() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight); this.portrait = w / h < 0.95; this.dpr = ratio(devicePixelRatio || 1, w, h, this.pace.lv);
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.comp.setPixelRatio(this.dpr); this.comp.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const d of this.dots) d.mat.uniforms.h.value = h * this.dpr;
    if (this.shot) this.go(this.shot, true);
  }
  /** Экран тар болса, камера алысырақ тұрады (зат толық көрінсін) */
  private fit(p: V3, at: V3): [THREE.Vector3, THREE.Vector3] {
    const A = new THREE.Vector3(...at), P = new THREE.Vector3(...p), k = this.portrait ? Math.min(2.1, Math.max(1, 1.25 / this.cam.aspect)) * (this.shot?.down ? 1.35 : 1) : Math.min(1.5, Math.max(1, 1.6 / this.cam.aspect));
    P.sub(A).multiplyScalar(k).add(A); const m = this.worlds[this.shot?.w]?.minY; if (m !== undefined) P.y = Math.max(P.y, m); return [P, A];
  }
  to(name: string, jump = false) { this.go(this.shots[name], jump); }
  private go(s: Shot, jump = false) {
    const from = this.shot; this.shot = s; const b = this.fit(s.p, s.at), cur: [THREE.Vector3, THREE.Vector3] = [this.pos.clone(), this.at.clone()]; const v = (x: [V3, V3]): [THREE.Vector3, THREE.Vector3] => [new THREE.Vector3(...x[0]), new THREE.Vector3(...x[1])];
    this.lt = 0;
    if (!from || jump || this.calm) { this.world = s.w; this.legs = []; this.pos.copy(b[0]); this.at.copy(b[1]); for (const k in this.f) this.f[k] = s.fx?.[k] || 0; this.shift = s.shift || 0; this.down = s.down || 0; return; }
    if (this.world === s.w) this.legs = [{ w: s.w, a: cur, b, d: 2.3 }];
    else { const o = v(this.worlds[this.world].door!), i = v(this.worlds[s.w].door!); this.legs = [{ w: this.world, a: cur, b: o, d: 1.9 }, { w: s.w, a: i, b, d: 2.5 }]; }
  }
  bind(name: string, el: HTMLElement) { this.labels.set(name, el); return () => { if (this.labels.get(name) === el) this.labels.delete(name); }; }
  start() { this.last = performance.now(); const loop = (n: number) => { this.raf = requestAnimationFrame(loop); const raw = Math.max(0, (n - this.last) / 1000); /* ауыр сахнадан кейін бірінші кадрдың уақыты start()-тан ерте болуы мүмкін */ this.last = n; if (document.hidden) return; this.adapt(raw); this.frame(Math.min(0.1, raw)); }; this.raf = requestAnimationFrame(loop); }
  /** Әлсіз тақта: деңгейлер quality.ts-те */
  private adapt(dt: number) {
    if (this.pace.feed(dt)) { remember(this.pace.lv); this.level(); this.size2(); }
    if (this.pace.poor && this.onPoor) { this.onPoor(); this.onPoor = undefined; }
  }
  private level() { const l = LEVELS[this.pace.lv]; this.bloom.enabled = l.bloom; for (const t of [this.comp.renderTarget1, this.comp.renderTarget2]) if (t.samples !== l.aa) { t.samples = l.aa; t.dispose(); } }
  private size2() { const w = this.host.clientWidth, h = this.host.clientHeight; this.dpr = ratio(devicePixelRatio || 1, w, h, this.pace.lv); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.comp.setPixelRatio(this.dpr); this.comp.setSize(w, h); for (const d of this.dots) d.mat.uniforms.h.value = h * this.dpr; }
  frame(dt: number) {
    this.t += dt; const g = this.legs[0]; let veil = 0;
    if (g) {
      this.lt = Math.min(1, this.lt + dt / g.d); const two = this.legs.length > 1; const e = two ? this.lt ** 2 * (3 - 2 * this.lt) : ease(this.lt);
      this.world = g.w; this.pos.lerpVectors(g.a[0], g.b[0], e); this.at.lerpVectors(g.a[1], g.b[1], Math.min(1, e * 1.08));
      if (two) veil = Math.max(0, (this.lt - 0.78) / 0.22); else if (g.d === 2.5) veil = Math.max(0, 1 - this.lt / 0.16);
      if (this.lt >= 1) { this.legs.shift(); this.lt = 0; }
    }
    this.veil.style.opacity = String(veil);
    const q = 1 - Math.exp(-dt * 2.6); for (const k in this.f) this.f[k] += ((this.shot.fx?.[k] || 0) - this.f[k]) * q; this.shift += ((this.shot.shift || 0) - this.shift) * q; this.down += ((this.shot.down || 0) - this.down) * q;
    const m = this.calm ? 0 : this.pos.distanceTo(this.at) * 0.012; this.cam.position.copy(this.pos); this.cam.position.x += Math.sin(this.t * 0.32) * m; this.cam.position.y += Math.sin(this.t * 0.24 + 1) * m * 0.6; this.cam.lookAt(this.at);
    const w = this.host.clientWidth, h = this.host.clientHeight; if (this.portrait) this.cam.setViewOffset(w, h, 0, h * 0.17, w, h); else this.cam.setViewOffset(w, h, -this.shift * w, -this.down * h, w, h);
    this.cam.updateMatrixWorld();
    const W = this.worlds[this.world], sc = this.scenes[this.world]; this.rate += (this.want - this.rate) * Math.min(1, dt * 7); const wd = dt * this.rate; this.wt += wd; W.update(this.wt, wd, this.f, this.cam);
    // көлеңке: қозғалатын заты жоқ әлемде тек сахна ашылғанда және камера жеткенде есептеледі, әлсіз тақтаға жеңіл
    this.settle = this.legs.length ? 3 : Math.max(0, this.settle - 1); this.r.shadowMap.needsUpdate = (W.shadows === 'live' && (this.frames++ % LEVELS[this.pace.lv].sh === 0 || this.legs.length > 0)) || (W.shadows === 'once' && (this.t < 0.5 || (this.settle > 0 && (this.lt > 0.9 || !this.legs.length))));
    this.pass.scene = sc; this.comp.render(dt);
    const A = W.anchors, v = new THREE.Vector3(), calm = this.legs.length === 0 || (this.legs.length === 1 && this.lt > 0.8);
    this.labels.forEach((el, n) => { const a = A[n]; if (!a) { el.style.opacity = '0'; return; } v.copy(a).project(this.cam); const ok = calm && v.z < 1; el.style.opacity = ok ? '1' : '0'; el.style.pointerEvents = ok ? '' : 'none'; el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`; });
    this.subs.forEach((x) => x());
  }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); for (const s of Object.values(this.scenes)) s.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); }); }); this.comp.dispose(); this.r.dispose(); }
}

