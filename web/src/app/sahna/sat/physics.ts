/* Серіктің қозғалысы. Ұзындық — км, уақыт — с, жылдамдық — км/с */
export const GM = 398600, RE = 6371, H0 = 190;
export const circ = (h: number) => Math.sqrt(GM / (RE + h));
/** Айналу периоды, сағат */
export const period = (h: number) => (2 * Math.PI * (RE + h)) / circ(h) / 3600;
/** Горизонталь лақтырылған дененің алған жолы: [x, y] нүктелері және немен аяқталғаны */
export function shoot(v: number, r0 = RE + H0): { path: [number, number][]; end: 'fall' | 'orbit' | 'away' } {
  let x = 0, y = r0, vx = v, vy = 0, a = 0, last = Math.PI / 2; const path: [number, number][] = [[x, y]], acc = (px: number, py: number) => { const r = Math.hypot(px, py), k = -GM / (r * r * r); return [k * px, k * py]; };
  for (let i = 0; i < 60000; i++) {
    const dt = 4; let [ax, ay] = acc(x, y); vx += (ax * dt) / 2; vy += (ay * dt) / 2; x += vx * dt; y += vy * dt; [ax, ay] = acc(x, y); vx += (ax * dt) / 2; vy += (ay * dt) / 2;
    const r = Math.hypot(x, y); if (i % 4 === 0) path.push([x, y]); if (r <= RE) { path.push([x, y]); return { path, end: 'fall' }; } if (r > RE * 9) return { path, end: 'away' };
    const th = Math.atan2(y, x); let d = last - th; if (d < -Math.PI) d += 2 * Math.PI; if (d > Math.PI) d -= 2 * Math.PI; a += d; last = th; if (a >= 2 * Math.PI) return { path, end: 'orbit' };
  }
  return { path, end: 'orbit' };
}
/** Жердегі горизонталь лақтыру: h метрден v м/с. Ұшу уақыты мен алыстығы */
export const toss = (v: number, h: number, g = 9.8) => { const t = Math.sqrt((2 * h) / g); return { t, s: v * t }; };
/** Ендіктегі Жер бетінің шығысқа жылдамдығы, км/с */
export const spin = (lat: number) => (2 * Math.PI * 6378 * Math.cos((lat * Math.PI) / 180)) / 86164;
