import type { Q } from '../core';
import type { RefrQ } from '../refr';
import { Show, cl, load, type Box3, type P } from '../desk';
import { win } from './turns';
import laserI from '../img/s_laser.webp';

const LASER: Box3 = [-0.36, 0, 1.1], WL = 1.9, BED = 0.16, DEEP = WL - BED, X0 = 1, X1 = 9.7, ROOF = 4.4, ARM = 1.45;
type XY = [number, number];
/** Лазер мен су: сәуле су бетінде сынады не толық шағылады; әр ойыншының сәулесі не белгісі өз түсінде */
export class RefrShow extends Show {
  private R!: RefrQ; private xs: (number | null)[] = []; private gap = 0.5; private lit: boolean[] = []; private im = load(laserI); private a = 0;
  round(q: Q) { this.R = q as RefrQ; this.a = this.tilt(this.R.kind === 'sin' ? 0.5 : this.R.sin); }
  calm() { this.xs = []; this.lit = []; }
  fire(xs: (number | null)[]) { this.xs = xs; this.gap = Math.min(0.75, 4 / Math.max(1, xs.length)); this.end = xs.length * this.gap + 1.4; }
  private tilt(s: number) { return Math.asin(Math.min(0.999, Math.max(0, s))); }
  private get ox() { return this.R.kind === 'total' ? 4.8 : 4.2; }
  /** Сәуленің жолы: лазерден су бетіне, одан әрі сынған не шағылған бөлігі */
  private path(s: number, n: number): XY[] {
    const o: XY = [this.ox, WL], a = this.tilt(s), up = this.R.kind === 'total', src: XY = [o[0] - ARM * Math.sin(a), WL + (up ? -1 : 1) * ARM * Math.cos(a)], ex = up ? s * n : s / Math.max(0.001, n);
    const go = (sn: number, y: number): XY => { const t = Math.tan(this.tilt(sn)), x = o[0] + Math.abs(y - WL) * t; return x <= X1 ? [x, y] : [X1, WL + (Math.sign(y - WL) * (X1 - o[0])) / t]; };
    if (Math.abs(ex - 1) < 0.031 && up) return [src, o, [X1, WL + 0.012]];
    return ex > 1 ? [src, o, go(s, up ? BED : ROOF)] : [src, o, go(ex, up ? ROOF : BED)];
  }
  private ray(g: CanvasRenderingContext2D, pts: XY[], q: number, c: string, many: boolean) {
    const d = this.d, S = pts.map(([x, y]) => d.pr([x, y, 0])), L = S.slice(1).map((s, i) => Math.hypot(s[0] - S[i][0], s[1] - S[i][1])); let left = q * L.reduce((a, b) => a + b, 0), e = [S[0][0], S[0][1]]; g.beginPath(); g.moveTo(e[0], e[1]);
    for (let i = 0; i < L.length && left > 0; i++) { const u = Math.min(1, left / L[i]); e = [S[i][0] + (S[i + 1][0] - S[i][0]) * u, S[i][1] + (S[i + 1][1] - S[i][1]) * u]; g.lineTo(e[0], e[1]); left -= L[i]; }
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.globalCompositeOperation = 'lighter'; const s = d.px; for (const [w, a] of [[0.16, 0.14], [0.07, 0.32]]) { g.lineWidth = w * s * (many ? 0.55 : 1); g.globalAlpha = a; g.stroke(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.lineWidth = Math.max(1.5, (many ? 0.016 : 0.028) * s); g.stroke(); g.globalAlpha = 0.65; g.strokeStyle = '#fff'; g.lineWidth = Math.max(0.7, 0.009 * s); g.stroke(); g.globalAlpha = 1; return e;
  }
  private coin(g: CanvasRenderingContext2D, x: number, y: number, a = 1, glow = false) {
    const [X, Y, k] = this.d.pr([x, y, 0]), rx = 0.2 * k, ry = 0.07 * k; if (glow) { g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(X, Y, 0, X, Y, 0.6 * k); q.addColorStop(0, 'rgba(255,220,140,.8)'); q.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = q; g.fillRect(X - k, Y - k, 2 * k, 2 * k); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = a; g.fillStyle = '#7d5412'; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, 7); g.fill(); const q = g.createLinearGradient(X - rx, 0, X + rx, 0); q.addColorStop(0, '#c98a1e'); q.addColorStop(0.45, '#ffe08a'); q.addColorStop(1, '#b8790f'); g.fillStyle = q; g.beginPath(); g.ellipse(X, Y - 0.03 * k, rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(110,68,8,.8)'; g.lineWidth = Math.max(1, 0.012 * k); g.beginPath(); g.ellipse(X, Y - 0.03 * k, rx * 0.72, ry * 0.68, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
  }
  private dash(g: CanvasRenderingContext2D, a: P, b: P, c = 'rgba(255,244,220,.6)') { const p = this.d.pr(a), q = this.d.pr(b); g.setLineDash([6, 6]); g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); }
  draw(g: CanvasRenderingContext2D, dt: number, T: number) {
    const d = this.d, r = this.R, n = this.xs.length, many = d.n > 8, now = T < 0 ? -1 : Math.min(n - 1, Math.floor(T / this.gap)), hit = this.lit.some(Boolean), up = r.kind === 'total', o = this.ox; /* телефонда белгілер ыдыстың астында: сәулені жаппайды */ const low = BED - 62 / d.px; this.at = { depth: d.port ? [X0 + 1.2, low, 0] : [X0 + 0.9, WL - DEEP * 0.5, 0.4] };
    this.dash(g, [X0 + 0.12, WL, 0.4], [X0 + 0.12, BED, 0.4]);
    if (r.kind === 'appar') { this.view(g, T, now, many); return; }
    let want = this.tilt(r.kind === 'sin' ? 0.5 : r.sin); if (r.kind === 'sin') for (let i = now; i >= 0; i--) if (this.xs[i] !== null) { want = this.tilt(r.show(this.xs[i]!)); break; }
    this.a += (want - this.a) * (1 - Math.exp(-dt * 16)); const src: P = [o - ARM * Math.sin(this.a), WL + (up ? -1 : 1) * ARM * Math.cos(this.a), 0];
    this.dash(g, [o, WL + 1.1, 0], [o, up ? WL - 1.1 : BED, 0]);
    if (r.kind === 'spot') { if (now >= 0) this.ray(g, this.path(r.sin, r.n), cl((T - 0.05) / 0.9), '#ff4d3d', false); } else if (!up) { this.coin(g, o + r.k * DEEP, BED, 1, hit); this.at.coin = [o + r.k * DEEP, d.port ? low : BED + 0.42, 0]; }
    if (up) this.at.src = [src[0] - 0.75, src[1] + 0.35, 0];
    for (let i = 0; i <= now; i++) {
      const x = this.xs[i], s = T - i * this.gap - 0.12; if (x === null || s < 0) continue; const c = d.col[i], ok = r.miss(x) <= r.tol, q = cl(s / 0.45), v = r.show(x); let p: P;
      if (r.kind === 'spot') { const X = o + v * DEEP; if (X > X1 - 0.1) continue; p = [X, BED, 0]; const [px, py, k] = d.pr([X, BED + (1 - q) * 1.4, 0]), h = (many ? 0.34 + (i % 4) * 0.12 : 0.62) * k; this.coin(g, X, BED + (1 - q) * 1.4, 1, ok && q >= 1); g.strokeStyle = '#f1d9a6'; g.lineWidth = Math.max(1.4, 0.022 * k); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - h); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(px, py - h); g.lineTo(px + 0.3 * k, py - h + 0.1 * k); g.lineTo(px, py - h + 0.2 * k); g.fill(); }
      else { const way = r.kind === 'sin' ? this.path(v, r.n) : this.path(r.sin, v), e = this.ray(g, way, q, c, many); p = [way[2][0], way[2][1], 0]; if (q >= 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(e[0], e[1], Math.max(2, 0.035 * d.px), 0, 7); g.fill(); } }
      if (q >= 1 && ok && !this.lit[i]) { this.lit[i] = true; win(d, p, !many); }
    }
    d.put(g, this.im, src, LASER, many ? 0.8 : 0.9, up ? this.a - Math.PI / 2 : Math.PI / 2 - this.a);
  }
  /** Көрінетін тереңдік: әр ойыншының сақинасы өз тереңдігінде, соңында тиынның кескіні көтеріледі */
  private view(g: CanvasRenderingContext2D, T: number, now: number, many: boolean) {
    const d = this.d, r = this.R, n = Math.max(1, d.n), show = cl((T - this.xs.length * this.gap - 0.1) / 0.9), y = WL - DEEP * (1 - (1 - r.show(r.ans)) * show), W = 6.6, X = (i: number) => 5.6 - W / 2 + (W * (i + 0.5)) / n;
    for (let i = 0; i < n; i++) this.coin(g, X(i), BED, show > 0 ? 0.35 : 1);
    if (show > 0) this.dash(g, [X0 + 0.5, y, 0], [X1 - 0.2, y, 0], 'rgba(255,214,130,.9)');
    for (let i = 0; i < n; i++) { if (show > 0) this.coin(g, X(i), y, 0.9); const x = this.xs[i] ?? null, s = T - i * this.gap - 0.12; if (i > now || x === null || s < 0) continue; const z = Math.max(BED - 0.02, WL - DEEP * r.show(x) * cl(s / 0.45)), [px, py, k] = d.pr([X(i), z, 0]), w = (many ? Math.min(0.3, (W / n) * 0.55) : 0.34) * k; g.strokeStyle = d.col[i]; g.lineWidth = Math.max(2, 0.05 * k); g.beginPath(); g.ellipse(px, py, w, w * 0.34, 0, 0, 7); g.stroke();
      if (show >= 1 && !this.lit[i] && r.miss(x) <= r.tol) { this.lit[i] = true; win(d, [X(i), y, 0], !many); } }
  }
}
