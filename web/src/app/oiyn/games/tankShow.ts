import { f1, num, type Q } from '../core';
import { HULL, type TankQ } from '../tank';
import { Show, cl, load, rnd, type Box3, type P } from '../desk';
import bargeI from '../img/s_barge.webp'; import blockI from '../img/s_block.webp'; import subI from '../img/s_sub.webp'; import chestI from '../img/s_chest.webp'; import weightI from '../img/s_weight.webp'; import ballI from '../img/ball.webp';

const SP: Record<string, Box3> = { barge: [0, 0.45, 1.7], block: [0, 0.5, 1.4], sub: [0, 0.35, 1.7], chest: [0, 0.24, 0.8], weight: [0, 0.2, 0.5], ball: [0, 1, 2.1] };
const X0 = 0.95, X1 = 9.75, WL = 1.9, BED = 0.14, D = 0.72, WET = '#5f9fae', OIL = '#c79a4a';
/** Су ыдысы: әр ойыншының кемесі (не денесі) бір қатарда, жауабына қарай жүзеді, батады, қалқиды */
export class TankShow extends Show {
  private R!: TankQ; private xs: (number | null)[] = []; private z: number[] = []; private vz: number[] = []; private lit: boolean[] = []; private wet: number[] = [];
  private im = { barge: load(bargeI), block: load(blockI), sub: load(subI), chest: load(chestI), weight: load(weightI), ball: load(ballI) };
  round(q: Q) { this.R = q as TankQ; this.z = []; this.vz = []; this.xs = []; }
  calm() { this.xs = []; this.lit = []; this.wet = []; this.z = []; this.vz = []; }
  fire(xs: (number | null)[]) { this.xs = xs; this.end = this.R.kind === 'load' ? 5 : 4.6; }
  private get sc() { return Math.min(1.05, 8.8 / this.cols / 1.62); }
  /** Ойыншы көп болса, екі қатарға тұрады: жұп нөмірі алда, тағы жартысы артта, аралықтарында */
  private get rows() { return this.d.n > 10 ? 2 : 1; }
  private get cols() { return Math.max(1, Math.ceil(this.d.n / this.rows) + (this.rows > 1 ? 0.5 : 0)); }
  private cx(i: number) { const k = this.rows; return X0 + ((X1 - X0) * (Math.floor(i / k) + 0.5 + (i % k) * 0.5)) / this.cols; }
  /** Заттың табаны қай биіктікте тоқтайды */
  private goal(x: number | null, on: boolean): number {
    const r = this.R, s = this.sc;
    if (r.kind === 'load') { const d = on && x !== null ? r.depth!(x) : r.d0!; return d === Infinity ? BED : WL - d * 0.1 * s; }
    if (r.kind === 'dens') { if (!on || x === null) return WL - 0.3 * s; const d = r.depth!(x); return d === Infinity ? BED : WL - d * 0.1 * s; }
    if (r.kind === 'hover') { if (!on || x === null) return 0.95; const l = r.lift!(x); return l === 0 ? 0.95 : l > 0 ? WL - 0.4 * s : BED - 0.02; }
    if (!on || x === null) return BED; const l = r.lift!(x), R = this.bal(x) * s; return l === 0 ? BED + 0.2 : l < 0 ? BED : WL - 0.62 * s - R * 1.1;
  }
  /** Шардың радиусы: көлемі x литр */
  private bal(x: number) { return Math.min(0.62, 0.26 * Math.cbrt(Math.max(0, x) / 3)); }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), s = this.sc, oil = r.rho !== 1000, few = n <= 8, hang = r.kind === 'load' ? 1.5 : r.kind === 'lift' ? 1.4 : 0.5; this.at = {};
    const [lx, ly] = d.pr([X0, WL, D]), [rx, by] = d.pr([X1, 0.1, D]);
    if (oil) { g.fillStyle = 'rgba(190,125,25,.5)'; g.fillRect(lx, ly, rx - lx, by - ly); const a = d.pr([X0, WL, -D]), b = d.pr([X1, WL, -D]); g.fillStyle = 'rgba(225,165,60,.55)'; g.beginPath(); g.moveTo(lx, ly); g.lineTo(rx, ly); g.lineTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.fill(); }
    const deep = oil ? OIL : WET;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => (this.rows > 1 ? (b % 2) - (a % 2) : 0) || a - b);
    for (const i of order) {
      const c = d.col[i] || '#ff5a4d', x = this.xs[i] ?? null, on = T >= hang && this.xs.length > 0, act = this.xs.length > 0 && x !== null, to = this.goal(x, on && act), X = this.cx(i), Y = this.rows > 1 ? (i % 2 ? -0.4 : 0.4) : 0;
      if (this.z[i] === undefined) { this.z[i] = to; this.vz[i] = 0; }
      // судың кедергісі бар серіппе: жүзгенде тербеліп барып тоқтайды, батқанда баяу кетеді
      const sink = to <= BED + 0.01 || (r.kind !== 'load' && r.kind !== 'dens'), pull = sink ? Math.sign(to - this.z[i]) * Math.min(1.5, Math.abs(to - this.z[i]) * 5) * (this.speed(x)) : (to - this.z[i]) * 26; this.vz[i] += pull * dt; this.vz[i] *= Math.exp(-dt * (sink ? 2.4 : 3.4)); this.z[i] += this.vz[i] * dt; if (this.z[i] < BED) { this.z[i] = BED; this.vz[i] = 0; }
      const bob = !sink || !on ? Math.sin(d.clock * 1.6 + i * 1.3) * 0.012 : 0, z = this.z[i] + bob, tiltA = Math.sin(d.clock * 1.2 + i) * 0.012 + (on && to <= BED + 0.01 && r.kind === 'load' && z > BED + 0.02 ? 0.12 * cl((WL - z) / 1) : 0), p: P = [X, z, Y];
      const cut = d.pr([X, WL, Y])[1], both = (im: HTMLImageElement, col: string, q: P, box: Box3, k: number, a = 0, sy = 1) => { for (const under of [false, true]) { g.save(); g.beginPath(); if (under) g.rect(lx, cut, rx - lx, by - cut + 4); else g.rect(-50, -50, 9999, cut + 50); g.clip(); if (under) g.globalAlpha = 0.92; d.put(g, under ? d.dye(im, col, deep) : d.dye(im, col), q, box, k, a, sy); g.restore(); } };
      if (z < WL && z > BED + 0.4) { const [ex, ey, k] = d.pr([X, WL, Y]); g.fillStyle = 'rgba(0,20,28,.28)'; g.beginPath(); g.ellipse(ex, ey, 0.72 * s * k, 0.13 * s * k, 0, 0, 7); g.fill(); }
      let topZ = 0;
      if (r.kind === 'load') {
        const h = Math.min(1, Math.max(0, (T - 0.2) / (hang - 0.2))), size = act ? Math.min(1.7, 1.15 * Math.cbrt(Math.max(0.02, x!) / 2)) : 0, deck = z + 0.62 * s, wz = deck + (1 - h * h) * 1.15; topZ = Math.max(z + 0.95 * s, act && T >= 0 ? wz + 0.36 * s * size : 0);
        if (act && T >= 0) both(this.im.weight, '#fff', [X, wz, Y - 0.02], SP.weight, s * size); both(this.im.barge, c, p, SP.barge, s, tiltA); this.redline(g, [X, z + r.line! * 0.1 * s, Y + 0.36 * s], (0.58 + (0.12 * r.line!) / HULL) * s, tiltA);
        if (i === 0) this.at.line = [X, 0.5, 0.3];
      } else if (r.kind === 'dens') { const h = r.h! / 10; topZ = z + h * s; both(this.im.block, c, p, SP.block, s, tiltA, h); this.redline(g, [X, z + r.line! * 0.1 * s, Y + 0.31 * s], 0.5 * s, tiltA); if (i === 0) this.at.line = [X, 0.5, 0.3]; }
      else if (r.kind === 'hover') { topZ = z + 0.82 * s; both(this.im.sub, c, p, SP.sub, s * 0.92, sink && on ? cl(Math.abs(this.vz[i]) * 0.6) * -0.1 * Math.sign(this.vz[i]) : 0); if (i === 0) this.at.line = [X, z + 0.8 * s, 0]; }
      else {
        const R = act ? this.bal(x!) * cl(T / 1.2) * s : 0.05 * s, bz = z + 0.52 * s + R * 1.12, [ax, ay] = d.pr([X, z + 0.44 * s, Y]), [bx, by2] = d.pr([X, bz - R, Y]); g.strokeStyle = '#d9c9a8'; g.lineWidth = Math.max(1, 0.018 * d.px); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by2); g.stroke(); topZ = bz + R;
        const ball: Box3 = [0, 0, 2.1]; both(this.im.ball, c, [X, bz, Y], ball, R); both(this.im.chest, '#fff', p, SP.chest, s); if (i === 0) this.at.line = [X, topZ + 0.06, 0];
      }
      // жауабы
      if (act && few && T >= 0) { const [tx, ty, k] = d.pr([X, topZ + 0.1, 0]), px = Math.max(12, 0.2 * k * Math.min(1, s + 0.15)); g.font = `700 ${px}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; const t = `${num(x!)} ${r.unit[0]}`, w = g.measureText(t).width; g.fillStyle = 'rgba(14,11,12,.72)'; g.beginPath(); g.roundRect(tx - w / 2 - 6, ty - px * 1.05, w + 12, px * 1.4, 6); g.fill(); g.fillStyle = '#fff'; g.fillText(t, tx, ty); }
      // көпіршік, шашырау, ұшқын
      if (on && act) {
        if (!this.wet[i] && (r.kind === 'dens' ? z < WL - 0.36 * s : r.kind === 'load' ? to <= BED + 0.01 && z < WL - HULL * 0.1 * s : false)) { this.wet[i] = 1; d.water([X, WL, Y + 0.1], WL); }
        if (sink && Math.abs(this.vz[i]) > 0.12 && z < WL - 0.2 && rnd() < dt * (few ? 14 : 4)) d.dots.push({ p: [X + (rnd() - 0.5) * 0.7 * s, z + 0.2, Y + 0.1], v: [0, 0.5 + rnd() * 0.4, 0], t: 0, life: Math.min(1.6, Math.max(0.2, (WL - z - 0.2) / 0.9)), r: 0.02 + rnd() * 0.025, c: '#cdeaf0', add: false, grow: 0, g: -0.1, drag: 0.1 });
        if (T > this.end - 0.7 && !this.lit[i]) { this.lit[i] = true; if (r.miss(x!) <= r.tol) { const q: P = [X, topZ, Y]; d.spark(q, '#ffc766', few ? 46 : 18, 1.7, 1.1); d.flash.push({ p: q, c: '#ffc766', t: 0, r: 1.2 }); } }
      }
    }
    if (r.kind === 'load') this.at.water = [X1 - (this.d.port ? 2.3 : 0.95), 0.42, D]; if (T >= 0) delete this.at.line; void f1;
  }
  /** Қателігі үлкен болса, тезірек қозғалады */
  private speed(x: number | null) { if (x === null || !this.R.lift) return 0.7; return Math.min(1.6, 0.35 + 1.4 * (Math.abs(this.R.lift(x)) / this.R.ans)); }
  private redline(g: CanvasRenderingContext2D, p: P, half: number, a: number) { const [x, y, k] = this.d.pr(p); g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#ff3b30'; g.lineWidth = Math.max(2, 0.035 * k * Math.min(1, this.sc + 0.2)); g.beginPath(); g.moveTo(-half * k, 0); g.lineTo(half * k, 0); g.stroke(); g.restore(); }
}
