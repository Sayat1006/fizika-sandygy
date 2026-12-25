import type { Q } from '../core';
import type { DecayQ } from '../decay';
import { isRu } from '../../lib/i18n';
import { Show, cl, load, type Box3 } from '../desk';
import { Turns, marble, win } from './turns';
import panelI from '../img/s_panel.webp';

const PANEL: Box3 = [0, 1.42, 3.1], LX = 3.75, RX = 7.35, K = 0.98, ORDER = Array.from({ length: 64 }, (_, i) => (i * 37 + 11) % 64); // ыдырау реті: көршілес емес
/** Екі тақта: сол жақта олжа, оң жақта ойыншының жауабымен жүретін ыдырау; сөнбеген атом саны теңессе — дәл */
export class DecayShow extends Show {
  private R!: DecayQ; private t = new Turns(); private was = [64, 64]; private im = load(panelI);
  round(q: Q) { this.R = q as DecayQ; }
  calm() { this.t.clear(); this.was = [64, 64]; }
  fire(xs: (number | null)[]) { this.t.set(xs, 3); this.end = this.t.end; }
  private board(g: CanvasRenderingContext2D, X: number, now: number, c: string, side: number, live: boolean) {
    const d = this.d, k0 = Math.round(now); d.shade(g, [X, 0, 0], 1.6, 0.3, 0.7); d.put(g, this.im, [X, 0, 0], PANEL, K); g.globalCompositeOperation = 'lighter';
    ORDER.forEach((q, i) => { const x = X + ((q % 8) - 3.5) * 0.29 * K, z = (1.55 + (Math.floor(q / 8) - 3.5) * 0.29) * K, [px, py, k] = d.pr([x, z, 0.05]);
      if (i < k0) { const w = 0.085 * K * k, a = 0.82 + 0.18 * Math.sin(d.clock * 3 + q * 1.7); g.fillStyle = c; for (const [m, o] of [[2.1, 0.1], [1.6, 0.16], [1.15, 0.75]]) { g.globalAlpha = a * o; g.beginPath(); g.arc(px, py, w * m, 0, 7); g.fill(); } g.fillStyle = '#fff6e0'; g.globalAlpha = a * 0.75; g.beginPath(); g.arc(px - w * 0.2, py - w * 0.25, w * 0.4, 0, 7); g.fill(); g.globalAlpha = 1; }
      else if (live && i < this.was[side]) { d.flash.push({ p: [x, z, 0.1], c, t: 0, r: 0.3 }); if (this.t.list.length <= 8) d.spark([x, z, 0.1], c, 2, 1.6, 0.5); } });
    g.globalCompositeOperation = 'source-over'; this.was[side] = k0;
  }
  private plate(g: CanvasRenderingContext2D, X: number, t: string) { const [x, y, k] = this.d.pr([X, 0.2 * K, 0.12]); g.font = `700 ${0.17 * k}px Inter, system-ui, sans-serif`; const w = g.measureText(t).width + 0.24 * k, h = 0.25 * k; g.fillStyle = '#f3e8d2'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 0.05 * k); g.fill(); g.fillStyle = '#2b1a0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 0.01 * k); }
  draw(g: CanvasRenderingContext2D, _dt: number, T: number) {
    const d = this.d, r = this.R, few = d.n <= 8, { who, x, s, u, ok, over, done } = this.t.now(r, T, 0.66), L = isRu() ? 1 : 0; this.at = { left: [LX, 2.92 * K, 0] };
    const e = cl((u - 0.12) / 0.88), mix = ([a, b]: [number, number]) => (a === b || a <= 0 ? b : b <= 0 ? a * (1 - e) : a * Math.pow(b / a, e)), l = who < 0 ? r.a[0] : mix(r.a), b = x === null ? 0 : ok && u >= 1 ? r.a[1] : mix(r.b(x));
    if (s < 0.1) this.was = [64, 64]; this.board(g, LX, l, '#ffb340', 0, who >= 0 && s > 0.1); this.board(g, RX, b, who >= 0 ? d.col[who] : '#ffffff', 1, who >= 0 && s > 0.1);
    this.plate(g, LX, String(Math.round(l))); if (x !== null) this.plate(g, RX, `${Math.round(b)}  ·  ${r.note(x)[L]}`);
    if (ok && u >= 1 && !over && this.t.once(who)) win(d, [RX, 1.55, 0.3], few);
    const cnt: Record<string, number> = {}; for (let j = 0; j < done; j++) { const i = this.t.list[j], v = this.t.xs[i]!, sd = r.miss(v) <= r.tol ? 0 : r.b(v)[1] > r.a[1] ? 1 : -1, m = (cnt[sd] = (cnt[sd] || 0) + 1) - 1, R = few ? 0.13 : 0.1; marble(g, d, i, [(LX + RX) / 2 + sd * 2.2 + ((m % 7) - 3) * R * 2.2, R, 1.3 + Math.floor(m / 7) * R * 2.4], R); }
  }
}
