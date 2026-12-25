import type { Q } from '../core';
import { cl, type DeskApi, type P } from '../desk';

/** Жауаптар кезекпен сыналатын сахналарға: қазір кімнің кезегі, соңында ең дәлі қалады */
export class Turns {
  xs: (number | null)[] = []; list: number[] = []; gap = 2; end = 0; private hits = new Set<number>();
  clear() { this.xs = []; this.list = []; this.hits.clear(); }
  set(xs: (number | null)[], max: number, total = 16) { this.xs = xs; this.list = xs.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0); this.gap = Math.min(max, Math.max(0.6, total / Math.max(1, this.list.length))); this.end = this.list.length * this.gap + 0.4; }
  /** who — кезектегі ойыншы (−1: ешкім), s — оның кезегі басталғалы өткен уақыт, done — сыналып біткендер саны */
  now(r: Q, T: number, share = 0.72) {
    const N = this.list.length, k = T < 0 ? -1 : Math.floor(T / this.gap), over = N > 0 && k >= N, who = k < 0 || !N ? -1 : over ? this.list.reduce((a, b) => (r.miss(this.xs[b]!) < r.miss(this.xs[a]!) ? b : a)) : this.list[k], x = who < 0 ? null : this.xs[who], s = k < 0 ? 0 : over ? T - N * this.gap : Math.max(0, T - k * this.gap);
    return { who, x, s, over, u: over ? 1 : cl(s / (this.gap * share)), ok: x !== null && r.miss(x) <= r.tol, done: Math.min(N, Math.max(0, k + (s > this.gap * share || over ? 1 : 0))) };
  }
  /** Осы ойыншы үшін бір-ақ рет */
  once(i: number) { if (this.hits.has(i)) return false; this.hits.add(i); return true; }
}
export const marble = (g: CanvasRenderingContext2D, d: DeskApi, i: number, p: P, R: number, floor = true) => { if (floor) d.shade(g, [p[0], 0, p[2]], R * 1.4, R * 0.45, 0.7); const im = d.tint[i]; if (!im) return; const [X, Y, k] = d.pr(p), w = R * 2.1 * k; g.drawImage(im, X - w / 2, Y - w / 2, w, w); };
/** Заттың бетіндегі жазу */
export const label = (g: CanvasRenderingContext2D, d: DeskApi, t: string, p: P, size: number) => { const [X, Y, k] = d.pr(p); g.font = `700 ${size * k}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 0.024 * k; g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeText(t, X, Y); g.fillStyle = '#1c120a'; g.fillText(t, X, Y); };
export const win = (d: DeskApi, p: P, few: boolean) => { d.spark(p, '#ffc766', few ? 56 : 22, 1.8, 1.1); d.flash.push({ p, c: '#ffc766', t: 0, r: 1.5 }); };
