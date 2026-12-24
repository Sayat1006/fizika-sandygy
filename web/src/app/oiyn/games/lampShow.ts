import type { Q } from '../core';
import { BURN, type LampQ } from '../lamp';
import { Show, cl, load, type Box3 } from '../desk';
import baseI from '../img/s_lampb.webp'; import bulbI from '../img/s_bulb.webp';

const BASE: Box3 = [0, 0.3, 1.2], BULB: Box3 = [0, 0.36, 1];
/** Әр ойыншының шамы: токқа қарай әлсіз, қалыпты жанады не күйіп кетеді */
export class LampShow extends Show {
  private R!: LampQ; private xs: (number | null)[] = []; private dead: boolean[] = []; private lit: boolean[] = []; private b: number[] = []; private im = { base: load(baseI), bulb: load(bulbI) };
  round(q: Q) { this.R = q as LampQ; }
  calm() { this.xs = []; this.dead = []; this.lit = []; this.b = []; }
  fire(xs: (number | null)[]) { this.xs = xs; this.end = 3.6; }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), rows = n > 18 ? 3 : n > 7 ? 2 : 1, cols = Math.ceil(n / rows) + (rows > 1 ? 0.5 : 0), W = 9.4, sc = Math.min(1.75, (W / cols) / 1.02, rows === 3 ? 0.86 : rows === 2 ? 1.05 : 2), few = n <= 8; this.at = {};
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => (b % rows) - (a % rows) || a - b); // арттағы қатар бірінші салынады
    for (const i of order) {
      const row = i % rows, X = 4.65 - W / 2 + (W * (Math.floor(i / rows) + 0.5 + (rows > 1 ? (row % 2) * 0.5 : 0))) / cols, Y = rows === 1 ? 0 : 1.1 - row * (rows === 3 ? 1.9 : 2.3), x = this.xs[i] ?? null, c = x === null ? 0 : r.cur(x);
      // кернеу біртіндеп көтеріледі: басында бәрі қызарады, сосын әркім өз мәніне жетеді
      const now = T < 0 || x === null ? 0 : c * cl((T - 0.3) / 1.5) ** 0.7, hot = this.dead[i] ? 0 : now;
      if (!this.dead[i] && now > BURN && T > 0) { this.dead[i] = true; const p: [number, number, number] = [X, (0.56 + 0.42) * sc, Y + 0.05]; d.flash.push({ p, c: '#dff0ff', t: 0, r: 2.1 * sc }); d.spark(p, '#ffb060', few ? 34 : 12, 1.5, 0.7); d.puff(p, '#8d8782', few ? 12 : 5, 0.7, 0.1 * sc); }
      const want = hot <= 0.05 ? 0 : hot > 1.03 ? 1.5 : hot ** 3; this.b[i] = (this.b[i] || 0) + (want - (this.b[i] || 0)) * (1 - Math.exp(-dt * (this.dead[i] ? 30 : 9))); const b = this.b[i], fl = b > 0.02 ? 1 + Math.sin(d.clock * 31 + i) * 0.012 : 1;
      d.shade(g, [X, 0, Y + 0.05], 0.62 * sc, 0.16 * sc, 0.7);
      const [fx, fy, k0] = d.pr([X, (0.56 + 0.415) * sc, Y]), k = k0 * sc;
      if (b > 0.02) { g.globalCompositeOperation = 'lighter'; const [gx, gy, gk] = d.pr([X, 0, Y + 0.35 * sc]); g.save(); g.translate(gx, gy); g.scale(1, 0.22); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1.9 * sc * gk); f.addColorStop(0, `rgba(255,170,80,${Math.min(0.42, 0.34 * b)})`); f.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1.9 * sc * gk, 0, 7); g.fill(); g.restore(); g.globalCompositeOperation = 'source-over'; }
      d.put(g, d.dye(this.im.base, d.col[i] || '#efe6d6'), [X, 0, Y], BASE, sc);
      // қыл сым: күйсе — үзіледі
      const w = 0.108 * k, pt = (q: number): [number, number] => [fx - w + 2 * w * q, fy - Math.sin(q * Math.PI) * 0.03 * k + (Math.round(q * 12) % 2 ? 0.012 : -0.012) * k], line = (a: number, z: number, dy = 0) => { g.beginPath(); for (let q = a; q <= z + 0.001; q += 1 / 12) { const p = pt(q); if (q === a) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1] + dy * Math.abs(q - (a === 0 ? 0 : 1)) * k); } g.stroke(); };
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(1.2, 0.014 * k); g.strokeStyle = this.dead[i] ? '#241a14' : b > 0.02 ? `rgb(255,${Math.round(120 + 125 * Math.min(1, b))},${Math.round(50 + 170 * Math.min(1, b))})` : '#6d6661'; if (this.dead[i]) { line(0, 4 / 12, 0.14); line(8 / 12, 1, 0.14); } else line(0, 1);
      if (this.dead[i]) { const q = g.createRadialGradient(fx, fy - 0.03 * k, 0, fx, fy - 0.03 * k, 0.27 * k); q.addColorStop(0, 'rgba(20,14,12,.66)'); q.addColorStop(0.8, 'rgba(20,14,12,.42)'); q.addColorStop(1, 'rgba(20,14,12,0)'); g.fillStyle = q; g.beginPath(); g.arc(fx, fy - 0.03 * k, 0.27 * k, 0, 7); g.fill(); }
      if (b > 0.02) { g.globalCompositeOperation = 'lighter'; const R = (0.5 + 0.62 * Math.min(1.5, b)) * k * fl, q = g.createRadialGradient(fx, fy, 0, fx, fy, R), a = Math.min(1, 0.25 + b * 0.75); q.addColorStop(0, `rgba(255,248,225,${a})`); q.addColorStop(0.16, `rgba(255,214,130,${0.75 * a})`); q.addColorStop(0.42, `rgba(255,165,70,${0.26 * a})`); q.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = q; g.fillRect(fx - R, fy - R, 2 * R, 2 * R); g.globalCompositeOperation = 'source-over'; }
      if (this.im.bulb.complete) d.put(g, this.im.bulb, [X, 0.56 * sc, Y], BULB, sc);
      if (T > 2.4 && x !== null && !this.lit[i] && r.miss(x) <= r.tol) { this.lit[i] = true; d.spark([X, 1.4 * sc, Y], '#ffc766', few ? 40 : 12, 1.6, 1.1); }
    }
   
  }
}
