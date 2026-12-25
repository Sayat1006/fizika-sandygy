import type { Q } from '../core';
import { FAR, type RoadQ, type Run } from '../road';
import { Show, U, load, rnd, type Box3, type P } from '../desk';
import carI from '../img/s_car.webp'; import cartI from '../img/s_cart.webp'; import truckI from '../img/s_truck.webp'; import weightI from '../img/s_weight.webp'; import sledI from '../img/s_sled.webp';

const SP: Record<string, Box3> = { car: [0, 0.3, 1.2], cart: [0, 0.3, 1.2], truck: [0, 0.34, 1.3], weight: [0, 0.2, 0.5], sled: [0, 0.25, 1.3] }, HALF: Record<string, number> = { car: 0.49, cart: 0.445, truck: 0.55, sled: 0.52 };
/** Жол: әр ойыншының көлігі өз жолағында, сызықтың тұсында тоқтауы керек */
export class RoadShow extends Show {
  private R!: RoadQ; private runs: (Run | null)[] = []; private K = 1; private done: boolean[] = []; private struck: boolean[] = []; private vals: number[] = [];
  private im = { car: load(carI), cart: load(cartI), truck: load(truckI), weight: load(weightI), sled: load(sledI) };
  round(q: Q) { this.R = q as RoadQ; }
  calm() { this.runs = []; this.done = []; this.struck = []; }
  fire(xs: (number | null)[]) { this.vals = xs.map((x) => x ?? -1); this.runs = xs.map((x) => (x === null ? null : this.R.run(x))); const T = Math.max(0.5, ...this.runs.map((r) => r?.T || 0)); this.K = Math.max(1, T / 6.5); this.end = T / this.K + 0.2; }
  private get sc() { const n = this.d.n; return n > 16 ? 0.62 : n > 8 ? 0.78 : 1; }
  /** Жолақ: біріншісі көрерменге жақын */
  private lane(i: number) { const n = this.d.n; return n < 2 ? 0 : 0.42 - i * Math.min(0.85, 3.9 / n); }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), sc = this.sc, back = this.lane(n - 1) - 0.42, front = this.lane(0) + 0.34, half = HALF[r.body] * sc, t = Math.max(0, T) * this.K, top = this.lane(n - 1);
    this.at = { car: [r.x0 * U - half, 0.66 * sc, top] };
    // бормен сызылған сызық: сызғыштан алысырақ жолаққа дейін
    const chalk = (x: number, w: number, c: string) => { g.fillStyle = c; g.beginPath(); ([[x - w, front], [x + w, front], [x + w, back], [x - w, back]] as [number, number][]).forEach(([a, b], i) => { const [X, Y] = d.pr([a, 0, b]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.fill(); };
    chalk(r.x0 * U, 0.012, 'rgba(255,248,230,.4)'); if (r.line !== null) { chalk(r.line * U, 0.075, 'rgba(255,120,70,.22)'); chalk(r.line * U, 0.03, 'rgba(255,244,224,.94)'); this.at.line = [r.line * U, 0.42, back + 0.1]; }
    let first = true;
    for (let i = n - 1; i >= 0; i--) {
      const run = this.runs[i], c = d.col[i] || '#ff5a4d', z = this.lane(i), base = r.run(r.ans), on = !!run && T >= 0, x = (on ? run.main(Math.min(t, run.T)) : r.x0) * U, x0 = r.x0 * U, stopped = on && t >= run!.T, gone = x >= FAR * U - 0.01;
      // іздері
      if (on && x > x0 + 0.02) { g.lineCap = 'round'; g.strokeStyle = c; const [ax, ay, k] = d.pr([x0, 0.005, z]), [bx, by] = d.pr([x - half, 0.005, z]); if (bx > ax) { g.globalAlpha = 0.24; g.lineWidth = 0.11 * sc * k; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.globalAlpha = 0.85; g.lineWidth = Math.max(1.2, 0.022 * k); g.stroke(); g.globalAlpha = 1; } }
      // екінші дене
      if (r.tow && r.tow !== 'load') {
        const h2 = HALF[r.tow] * sc, q = on ? run!.tow!(Math.min(t, run!.T)) : base.tow!(0), left = r.x0 > 0, tx = q * U + (left ? -h2 : h2), hop = r.tow === 'truck' && on && !stopped ? Math.abs(Math.sin(d.clock * 21 + i)) * 0.006 : 0;
        d.shade(g, [tx + 0.05, 0, z], 0.62 * sc, 0.17 * sc); d.put(g, r.tow === 'truck' ? this.im.truck : d.dye(this.im.cart, '#c9b79d'), [tx, hop, z], SP[r.tow], sc); if (first) this.at.tow = [tx, 0.7 * sc, top];
      }
      if (r.tow === 'load') { const hx = 30 * U - half, th = run?.hit || 0, fall = on ? Math.max(0, 1 - Math.max(0, (t - (th - 0.55 * this.K)) / (0.55 * this.K)) ** 2) : 1, in_ = on && t >= th; d.put(g, this.im.weight, in_ ? [x - half, 0.2 * sc, z] : [hx, 0.2 * sc + 1.05 * fall, z], SP.weight, sc * 0.8); if (first) this.at.tow = in_ ? [x - half, 0.55, top] : [hx, 0.6 + 1.05 * fall, top]; }
      // біздің дене
      const v = on && !stopped ? (run!.main(Math.min(run!.T, t + 0.05)) - run!.main(t)) / 0.05 : 0, p: P = [x - (r.x0 > 0 ? -half : half), v > 0.3 ? Math.abs(Math.sin(d.clock * 23 + i * 2)) * 0.006 : 0, z];
      if (!gone) { d.shade(g, [p[0] + 0.05, 0, z], 0.58 * sc, 0.17 * sc); d.put(g, d.dye(this.im[r.body], c), p, SP[r.body], sc); if (r.tow === 'load' && on && t >= (run!.hit || 0)) d.put(g, this.im.weight, [p[0], 0.3 * sc, z], SP.weight, sc * 0.62); }
      if (first) this.at.car = [p[0], 0.62 * sc, top]; first = false;
      if (v > 3 && rnd() < dt * (n > 8 ? 2 : 7)) d.puff([p[0] - half, 0.05, z], '#a58a6c', 1, 0.25, 0.07);
      if (on && run!.hit && t >= run!.hit && !this.struck[i] && run!.T > run!.hit) { this.struck[i] = true; d.spark([30 * U, 0.25, z], '#ffd98a', n > 8 ? 8 : 24, 1.4, 0.5); d.flash.push({ p: [30 * U, 0.25, z], c: '#ffc766', t: 0, r: 0.7 }); }
      if (stopped && !this.done[i]) { this.done[i] = true; if (r.key === 'photo') d.flash.push({ p: [x, 0.4, z], c: '#ffffff', t: 0, r: 2.2 }); if (r.miss(this.vals[i]) <= r.tol) { d.spark([x, 0.35, z], '#ffc766', n > 8 ? 18 : 44, 1.8, 1.1); d.flash.push({ p: [x, 0.3, z], c: '#ffc766', t: 0, r: 1.3 }); } }
    }
    // қозғалыс басталған соң жазулар бірін-бірі жаппасын: тек сызық қалады
    if (T >= 0) { delete this.at.car; delete this.at.tow; }
  }
}
