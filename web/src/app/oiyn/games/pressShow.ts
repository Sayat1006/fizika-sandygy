import type { Q } from '../core';
import type { PressQ } from '../press';
import { Show, cl, load, type Box3 } from '../desk';
import pressI from '../img/s_press.webp'; import platI from '../img/s_plat.webp'; import pumpI from '../img/s_pump.webp'; import carI from '../img/s_car.webp';

const PRESS: Box3 = [0, 0.34, 2], PLAT: Box3 = [0, -0.42, 1.4], PUMP: Box3 = [0, -0.2, 1.2], CAR: Box3 = [0, 0.3, 1.2];
const K = 1.85, CX = 3.7, TOP = 0.575 * K, AX = CX + 0.34 * K, BX = CX - 0.62 * K, MARK = 0.8, ease = (x: number) => x * x * (3 - 2 * x);
/** Көтергіш: әр ойыншының машинасы кезекпен көтеріледі, тоқтаған биіктігінде түсті белгісі қалады */
export class PressShow extends Show {
  private R!: PressQ; private xs: (number | null)[] = []; private turns: number[] = []; private gap = 2; private lit = new Set<number>(); private im = { press: load(pressI), plat: load(platI), pump: load(pumpI), car: load(carI) };
  round(q: Q) { this.R = q as PressQ; }
  calm() { this.xs = []; this.turns = []; this.lit.clear(); }
  fire(xs: (number | null)[]) { this.xs = xs; this.turns = xs.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0); this.gap = Math.min(2.4, Math.max(0.6, 16 / Math.max(1, this.turns.length))); this.end = this.turns.length * this.gap + 0.3; }
  draw(g: CanvasRenderingContext2D, _dt: number, T: number) {
    const d = this.d, r = this.R, N = this.turns.length, few = d.n <= 8; this.at = {};
    const k = T < 0 ? -1 : Math.floor(T / this.gap), over = k >= N && N > 0, best = over ? this.turns.reduce((a, b) => (r.miss(this.xs[b]!) < r.miss(this.xs[a]!) ? b : a)) : -1, who = k < 0 || !N ? -1 : over ? best : this.turns[k], u = who < 0 ? 0 : over ? cl((T - N * this.gap) / 1.2) : cl(((T - k * this.gap) / this.gap - 0.04) / 0.62), rise = who < 0 ? 0 : r.rise(this.xs[who]!);
    // күш артық болса, шапшаң атылып шығады; жетпесе, сәл ғана дірілдейді
    const e = rise > 1 && r.kind === 'force' ? cl(u * 2.4) ** 2 : ease(u), h = MARK * rise * e + (rise === 0 && who >= 0 && u < 1 ? Math.abs(Math.sin(u * 22)) * 0.012 : 0), st = r.strokes, ph = who < 0 || rise === 0 ? 0 : st === 1 ? Math.min(1, rise / 1.5) * e : Math.abs(((e * st) % 1) * 2 - (((e * st) % 1) > 0.5 ? 2 : 0)), pd = who >= 0 && rise === 0 ? 0.03 * Math.sin(u * 3.14) : 0.5 * ph;
    const poleX = AX + 0.98 * K * 0.86, base = TOP + 0.08 * K; // белгісі бар баған
    d.shade(g, [CX, 0.01, 0.1], 2.3, 0.42, 0.75); d.shade(g, [poleX + 0.1, 0, -0.3], 0.4, 0.12, 0.6);
    { const [X, y0, kk] = d.pr([poleX, 0.03, -0.3]), y1 = d.pr([poleX, base + MARK * 1.5 + 0.35, -0.3])[1], w = 0.06 * kk, q = g.createLinearGradient(X - w / 2, 0, X + w / 2, 0); q.addColorStop(0, '#4a3012'); q.addColorStop(0.4, '#e6bd74'); q.addColorStop(1, '#5a3a16'); g.fillStyle = '#3a2413'; g.beginPath(); g.ellipse(X, y0, 0.24 * kk, 0.07 * kk, 0, 0, 7); g.fill(); g.fillStyle = q; g.fillRect(X - w / 2, y1, w, y0 - y1); }
    const [mx, my, mk] = d.pr([poleX, base + MARK, -0.3]), lx = d.pr([AX - 0.6 * K, base + MARK, -0.3])[0]; g.strokeStyle = '#ff6a4d'; g.lineWidth = Math.max(2, 0.028 * mk); g.setLineDash([9, 7]); g.beginPath(); g.moveTo(lx, my); g.lineTo(mx, my); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff6a4d'; g.beginPath(); g.moveTo(mx - 0.03 * mk, my); g.lineTo(mx + 0.16 * mk, my - 0.09 * mk); g.lineTo(mx + 0.16 * mk, my + 0.09 * mk); g.fill();
    if (this.im.press.complete) d.put(g, this.im.press, [CX, 0, 0], PRESS, K);
    // поршеньдердің цилиндр ішіндегі бөлігі көрінбейді
    const inside = (x: number, im: HTMLImageElement, b: Box3, z: number, rx: number) => { if (!im.complete) return; const [X, Y, kk] = d.pr([x, TOP, 0]); g.save(); g.beginPath(); g.rect(X - 3 * kk, Y - 6 * kk, 6 * kk, 6 * kk); g.moveTo(X + rx * kk, Y); g.ellipse(X, Y, rx * kk, rx * 0.2 * kk, 0, 0, Math.PI); g.clip(); d.put(g, im, [x, z, 0], b, K); g.restore(); };
    inside(BX, this.im.pump, PUMP, TOP + 0.6 - pd, 0.05 * K); inside(AX, this.im.plat, PLAT, base + h, 0.3 * K);
    d.shade(g, [AX, base + h, 0.08], 0.85, 0.07, 0.55); d.put(g, d.dye(this.im.car, who >= 0 ? d.col[who] : '#efe6d6'), [AX, base + h, 0.05], CAR, 1.62);
    this.at.s1 = d.port ? [BX - 0.1, -0.55, 0.5] : [BX - 0.85, 0.62, 0.3]; this.at.s2 = d.port ? [AX + 0.35, -0.55, 0.5] : [AX, 0.58, 0.9]; this.at.mark = [poleX, base + MARK * 1.5 + 0.35, -0.3]; if (who < 0) this.at.car = [AX - 0.05, base + 0.88, 0];
    if (who >= 0 && !over && rise === 1 && u >= 1 && !this.lit.has(who)) { this.lit.add(who); d.spark([AX, base + MARK + 0.5, 0.2], '#ffc766', few ? 60 : 24, 1.9, 1.1); d.flash.push({ p: [poleX, base + MARK, 0], c: '#ffc766', t: 0, r: 1.5 }); }
    if (who >= 0 && !over && rise > 1 && r.kind === 'force' && u > 0.42 && !this.lit.has(who)) { this.lit.add(who); d.shake = 0.03; d.puff([AX, TOP, 0.3], '#cdbfae', few ? 14 : 6, 0.5, 0.12); }
    // тоқтаған биіктіктері
    const used: number[] = []; for (let j = 0; j < Math.min(N, Math.max(0, k + (u >= 1 && !over ? 1 : 0))); j++) { const i = this.turns[j], z = base + MARK * r.rise(this.xs[i]!), m = used.filter((q) => Math.abs(q - z) < 0.2).length; used.push(z); const R = few ? 0.12 : 0.085, im = d.tint[i], [X, Y, kk] = d.pr([poleX + 0.3 + m * R * 2.1, z, -0.3]), w = R * 2 * kk; if (im) g.drawImage(im, X - w / 2, Y - w / 2, w, w); }
  }
}
