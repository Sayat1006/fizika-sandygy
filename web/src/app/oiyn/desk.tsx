import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { L } from '../lib/i18n';
import { Mark } from '../ui/icons';
import type { Q, S2 } from './core';
import '../sahna/sahna.css';
import ballImg from './img/ball.webp';

/* Ағаш үстел үстіндегі сахна. Көріністің өзі алдын ала түсірілген сурет (tools/oiyn/game.py), қозғалатынның бәрі соның үстіне
   нақты масштабта салынады: сызғыштың 1 бөлігі (1 м не 1 см) = 0,1 бірлік. Камера суреттің ішінде жылжиды.
   Әр ойынның өз Show-ы бар: раундты қояды, жауаптарды іске қосады, әр кадрды салады. */
export type Box = [number, number, number, number];
/** Заттың суреті, түсірілген жері (сызғышпен) және суреттің аумағы: x0, x1, z0, z1 бірлікпен (game.py, CUT) */
export type Parts = Record<string, [string, number, Box]>;
export interface GameDef<R extends Q = Q> { id: string; title: S2; intro: S2; bank: R[][]; /** үш раундтық ойынға кіретіндері */ short: number[]; base: string; parts: Parts; show: (d: DeskApi) => Show; /** батырма, ату кезіндегі телефон жазуы */ go: S2; look: S2; /** суретінің алдында сызғыш тұрмайды */ noRule?: boolean }
export const U = 0.1, CX = 5, DD = 26, HC = 6.5, PW = 19.6, PH = (PW * 1912) / 3400, PX = 1, PZ = 2.1; const INK = '#0e0b0c';
export type P = [number, number, number]; // x — оңға, z — жоғары, d — көрерменге қарай
interface Dot { p: P; v: P; t: number; life: number; r: number; c: string; add: boolean; grow: number; g: number; drag: number }
export const rnd = Math.random, cl = (x: number) => Math.min(1, Math.max(0, x));
export const load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };

export abstract class Show { /** қағаз белгілер жабысатын нүктелер */ at: Record<string, P> = {}; /** T осыған жеткенде бәрі біткен */ end = 0;
  constructor(protected d: DeskApi) {} abstract round(r: Q): void; abstract fire(xs: (number | null)[]): void; calm() { /* */ } abstract draw(g: CanvasRenderingContext2D, dt: number, T: number): void; }

export type Box3 = [number, number, number];
export class DeskApi {
  private c: CanvasRenderingContext2D; private w = 1; private h = 1; private dpr = 1; private raf = 0; private last = 0;
  private cam = { x: 4.7, z: 1.8, w: 12 }; private to = { ...this.cam }; private side = false; private snap = true;
  private ball = load(ballImg); tint: HTMLCanvasElement[] = []; col: string[] = []; private cache = new Map<string, HTMLCanvasElement>(); show: Show; private ready = false; private low: boolean;
  n = 0; private T = -1; dots: Dot[] = []; private jolly = 0; flash: { p: P; c: string; t: number; r: number }[] = []; shake = 0; clock = 0;
  private pins = new Map<HTMLElement, string>(); private fs = new Set<() => void>(); private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(private host: HTMLElement, private cv: HTMLCanvasElement, private film: HTMLElement, def: GameDef) {
    this.low = !!def.noRule; this.show = def.show(this); this.c = cv.getContext('2d')!; this.ball.onload = () => this.paint(); new ResizeObserver(() => this.size()).observe(host); this.size(); this.raf = requestAnimationFrame(this.tick);
  }
  dispose() { cancelAnimationFrame(this.raf); }
  each(f: () => void) { this.fs.add(f); return () => { this.fs.delete(f); }; }
  bind(at: string, el: HTMLElement) { this.pins.set(el, at); return () => { this.pins.delete(el); }; }

