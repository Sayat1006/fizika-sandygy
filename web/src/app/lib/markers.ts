/* Телефонсыз сынып: қағаз карточкалардағы белгіні камерамен тану.
   Белгі — 6×6 шаршы: сырты қара жиек, ішінде 4×4 код (карточка нөмірі). Карточканың қай жағы жоғары тұрса,
   сол жақтағы әріп (A, B, C, D) — оқушының жауабы. Суреттер телефоннан шықпайды: бәрі осы жерде есептеледі. */

export const MAX_CARDS = 40;
export const LETTERS = ['A', 'B', 'C', 'D'] as const;

/** 4×4 битті сағат тілімен 90° бұру (бит r*4+c) */
const rot = (m: number) => { let o = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (m >> (r * 4 + c) & 1) o |= 1 << (c * 4 + 3 - r); return o; };
const pop = (x: number) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
const turns = (m: number) => { const a = [m]; for (let k = 1; k < 4; k++) a.push(rot(a[k - 1])); return a; };

/** 40 код: кез келген екеуі (кез келген бұрылыста) және кодтың өз бұрылыстары кемінде 4 битке ерекшеленеді —
    сондықтан бір бит қате оқылса да дұрыс танылады. Тізім тұрақты: басылған карточкалар ескірмейді. */
export const CODES: number[] = (() => {
  const out: number[] = [], all: number[] = [];
  let s = 20261;
  while (out.length < MAX_CARDS) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const m = (s >>> 12) & 0xffff, b = pop(m);
    if (b < 5 || b > 11) continue;
    const t = turns(m);
    if (pop(t[0] ^ t[1]) < 4 || pop(t[0] ^ t[2]) < 4 || all.some((x) => pop(x ^ m) < 4)) continue;
    out.push(m); all.push(...t);
  }
  return out;
})();
const TABLE = CODES.map(turns);

/** Карточканың 6×6 торы: true — қара. num — 1…40 */
export function grid(num: number): boolean[][] {
  const m = CODES[num - 1];
  return Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (r % 5 === 0 || c % 5 === 0 ? true : !!(m >> ((r - 1) * 4 + c - 1) & 1))));
}

export interface Hit { num: number; letter: string; pts: [number, number][] }

/** Кадрдан барлық карточканы табу. data — RGBA */
export function detect(data: Uint8ClampedArray, W: number, H: number): Hit[] {
  const N = W * H, g = new Uint8Array(N);
  for (let i = 0, j = 0; i < N; i++, j += 4) g[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
  // жергілікті шек: көршілес аймақтың орташасынан күңгірт нүкте — «қара» (сыныптағы біркелкі емес жарық үшін)
  const S = new Uint32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += g[y * W + x]; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + row; } }
  const found = new Map<number, Hit & { size: number }>();
  for (const R of [Math.round(W / 60), Math.round(W / 18)]) {
    const bin = new Uint8Array(N);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1);
        const mean = (S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
        if (g[y * W + x] < mean - 8) bin[y * W + x] = 1;
      }
    }
    for (const q of quads(bin, W, H)) {
      const h = read(g, W, H, q);
      if (!h) continue;
      const size = area(q), old = found.get(h.num);
      if (!old || size > old.size) found.set(h.num, { ...h, size });
    }
  }
  return [...found.values()].map(({ num, letter, pts }) => ({ num, letter, pts }));
}

type P = [number, number];
const area = (q: P[]) => { let a = 0; for (let i = 0; i < q.length; i++) { const [x, y] = q[i], [u, v] = q[(i + 1) % q.length]; a += x * v - u * y; } return Math.abs(a / 2); };

