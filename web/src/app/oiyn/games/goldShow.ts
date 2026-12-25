import { num, type Q } from '../core';
import type { GoldQ } from '../gold';
import { Show, cl, load, type Box3, type P } from '../desk';
import { Turns, label, marble, win } from './turns';
import postI from '../img/s_balst.webp'; import armI from '../img/s_balarm.webp'; import panI from '../img/s_pan.webp'; import crownI from '../img/s_crown.webp'; import ingotI from '../img/s_ingot.webp'; import kirI from '../img/s_kir.webp';

const POST: Box3 = [0, 1.2, 2.7], ARM: Box3 = [0, 0, 3.6], PAN: Box3 = [0, 0.06, 1.1], CROWN: Box3 = [0, 0.26, 0.8], INGOT: Box3 = [0, 0.12, 0.8], KIR: Box3 = [0, 0.2, 0.56];
const CX = 5.2, K = 1.3, Z0 = 2.2 * K, L = 1.6 * K, ROPE = 1.62, MAX = 0.17, PK = 1.5;
/** Таразы: сол жағында тәж тұр, оң жағына ойыншылардың кесегі (не гірі) кезекпен қойылады */
export class GoldShow extends Show {
  private R!: GoldQ; private t = new Turns(); private a = -MAX; private va = 0; private im = { post: load(postI), arm: load(armI), pan: load(panI), crown: load(crownI), ingot: load(ingotI), kir: load(kirI) };
  round(q: Q) { this.R = q as GoldQ; this.a = -MAX; this.va = 0; }
  calm() { this.t.clear(); }
  fire(xs: (number | null)[]) { this.t.set(xs, 2.2); this.end = this.t.end; }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, few = d.n <= 8, { who, x, s, ok, over, done } = this.t.now(r, T), drop = over ? 1 : cl(s / 0.28), on = x !== null && drop >= 1, q = Math.min(0.05, dt);
    const lean = !on ? -1 : (x! - r.ans) / Math.max(x!, r.ans), to = on && ok ? 0 : Math.sign(lean) * Math.min(MAX, 0.05 + Math.abs(lean) * 0.4);
    this.va += (to - this.a) * 55 * q; this.va *= Math.exp(-q * 5.5); this.a = Math.max(-MAX * 1.12, Math.min(MAX * 1.12, this.a + this.va * q));
    d.shade(g, [CX, 0.01, 0], 1.35, 0.34, 0.75); if (this.im.post.complete) d.put(g, this.im.post, [CX, 0, 0], POST, K); if (this.im.arm.complete) d.put(g, this.im.arm, [CX, Z0, 0.04], ARM, K, this.a);
    const ca = Math.cos(this.a), sa = Math.sin(this.a), side = (sg: number) => {
      const px = CX + sg * L * ca, tz = Z0 - sg * L * sa, z = tz - ROPE, c = d.col[who] || '#fff', W = 0.475 * PK; d.shade(g, [px, 0, 0], 0.62, 0.17, 0.42);
      const strings = (front: boolean) => { g.strokeStyle = 'rgba(236,205,140,.85)'; const [ax, ay, k] = d.pr([px, tz, 0]); g.lineWidth = Math.max(1, 0.012 * k); for (const [ex, ed] of front ? [[0, W]] : [[-W, 0], [W, 0]]) { const [bx, by] = d.pr([px + ex, z + 0.12 * PK, ed]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } };
      strings(false); if (this.im.pan.complete) d.put(g, this.im.pan, [px, z, 0], PAN, PK); const f: P = [px, z + 0.035, 0];
      if (sg < 0) { d.put(g, d.dye(this.im.crown, r.metal), f, CROWN, 1.5); this.at.left = d.port ? [px, -0.55, 0.5] : [px - 1.15, z + 0.22, 0.2]; }
      else if (x !== null) {
        const k = Math.min(1.55, Math.max(0.5, r.size(x))), up = (1 - drop) ** 2 * 1.1 + (1 - drop) * 0.1;
        if (r.put === 'weight') { const v = Math.min(1.35, Math.max(0.75, k)) * 1.45, w = `${num(x)}\u00a0г`; d.put(g, d.dye(this.im.kir, c), [px, f[1] + up, 0.05], KIR, v); label(g, d, w, [px, f[1] + up + 0.125 * v, 0.1], Math.min(0.13, 0.52 / w.length) * v); }
        else { const v = 1.35 * k; d.put(g, d.dye(this.im.ingot, c), [px, f[1] + up, 0.05], INGOT, v); label(g, d, `${num(x)}${r.key === 'vol' ? ' см³' : ''}`, [px, f[1] + up + 0.1 * v, 0.2], 0.13 * v); }
      }
      strings(true);
    };
    this.at = {}; side(-1); side(1);
    if (on && ok && s > 0.55 && !over && this.t.once(who)) win(d, [CX, Z0 + 0.25, 0.1], few);
    const cnt: Record<string, number> = {}; for (let j = 0; j < done; j++) { const i = this.t.list[j], v = this.t.xs[i]!, sd = r.miss(v) <= r.tol ? 0 : v > r.ans ? 1 : -1, m = (cnt[sd] = (cnt[sd] || 0) + 1) - 1, R = few ? 0.13 : 0.1; marble(g, d, i, [CX + sd * L + ((m % 7) - 3) * R * 2.2, R, 1.25 + Math.floor(m / 7) * R * 2.4], R); }
  }
}
