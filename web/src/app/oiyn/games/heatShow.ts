import type { Q } from '../core';
import type { HeatQ } from '../heat';
import { Show, cl, load, rnd, type Box3 } from '../desk';
import { grid, label, thermo, win } from './turns';
import samI from '../img/s_sam.webp';

const SAM: Box3 = [0, 0.62, 1.5];
/** Самаурындар: әркімнің суы өз жауабына сай жылиды, термометрде белгісі тұр; артық болса қайнап кетеді */
export class HeatShow extends Show {
  private R!: HeatQ; private xs: (number | null)[] = []; private lit = false; private im = load(samI);
  round(q: Q) { this.R = q as HeatQ; }
  calm() { this.xs = []; this.lit = false; }
  fire(xs: (number | null)[]) { this.xs = xs; this.end = 4.6; }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), few = n <= 8, G = grid(n, 1.5, 1.85); this.at = {};
    for (const i of G.order) {
      const [X0, Y] = G.at(i), s = G.sc, X = X0 - 0.12 * s, x = this.xs[i] ?? null, end = x === null ? r.from : Math.min(100, r.temp(x)), u = T < 0 ? 0 : cl((T - 0.4) / 3.4), t = r.from + (end - r.from) * u, boil = x !== null && r.temp(x) >= 100 && t > 99, tz: [number, number, number] = [X + 0.72 * s, 0, Y + 0.12], k = Math.sin(d.clock * 60 + i) * 0.008 * s;
      d.shade(g, [X, 0, Y], 0.55 * s, 0.15 * s, 0.7); d.put(g, d.dye(this.im, d.col[i] || '#efe6d6'), [X + (boil ? k : 0), 0, Y], SAM, s);
      // от жанып тұрғаны
      if (T > 0 && u < 1 && x !== null) { const [fx, fy, fk] = d.pr([X, 0.1 * s, Y + 0.26 * s]), q = g.createRadialGradient(fx, fy, 0, fx, fy, 0.4 * s * fk); q.addColorStop(0, `rgba(255,170,70,${0.42 + 0.1 * Math.sin(d.clock * 19 + i)})`); q.addColorStop(1, 'rgba(255,110,30,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(fx - 0.4 * s * fk, fy - 0.4 * s * fk, 0.8 * s * fk, 0.8 * s * fk); g.globalCompositeOperation = 'source-over'; }
      if (x !== null && T > 0 && t > 55 && rnd() < dt * (boil ? 16 : 3) * (few ? 1 : 0.35)) d.puff([X, 1.18 * s, Y], '#e9eef2', 1, boil ? 1.6 : 0.6, 0.1 * s);
      d.shade(g, tz, 0.14 * s, 0.05 * s, 0.6); thermo(g, d, tz, 1.12 * s, t / 104, r.goal / 104); if (few && n <= 5) label(g, d, `${Math.round(t)}°`, [X, 0.6 * s, Y + 0.4 * s], 0.2 * s);
      if (i === G.order.length - 1) this.at.goal = [tz[0], 1.14 * s, tz[2]];
      if (T > this.end && !this.lit && x !== null && r.miss(x) <= r.tol) win(d, [X, 1.2 * s, Y], few);
    }
    if (T > this.end && this.xs.length) this.lit = true;
  }
}
