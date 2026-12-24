import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { L } from '../lib/i18n';
import { Mark } from '../ui/icons';
import { BOAT, ROUNDS, WALL, type Flight } from './rounds';
import '../sahna/sahna.css';
import dist from './img/dist.webp'; import wall from './img/wall.webp'; import boom from './img/boom.webp'; import ring from './img/ring.webp'; import boat from './img/boat.webp'; import ballImg from './img/ball.webp'; import boatImg from './img/boat_s.webp';

/* Үстел үстіндегі ойыншық полигон. Көріністің өзі алдын ала түсірілген сурет (tools/oiyn/game.py), доптар, іздер мен
   жарқыл соның үстіне нақты масштабта салынады: 1 м = 0,1 бірлік. Камера суреттің ішінде жылжиды. */
const PLATES = [dist, wall, boom, ring, boat], U = 0.1, CX = 5, DD = 26, HC = 6.5, PW = 19.6, PH = (PW * 1912) / 3400, PX = 1, PZ = 2.1, INK = '#0e0b0c';
type P = [number, number, number]; // x — оңға, z — жоғары, d — көрерменге қарай
interface Dot { p: P; v: P; t: number; life: number; r: number; c: string; add: boolean; grow: number; g: number; drag: number }
const rnd = Math.random, cl = (x: number) => Math.min(1, Math.max(0, x));
const load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };

export class DeskApi {
  private c: CanvasRenderingContext2D; private w = 1; private h = 1; private dpr = 1; private raf = 0; private last = 0;
  private cam = { x: 4.7, z: 1.8, w: 12 }; private to = { ...this.cam }; private side = false; private snap = true;
  private ball = load(ballImg); private boat = load(boatImg); private tint: HTMLCanvasElement[] = []; private col: string[] = [];
  private n = 0; private ri = 0; private fl: (Flight | null)[] = []; private T = -1; private end = 0; private hit: number[] = []; private shot = new Set<number>(); private dots: Dot[] = []; private flash: { p: P; c: string; t: number; r: number }[] = []; private shake = 0; private clock = 0;
  private pins = new Map<HTMLElement, string>(); private fs = new Set<() => void>(); private at: Record<string, P> = {}; private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(private host: HTMLElement, private cv: HTMLCanvasElement, private film: HTMLElement) {
    this.c = cv.getContext('2d')!; this.ball.onload = () => this.paint(); new ResizeObserver(() => this.size()).observe(host); this.size(); this.raf = requestAnimationFrame(this.tick);
  }
  dispose() { cancelAnimationFrame(this.raf); }
  each(f: () => void) { this.fs.add(f); return () => { this.fs.delete(f); }; }
  bind(at: string, el: HTMLElement) { this.pins.set(el, at); return () => { this.pins.delete(el); }; }

  private size() {
    this.w = this.host.clientWidth || 1; this.h = this.host.clientHeight || 1; this.dpr = Math.min(2, devicePixelRatio || 1); this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr; this.aim();
  }
  /** Камера: ойын кезінде бүкіл дала, нәтижеде сол жағы тақтайшаға босайды */
  view(side: boolean) { this.side = side; this.aim(); }
  private aim() {
    const a = this.w / this.h, port = a < 0.95, top = PZ + PH / 2, bot = PZ - PH / 2; let w = this.side && !port ? Math.min(19.4, PH * a) : Math.min(12, PH * Math.max(a, 0.9)), x = this.side && !port ? PX + PW / 2 - 0.1 - w / 2 : -1.35 + w / 2;
    if (port) { w = 12; x = 4.65; } const h = w / a, base = port ? (this.side ? 0.34 : 0.56) : this.side ? 0.7 : 0.765;
    let z = h * (base - 0.5); if (!port) z = Math.min(top - h / 2, Math.max(bot + h / 2, z)); this.to = { x, z, w }; if (this.snap) { this.cam = { ...this.to }; this.snap = false; }
  }
  /** Нүктенің экрандағы орны мен масштабы */
  private pr([x, z, d]: P): [number, number, number] { const k = DD / (DD - d), s = this.w / this.cam.w; return [(CX + (x - CX) * k - this.cam.x) * s + this.w / 2, this.h / 2 - (HC + (z - HC) * k - this.cam.z) * s, s * k]; }

