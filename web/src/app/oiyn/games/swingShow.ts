import type { Q } from '../core';
import { period, type SwingQ } from '../swing';
import { Show, cl, type P } from '../desk';

const TOP = 2.7, M = 1.72, A = 0.24, X0 = 1.6, X1 = 9.5, HOLD = 1.1; // 1 м = 1,72 бірлік
/** Маятниктер: сағат пен бәрі бір мезетте жіберіледі; ұзындығы дұрысы сағатпен бірге тербеле береді */
export class SwingShow extends Show {
  private R!: SwingQ; private xs: (number | null)[] = []; private lit = false;
  round(q: Q) { this.R = q as SwingQ; }
  calm() { this.xs = []; this.lit = false; }
  fire(xs: (number | null)[]) { this.xs = xs; this.end = HOLD + Math.min(9, Math.max(5, this.R.T0 * 3.5)); }
  draw(g: CanvasRenderingContext2D, _dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), few = n <= 8, L0 = r.len(r.ans); this.at = {};
    const R = few ? 0.15 : 0.105, gx = (X1 - X0 - 1.1) / n, t = T < 0 ? d.clock : Math.max(0, T - HOLD);
    const one = (x: number, y: number, len: number, a: number, rad: number, im: CanvasImageSource | null, brass = false) => {
      const lay = len * M + rad > TOP - 0.02, l = len * M, bx = lay ? x + 0.35 : x + Math.sin(a) * l, bz = lay ? rad : TOP - Math.cos(a) * l, [X, Y, k] = d.pr([x, TOP, y]), [bX, bY] = d.pr([bx, bz, y]), w = rad * 2.1 * k;
      d.shade(g, [bx, 0, y], rad * 1.5, rad * 0.5, 0.2 + 0.5 * cl(1 - bz / 2.4)); g.strokeStyle = brass ? '#ffd98a' : '#f0e2c4'; g.lineWidth = Math.max(1.2, (few ? 0.018 : 0.012) * k); g.beginPath(); g.moveTo(X, Y); if (lay) g.quadraticCurveTo(X + 0.1 * k, (Y + bY) / 2 + 0.6 * k, bX, bY - w * 0.4); else g.lineTo(bX, bY); g.stroke(); g.fillStyle = '#8c6a34'; g.beginPath(); g.arc(X, Y, 0.035 * k, 0, 7); g.fill();
      if (brass) { const q = g.createRadialGradient(bX - w * 0.17, bY - w * 0.2, 0, bX, bY, w / 2); q.addColorStop(0, '#fff4cf'); q.addColorStop(0.25, '#e9b75c'); q.addColorStop(0.75, '#8a5a1d'); q.addColorStop(1, '#3c220a'); g.fillStyle = q; g.beginPath(); g.arc(bX, bY, w / 2, 0, 7); g.fill(); } else if (im) g.drawImage(im, bX - w / 2, bY - w / 2, w, w);
      return [bx, bz, y] as P; };
    one(X0, 0, L0, A * (T >= 0 && T < HOLD ? 1 : Math.cos((2 * Math.PI * t) / r.T0)), 0.18, null, true); this.at.clock = [X0 - 0.35, 0.18, 0.4];
    for (let i = 0; i < n; i++) {
      const x = X0 + 1.1 + gx * (i + 0.5), y = few ? 0 : i % 2 ? -0.35 : 0.3, v = this.xs[i] ?? null, len = v === null ? 0 : Math.max(0.09, r.len(v)), T1 = period(len, r.g), ok = v !== null && r.miss(v) <= r.tol;
      if (v === null) { one(x, y, 0.09, 0, R, d.tint[i]); continue; }
      const u = cl(T / 0.8), l = 0.09 + (len - 0.09) * u * u * (3 - 2 * u); one(x, y, l, A * (T < HOLD ? cl((T - 0.7) / 0.35) : Math.cos((2 * Math.PI * t) / (ok ? r.T0 : T1))), R, d.tint[i]);
    }
    if (T > this.end && !this.lit && this.xs.length) { this.lit = true; this.xs.forEach((v, i) => { if (v !== null && r.miss(v) <= r.tol) { const x = X0 + 1.1 + gx * (i + 0.5); d.spark([x, TOP - L0 * M, 0.2], '#ffc766', few ? 46 : 14, 1.7, 1.1); d.flash.push({ p: [x, TOP - L0 * M, 0.2], c: '#ffc766', t: 0, r: 1.2 }); } }); }
  }
}
