import type { Q } from '../core';
import type { IceQ } from '../ice';
import { Show, cl, load, rnd, type Box3 } from '../desk';
import { grid, thermo, win } from './turns';
import iceI from '../img/s_ice.webp'; import bowlI from '../img/s_bowl.webp'; import burnI from '../img/s_burn.webp';

const ICE: Box3 = [0, 0.27, 0.75], BOWL: Box3 = [0, 0.2, 1.1], BURN: Box3 = [0, 0.1, 1.1], B = 0.19;
/** Мұздар: әркімнің плитасы өз жауабына сай жылу береді; мұз ериді, артығы суды жылытады */
export class IceShow extends Show {
  private R!: IceQ; private xs: (number | null)[] = []; private lit = false; private im = { ice: load(iceI), bowl: load(bowlI), burn: load(burnI) };
  round(q: Q) { this.R = q as IceQ; }
  calm() { this.xs = []; this.lit = false; }
  fire(xs: (number | null)[]) { this.xs = xs; this.end = 4.8; }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), few = n <= 8, G = grid(n, 1.35, 1.95); this.at = {};
    for (const i of G.order) {
      const [X0, Y] = G.at(i), s = G.sc, X = X0 - 0.12 * s, x = this.xs[i] ?? null, ok = x !== null && r.miss(x) <= r.tol, full = x === null ? 0 : ok ? 1 : Math.min(2.2, Math.max(0, r.melt(x))), u = T < 0 ? 0 : cl((T - 0.4) / 3.7), m = ok ? u : full * u, f = Math.min(1, m), hot = Math.max(0, m - 1), on = T > 0 && u < 1 && x !== null;
      d.shade(g, [X, 0, Y], 0.6 * s, 0.17 * s, 0.7); d.put(g, d.dye(this.im.burn, d.col[i] || '#efe6d6'), [X, 0, Y], BURN, s);
      if (on) { const [bx, by, k] = d.pr([X, B * s, Y]); g.save(); g.translate(bx, by); g.scale(1, 0.24); const q = g.createRadialGradient(0, 0, 0, 0, 0, 0.5 * s * k); q.addColorStop(0, 'rgba(255,90,30,.85)'); q.addColorStop(1, 'rgba(255,60,10,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.beginPath(); g.arc(0, 0, 0.5 * s * k, 0, 7); g.fill(); g.restore(); }
      // су: еріген үлесіне қарай көтеріледі
      const lv = B + 0.03 + 0.24 * f, z0 = (B + 0.02) * s, [cx, cy, k] = d.pr([X, z0, Y]), top = d.pr([X, lv * s, Y])[1], W = 0.43 * s * k, E = W * 0.235, warm = Math.min(1, hot * 1.6), water = `rgba(${Math.round(70 + 90 * warm)},${Math.round(150 - 30 * warm)},${Math.round(185 - 60 * warm)}`;
      if (f > 0.02) { g.fillStyle = water + ',.5)'; g.beginPath(); g.ellipse(cx, cy, W, E, 0, 0, Math.PI); g.lineTo(cx - W, top); g.ellipse(cx, top, W, E, 0, Math.PI, Math.PI * 2); g.fill(); }
      if (f < 0.995) { const q = Math.cbrt(1 - f) * 1.0 * s; d.put(g, this.im.ice, [X, Math.max(z0, (lv - 0.02) * s - 0.42 * q * (f > 0.25 ? 1 : 0)), Y], ICE, q); }
      if (f > 0.02) { g.fillStyle = water + ',.34)'; g.beginPath(); g.ellipse(cx, top, W, E, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(225,245,250,.55)'; g.lineWidth = 1; g.stroke(); g.fillStyle = water + ',.28)'; g.beginPath(); g.ellipse(cx, cy, W, E, 0, 0, Math.PI); g.lineTo(cx - W, top); g.ellipse(cx, top, W, E, 0, Math.PI, 0, true); g.fill(); }
      d.put(g, this.im.bowl, [X, B * s, Y], BOWL, s);
      const tz: [number, number, number] = [X + 0.66 * s, 0, Y + 0.12]; d.shade(g, tz, 0.12 * s, 0.05 * s, 0.6); thermo(g, d, tz, 0.92 * s, 0.24 + Math.min(0.74, hot * 0.8) - (r.key === 'cold' ? 0.17 * (1 - cl(u * 6)) : 0), 0.24, hot > 0.02 ? '#ff5a3c' : '#2f8dff');
      if (hot > 0.25 && rnd() < dt * 5 * (few ? 1 : 0.3)) d.puff([X, 0.65 * s, Y], '#e9eef2', 1, 0.7, 0.09 * s);
      if (i === 0) this.at.ice = [X, 0.68 * s, Y];
      if (T > this.end && !this.lit && ok) win(d, [X, 0.75 * s, Y], few);
    }
    if (T > 0) delete this.at.ice; if (T > this.end && this.xs.length) this.lit = true;
  }
}
