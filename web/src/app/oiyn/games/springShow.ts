import type { Q } from '../core';
import type { SpringQ } from '../spring';
import { Show, load, type Box3 } from '../desk';
import { label, win } from './turns';
import kirI from '../img/s_kir.webp';

const KIR: Box3 = [0, 0.2, 0.56], X0 = 1.15, X1 = 9.55, TOP = 2.72, REST = 0.5, EXT = 0.85, HOLD = 0.7;
/** Серіппелер: бәріне жүк бір мезетте ілінеді, тербеліп барып тоқтайды; дәлінің ілгегі белгіде тұрады */
export class SpringShow extends Show {
  private R!: SpringQ; private xs: (number | null)[] = []; private lit = false; private im = load(kirI);
  round(q: Q) { this.R = q as SpringQ; }
  calm() { this.xs = []; this.lit = false; }
  fire(xs: (number | null)[]) { this.xs = xs; this.end = HOLD + 3.9; }
  draw(g: CanvasRenderingContext2D, _dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), few = n <= 8, gx = (X1 - X0) / n, sc = Math.min(1.25, gx / 0.42), rad = Math.min(0.13, gx * 0.3), zl = TOP - REST - EXT; this.at = { line: [X0 - 0.5, zl, 0] };
    { const [ax, ay, k] = d.pr([X0 - 0.35, zl, 0]), bx = d.pr([X1 + 0.35, zl, 0])[0]; g.strokeStyle = '#ff6a4d'; g.lineWidth = Math.max(2, 0.026 * k); g.setLineDash([10, 8]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, ay); g.stroke(); g.setLineDash([]); }
    for (let i = 0; i < n; i++) {
      const x = X0 + gx * (i + 0.5), v = this.xs[i] ?? null, ok = v !== null && r.miss(v) <= r.tol, full = v === null ? 0 : ok ? 1 : Math.min(9, r.ext(v)), H = 0.37 * sc, t = T - HOLD, low = TOP - H - 0.01;
      // жүк ілінгенше серіппе бос; ілінген соң өшетін тербеліс
      const e = v === null || t < 0 ? 0 : full > 1.8 ? Math.min(9, t * t * 9) * EXT : full * EXT * (1 - Math.exp(-1.7 * t) * Math.cos(7.5 * t)), end = Math.min(REST + e, low), z = TOP - end;
      this.coil(g, x, TOP, z, rad, few ? 9 : 7);
      if (v !== null) { const up = t < 0 ? (1 - Math.max(0, T) / HOLD) * -0.9 : 0, b = Math.max(0, z - H + up); d.shade(g, [x, 0, 0], 0.3 * sc, 0.08 * sc, 0.2 + 0.5 * Math.max(0, 1 - b)); d.put(g, d.dye(this.im, d.col[i]), [x, b, 0.05], KIR, sc); if (few && n <= 6) { const s = r.load(v); label(g, d, s, [x, b + 0.13 * sc, 0.12], Math.min(0.12, 0.5 / s.length) * sc); } }
      if (T > this.end && !this.lit && ok) win(d, [x, zl, 0.2], few);
    }
    if (T > this.end && this.xs.length) this.lit = true;
  }
  private coil(g: CanvasRenderingContext2D, x: number, z0: number, z1: number, R: number, N: number) {
    const d = this.d, [X, y0, k] = d.pr([x, z0, 0]), y1 = d.pr([x, z1, 0])[1], a = y0 + 0.07 * k, b = y1 - 0.05 * k, h = (b - a) / N, w = R * k, lw = Math.max(1.3, 0.024 * k); g.lineCap = 'round';
    const seg = (i: number, front: boolean) => { const y = a + h * i; g.beginPath(); if (front) { g.moveTo(X - w, y); g.bezierCurveTo(X - w * 0.6, y + h * 0.42, X + w * 0.6, y + h * 0.62, X + w, y + h * 0.5); } else { g.moveTo(X + w, y + h * 0.5); g.bezierCurveTo(X + w * 0.6, y + h * 0.42, X - w * 0.6, y + h * 0.85, X - w, y + h); } g.stroke(); };
    g.strokeStyle = '#5d666f'; g.lineWidth = lw; for (let i = 0; i < N; i++) seg(i, false);
    g.strokeStyle = '#39414a'; g.lineWidth = lw * 1.5; for (let i = 0; i < N; i++) seg(i, true); g.strokeStyle = '#d9e2ea'; g.lineWidth = lw * 0.8; for (let i = 0; i < N; i++) seg(i, true);
    g.strokeStyle = '#c9d2da'; g.lineWidth = lw; g.beginPath(); g.moveTo(X, y0); g.lineTo(X, a - 0.02 * k); g.lineTo(X - w, a); g.moveTo(X - w, b); g.lineTo(X, b + 0.02 * k); g.lineTo(X, y1); g.stroke();
  }
}
