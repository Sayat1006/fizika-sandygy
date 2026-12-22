/* Жарықтың сынуы: бұрыштар градуспен */
export const N = { water: 1.33, glass: 1.5, diamond: 2.42 } as const; export type Med = keyof typeof N;
const R = Math.PI / 180;
/** Ауадан ортаға: сыну бұрышы */ export const into = (a: number, n: number) => Math.asin(Math.sin(a * R) / n) / R;
/** Ортадан ауаға: null — толық іштей шағылу */ export const out = (g: number, n: number) => { const s = Math.sin(g * R) * n; return s >= 1 ? null : Math.asin(s) / R; };
export const critical = (n: number) => Math.asin(1 / n) / R;
/** Жарық жылдамдығы, мың км/с */ export const speed = (n: number) => 300 / n;
/** Су бетіндегі шағылған үлес (Френель, поляризацияланбаған жарық) */
export const reflect = (n1: number, a1: number, n2: number) => { const s = (n1 / n2) * Math.sin(a1 * R); if (s >= 1) return 1; const c1 = Math.cos(a1 * R), c2 = Math.sqrt(1 - s * s), p = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2), q = (n1 * c2 - n2 * c1) / (n1 * c2 + n2 * c1); return (p * p + q * q) / 2; };
/** Тереңдіктегі нүктенің көрінетін орны: екі жақын сәуленің кері созындысы қиылысатын жер. [бет бойымен ығысу, тереңдік] */
export function image(depth: number, g: number, n: number): [number, number] { const f = (x: number) => ({ x: depth * Math.tan(x * R), k: Math.tan(out(x, n)! * R) }), a = f(g - 0.5), b = f(g + 0.5), d = (b.x - a.x) / (b.k - a.k); return [a.x - d * a.k, d]; }
