import type { Lesson } from '../lib/data';
import { L } from '../lib/i18n';

/* «Физика елі»: сабақтар — жол бойындағы аялдамалар, бөлімдер — мекендер. Мұнда three.js жоқ. */
export type XZ = [number, number];
export type Kind = 'heat' | 'ice' | 'train' | 'storm' | 'village' | 'mills' | 'lake' | 'base' | 'scale' | 'race' | 'rocket' | 'balloon' | 'crane' | 'swing' | 'radio' | 'plant' | 'atom' | 'gas' | 'magnet' | 'space' | 'dish';
/** Жол: солдан оңға, айналып, артқы қатармен қайта солға */
export const ROAD: XZ[] = [[-28, 11.4], [-21, 11], [-14, 12.4], [-7, 12.6], [0, 11.6], [8, 12], [15, 11], [21.5, 9], [25, 4.4], [21.5, -0.4], [15, -1.6], [8, -0.8], [0, -0.4], [-7, -1.6], [-13, -0.8], [-19, -1.4], [-27, -2.6]];
/** Мекендердің орны (саны бойынша) мен жолдағы шекарасы; оңдағысы — жол айналатын төбе */
export interface Layout { spots: XZ[]; edges: XZ[]; right: number }
const A: XZ = [-28, 11.4], Z: XZ = [-27, -2.6];
export const LAYOUTS: Record<number, Layout> = {
  7: { right: 3, spots: [[-21, 6.6], [-7, 8], [7.6, 7.2], [18, 4.2], [14.5, -6.6], [0, -6], [-18.5, -8]], edges: [A, [-14, 12.4], [0, 11.6], [14, 11.2], [25, 4.4], [7, -0.7], [-7, -1.6], Z] },
  8: { right: 4, spots: [[-22, 6.6], [-11.5, 7.8], [-0.8, 7.2], [9.6, 7.2], [19, 4.2], [14.8, -6.8], [4.4, -6.6], [-16.8, -7.4]], edges: [A, [-16.5, 12], [-6, 12.5], [4.6, 11.8], [15, 11], [23, 1], [9.4, -0.9], [-6, -1.4], Z] },
  9: { right: 4, spots: [[-22, 6.6], [-11.5, 7.8], [-0.8, 7.2], [9.6, 7.2], [19, 4.2], [14.8, -6.8], [4.4, -6.6], [-6.2, -6.8], [-16.8, -7.6]], edges: [A, [-16.5, 12], [-6, 12.5], [4.6, 11.8], [15, 11], [23, 1], [9.4, -0.9], [-1, -0.6], [-11.6, -0.9], Z] },
};
/** Әр сыныптың мекендері: түрі және ҚТЖ-ның қатар келген неше бөлімін алады. Бірнеше бөлім біріксе — ортақ атауы бар */
type Plan = [Kind, number, string?, string?][];
const TEN: Plan = [['race', 1], ['rocket', 1], ['balloon', 1, 'Статика және гидродинамика', 'Статика и гидродинамика'], ['gas', 2, 'Молекулалық физика', 'Молекулярная физика'], ['train', 2, 'Термодинамика', 'Термодинамика'], ['storm', 1], ['village', 2, 'Электр тогы', 'Электрический ток'], ['magnet', 1], ['mills', 1]];
const ten = (race: number, balloon: number, mills: number): Plan => TEN.map((p) => (p[0] === 'race' ? ['race', race, 'Кинематика', 'Кинематика'] : p[0] === 'balloon' ? [p[0], balloon, p[2], p[3]] : p[0] === 'mills' ? [p[0], mills, 'Электромагниттік индукция', 'Электромагнитная индукция'] : p));
export const PLANS: Record<string, Plan> = {
  '7': [['base', 2, 'Физикалық шамалар', 'Физические величины'], ['race', 1], ['scale', 1], ['rocket', 1], ['balloon', 1], ['mills', 2, 'Жұмыс, қуат, энергия', 'Работа, мощность, энергия'], ['crane', 1], ['space', 1]],
  '8': [['heat', 1], ['ice', 1], ['train', 1], ['storm', 1], ['village', 1], ['mills', 1], ['lake', 1]],
  '9': [['race', 1], ['space', 1], ['rocket', 1], ['mills', 1], ['swing', 1], ['atom', 1], ['plant', 1], ['dish', 1]],
  '10-zhmb-2': ten(2, 2, 2), '10-zhmb-3': ten(3, 3, 1), '10-kgb-2': ten(1, 3, 1),
  '11-zhmb-3': [['swing', 2, 'Тербелістер', 'Колебания'], ['village', 1], ['radio', 2, 'Толқындар', 'Волны'], ['lake', 2, 'Оптика', 'Оптика'], ['atom', 2, 'Кванттық физика', 'Квантовая физика'], ['plant', 2, 'Атом ядросы', 'Атомное ядро'], ['space', 1], ['base', 4, 'Практикум және қорытынды', 'Практикум и итоги']],
  '11-kgb-2': [['swing', 2, 'Тербелістер', 'Колебания'], ['village', 1], ['radio', 1], ['lake', 2, 'Оптика', 'Оптика'], ['atom', 1], ['plant', 2, 'Атом ядросы', 'Атомное ядро'], ['space', 1]],
  '11-kgb-1': [['swing', 2, 'Тербелістер', 'Колебания'], ['village', 1], ['radio', 1], ['lake', 2, 'Оптика', 'Оптика'], ['atom', 1], ['plant', 2, 'Атом ядросы', 'Атомное ядро'], ['space', 2, 'Космология', 'Космология']],
};
/** Карта бар ма? */
export const hasEl = (v: string) => v in PLANS;
export interface Place { kind: Kind; name: string; from: number; to: number }
/** ҚТЖ-ның қатар келген бірдей бөлімдері */
export function sectionsOf(ls: Pick<Lesson, 'bolim'>[]) {
  const out: { name: string; from: number; to: number }[] = [];
  ls.forEach((l, i) => { const p = out[out.length - 1]; if (p && p.name === l.bolim) p.to = i; else out.push({ name: l.bolim, from: i, to: i }); });
  return out;
}
/** ҚТЖ өзгеріп, бөлім саны сәйкес келмесе де ешбір сабақ қалып қоймайды: артығы соңғы мекенге қосылады */
export function placesOf(v: string, ls: Pick<Lesson, 'bolim'>[]): Place[] {
  const s = sectionsOf(ls), out: Place[] = []; let i = 0;
  for (const [kind, n, kk, ru] of PLANS[v] || []) { if (i >= s.length) break; const e = Math.min(s.length, i + n) - 1; out.push({ kind, name: kk ? L(kk, ru!) : s[i].name, from: s[i].from, to: s[e].to }); i = e + 1; }
  if (out.length) out[out.length - 1].to = ls.length - 1;
  return out;
}
/** Осы күнге дейін өткен сабақ саны (сабақтар күн ретімен) */
export const passed = (ls: Pick<Lesson, 'date'>[], day: string) => ls.filter((l) => l.date < day).length;
export const placeAt = (ps: Place[], i: number) => Math.max(0, ps.findIndex((p) => i >= p.from && i <= p.to));
