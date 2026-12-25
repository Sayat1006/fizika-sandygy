import type { Q } from '../core';
import type { CraneQ } from '../crane';
import { Show, load, type Box3 } from '../desk';
import { Turns, label, marble, win } from './turns';
import craneI from '../img/s_crane.webp'; import crateI from '../img/s_crate.webp';

const CRANE: Box3 = [0.35, 1.62, 4.6], CRATE: Box3 = [0, 0.3, 0.8], MX = 4.9, HX = MX + 1.95, POLE = 8.35, MARK = 1.3, C = 1.2, CEIL = 1.4, CK = 3.15;
/** Кран: әр ойыншының жүгі кезекпен бірқалыпты көтеріледі, секундомер бір айналғанда мотор тоқтайды */
export class CraneShow extends Show {
  private R!: CraneQ; private t = new Turns(); private im = { crane: load(craneI), crate: load(crateI) };
  round(q: Q) { this.R = q as CraneQ; }
  calm() { this.t.clear(); }
  fire(xs: (number | null)[]) { this.t.set(xs, 2.5); this.end = this.t.end; }
  draw(g: CanvasRenderingContext2D, _dt: number, T: number) {
    const d = this.d, r = this.R, few = d.n <= 8, { who, x, u, ok, over, done } = this.t.now(r, T, 0.8), rise = x === null ? 0 : ok ? 1 : Math.min(CEIL, r.rise(x)), z = MARK * Math.min(rise, over ? 9 : rise * u); this.at = {};
    d.shade(g, [MX, 0.01, 0], 0.95, 0.3, 0.7); d.shade(g, [HX, 0, 0], 0.55, 0.16, 0.3 + 0.4 * Math.max(0, 1 - z / 1.2)); d.shade(g, [POLE, 0, 0], 0.4, 0.12, 0.6);
    // секундомер
    { const [X, Y, k] = d.pr([CK, 0.72, 0]), R = 0.58 * k; d.shade(g, [CK, 0, 0], 0.6, 0.15, 0.7); const q = g.createLinearGradient(X - R, Y - R, X + R, Y + R); q.addColorStop(0, '#f0cd86'); q.addColorStop(0.5, '#9a6a26'); q.addColorStop(1, '#4d3110'); g.fillStyle = q; g.fillRect(X - 0.07 * k, Y - R - 0.12 * k, 0.14 * k, 0.16 * k); g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); g.fillStyle = '#f5ecd9'; g.beginPath(); g.arc(X, Y, R * 0.86, 0, 7); g.fill();
      const a = Math.PI * 2 * u; if (who >= 0) { g.globalAlpha = 0.4; g.fillStyle = d.col[who]; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, R * 0.8, -Math.PI / 2, -Math.PI / 2 + Math.max(0.001, a)); g.fill(); g.globalAlpha = 1; } g.strokeStyle = '#3a2a18'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const b = (i * Math.PI) / 6, L = i % 3 ? 0.75 : 0.68; g.lineWidth = (i % 3 ? 0.014 : 0.026) * k; g.beginPath(); g.moveTo(X + Math.cos(b) * R * L, Y + Math.sin(b) * R * L); g.lineTo(X + Math.cos(b) * R * 0.8, Y + Math.sin(b) * R * 0.8); g.stroke(); }
      g.lineWidth = 0.034 * k; g.strokeStyle = '#c23b22'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.sin(a) * R * 0.66, Y - Math.cos(a) * R * 0.66); g.stroke(); g.fillStyle = '#3a2a18'; g.beginPath(); g.arc(X, Y, 0.045 * k, 0, 7); g.fill(); }
    // белгісі бар баған
    { const [X, y0, k] = d.pr([POLE, 0.03, 0]), y1 = d.pr([POLE, MARK * CEIL + 0.55, 0])[1], w = 0.06 * k, q = g.createLinearGradient(X - w / 2, 0, X + w / 2, 0); q.addColorStop(0, '#4a3012'); q.addColorStop(0.4, '#e6bd74'); q.addColorStop(1, '#5a3a16'); g.fillStyle = '#3a2413'; g.beginPath(); g.ellipse(X, y0, 0.24 * k, 0.07 * k, 0, 0, 7); g.fill(); g.fillStyle = q; g.fillRect(X - w / 2, y1, w, y0 - y1);
      const [mx, my, mk] = d.pr([POLE, MARK, 0]), lx = d.pr([HX - 0.45, MARK, 0])[0]; g.strokeStyle = '#ff6a4d'; g.lineWidth = Math.max(2, 0.028 * mk); g.setLineDash([9, 7]); g.beginPath(); g.moveTo(lx, my); g.lineTo(mx, my); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff6a4d'; g.beginPath(); g.moveTo(mx - 0.03 * mk, my); g.lineTo(mx + 0.16 * mk, my - 0.09 * mk); g.lineTo(mx + 0.16 * mk, my + 0.09 * mk); g.fill(); }
    if (this.im.crane.complete) d.put(g, this.im.crane, [MX, 0, 0], CRANE);
    // арқан, ілмек, жүк
    const top = z + 0.54 * C; { const [ax, ay, k] = d.pr([HX - 0.07, 2.62, 0]), bx = d.pr([HX + 0.07, 2.62, 0])[0], [cx, cy] = d.pr([HX, top + 0.16, 0.05]), [, ty] = d.pr([HX, z + 0.5 * C, 0.05]); g.strokeStyle = '#d8cbb0'; g.lineWidth = Math.max(1.1, 0.013 * k); g.beginPath(); g.moveTo(ax, ay); g.lineTo(cx, cy); g.lineTo(bx, ay); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + s * 0.27 * C * k, ty); g.stroke(); } g.fillStyle = '#26211d'; g.beginPath(); g.arc(cx, cy, 0.05 * k, 0, 7); g.fill(); }
    d.put(g, d.dye(this.im.crate, who >= 0 ? d.col[who] : '#e9d6b4'), [HX, z, 0.05], CRATE, C);
    if (r.key !== 'mass' || x !== null) label(g, d, r.crate(x ?? 0), [HX, z + 0.27 * C, 0.4], 0.135 * C);
    this.at.mark = [POLE, MARK * CEIL + 0.55, 0];
    if (who >= 0 && !over && u >= 1 && ok && this.t.once(who)) win(d, [HX, MARK + 0.4, 0.2], few);
    if (who >= 0 && !over && u >= 1 && rise >= CEIL && this.t.once(who)) { d.shake = 0.03; d.spark([HX, 2.6, 0.1], '#ffb060', few ? 26 : 10, 1.2, 0.6); }
    const used: number[] = []; for (let j = 0; j < done; j++) { const i = this.t.list[j], v = this.t.xs[i]!, h = 0.12 + MARK * (r.miss(v) <= r.tol ? 1 : Math.min(CEIL, r.rise(v))) - 0.12, m = used.filter((q) => Math.abs(q - h) < 0.2).length, R = few ? 0.12 : 0.085; used.push(h); marble(g, d, i, [POLE + 0.32 + (m % 7) * R * 2.1, Math.max(R, h), Math.floor(m / 7) * 0.4], R, false); }
  }
}
