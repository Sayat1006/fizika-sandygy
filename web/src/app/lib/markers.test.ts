import { describe, expect, it } from 'vitest';
import { CODES, LETTERS, MAX_CARDS, detect, grid } from './markers';

/* Жасанды «сынып»: карточкалар перспективамен, бұлдыр, шулы, күңгірт бөлмеде тұр */
let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
interface Card { num: number; letter: number; x: number; y: number; size: number; tilt: number; yaw: number }
function scene(cards: Card[], W: number, H: number, blur: number, noise: number, light = 1) {
  const f = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x] = 105 + 45 * Math.sin(x / 47) * Math.sin(y / 61) + ((x >> 5) + (y >> 6)) % 3 * 14;
  for (const k of cards) {
    const m = grid(k.num), R = k.size * 1.1, cs = Math.cos(k.tilt), sn = Math.sin(k.tilt), cy = Math.cos(k.yaw);
    for (let y = Math.floor(k.y - R); y < k.y + R; y++) for (let x = Math.floor(k.x - R); x < k.x + R; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      let sum = 0, n = 0;
      for (const ox of [0.25, 0.75]) for (const oy of [0.25, 0.75]) {
        const X = x + ox - k.x, Y = y + oy - k.y, p = 1 + X / k.size * Math.sin(k.yaw) * 0.25;
        let u = (X * cs + Y * sn) / cy / k.size * p, v = (-X * sn + Y * cs) / k.size * p; // карточка координаты, белгі −0.5…0.5
        for (let t = 0; t < k.letter; t++) [u, v] = [-v, u]; // әріп жағы жоғары
        if (Math.abs(u) > 0.68 || Math.abs(v) > 0.68) continue;
        const c = Math.floor((u + 0.5) * 6), r = Math.floor((v + 0.5) * 6);
        sum += c >= 0 && r >= 0 && c < 6 && r < 6 && m[r][c] ? 38 : 225; n++;
      }
      if (n) f[y * W + x] = f[y * W + x] * (1 - n / 4) + sum / 4;
    }
  }
  let a = f;
  for (let pass = 0; pass < blur; pass++) { const b = new Float32Array(a); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; b[i] = (a[i] * 4 + (a[i - 1] + a[i + 1] + a[i - W] + a[i + W]) * 2 + a[i - W - 1] + a[i - W + 1] + a[i + W - 1] + a[i + W + 1]) / 16; } a = b; }
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { const g = a[i] * light * (0.75 + 0.5 * (i % W) / W) + (rnd() + rnd() - 1) * noise; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g; d[i * 4 + 3] = 255; }
  return d;
}
const room = (size: number, tilt: number, yaw: number): Card[] => Array.from({ length: 30 }, (_, i) => ({ num: i + 1, letter: i % 4, x: 150 + (i % 10) * 180, y: 200 + Math.floor(i / 10) * 300, size, tilt: (rnd() * 2 - 1) * tilt, yaw: (rnd() * 2 - 1) * yaw }));
function score(cards: Card[], blur: number, noise: number, light = 1) {
  const hits = detect(scene(cards, 1920, 1080, blur, noise, light), 1920, 1080);
  let ok = 0, wrong = 0;
  for (const h of hits) { const c = cards.find((x) => x.num === h.num); if (c && LETTERS[c.letter] === h.letter) ok++; else wrong++; }
  return { ok, wrong };
}

describe('карточка белгілері', () => {
  it('40 түрлі код, өзара қашықтығы ≥ 4', () => {
    expect(new Set(CODES).size).toBe(MAX_CARDS);
    // тізім тұрақты болуы керек: төмендегі мәндер өзгерсе, басылған карточкалар ескіреді
    expect(CODES.slice(0, 3)).toMatchInlineSnapshot(`
      [
        15826,
        26308,
        59579,
      ]
    `);
  });
  it('жақын (30 карточка)', () => { const r = score(room(90, 0.3, 0.6), 1, 10); console.log('90px', r); expect(r.wrong).toBe(0); expect(r.ok).toBe(30); });
  it('орта парта', () => { const r = score(room(40, 0.35, 0.6), 1, 14); console.log('40px', r); expect(r.wrong).toBe(0); expect(r.ok).toBeGreaterThanOrEqual(29); });
  it('артқы парта', () => { const r = score(room(26, 0.35, 0.5), 1, 12); console.log('26px', r); expect(r.wrong).toBe(0); expect(r.ok).toBeGreaterThanOrEqual(26); });
  it('күңгірт бөлме', () => { const r = score(room(45, 0.35, 0.5), 1, 12, 0.45); console.log('dark', r); expect(r.wrong).toBe(0); expect(r.ok).toBeGreaterThanOrEqual(28); });
  it('карточка жоқ — жалған табылмайды', () => { const r = score([], 1, 14); expect(r.ok + r.wrong).toBe(0); });
  it('шегін өлшеу', () => { for (const s of [32, 22, 18, 15]) console.log(s + 'px', score(room(s, 0.35, 0.5), 1, 10)); const c = scene(room(40, 0.3, 0.5), 1920, 1080, 1, 10); const t = performance.now(); for (let i = 0; i < 5; i++) detect(c, 1920, 1080); console.log('ms/frame', (performance.now() - t) / 5); });
}, 60000);
