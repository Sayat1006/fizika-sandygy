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
/** Көп ойыншыны қатар-қатар орналастыру: w — бір заттың ені, max — ең үлкен масштабы */
export const grid = (n: number, w: number, max: number, gap = 2.1) => { const rows = n > 18 ? 3 : n > 7 ? 2 : 1, cols = Math.ceil(n / rows) + (rows > 1 ? 0.5 : 0), W = 9.4, sc = Math.min(max, W / cols / w, rows === 3 ? 0.8 : rows === 2 ? 1 : 9); return { sc, rows, order: Array.from({ length: n }, (_, i) => i).sort((a, b) => (b % rows) - (a % rows) || a - b), at: (i: number): [number, number] => { const r = i % rows; return [4.65 - W / 2 + (W * (Math.floor(i / rows) + 0.5 + (rows > 1 ? (r % 2) * 0.5 : 0))) / cols, rows === 1 ? 0 : 1.1 - r * (rows === 3 ? 1.9 : gap)]; } }; };
/** Термометр: v және goal — 0…1, түбі p нүктесінде */
export const thermo = (g: CanvasRenderingContext2D, d: DeskApi, p: P, h: number, v: number, goal: number, tip = '#ff5a3c') => {
  const [X, Y, k] = d.pr(p), H = h * k, w = Math.max(3, h * 0.085 * k), r = w * 1.05, y = (q: number) => Y - r * 2 - (H - r * 3) * q; g.lineCap = 'round';
  g.strokeStyle = 'rgba(20,14,12,.55)'; g.lineWidth = w * 2.1; g.beginPath(); g.moveTo(X, Y - r); g.lineTo(X, Y - H); g.stroke(); g.strokeStyle = '#efe6d6'; g.lineWidth = w * 1.5; g.beginPath(); g.moveTo(X, Y - r); g.lineTo(X, Y - H); g.stroke();
  g.fillStyle = '#efe6d6'; g.beginPath(); g.arc(X, Y - r, r * 1.5, 0, 7); g.fill(); g.strokeStyle = tip; g.lineWidth = w * 0.72; g.beginPath(); g.moveTo(X, Y - r); g.lineTo(X, y(Math.min(1.02, Math.max(0, v)))); g.stroke(); g.fillStyle = tip; g.beginPath(); g.arc(X, Y - r, r * 1.05, 0, 7); g.fill();
  g.strokeStyle = '#241307'; g.lineCap = 'butt'; g.lineWidth = Math.max(1.5, w * 0.34); g.beginPath(); g.moveTo(X - w * 1.5, y(goal)); g.lineTo(X + w * 1.5, y(goal)); g.stroke(); g.fillStyle = '#ffc021'; g.beginPath(); g.moveTo(X + w * 1.0, y(goal)); g.lineTo(X + w * 2.6, y(goal) - w); g.lineTo(X + w * 2.6, y(goal) + w); g.fill(); return y(goal);
};
