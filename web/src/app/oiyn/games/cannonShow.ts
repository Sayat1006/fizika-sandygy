import { WALL_H, type Flight, type Part, type Round } from '../rounds';
import type { Q } from '../core';
import { Show, U, cl, load, rnd, type Box, type P } from '../desk';
import base from '../img/base.webp'; import g30 from '../img/g30.webp'; import g37 from '../img/g37.webp'; import g45 from '../img/g45.webp'; import g53 from '../img/g53.webp'; import target from '../img/target.webp';
import wall from '../img/wall.webp'; import tray from '../img/tray.webp'; import h11 from '../img/h11.webp'; import h16 from '../img/h16.webp'; import h20 from '../img/h20.webp'; import r13 from '../img/r13.webp';
import r16 from '../img/r16.webp'; import r20 from '../img/r20.webp'; 
import boatImg from '../img/boat_s.webp';

const gun: Box = [-1.4, 1.1, -0.4, 1.2];
export const PARTS: Record<Part, [string, number, Box]> = {
  g30: [g30, 0, gun], g37: [g37, 0, gun], g45: [g45, 0, [-1.4, 1.1, -0.4, 1.25]], g53: [g53, 0, [-1.4, 1.1, -0.4, 1.3]], target: [target, 40, [3.2, 5.4, -0.35, 1.2]], wall: [wall, 17.3, [1, 3.6, -0.45, 1.6]], tray: [tray, 0, [4.7, 10.1, -0.45, 0.7]],
  h11: [h11, 30, [2.4, 5, -0.35, 1.7]], h16: [h16, 30, [2.4, 5, -0.35, 2.2]], h20: [h20, 30, [2.4, 5, -0.35, 2.6]], r13: [r13, 30, [2.4, 5, -0.35, 1.85]], r16: [r16, 30, [2.4, 5, -0.35, 2.2]], r20: [r20, 30, [2.4, 5, -0.35, 2.6]],
};
export { base };
/** Зеңбірек, доптар, қайық */
export class CannonShow extends Show {
  private R!: Round; private T = -1; private fl: (Flight | null)[] = []; private hit: number[] = []; private shot = new Set<number>(); private boat = load(boatImg);
  calm() { this.fl = []; this.hit = []; }
  fire(xs: (number | null)[]) { const f = (this.fl = xs.map((x) => (x === null ? null : this.R.fly(x)))); this.shot = new Set(); this.end = Math.min(14, Math.max(0.5, this.R.boat ? this.R.ans + 4 : 0, ...f.map((x) => (x ? x.wait + x.t1 : 0)))); }
  round(q: Q) {
    const r = (this.R = q as Round); const [x, y] = r.target, k = r.key; this.at = { gun: [0.05, 0.98, 0] };
    if (r.boat) this.at.boat = [r.boat.from * U, 1.45, 0]; else this.at.target = k === 'dist' || k === 'wall' ? [x * U + 0.1, 1.05, -0.6] : k === 'boom' ? [x * U, y * U + 0.4, 0] : [x * U + 0.42, y * U, 0];
    if (r.wall) this.at.wall = [r.wall * U, WALL_H * U + 0.12, 0];
  }
  private get disc() { return this.R.key === 'dist' || this.R.key === 'wall'; }
  private lane(i: number) { return this.d.n < 2 ? 0 : (0.5 - i / (this.d.n - 1)) * Math.min(1.1, 0.2 * this.d.n); }
  private get br() { return this.d.n > 16 ? 0.075 : this.d.n > 8 ? 0.09 : 0.115; }
  private pos(f: Flight, i: number, t: number): P { return [f.v * f.cos * t * U, Math.max(0, f.v * f.sin * t - 5 * t * t) * U + this.br, this.lane(i) * cl(t * 3)]; }
  /** Доп тигеннен кейін: секіріп барып тоқтайды, қабырғадан сырғып түседі, суға батады */
  private rest(f: Flight, i: number, s: number): [P, number] {
    const e = this.pos(f, i, f.t1), h = f.end[1] * U;
    if (this.R.boat) return f.miss <= 1 ? [[this.boatX() + (i % 5) * 0.07 - 0.1, 0.36 + this.br + Math.sin(this.d.clock * 1.7) * 0.012, 0.05], 1] : [[e[0], e[1] + 0.09 - s * 0.35, e[2]], cl(1 - s * 1.8)];
    if (f.how === 'wall') { const fall = Math.sqrt(h / 1.4), q = Math.min(s, fall); return [[e[0] - 0.14 - 0.12 * cl(s / Math.max(0.2, fall)), Math.max(this.br, h + this.br - 1.4 * q * q), e[2]], 1]; }
    const top = this.disc && Math.abs(f.end[0] - this.R.target[0]) < 5.6 ? 0.1 : 0; let b = 0; if (s < 0.34) b = 0.16 * 4 * (s / 0.34) * (1 - s / 0.34); else if (s < 0.54) b = 0.05 * 4 * ((s - 0.34) / 0.2) * (1 - (s - 0.34) / 0.2); return [[e[0], e[1] + top + b, e[2]], 1];
  }
  private boatX() { return this.R.boat ? Math.max(5.65, (this.R.boat.from - this.R.boat.u * Math.max(0, this.T)) * U) : 0; /* науаның шетінде тоқтайды */ }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const r = this.R, void_ = dt; void void_; this.T = T; if (r.boat) this.at.boat[0] = this.boatX();
    // қайық
    if (this.R.boat && this.boat.complete) { const [x, y, k] = this.d.pr([this.boatX(), 0.095, 0]), bob = Math.sin(this.d.clock * 1.7) * 0.012 * k, w = 2 * k; g.save(); g.translate(x, y - bob); g.save(); g.globalAlpha = 0.2; g.beginPath(); g.rect(-w, 0, 2 * w, 0.2 * k); g.clip(); g.scale(1, -0.42); g.drawImage(this.boat, -w / 2, -w * 0.8, w, w); g.restore(); g.fillStyle = 'rgba(0,8,14,.45)'; g.beginPath(); g.ellipse(0, 0.0, 0.56 * k, 0.06 * k, 0, 0, 7); g.fill(); g.rotate(Math.sin(this.d.clock * 1.3) * 0.025); g.drawImage(this.boat, -w / 2, -w * 0.8025, w, w); g.restore(); }
    const order = this.fl.map((_, i) => i).sort((a, b) => this.lane(a) - this.lane(b)), many = this.d.n > 16;
    // іздері
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const i of order) { const f = this.fl[i]; if (!f || T < f.wait) continue; const q = Math.min(f.t1, T - f.wait), N = Math.max(2, Math.ceil((q / f.t1) * 48)); g.strokeStyle = this.d.col[i]; g.beginPath(); let on = false; for (let j = 0; j <= N; j++) { const t = (j / N) * q, p = this.pos(f, i, t); if (Math.hypot(p[0], p[1]) < 0.72) continue; const [x, y] = this.d.pr(p); if (on) g.lineTo(x, y); else { g.moveTo(x, y); on = true; } } const s = this.d.px; g.globalAlpha = many ? 0.12 : 0.2; g.lineWidth = s * (many ? 0.05 : 0.085); g.stroke(); g.globalAlpha = many ? 0.55 : 0.92; g.lineWidth = Math.max(1.2, s * (many ? 0.014 : 0.024)); g.stroke(); }
    g.globalAlpha = 1;
    // доптар
    for (const i of order) {
      const f = this.fl[i]; if (!f || T < f.wait) continue; const s = T - f.wait, key = Math.round(f.wait * 50);
      if (!this.shot.has(key)) { this.shot.add(key); const a = (r.key === 'wall' ? 45 : r.deg) * (Math.PI / 180), m: P = [-0.12 + 0.82 * Math.cos(a), 0.34 + 0.82 * Math.sin(a), 0]; this.d.shake = 0.03; this.d.flash.push({ p: m, c: '#ffb45a', t: 0, r: 1.5 }); for (let k = 0; k < 22; k++) { const b = a + (rnd() - 0.5) * 0.7, q = 0.4 + rnd() * 1.7; this.d.dots.push({ p: [...m], v: [Math.cos(b) * q, Math.sin(b) * q, 0], t: 0, life: 1.1 + rnd() * 1.1, r: 0.09 + rnd() * 0.1, c: '#b9aea4', add: false, grow: 1.5, g: -0.12, drag: 2.8 }); } this.d.spark(m, '#ffb14a', 18, 2.6, 0.5); }
      let p = this.pos(f, i, Math.min(s, f.t1)), alpha = 1; const after = s - f.t1, pop = this.R.key === 'boom' && f.end[1] > 0;
      if (after >= 0) {
        if (!this.hit[i]) { this.hit[i] = 1; const e = this.pos(f, i, f.t1), ok = f.miss <= 1; if (pop) { this.d.spark(e, this.d.col[i], many ? 26 : 90, 2.5, 1.5); this.d.flash.push({ p: e, c: this.d.col[i], t: 0, r: 2 }); } else if (this.R.boat) { if (!ok) this.d.water(e); } else this.d.puff(e, f.how === 'wall' ? '#a89c8c' : '#8d6a4c', many ? 5 : 11, 0.5, 0.06); if (ok && (this.disc || !!this.R.boat)) { this.d.spark([e[0], e[1] + 0.12, e[2]], '#ffc766', many ? 16 : 46, 1.7, 1.1); this.d.flash.push({ p: e, c: '#ffc766', t: 0, r: 1.3 }); } }
        if (pop) continue; [p, alpha] = this.rest(f, i, after);
      } else if (Math.hypot(p[0], p[1]) < 0.75 && f.v * f.cos * f.t1 * U > 0.9) continue; // оқпанның ішінде
      if (this.R.key === 'ring' && f.miss <= 1 && s >= f.t1 / 2 && !this.shot.has(1000 + i)) { this.shot.add(1000 + i); const c: P = [r.target[0] * U, r.target[1] * U, 0]; this.d.spark(c, '#ffd98a', 50, 1.6, 1.1); this.d.flash.push({ p: c, c: '#ffc766', t: 0, r: 1.4 }); }
      const hgt = p[1] - this.br, gz = this.disc && Math.abs(p[0] - r.target[0] * U) < 0.56 ? 0.1 : 0, [x, y, k] = this.d.pr(p);
      if (!(this.R.boat && p[0] > 4.9)) { const [gx, gy] = this.d.pr([p[0] + 0.06 + hgt * 0.18, gz, p[2]]), w = this.br * k * (1.15 + hgt * 0.5); g.globalAlpha = 0.6 * Math.exp(-hgt * 1.3); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(8,3,0,1)'); q.addColorStop(0.5, 'rgba(8,3,0,.6)'); q.addColorStop(1, 'rgba(8,3,0,0)'); g.save(); g.translate(gx, gy); g.scale(w * 1.35, w * 0.42); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
      const R = this.br * k * 1.05; g.globalAlpha = alpha; if (this.d.tint[i]) g.drawImage(this.d.tint[i], x - R, y - R, 2 * R, 2 * R); g.globalAlpha = 1;
    }
  }
}
