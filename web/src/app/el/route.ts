import type { Lesson } from '../lib/data';

/* «Физика елі»: сабақтар — жол бойындағы аялдамалар, бөлімдер — мекендер. Мұнда three.js жоқ. */
export type XZ = [number, number];
/** Жол: солдан оңға, айналып, артқы қатармен қайта солға */
export const ROAD: XZ[] = [[-28, 11.4], [-21, 11], [-14, 12.4], [-7, 12.6], [0, 11.6], [8, 12], [15, 11], [21.5, 9], [25, 4.4], [21.5, -0.4], [15, -1.6], [8, -0.8], [0, -0.4], [-7, -1.6], [-13, -0.8], [-19, -1.4], [-27, -2.6]];
/** Мекендердің орны мен жолдағы шекарасы (жеті бөлім) */
export const SPOTS: XZ[] = [[-21, 6.6], [-7, 8], [7.6, 7.2], [18, 4.2], [14.5, -6.6], [0, -6], [-18.5, -8]];
export const EDGES: XZ[] = [[-28, 11.4], [-14, 12.4], [0, 11.6], [14, 11.2], [25, 4.4], [7, -0.7], [-7, -1.6], [-27, -2.6]];
export interface Place { name: string; from: number; to: number }
/** Қатар келген бірдей бөлімдер — бір мекен */
export function placesOf(ls: Pick<Lesson, 'bolim'>[]): Place[] {
  const out: Place[] = [];
  ls.forEach((l, i) => { const p = out[out.length - 1]; if (p && p.name === l.bolim) p.to = i; else out.push({ name: l.bolim, from: i, to: i }); });
  return out;
}
/** Осы күнге дейін өткен сабақ саны (сабақтар күн ретімен) */
export const passed = (ls: Pick<Lesson, 'date'>[], day: string) => ls.filter((l) => l.date < day).length;
export const placeAt = (ps: Place[], i: number) => Math.max(0, ps.findIndex((p) => i >= p.from && i <= p.to));