/** Қара бөліктердің ішінен төртбұрыштарды табу */
function quads(bin: Uint8Array, W: number, H: number): P[][] {
  const out: P[][] = [], N = W * H, stack = new Int32Array(N);
  const lab = new Int32Array(N); let id = 0;
  for (let s = 0; s < N; s++) {
    if (!bin[s] || lab[s]) continue;
    id++; let top = 0, n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; stack[top++] = s; lab[s] = id;
    while (top) {
      const p = stack[--top], x = p % W, y = (p - x) / W; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && bin[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[top++] = p - 1; }
      if (x < W - 1 && bin[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[top++] = p + 1; }
      if (y > 0 && bin[p - W] && !lab[p - W]) { lab[p - W] = id; stack[top++] = p - W; }
      if (y < H - 1 && bin[p + W] && !lab[p + W]) { lab[p + W] = id; stack[top++] = p + W; }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (w < 12 || h < 12 || w > W * 0.9 || h > H * 0.95 || w > h * 4 || h > w * 4 || n < (w + h) * 1.2) continue;
    // сыртқы нүктелер: әр жолдың шеткі екі нүктесі және әр бағанның шеткі екі нүктесі → дөңес қабық
    const pts: P[] = [];
    for (let y = y0; y <= y1; y++) {
      let a = x0; while (a <= x1 && lab[y * W + a] !== id) a++;
      let b = x1; while (b >= x0 && lab[y * W + b] !== id) b--;
      if (a <= b) pts.push([a, y], [b + 1, y], [a, y + 1], [b + 1, y + 1]);
    }
    const q = fit(hull(pts));
    if (q) out.push(q);
  }
  return out;
}
function hull(p: P[]): P[] {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (s: P[]) => { const h: P[] = []; for (const x of s) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
/** Дөңес қабықты төртбұрышқа келтіру: ең аз аудан қосатын қабырғаларды біртіндеп алып тастаймыз */
function fit(h: P[]): P[] | null {
  if (h.length < 4) return null;
  const A = area(h); let q = h;
  while (q.length > 4) {
    let best = -1, cost = Infinity, pt: P = [0, 0];
    for (let i = 0; i < q.length; i++) { // i→i+1 қабырғасын алып, көршілерін қиылысқанша созамыз
      const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length], d = q[(i + 2) % q.length];
      const ax = b[0] - a[0], ay = b[1] - a[1], cx = c[0] - d[0], cy = c[1] - d[1], den = ax * cy - ay * cx;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((d[0] - b[0]) * cy - (d[1] - b[1]) * cx) / den, u = ((d[0] - b[0]) * ay - (d[1] - b[1]) * ax) / den;
      if (t < 0 || u < 1) continue;
      const x: P = [b[0] + ax * t, b[1] + ay * t], add = area([b, x, c]);
      if (add < cost) { cost = add; best = i; pt = x; }
    }
    if (best < 0) return null;
    const j = (best + 1) % q.length;
    q = q.map((v, i) => (i === best ? pt : v)).filter((_, i) => i !== j);
  }
  const B = area(q);
  if (B < 150 || B > A * 1.18) return null;
  const s = q.map((p, i) => Math.hypot(p[0] - q[(i + 1) % 4][0], p[1] - q[(i + 1) % 4][1]));
  return Math.min(...s) < 9 || Math.max(...s) > Math.min(...s) * 3.5 ? null : q;
}

/** Төртбұрыштың ішін 6×6 торға бөліп оқу */
function read(g: Uint8Array, W: number, H: number, q0: P[]): Hit | null {
  // сағат тілімен, жоғарғы сол жақтан бастап
  let q = [...q0]; let sg = 0;
  for (let i = 0; i < 4; i++) { const [x, y] = q[i], [u, v] = q[(i + 1) % 4]; sg += x * v - u * y; }
  if (sg < 0) q.reverse();
  // «жоғарғы» қабырға — ортасы ең жоғары тұрғаны
  let k = 0, top = Infinity; for (let i = 0; i < 4; i++) { const m = q[i][1] + q[(i + 1) % 4][1]; if (m < top) { top = m; k = i; } }
  q = [0, 1, 2, 3].map((i) => q[(k + i) % 4]);
  const [a, b, c, d] = q, dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
  const den = dx1 * dy2 - dx2 * dy1; if (!den) return null;
  const G = (sx * dy2 - dx2 * sy) / den, K = (dx1 * sy - sx * dy1) / den;
  const at = (u: number, v: number) => {
    const w = G * u + K * v + 1, x = ((b[0] - a[0] + G * b[0]) * u + (d[0] - a[0] + K * d[0]) * v + a[0]) / w - 0.5, y = ((b[1] - a[1] + G * b[1]) * u + (d[1] - a[1] + K * d[1]) * v + a[1]) / w - 0.5;
    const X = Math.max(0, Math.min(W - 2, Math.floor(x))), Y = Math.max(0, Math.min(H - 2, Math.floor(y))), fx = Math.max(0, Math.min(1, x - X)), fy = Math.max(0, Math.min(1, y - Y)), i = Y * W + X;
    return (g[i] * (1 - fx) + g[i + 1] * fx) * (1 - fy) + (g[i + W] * (1 - fx) + g[i + W + 1] * fx) * fy;
  };
  const cell: number[] = [];
  for (let r = 0; r < 6; r++) for (let s = 0; s < 6; s++) { let t = 0; for (const e of [-0.2, 0, 0.2]) for (const f of [-0.2, 0, 0.2]) t += at((s + 0.5 + e) / 6, (r + 0.5 + f) / 6); cell.push(t / 9); }
  const edge = cell.filter((_, i) => i < 6 || i >= 30 || i % 6 === 0 || i % 6 === 5), inner = cell.filter((_, i) => !(i < 6 || i >= 30 || i % 6 === 0 || i % 6 === 5));
  const dark = [...edge].sort((x, y) => x - y)[10], light = Math.max(...inner);
  if (light - dark < 22) return null;
  const mid = (dark + light) / 2;
  if (edge.filter((x) => x > mid).length > 1) return null;
  let m = 0; inner.forEach((x, i) => { if (x < mid) m |= 1 << i; });
  let num = 0, r = 0, best = 2;
  TABLE.forEach((t, i) => t.forEach((x, j) => { const e = pop(x ^ m); if (e < best) { best = e; num = i + 1; r = j; } }));
  if (!num) return null;
  // j рет сағат тілімен бұрылса, жоғарыда A-дан кейін D, C, B жақтары шығады
  return { num, letter: LETTERS[(4 - r) % 4], pts: q };
}