  private size() {
    this.w = this.host.clientWidth || 1; this.h = this.host.clientHeight || 1; this.dpr = Math.min(2, devicePixelRatio || 1); this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr; this.aim();
  }
  /** Камера: ойын кезінде бүкіл дала, нәтижеде сол жағы тақтайшаға босайды */
  /** Суретті түске бояу: ақ жері сол түске айналады */
  dye(img: HTMLImageElement, c: string, c2?: string): CanvasImageSource | null {
    if (!img.complete || !img.naturalWidth) return null; const key = img.src + c + (c2 || ''); let k = this.cache.get(key); if (k) return k;
    k = document.createElement('canvas'); const w = (k.width = Math.min(384, img.naturalWidth)), h = (k.height = (w * img.naturalHeight) / img.naturalWidth), g = k.getContext('2d')!; g.drawImage(img, 0, 0, w, h); g.globalCompositeOperation = 'multiply'; for (const q of [c, c2]) if (q) { g.fillStyle = q; g.fillRect(0, 0, w, h); } g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0, w, h); if (this.cache.size > 160) this.cache.clear(); this.cache.set(key, k); return k;
  }
  /** Жеке затты салу: im — шаршы сурет, box — [ортасы x, ортасы z, ені] бірлікпен (game.py, SPZ), a — бұрылуы */
  put(g: CanvasRenderingContext2D, im: CanvasImageSource | null, p: P, box: Box3, sc = 1, a = 0, sy = 1) { if (!im) return; const [x, y, k] = this.pr(p), q = k * sc, w = box[2] * q; g.save(); g.translate(x, y); if (a) g.rotate(a); g.drawImage(im, box[0] * q - w / 2, (-box[1] - box[2] / 2) * q * sy, w, w * sy); g.restore(); }
  /** Үстелдегі жұмсақ көлеңке */
  shade(g: CanvasRenderingContext2D, p: P, rx: number, ry: number, a = 0.6) { const [x, y, k] = this.pr(p), q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(8,3,0,${a})`); q.addColorStop(0.55, `rgba(8,3,0,${a * 0.6})`); q.addColorStop(1, 'rgba(8,3,0,0)'); g.save(); g.translate(x, y); g.scale(rx * k, ry * k); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
  get px() { return this.w / this.cam.w; }
  get port() { return this.w / this.h < 0.95; }
  view(side: boolean) { this.side = side; this.aim(); }
  private aim() {
    const a = this.w / this.h, port = a < 0.95, top = PZ + PH / 2, bot = PZ - PH / 2; let w = this.side && !port ? Math.min(19.4, PH * a) : Math.min(12, PH * Math.max(a, 0.9)), x = this.side && !port ? PX + PW / 2 - 0.1 - w / 2 : -1.35 + w / 2;
    if (port) { w = 12; x = 4.65; } const h = w / a, base = port ? (this.side ? 0.34 : 0.56) : this.side ? 0.7 : this.low ? 0.85 : 0.765;
    let z = h * (base - 0.5); if (!port) z = Math.min(top - h / 2, Math.max(bot + h / 2, z)); this.to = { x, z, w }; if (this.snap) { this.cam = { ...this.to }; this.snap = false; }
  }
  /** Нүктенің экрандағы орны мен масштабы */
  pr([x, z, d]: P): [number, number, number] { const k = DD / (DD - d), s = this.w / this.cam.w; return [(CX + (x - CX) * k - this.cam.x) * s + this.w / 2, this.h / 2 - (HC + (z - HC) * k - this.cam.z) * s, s * k]; }

  round(r: Q) { this.calm(); this.show.at = {}; this.show.round(r); this.ready = true; }
  load(cs: string[]) { this.n = cs.length; this.col = cs; this.paint(); }
  /** Ақ допты әр ойыншының түсіне бояу; жылтыры сақталады */
  private paint() {
    if (!this.ball.complete || !this.ball.naturalWidth) return; const N = 128;
    this.tint = this.col.map((c) => { const k = document.createElement('canvas'); k.width = k.height = N; const g = k.getContext('2d')!; g.drawImage(this.ball, 0, 0, N, N); g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.55; g.drawImage(this.ball, 0, 0, N, N); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; const h = g.createRadialGradient(N * 0.34, N * 0.33, 0, N * 0.34, N * 0.33, N * 0.15); h.addColorStop(0, 'rgba(255,240,215,.95)'); h.addColorStop(0.35, 'rgba(255,235,205,.35)'); h.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = h; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.ball, 0, 0, N, N); return k; });
  }
  calm() { this.jolly = 0; this.T = -1; this.dots = []; this.flash = []; this.show.calm(); }
/** Жауаптар: null — жауап жоқ не мүмкін емес шама */
  fire(xs: (number | null)[]) { this.calm(); this.T = 0; this.show.fire(xs); }
  /** Ойын соңы: үстел үстінде отшашу */
  party() { this.calm(); this.jolly = 7; }
  done() { return this.T > this.show.end + 1; }

  puff(p: P, c: string, n: number, up: number, r = 0.1) { for (let k = 0; k < n; k++) this.dots.push({ p: [...p], v: [(rnd() - 0.5) * 1.1, rnd() * up, (rnd() - 0.5) * 0.9], t: 0, life: 0.7 + rnd() * 0.7, r: r * (0.6 + rnd()), c, add: false, grow: 2.4, g: 0.25, drag: 2.6 }); }
  spark(p: P, c: string, n: number, v: number, life = 1) { for (let k = 0; k < n; k++) { const a = rnd() * 6.283, q = v * (0.45 + rnd() * 0.6); this.dots.push({ p: [...p], v: [Math.cos(a) * q, Math.sin(a) * q, 0], t: 0, life: life * (0.6 + rnd() * 0.6), r: 0.017 + rnd() * 0.013, c: rnd() < 0.25 ? '#fff3d6' : c, add: true, grow: 0, g: 0.9, drag: 1.5 }); } }
  water(p: P, z = 0.12) { for (let k = 0; k < 26; k++) this.dots.push({ p: [p[0], z, p[2]], v: [(rnd() - 0.5) * 0.9, 0.7 + rnd() * 1.5, (rnd() - 0.5) * 0.5], t: 0, life: 0.55 + rnd() * 0.35, r: 0.014 + rnd() * 0.022, c: '#d5ecf5', add: false, grow: 0, g: 3.6, drag: 0.4 }); this.flash.push({ p: [p[0], z, p[2]], c: 'ring', t: 0, r: 0.6 }); }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016); this.last = now; this.clock += dt; if (this.T >= 0) this.T += dt;
    const k = this.still ? 1 : 1 - Math.exp(-dt * 3.2), cam = this.cam, to = this.to; cam.x += (to.x - cam.x) * k; cam.z += (to.z - cam.z) * k; cam.w += (to.w - cam.w) * k; this.shake *= Math.exp(-dt * 9);
    const s = this.w / cam.w, sh = this.still ? 0 : Math.sin(this.clock * 70) * this.shake * s; this.film.style.transform = `translate3d(${(PX - PW / 2 - cam.x) * s + this.w / 2 + sh}px,${this.h / 2 - (PZ + PH / 2 - cam.z) * s}px,0) scale(${(PW * s) / 1700})`;
    if (this.ready) this.draw(dt, sh); for (const f of this.fs) f();
    for (const [el, at] of this.pins) { const p = this.show.at[at]; el.style.opacity = p ? '1' : '0'; if (p) { const q = this.pr(p); el.style.transform = `translate3d(${q[0]}px,${q[1]}px,0)`; if (this.port) { const h = (el.firstElementChild as HTMLElement).offsetWidth / 2 + 8; el.style.setProperty('--dx', `${Math.max(h, Math.min(this.w - h, q[0])) - q[0]}px`); } } }
  };
  private draw(dt: number, sh: number) {
    const g = this.c; g.setTransform(this.dpr, 0, 0, this.dpr, sh * this.dpr, 0); g.clearRect(-20, 0, this.w + 40, this.h); this.show.draw(g, dt, this.T); g.globalAlpha = 1;
    if (this.jolly > 0) { const a = Math.floor(this.jolly / 0.55); this.jolly -= dt; if (Math.floor(this.jolly / 0.55) !== a) { const p: P = [3.4 + rnd() * 6.4, 1.6 + rnd() * 2.6, 0], c = this.col.length ? this.col[Math.floor(rnd() * this.col.length)] : '#ffc766'; this.spark(p, c, 90, 2.4, 1.7); this.flash.push({ p, c, t: 0, r: 2 }); } }
    // түтін, шаң, ұшқын
    this.dots = this.dots.filter((d) => (d.t += dt) < d.life);
    for (const d of this.dots) { const e = Math.exp(-dt * d.drag); d.v[0] *= e; d.v[1] = d.v[1] * e - d.g * dt; d.v[2] *= e; for (let j = 0; j < 3; j++) d.p[j] += d.v[j] * dt; if (d.p[1] < 0.02) { d.p[1] = 0.02; d.v[1] *= -0.3; } const u = d.t / d.life, [x, y, k] = this.pr(d.p), R = d.r * k * (1 + d.grow * u); if (d.add) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - u) ** 1.3; g.strokeStyle = d.c; g.lineWidth = Math.max(1, R); g.beginPath(); g.moveTo(x, y); g.lineTo(x - d.v[0] * 0.045 * k, y + d.v[1] * 0.045 * k); g.stroke(); g.globalCompositeOperation = 'source-over'; } else if (d.grow) { g.globalAlpha = 0.3 * (1 - u) * cl(u * 12); const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, d.c); q.addColorStop(1, d.c + '00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); } else { g.globalAlpha = 0.85 * (1 - u); g.fillStyle = d.c; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); } }
    this.flash = this.flash.filter((q) => (q.t += dt) < (q.c === 'ring' ? 1.6 : 0.55));
    for (const q of this.flash) { const [x, y, k] = this.pr(q.p); if (q.c === 'ring') { const u = q.t / 1.6; g.strokeStyle = '#cfe9f4'; g.lineWidth = 1.5; for (const o of [0, 0.22]) if (u > o) { const w = (u - o) * q.r * k * 1.3; g.globalAlpha = 0.5 * (1 - u); g.beginPath(); g.ellipse(x, y, w, w * 0.24, 0, 0, 7); g.stroke(); } continue; } const u = q.t / 0.55, R = q.r * k * (0.7 + 0.5 * u); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.75 * (1 - u) ** 2; const a = g.createRadialGradient(x, y, 0, x, y, R); a.addColorStop(0, '#fff2d8'); a.addColorStop(0.16, q.c); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 1;
  }
}

const Ctx = createContext<DeskApi | null>(null);
export const useDesk = () => useContext(Ctx)!;
export function useFrame(f: () => void) { const e = useDesk(), r = useRef(f); r.current = f; useEffect(() => e.each(() => r.current()), [e]); }
/** Үстелдегі затқа жабысқан қағаз белгі */
export function Tag({ at, soft, children }: { at: string; soft?: boolean; children: ReactNode }) { const e = useDesk(), r = useRef<HTMLDivElement>(null); useEffect(() => e.bind(at, r.current!), [e, at]); return <div className={`dg-tag${soft ? ' dg-tag--soft' : ''} dg-tag--${at}`} ref={r}><span>{children}</span></div>; }

export function Desk({ def, round, children }: { def: GameDef; round: Q; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), film = useRef<HTMLDivElement>(null), [e, setE] = useState<DeskApi | null>(null);
  useEffect(() => { const x = new DeskApi(host.current!, cv.current!, film.current!, def); if (location.search.includes('dbg')) (window as unknown as { __d: unknown }).__d = x; setE(x); return () => x.dispose(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // бәрі жеңіл (барлығы 0,5 МБ шамасында), сондықтан раунд ауысқанда күттірмей, алдын ала жүктеледі
  useEffect(() => { const t = setTimeout(() => Object.values(def.parts).forEach(([src]) => load(src)), 1200); return () => clearTimeout(t); }, [def]);
  const full = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { /* қолдамайды */ } };
  return (
    <div className="sx" ref={host} style={{ background: INK }}>
      <div className="dg-film" ref={film}><img src={def.base} alt="" className="dg-base" />{round.parts.map(([k, m]) => { const [src, at, [x0, x1, z0, z1]] = def.parts[k], q = 1700 / PW, dx = (m - at) * U; return <img key={k + m} src={src} alt="" style={{ left: (x0 + dx - PX + PW / 2) * q, top: (PZ + PH / 2 - z1) * q, width: (x1 - x0) * q, height: (z1 - z0) * q }} />; })}{!def.noRule && <img src={def.base} alt="" className="dg-base dg-rule" />}</div>
      <canvas ref={cv} aria-hidden /><div className="sx-shade" />
      <header className="sx-top"><Link to="/" aria-label={L('SABAQTAS — басты бет', 'SABAQTAS — главная')}><Mark /><span>SABAQTAS</span></Link><button type="button" onClick={full}>{L('Толық экран', 'Полный экран')}</button></header>
      {e && <Ctx.Provider value={e}>{children}</Ctx.Provider>}
    </div>
  );
}
