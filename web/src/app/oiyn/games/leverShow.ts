import type { Q } from '../core';
import { HALF, lean, type LeverQ } from '../lever';
import { Show, U, cl, load, type Box3 } from '../desk';
import beamI from '../img/beam.webp'; import standI from '../img/s_stand.webp'; import kirI from '../img/s_kir.webp';

const STAND: Box3 = [0, 0.86, 2], KIR: Box3 = [0, 0.2, 0.56], CX = 4.65, SC = 1.265, Z0 = 1.62 * SC, MAX = 0.2, HOOK = 0.43, ROPE = 0.2;
/** Иіндік: ойыншылардың жауабы кезекпен сыналады, сосын шарлары үстелге түседі: солға ауса — солға, теңессе — ортаға, оңға ауса — оңға */
export class LeverShow extends Show {
  private R!: LeverQ; private xs: (number | null)[] = []; private turns: number[] = []; private gap = 2; private a = 0; private va = 0; private lit = new Set<number>(); private px = CX;
  private im = { beam: load(beamI), stand: load(standI), kir: load(kirI) };
  round(q: Q) { this.R = q as LeverQ; this.a = -MAX; this.va = 0; this.px = CX; }
  calm() { this.xs = []; this.turns = []; this.lit.clear(); }
  fire(xs: (number | null)[]) { this.xs = xs; this.turns = xs.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0); this.gap = Math.min(2.1, Math.max(0.6, 15 / Math.max(1, this.turns.length))); this.end = this.turns.length * this.gap + 0.4; }
  private side(x: number) { const r = this.R; return r.miss(x) <= r.tol ? 0 : r.kind === 'arm' && x > HALF ? -1 : Math.sign(lean(r, x)); }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, N = this.turns.length, few = d.n <= 8; this.at = {};
    // кезек; бәрі біткен соң ең дәл жауап ілулі қалады
    const k = T < 0 ? -1 : Math.floor(T / this.gap), over = k >= N && N > 0, best = over ? this.turns.reduce((a, b) => (r.miss(this.xs[b]!) < r.miss(this.xs[a]!) ? b : a)) : -1, who = k < 0 || !N ? -1 : over ? best : this.turns[k], x = who < 0 ? null : this.xs[who], s = over ? 9 : T - k * this.gap, drop = cl(s / 0.22);
    const gone = x !== null && r.kind === 'arm' && x > HALF, hung = x !== null && drop >= 1, c = who >= 0 ? d.col[who] : '#fff', ok = x !== null && r.miss(x) <= r.tol;
    const wantP = r.kind === 'pivot' ? CX + (x !== null ? r.piv(x) * U : 0) : CX; this.px += (wantP - this.px) * (1 - Math.exp(-dt * 14));
    const le = hung && !gone ? lean(r, x) : lean(r, null), to = Math.abs(le) < 1e-6 || (hung && ok) ? 0 : Math.sign(le) * Math.min(MAX, 0.05 + Math.abs(le) * 0.6);
    const q = Math.min(0.05, dt); this.va += (to - this.a) * 60 * q; this.va *= Math.exp(-q * 6); this.a = Math.max(-MAX * 1.1, Math.min(MAX * 1.1, this.a + this.va * q));
    const px = this.px, ca = Math.cos(this.a), sa = Math.sin(this.a), on = (l: number, up = 0): [number, number] => { const u = CX + l * U - px; return [px + u * ca + up * sa, Z0 - u * sa + up * ca]; };
    d.shade(g, [px, 0.02, 0], 1.1, 0.3, 0.7); if (this.im.stand.complete) d.put(g, this.im.stand, [px, 0, 0], STAND, SC);
    const weight = (F: number, l: number, col: string, dy = 0) => {
      const [bx, bz] = on(l), sc = Math.min(1.75, Math.max(1, 1.05 * Math.cbrt(F / 3))), z = bz - ROPE - HOOK * sc + dy; d.shade(g, [bx, 0.01, 0], 0.32 * sc, 0.08 * sc, 0.45);
      const [X, y0, kk] = d.pr([bx, bz + 0.02, 0.05]), y1 = d.pr([bx, z + HOOK * sc, 0.05])[1]; g.strokeStyle = '#e6cfa0'; g.lineWidth = Math.max(1.5, 0.022 * kk); g.beginPath(); g.moveTo(X, y0); g.lineTo(X, y1); g.stroke();
      d.put(g, d.dye(this.im.kir, col), [bx, z, 0.05], KIR, sc); const [tx, ty, tk] = d.pr([bx, z + 0.115 * sc, 0.1]), t = `${String(Math.round(F * 100) / 100).replace('.', ',')}\u00a0Н`; g.font = `700 ${Math.min(0.13, 0.52 / t.length) * tk * sc}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 0.02 * tk; g.strokeStyle = 'rgba(255,255,255,.65)'; g.strokeText(t, tx, ty); g.fillStyle = '#1c120a'; g.fillText(t, tx, ty); };
    r.loads.forEach(([F, l], i) => { weight(F, l, '#e9dcc0'); const [ax, az] = on(l, 0.17); this.at['l' + i] = [ax, az, 0]; });
    if (x !== null && r.mine) { const [F, l] = r.mine(x); if (F > 0) { if (gone) { const f = cl((s - 0.2) / 0.5); if (s < 2.5) weight(F, HALF + 1.6, c, (1 - drop) * 0.8 - f * f * (Z0 - ROPE - 0.5)); } else weight(F, l, c, (1 - drop) * 0.7); } }
    if (this.im.beam.complete) { const [X, Y, kk] = d.pr([px, Z0, 0]), o = (CX - px) * kk, w = 9.6 * kk, h = 0.64 * kk; g.save(); g.translate(X, Y); g.rotate(this.a); g.drawImage(this.im.beam, o - w / 2, -h / 2 - 0.05 * kk, w, h); g.restore(); }
    // ойыншының ілмегі не тіректің орны
    if (r.kind === 'force') { const l = r.mine!(1)[1], [ax, az] = on(l, 0.17); this.at.me = [ax, az, 0]; if (x === null) { const [X, Y, kk] = d.pr([...on(l, -0.02), 0.05]); g.strokeStyle = '#e6cfa0'; g.lineWidth = Math.max(1.5, 0.025 * kk); g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y + 0.2 * kk); g.arc(X - 0.05 * kk, Y + 0.2 * kk, 0.05 * kk, 0, Math.PI * 1.2); g.stroke(); } }
    if (r.kind === 'pivot') { const [X0, Y0] = d.pr([...on(-40, 0.3), 0]), [X1, Y1] = d.pr([...on(40, 0.3), 0]); g.strokeStyle = 'rgba(255,240,210,.75)'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X1, Y1); g.stroke(); g.setLineDash([]); const m = on(0, 0.36); this.at.me = [m[0] - 0.4, m[1], 0]; }
    if (hung && ok && s > 0.5 && !over && !this.lit.has(who)) { this.lit.add(who); d.spark([CX, Z0 + 0.3, 0.1], '#ffc766', few ? 60 : 24, 1.9, 1.1); d.flash.push({ p: [px, Z0, 0.1], c: '#ffc766', t: 0, r: 1.6 }); }
    // тексерілген шарлар
    const cnt: Record<string, number> = {}; for (let j = 0; j < Math.min(N, Math.max(0, k + (s > this.gap * 0.72 ? 1 : 0))); j++) { const i = this.turns[j], sd = this.side(this.xs[i]!), m = (cnt[sd] = (cnt[sd] || 0) + 1) - 1, R = few ? 0.13 : 0.1, bx = CX + sd * 3.1 + ((m % 7) - 3) * R * 2.2 + (few ? 0 : 0), bd = 1.3 + Math.floor(m / 7) * R * 2.4; this.ball(g, i, bx, bd, R); }
  }
  private ball(g: CanvasRenderingContext2D, i: number, x: number, z: number, R: number) { const d = this.d, im = d.tint[i]; d.shade(g, [x, 0, z], R * 1.4, R * 0.45, 0.7); if (!im) return; const [X, Y, k] = d.pr([x, R, z]), w = R * 2.1 * k; g.drawImage(im, X - w / 2, Y - w / 2, w, w); }
}
