import type { Q } from '../core';
import type { ChargeQ } from '../charge';
import { Show, cl, load, type Box3 } from '../desk';
import { marble, win } from './turns';
import baseI from '../img/s_tubeb.webp'; import tubeI from '../img/s_tube.webp';

const BASE: Box3 = [0, 0.1, 0.8], TUBE: Box3 = [0, 1.02, 2.3], X0 = 0.6, X1 = 8.9, F0 = 0.2, MARK = 0.72, TOP = 1.86, RB = 0.125;
/** Шыны түтіктер: табаны да, шары да зарядталған; тебу күші салмағына тең болған жерде шар қалқиды */
export class ChargeShow extends Show {
  private R!: ChargeQ; private xs: (number | null)[] = []; private z: number[] = []; private v: number[] = []; private lit = false; private im = { base: load(baseI), tube: load(tubeI) };
  round(q: Q) { this.R = q as ChargeQ; }
  calm() { this.xs = []; this.z = []; this.v = []; this.lit = false; }
  fire(xs: (number | null)[]) { this.xs = xs; this.end = 4.8; }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), few = n <= 8, rows = n > 12 ? 2 : 1, cols = Math.ceil(n / rows) + (rows > 1 ? 0.5 : 0), s = Math.min(1.42, (X1 - X0) / cols / 0.72, rows > 1 ? 1.05 : 9), hz = (F0 + MARK) * s, q = Math.min(0.05, dt); this.at = {};
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => (b % rows) - (a % rows) || a - b);
    for (const row of rows > 1 ? [1, 0] : [0]) {
      const Y = rows > 1 ? 0.9 - row * 2.6 : 0;
      if (!r.ring) { const [ax, ay, k] = d.pr([X0 - 0.35, hz, Y]), bx = d.pr([X1 + 0.35, hz, Y])[0]; g.strokeStyle = '#ff6a4d'; g.lineWidth = Math.max(2, 0.024 * k); g.setLineDash([10, 8]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, ay); g.stroke(); g.setLineDash([]); } if (row === 0) this.at.mark = [X0 - 0.5, hz, Y];
      for (const i of order) {
        if (i % rows !== row) continue; const X = X0 + ((X1 - X0) * (Math.floor(i / rows) + 0.5 + (rows > 1 ? row * 0.5 : 0))) / cols, x = this.xs[i] ?? null, ok = x !== null && r.miss(x) <= r.tol, on = T > 0.4 && x !== null, low = F0 + RB, pos = !on ? 0 : ok || r.ring ? 1 : r.pos(x!), to = Math.min(TOP - RB, Math.max(low, F0 + MARK * Math.min(9, pos)));
        if (this.z[i] === undefined) { this.z[i] = low; this.v[i] = 0; } this.v[i] += (to - this.z[i]) * 22 * q; this.v[i] *= Math.exp(-q * 2.6); this.z[i] += this.v[i] * q; if (this.z[i] < low) { this.z[i] = low; this.v[i] *= -0.3; } if (this.z[i] > TOP - RB) { this.z[i] = TOP - RB; this.v[i] *= -0.4; }
        d.shade(g, [X, 0, Y], 0.42 * s, 0.12 * s, 0.7); d.put(g, d.dye(this.im.base, d.col[i] || '#efe6d6'), [X, 0, Y], BASE, s);
        if (on) { const [gx, gy, k] = d.pr([X, F0 * s, Y]), top = d.pr([X, this.z[i] * s, Y])[1], a = 0.3 + 0.08 * Math.sin(d.clock * 13 + i * 2); g.globalCompositeOperation = 'lighter'; const f = g.createLinearGradient(0, gy, 0, r.plate ? d.pr([X, TOP * s, Y])[1] : top); f.addColorStop(0, `rgba(90,170,255,${a * 1.5})`); f.addColorStop(1, `rgba(90,150,255,${r.plate ? a * 1.2 : 0.05})`); g.fillStyle = f; const w = 0.19 * s * k, y1 = r.plate ? d.pr([X, TOP * s, Y])[1] : top; g.fillRect(gx - w, y1, 2 * w, gy - y1); g.globalCompositeOperation = 'source-over'; }
        if (r.ring && x !== null) this.hoop(g, X, Y, s, r.ring(x), d.col[i], cl(T / 0.4), true);
        const p: [number, number, number] = [X, this.z[i] * s, Y]; if (r.ring && d.tint[i]) { const [bx, by, k] = d.pr(p), w = RB * s * k, m = g.createRadialGradient(bx - w * 0.35, by - w * 0.4, 0, bx, by, w); m.addColorStop(0, '#ffffff'); m.addColorStop(0.35, '#d9dfe6'); m.addColorStop(1, '#59636e'); g.fillStyle = m; g.beginPath(); g.arc(bx, by, w, 0, 7); g.fill(); } else marble(g, d, i, p, RB * s, false);
        d.put(g, this.im.tube, [X, 0, Y], TUBE, s); if (r.ring && x !== null) this.hoop(g, X, Y, s, r.ring(x), d.col[i], cl(T / 0.4), false);
        if (T > this.end && !this.lit && ok) win(d, [X, hz, Y + 0.2], few);
      }
    }
    if (T > this.end && this.xs.length) this.lit = true;
  }
  private hoop(g: CanvasRenderingContext2D, X: number, Y: number, s: number, v: number, c: string, u: number, back: boolean) { const z = Math.min(TOP - 0.06, F0 + MARK * v) + (1 - u) * 0.8, [x, y, k] = this.d.pr([X, z * s, Y]); g.strokeStyle = c; g.lineWidth = 0.05 * s * k; g.beginPath(); g.ellipse(x, y, 0.25 * s * k, 0.06 * s * k, 0, back ? Math.PI : 0, back ? 2 * Math.PI : Math.PI); g.stroke(); }
}