  round(i: number) {
    this.ri = i; this.calm(); const [x, y] = ROUNDS[i].target, k = ROUNDS[i].key; this.at = { gun: [0.05, 0.98, 0] };
    if (k === 'boat') this.at.boat = [BOAT.from * U, 1.45, 0]; else this.at.target = k === 'dist' || k === 'wall' ? [x * U + 0.1, 1.05, -0.6] : k === 'boom' ? [x * U, y * U + 0.4, 0] : [x * U + 0.42, y * U, 0];
    if (k === 'wall') this.at.wall = [WALL.x * U, WALL.h * U + 0.12, 0];
  }
  load(cs: string[]) { this.n = cs.length; this.col = cs; this.paint(); }
  /** Ақ допты әр ойыншының түсіне бояу; жылтыры сақталады */
  private paint() {
    if (!this.ball.complete || !this.ball.naturalWidth) return; const N = 128;
    this.tint = this.col.map((c) => { const k = document.createElement('canvas'); k.width = k.height = N; const g = k.getContext('2d')!; g.drawImage(this.ball, 0, 0, N, N); g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.55; g.drawImage(this.ball, 0, 0, N, N); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; const h = g.createRadialGradient(N * 0.34, N * 0.33, 0, N * 0.34, N * 0.33, N * 0.15); h.addColorStop(0, 'rgba(255,240,215,.95)'); h.addColorStop(0.35, 'rgba(255,235,205,.35)'); h.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = h; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.ball, 0, 0, N, N); return k; });
  }
  calm() { this.T = -1; this.fl = []; this.dots = []; this.flash = []; this.hit = []; }
  fire(f: (Flight | null)[]) { this.calm(); this.fl = f; this.shot = new Set(); this.T = 0; this.end = Math.min(14, Math.max(0.5, this.ri === 4 ? 6 : 0, ...f.map((x) => (x ? x.wait + x.t1 : 0)))); }
  done() { return this.T > this.end + 1; }

  private lane(i: number) { return this.n < 2 ? 0 : (0.5 - i / (this.n - 1)) * Math.min(1.1, 0.2 * this.n); }
  private get br() { return this.n > 16 ? 0.075 : this.n > 8 ? 0.09 : 0.115; }
  private pos(f: Flight, i: number, t: number): P { return [f.v * f.cos * t * U, Math.max(0, f.v * f.sin * t - 5 * t * t) * U + this.br, this.lane(i) * cl(t * 3)]; }
  /** Доп тигеннен кейін: секіріп барып тоқтайды, қабырғадан сырғып түседі, суға батады */
  private rest(f: Flight, i: number, s: number): [P, number] {
    const e = this.pos(f, i, f.t1), h = f.end[1] * U;
    if (this.ri === 4) return f.miss <= 1 ? [[this.boatX() + (i % 5) * 0.07 - 0.1, 0.36 + this.br + Math.sin(this.clock * 1.7) * 0.012, 0.05], 1] : [[e[0], e[1] + 0.09 - s * 0.35, e[2]], cl(1 - s * 1.8)];
    if (f.how === 'wall') { const fall = Math.sqrt(h / 1.4), q = Math.min(s, fall); return [[e[0] - 0.14 - 0.12 * cl(s / Math.max(0.2, fall)), Math.max(this.br, h + this.br - 1.4 * q * q), e[2]], 1]; }
    const top = this.ri < 2 && Math.abs(f.end[0] - ROUNDS[this.ri].target[0]) < 5.6 ? 0.1 : 0; let b = 0; if (s < 0.34) b = 0.16 * 4 * (s / 0.34) * (1 - s / 0.34); else if (s < 0.54) b = 0.05 * 4 * ((s - 0.34) / 0.2) * (1 - (s - 0.34) / 0.2); return [[e[0], e[1] + top + b, e[2]], 1];
  }
  private boatX() { return Math.max(5.65, (BOAT.from - BOAT.u * Math.max(0, this.T)) * U); /* науаның шетінде тоқтайды */ }
  private puff(p: P, c: string, n: number, up: number, r = 0.1) { for (let k = 0; k < n; k++) this.dots.push({ p: [...p], v: [(rnd() - 0.5) * 1.1, rnd() * up, (rnd() - 0.5) * 0.9], t: 0, life: 0.7 + rnd() * 0.7, r: r * (0.6 + rnd()), c, add: false, grow: 2.4, g: 0.25, drag: 2.6 }); }
  private spark(p: P, c: string, n: number, v: number, life = 1) { for (let k = 0; k < n; k++) { const a = rnd() * 6.283, q = v * (0.45 + rnd() * 0.6); this.dots.push({ p: [...p], v: [Math.cos(a) * q, Math.sin(a) * q, 0], t: 0, life: life * (0.6 + rnd() * 0.6), r: 0.017 + rnd() * 0.013, c: rnd() < 0.25 ? '#fff3d6' : c, add: true, grow: 0, g: 0.9, drag: 1.5 }); } }
  private water(p: P) { for (let k = 0; k < 26; k++) this.dots.push({ p: [p[0], 0.12, p[2]], v: [(rnd() - 0.5) * 0.9, 0.7 + rnd() * 1.5, (rnd() - 0.5) * 0.5], t: 0, life: 0.55 + rnd() * 0.35, r: 0.014 + rnd() * 0.022, c: '#d5ecf5', add: false, grow: 0, g: 3.6, drag: 0.4 }); this.flash.push({ p: [p[0], 0.1, p[2]], c: 'ring', t: 0, r: 0.6 }); }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016); this.last = now; this.clock += dt; if (this.T >= 0) this.T += dt;
    const k = this.still ? 1 : 1 - Math.exp(-dt * 3.2), cam = this.cam, to = this.to; cam.x += (to.x - cam.x) * k; cam.z += (to.z - cam.z) * k; cam.w += (to.w - cam.w) * k; this.shake *= Math.exp(-dt * 9);
    const s = this.w / cam.w, sh = this.still ? 0 : Math.sin(this.clock * 70) * this.shake * s; this.film.style.transform = `translate3d(${(PX - PW / 2 - cam.x) * s + this.w / 2 + sh}px,${this.h / 2 - (PZ + PH / 2 - cam.z) * s}px,0) scale(${(PW * s) / 1700})`;
    this.draw(dt, sh); for (const f of this.fs) f();
    if (this.at.boat) this.at.boat[0] = this.boatX();
    for (const [el, at] of this.pins) { const p = this.at[at]; el.style.opacity = p ? '1' : '0'; if (p) { const q = this.pr(p); el.style.transform = `translate3d(${q[0]}px,${q[1]}px,0)`; } }
  };
  private draw(dt: number, sh: number) {
    const g = this.c, r = ROUNDS[this.ri], T = this.T; g.setTransform(this.dpr, 0, 0, this.dpr, sh * this.dpr, 0); g.clearRect(-20, 0, this.w + 40, this.h);
    // қайық
    if (this.ri === 4 && this.boat.complete) { const [x, y, k] = this.pr([this.boatX(), 0.095, 0]), bob = Math.sin(this.clock * 1.7) * 0.012 * k, w = 2 * k; g.save(); g.translate(x, y - bob); g.save(); g.globalAlpha = 0.2; g.beginPath(); g.rect(-w, 0, 2 * w, 0.2 * k); g.clip(); g.scale(1, -0.42); g.drawImage(this.boat, -w / 2, -w * 0.8, w, w); g.restore(); g.fillStyle = 'rgba(0,8,14,.45)'; g.beginPath(); g.ellipse(0, 0.0, 0.56 * k, 0.06 * k, 0, 0, 7); g.fill(); g.rotate(Math.sin(this.clock * 1.3) * 0.025); g.drawImage(this.boat, -w / 2, -w * 0.8025, w, w); g.restore(); }
    const order = this.fl.map((_, i) => i).sort((a, b) => this.lane(a) - this.lane(b)), many = this.n > 16;
    // іздері
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const i of order) { const f = this.fl[i]; if (!f || T < f.wait) continue; const q = Math.min(f.t1, T - f.wait), N = Math.max(2, Math.ceil((q / f.t1) * 48)); g.strokeStyle = this.col[i]; g.beginPath(); let on = false; for (let j = 0; j <= N; j++) { const t = (j / N) * q, p = this.pos(f, i, t); if (Math.hypot(p[0], p[1]) < 0.72) continue; const [x, y] = this.pr(p); if (on) g.lineTo(x, y); else { g.moveTo(x, y); on = true; } } const s = this.w / this.cam.w; g.globalAlpha = many ? 0.12 : 0.2; g.lineWidth = s * (many ? 0.05 : 0.085); g.stroke(); g.globalAlpha = many ? 0.55 : 0.92; g.lineWidth = Math.max(1.2, s * (many ? 0.014 : 0.024)); g.stroke(); }
    g.globalAlpha = 1;
    // доптар
    for (const i of order) {
      const f = this.fl[i]; if (!f || T < f.wait) continue; const s = T - f.wait, key = Math.round(f.wait * 50);
      if (!this.shot.has(key)) { this.shot.add(key); const a = (r.key === 'wall' ? 45 : r.deg) * (Math.PI / 180), m: P = [-0.12 + 0.82 * Math.cos(a), 0.34 + 0.82 * Math.sin(a), 0]; this.shake = 0.03; this.flash.push({ p: m, c: '#ffb45a', t: 0, r: 1.5 }); for (let k = 0; k < 22; k++) { const b = a + (rnd() - 0.5) * 0.7, q = 0.4 + rnd() * 1.7; this.dots.push({ p: [...m], v: [Math.cos(b) * q, Math.sin(b) * q, 0], t: 0, life: 1.1 + rnd() * 1.1, r: 0.09 + rnd() * 0.1, c: '#b9aea4', add: false, grow: 1.5, g: -0.12, drag: 2.8 }); } this.spark(m, '#ffb14a', 18, 2.6, 0.5); }
      let p = this.pos(f, i, Math.min(s, f.t1)), alpha = 1; const after = s - f.t1, pop = this.ri === 2 && f.end[1] > 0;
      if (after >= 0) {
        if (!this.hit[i]) { this.hit[i] = 1; const e = this.pos(f, i, f.t1), ok = f.miss <= 1; if (pop) { this.spark(e, this.col[i], many ? 26 : 90, 2.5, 1.5); this.flash.push({ p: e, c: this.col[i], t: 0, r: 2 }); } else if (this.ri === 4) { if (!ok) this.water(e); } else this.puff(e, f.how === 'wall' ? '#a89c8c' : '#8d6a4c', many ? 5 : 11, 0.5, 0.06); if (ok && (this.ri < 2 || this.ri === 4)) { this.spark([e[0], e[1] + 0.12, e[2]], '#ffc766', many ? 16 : 46, 1.7, 1.1); this.flash.push({ p: e, c: '#ffc766', t: 0, r: 1.3 }); } }
        if (pop) continue; [p, alpha] = this.rest(f, i, after);
      } else if (Math.hypot(p[0], p[1]) < 0.75 && f.v * f.cos * f.t1 * U > 0.9) continue; // оқпанның ішінде
      if (this.ri === 3 && f.miss <= 1 && s >= f.t1 / 2 && !this.shot.has(1000 + i)) { this.shot.add(1000 + i); this.spark([3, 2, 0], '#ffd98a', 50, 1.6, 1.1); this.flash.push({ p: [3, 2, 0], c: '#ffc766', t: 0, r: 1.4 }); }
      const hgt = p[1] - this.br, gz = this.ri < 2 && Math.abs(p[0] - r.target[0] * U) < 0.56 ? 0.1 : 0, [x, y, k] = this.pr(p);
      if (!(this.ri === 4 && p[0] > 4.9)) { const [gx, gy] = this.pr([p[0] + 0.06 + hgt * 0.18, gz, p[2]]), w = this.br * k * (1.15 + hgt * 0.5); g.globalAlpha = 0.6 * Math.exp(-hgt * 1.3); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(8,3,0,1)'); q.addColorStop(0.5, 'rgba(8,3,0,.6)'); q.addColorStop(1, 'rgba(8,3,0,0)'); g.save(); g.translate(gx, gy); g.scale(w * 1.35, w * 0.42); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
      const R = this.br * k * 1.05; g.globalAlpha = alpha; if (this.tint[i]) g.drawImage(this.tint[i], x - R, y - R, 2 * R, 2 * R); g.globalAlpha = 1;
    }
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

export function Desk({ round, children }: { round: number; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), film = useRef<HTMLDivElement>(null), [e, setE] = useState<DeskApi | null>(null), [seen, setSeen] = useState<number[]>([round]);
  useEffect(() => { const x = new DeskApi(host.current!, cv.current!, film.current!); if (location.search.includes('dbg')) (window as unknown as { __d: unknown }).__d = x; setE(x); return () => x.dispose(); }, []);
  // қазіргі және келесі раундтың суреті ғана жүктеледі
  useEffect(() => { setSeen((s) => [...new Set([...s, round])]); const t = setTimeout(() => setSeen((s) => [...new Set([...s, round, Math.min(PLATES.length - 1, round + 1)])]), 1500); return () => clearTimeout(t); }, [round]);
  const full = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { /* қолдамайды */ } };
  return (
    <div className="sx" ref={host} style={{ background: INK }}>
      <div className="dg-film" ref={film}>{PLATES.map((s, i) => seen.includes(i) && <img key={s} src={s} alt="" className={i === round ? 'on' : ''} />)}</div>
      <canvas ref={cv} aria-hidden /><div className="sx-shade" />
      <header className="sx-top"><Link to="/" aria-label={L('SABAQTAS — басты бет', 'SABAQTAS — главная')}><Mark /><span>SABAQTAS</span></Link><button type="button" onClick={full}>{L('Толық экран', 'Полный экран')}</button></header>
      {e && <Ctx.Provider value={e}>{children}</Ctx.Provider>}
    </div>
  );
}
