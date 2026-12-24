import type { Q } from '../core';
import type { BeamQ } from '../beam';
import { Show, U, cl, load, type Box3, type P } from '../desk';
import laserI from '../img/s_laser.webp'; import candleI from '../img/s_candle.webp';

const SP: Record<string, Box3> = { laser: [-0.36, 0, 1.1], candle: [0, 0.42, 1] }, M = 0.11; // айнаның беті
/** Лазердің сәулесі айнадан шағылып, тақтаға түседі; соңғы раундта — айнадағы кескін */
export class BeamShow extends Show {
  private R!: BeamQ; private xs: (number | null)[] = []; private gap = 0.5; private lit: boolean[] = []; private laser = load(laserI); private candle = load(candleI); private aimA = 0;
  round(q: Q) { this.R = q as BeamQ; this.aimA = this.R.kind === 'tilt' ? Math.PI / 2 : 0.5; }
  calm() { this.xs = []; this.lit = []; }
  fire(xs: (number | null)[]) { this.xs = xs; this.gap = Math.min(0.75, 4 / Math.max(1, xs.length)); this.end = xs.length * this.gap + 0.9; }
  private p(x: number, y: number): P { return [x * U, y * U + M, 0]; }
  private rod(g: CanvasRenderingContext2D, x: number, top: number) { const d = this.d, [X, y1, k] = d.pr([x, top, -0.12]), y0 = d.pr([x, 0.02, -0.12])[1], w = 0.05 * k; d.shade(g, [x + 0.1, 0, -0.1], 0.34, 0.11, 0.7); g.fillStyle = '#3a2413'; g.beginPath(); g.ellipse(X, y0, 0.24 * k, 0.07 * k, 0, 0, 7); g.fill(); g.fillStyle = '#6b4422'; g.beginPath(); g.ellipse(X, y0 - 0.035 * k, 0.24 * k, 0.07 * k, 0, 0, 7); g.fill(); const q = g.createLinearGradient(X - w / 2, 0, X + w / 2, 0); q.addColorStop(0, '#4a3012'); q.addColorStop(0.4, '#e6bd74'); q.addColorStop(1, '#5a3a16'); g.fillStyle = q; g.fillRect(X - w / 2, y1, w, y0 - 0.04 * k - y1); }
  private ring(g: CanvasRenderingContext2D, x: number, y: number, c1: string, on: boolean, s = 1) { const [X, Y, k] = this.d.pr([x, y, 0]); if (on) { g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(X, Y, 0, X, Y, 0.6 * k); q.addColorStop(0, 'rgba(255,220,140,.8)'); q.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = q; g.fillRect(X - k, Y - k, 2 * k, 2 * k); g.globalCompositeOperation = 'source-over'; } for (const [r, c] of [[0.19, c1], [0.125, '#fff6e6'], [0.06, c1]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, r * 0.42 * k * s, r * k * s, 0, 0, 7); g.fill(); } }
  private ray(g: CanvasRenderingContext2D, pts: [number, number][], q: number, c: string, many: boolean) {
    const d = this.d, S = pts.map(([x, y]) => d.pr(this.p(x, y))), L = S.slice(1).map((s, i) => Math.hypot(s[0] - S[i][0], s[1] - S[i][1])); let left = q * L.reduce((a, b) => a + b, 0); g.beginPath(); g.moveTo(S[0][0], S[0][1]); let e = S[0] as [number, number, number] | [number, number]; for (let i = 0; i < L.length && left > 0; i++) { const u = Math.min(1, left / L[i]); e = [S[i][0] + (S[i + 1][0] - S[i][0]) * u, S[i][1] + (S[i + 1][1] - S[i][1]) * u]; g.lineTo(e[0], e[1]); left -= L[i]; }
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.globalCompositeOperation = 'lighter'; const s = d.px; for (const [w, a] of [[0.17, 0.14], [0.075, 0.32]]) { g.lineWidth = w * s * (many ? 0.55 : 1); g.globalAlpha = a; g.stroke(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.lineWidth = Math.max(1.5, (many ? 0.016 : 0.028) * s); g.stroke(); g.globalAlpha = 0.65; g.strokeStyle = '#fff'; g.lineWidth = Math.max(0.7, 0.009 * s); g.stroke(); g.globalAlpha = 1; return e;
  }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = this.xs.length, many = d.n > 8; this.at = {}; if (r.kind === 'img') { this.mirror(g, T); return; }
    const now = T < 0 ? -1 : Math.min(n - 1, Math.floor(T / this.gap)), src = this.p(...r.src), bx = r.board * U - 0.01;
    // лазер кімнің кезегі болса, соның бағытына бұрылады
    let want = this.aimA; for (let i = now; i >= 0; i--) { const x = this.xs[i]; if (x !== null) { const q = r.path(x), a = d.pr(this.p(...q[0])), b = d.pr(this.p(...q[1])); want = Math.atan2(b[1] - a[1], b[0] - a[0]); break; } } this.aimA += (want - this.aimA) * (1 - Math.exp(-dt * 16));
    if (r.kind !== 'tilt') this.rod(g, -0.36, src[1]); else { this.rod(g, src[0] - 0.5, src[1] + 0.45); const a = d.pr([src[0] - 0.5, src[1] + 0.42, -0.1]), b = d.pr([src[0], src[1] + 0.42, -0.1]); g.strokeStyle = '#a77b3c'; g.lineWidth = 0.045 * d.px; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); this.rod(g, r.mir![0] * U, r.mir![1] * U + M - 0.03); }
    if (r.aim !== null) { this.ring(g, bx, r.aim * U + M, '#d8362a', this.lit.some(Boolean)); this.at.aim = [bx + 0.3, r.aim * U + M, 0]; }
    this.at.src = [-0.36, src[1] * 0.42, 0]; if (r.kind === 'sens') this.at.spot = [this.R.path(0)[1][0] * U, M, 0.55];
    // шағылу нүктесіндегі перпендикуляр
    if (n) for (const i of many ? [] : [now]) { const x = this.xs[i]; if (x == null) continue; const q = r.path(x)[1]; if (q[1] > 0.1 && r.kind !== 'tilt') continue; const an = r.kind === 'tilt' ? (x * Math.PI) / 180 : 0, a = d.pr(this.p(q[0], q[1])), l = 0.95 * d.px; g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,244,220,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + Math.sin(an) * l, a[1] - Math.cos(an) * l); g.stroke(); g.setLineDash([]); }
    const plate = (deg: number, c: string, a: number) => { const [x, y, k] = d.pr(this.p(...r.mir!)); g.save(); g.translate(x, y); g.rotate((deg * Math.PI) / 180); g.globalAlpha = a; g.fillStyle = '#2b1a0e'; g.fillRect(-0.62 * k, 0.015 * k, 1.24 * k, 0.075 * k); const q = g.createLinearGradient(-0.6 * k, 0, 0.6 * k, 0); q.addColorStop(0, '#9fb9c4'); q.addColorStop(0.5, '#f2fbff'); q.addColorStop(1, '#8aa6b2'); g.fillStyle = q; g.fillRect(-0.6 * k, -0.012 * k, 1.2 * k, 0.035 * k); g.fillStyle = c; g.fillRect(-0.62 * k, 0.09 * k, 1.24 * k, 0.03 * k); g.restore(); g.globalAlpha = 1; };
    if (r.kind === 'tilt' && now < 0) plate(0, '#a77b3c', 1);
    if (r.kind === 'sens' && now >= 0) this.ray(g, r.path(0), cl(T / 0.7), '#ff4d3d', false);
    for (let i = 0; i <= now; i++) {
      const x = this.xs[i], s = T - i * this.gap - 0.12; if (x === null || s < 0) continue; const c = d.col[i], ok = r.miss(x) <= r.tol, q = cl(s / 0.45); let e: number[] = [0, 0];
      if (r.kind === 'sens') { if (x * U < 3.05) { const y = x * U + M; g.globalAlpha = q; this.ring(g, bx - 0.02, y, c, false, many ? 0.6 : 0.9); g.globalAlpha = 1; e = d.pr([bx, y, 0]); } }
      else { if (r.kind === 'tilt') plate(x, c, i === now ? 1 : 0.4); e = this.ray(g, r.path(x), q, c, many); if (q >= 1 && r.miss(x) < 90) { g.fillStyle = '#fff'; g.beginPath(); g.arc(e[0], e[1], Math.max(2, 0.035 * d.px), 0, 7); g.fill(); } }
      if (q >= 1 && !this.lit[i] && ok) { this.lit[i] = true; const p: P = [bx, (r.aim ?? r.ans) * U + M, 0]; d.spark(p, '#ffc766', many ? 16 : 46, 1.7, 1.1); d.flash.push({ p, c: '#ffc766', t: 0, r: 1.3 }); }
    }
    d.put(g, this.laser, [src[0], src[1], 0], SP.laser, 1, this.aimA);
  }
  /** Жазық айнадағы кескін: әркімнің белгісі айнаның арғы жағында тұрады */
  private mirror(g: CanvasRenderingContext2D, T: number) {
    const d = this.d, r = this.R, x0 = r.cand! * U, xi = (2 * r.glass! - r.cand!) * U, n = this.xs.length, few = d.n <= 8, show = T < 0 ? 0 : cl((T - n * this.gap) / 0.6), fl = (x: number, a: number) => { const [X, Y, k] = d.pr([x, 0.66, 0]), f = 1 + Math.sin(d.clock * 9) * 0.06; g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(X, Y, 0, X, Y, 0.8 * k); q.addColorStop(0, 'rgba(255,190,90,.55)'); q.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = q; g.fillRect(X - k, Y - k, 2 * k, 2 * k); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffd27a'; g.beginPath(); g.moveTo(X, Y - 0.17 * k * f); g.quadraticCurveTo(X + 0.085 * k, Y + 0.02 * k, X, Y + 0.075 * k); g.quadraticCurveTo(X - 0.085 * k, Y + 0.02 * k, X, Y - 0.17 * k * f); g.fill(); g.fillStyle = '#fff6dc'; g.beginPath(); g.ellipse(X, Y + 0.025 * k, 0.022 * k, 0.045 * k, 0, 0, 7); g.fill(); g.globalAlpha = 1; };
    d.shade(g, [x0 - 0.1, 0, 0], 0.5, 0.15); if (this.candle.complete) d.put(g, this.candle, [x0, 0, 0], SP.candle); fl(x0, 1); this.at.glass = [r.glass! * U, 1.86, 0]; this.at.cand = [(x0 + r.glass! * U) / 2, 0.12, 0.3];
    const a = d.pr([x0, 0.01, 0.3]), b = d.pr([r.glass! * U, 0.01, 0.3]); g.strokeStyle = 'rgba(255,244,220,.75)'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]);
    if (show > 0) { g.globalAlpha = 0.72 * show; if (this.candle.complete) d.put(g, this.candle, [xi, 0, 0], SP.candle); fl(xi, 0.85 * show); }
    for (let i = n - 1; i >= 0; i--) { const x = this.xs[i], s = T - i * this.gap; if (x === null || s < 0) continue; const X = x0 + x * U, ok = r.miss(x) <= r.tol; if (X > 11.4) continue; const z = 0.42 - i * (few ? 0.14 : 1.2 / n), top = 0.95 + (few ? 0 : 0.2), q = cl(s / 0.25), y = (1 - q) * 0.8, [px, py, k] = d.pr([X, y, z]); d.shade(g, [X + 0.04, 0, z], 0.12, 0.05, 0.7); g.strokeStyle = '#e9d2a2'; g.lineWidth = Math.max(1.5, 0.026 * k); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - top * k); g.stroke(); g.fillStyle = d.col[i]; g.beginPath(); g.moveTo(px, py - top * k); g.lineTo(px + 0.36 * k, py - (top - 0.12) * k); g.lineTo(px, py - (top - 0.25) * k); g.fill();
      if (show >= 1 && ok && !this.lit[i]) { this.lit[i] = true; d.spark([X, 0.9, z], '#ffc766', few ? 46 : 16, 1.7, 1.1); d.flash.push({ p: [X, 0.7, z], c: '#ffc766', t: 0, r: 1.3 }); } }
  }
}
