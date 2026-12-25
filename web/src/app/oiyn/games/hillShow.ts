import type { Q } from '../core';
import type { HillQ } from '../hill';
import { Show, load, type Box3, type P } from '../desk';
import { win } from './turns';
import cartI from '../img/s_cart.webp';

const CART: Box3 = [0, 0.3, 1.2], LOW = 0.25, PEAK = 1.25, VAL = 4.2, TIP = 8, G = 5;
const cs = (a: number, b: number, q: number) => a + ((b - a) * (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, q))))) / 2;
/** Жолдың пішіні: tools/oiyn/game.py ішіндегі ramp-пен бірдей */
export const zf = (x: number) => (x < 3.9 ? cs(2.35, LOW, (x - 0.6) / 3.3) : x < 4.5 ? LOW : x < 8.1 ? cs(LOW, LOW + PEAK, (x - 4.5) / 3.4) : cs(LOW + PEAK, 0.1, (x - 8.1) / 1.9)), slope = (x: number) => (zf(x + 0.01) - zf(x - 0.01)) / 0.02;
/** Беткейдегі биіктігі h (төбенің үлесі) нүкте: сол жақта не оң жақта */
export const spot = (h: number, left: boolean) => { let a = left ? 0.62 : 4.5, b = left ? 3.9 : 7.9; const z = LOW + PEAK * h; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (zf(m) > z === left) a = m; else b = m; } return (a + b) / 2; };
interface Car { x: number; v: number; far: number; back: boolean; park: boolean; max: number; f: number }
/** Төбешік: әр ойыншының арбашасы өз жолағында; энергиясына қарай төбеге шығады, кері сырғиды не асып кетеді */
export class HillShow extends Show {
  private R!: HillQ; private xs: (number | null)[] = []; private cars: (Car | null)[] = []; private go = false; private lit = false; private im = load(cartI);
  round(q: Q) { this.R = q as HillQ; }
  calm() { this.xs = []; this.cars = []; this.go = false; this.lit = false; }
  private make(v: number): Car { const r = this.R, h = Math.min(1.66, r.from(v)), x = h > 0.001 ? spot(h, true) : VAL, len = TIP - x, E = r.key === 'rub' ? 0 : Math.max(0, r.reach(v) - h); return { x, v: Math.sqrt(2 * G * PEAK * Math.min(3, E)), far: 0, back: false, park: false, max: x, f: (r.loss * PEAK * G) / len }; }
  fire(xs: (number | null)[]) { this.xs = xs; this.go = true; this.cars = this.R.flag ? [this.make(this.R.ans)] : xs.map((x) => (x === null ? null : this.make(x))); this.end = this.R.key === 'rub' ? 6.4 : 5.6; }
  private step(c: Car, dt: number, sure: 0 | 1 | -1) {
    for (let k = 0; k < 6 && !c.park; k++) {
      const q = dt / 6, m = slope(c.x), ds = Math.hypot(1, m); c.v -= (G * m) / ds * q; c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), (c.f * q) / ds); if (c.back) c.v *= Math.exp(-0.75 * q);
      // төбе маңында есептің дәлдігі шешеді: дәлі тоқтайды, артығы асады, кемі қайтады
      if (!c.back && c.x > 6.6 && c.x < 8.1) { if (sure === 0 && c.v < 0.3) c.v = 0.3; if (sure === 1 && c.v < 0.45) c.v = 0.45; if (sure === -1 && c.x > 7.72) c.v = Math.min(c.v, -0.02); }
      if (c.v < 0 && c.x > VAL) c.back = true; c.x += (c.v / ds) * q; c.max = Math.max(c.max, c.x);
      if (sure === 0 && !c.back && c.x >= TIP) { c.x = TIP; c.v = 0; c.park = true; } if (c.x > 10.2) { c.x = 10.2; c.park = true; } if (c.x < 0.62) { c.x = 0.62; c.v = Math.abs(c.v) * 0.3; }
    }
  }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, fl = !!r.flag, n = Math.max(1, d.n), few = n <= 8, sc = fl ? 0.9 : n <= 4 ? 0.85 : few ? 0.66 : 0.46, lane = (i: number) => (n < 2 ? 0 : 0.8 - (i * 1.6) / (n - 1)), run = this.go && T > 0.35; this.at = { top: [TIP, LOW + PEAK + 0.02, -1] };
    const cart = (x: number, y: number, c: string) => { const a = -Math.atan(slope(x)), p: P = [x, zf(x), y]; g.save(); { const [X, Y, k] = d.pr([x, zf(x) + 0.005, y]); g.translate(X, Y); g.rotate(a); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(20,8,0,.6)'); q.addColorStop(1, 'rgba(20,8,0,0)'); g.scale(0.55 * sc * k, 0.15 * sc * k); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); } g.restore(); d.put(g, d.dye(this.im, c), p, CART, sc, a); };
    if (!this.go) { // бәрі орнында: жауабы биіктікке байланысты болса да, әзірге ойпаңда не беткейде тұрады
      const x = r.key === 'both' ? spot(r.from(0), true) : r.key === 'rub' ? spot(1, true) : VAL; for (let i = (fl ? 1 : n) - 1; i >= 0; i--) cart(x, fl ? 0 : lane(i), fl ? '#f1e7d3' : d.col[i] || '#ff5a4d'); this.at.car = [x, zf(x) + 0.6 * sc, fl ? 0 : lane(n - 1)]; return;
    }
    const across = (x: number, y0: number, y1: number, c: string, w: number) => { const [ax, ay, k] = d.pr([x, zf(x) + 0.01, y0]), [bx, by] = d.pr([x, zf(x) + 0.01, y1]); g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'butt'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
    if (fl) {
      const c = this.cars[0]!; if (run) this.step(c, dt, -1); if (c.back) across(c.max, 0.96, -0.96, '#ff4a2a', 0.05);
      const flags = this.xs.map((v, i) => ({ v, i })).filter((q): q is { v: number; i: number } => q.v !== null).sort((a, b) => b.i - a.i), pole = (i: number, v: number) => { const x = spot(Math.min(1, Math.max(0.01, r.flag!(v))), false), y = lane(i), h = (few ? 0.62 : 0.42) * Math.min(1, Math.max(0, T / 0.3)), [X, Y, k] = d.pr([x, zf(x), y]), q = h * k; g.strokeStyle = '#f1d9a6'; g.lineWidth = Math.max(1.4, 0.024 * k); g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - q); g.stroke(); g.fillStyle = d.col[i]; g.beginPath(); g.moveTo(X, Y - q); g.quadraticCurveTo(X + q * 0.25, Y - q * (0.98 + 0.05 * Math.sin(d.clock * 5 + i)), X + q * 0.52, Y - q * 0.8); g.lineTo(X, Y - q * 0.6); g.fill(); };
      for (const { v, i } of flags) if (lane(i) < 0) pole(i, v); cart(c.x, 0, '#f1e7d3'); for (const { v, i } of flags) if (lane(i) >= 0) pole(i, v);
      if (T > this.end && !this.lit) { this.lit = true; for (const { v, i } of flags) if (r.miss(v) <= r.tol) win(d, [c.max, zf(c.max) + 0.5, lane(i)], few); }
      return;
    }
    for (let i = n - 1; i >= 0; i--) { const v = this.xs[i], c = this.cars[i], y = lane(i); if (!c || v === null || v === undefined) { cart(r.key === 'rub' ? spot(1, true) : VAL, y, '#8d857b'); continue; }
      const ok = r.miss(v) <= r.tol, was = c.park; if (run) this.step(c, dt, ok ? 0 : r.reach(v) > 1 ? 1 : -1); if (c.back) across(c.max, y + 0.12, y - 0.12, d.col[i], 0.04); cart(c.x, y, d.col[i]);
      if (c.park && !was) { if (ok) win(d, [c.x, zf(c.x) + 0.35, y], few); else d.puff([c.x, 0.15, y], '#cdb490', few ? 10 : 4, 0.5, 0.12); } }
  }
}
