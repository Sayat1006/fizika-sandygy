/* Тізбекті реакция: ядролар бір тығыздықпен орналасқан шарда нейтрондар түзу ұшады, ядроға тисе — бөлінеді */
export interface Pt { x: number; y: number; z: number }
export const HIT = 0.52, NU = [2, 3, 2, 3, 3, 2];
/** Ядролардың орны: торға сәл кездейсоқ ығысу (бірдей тығыздық) */
export function lattice(R: number, a = 1.36, r: () => number = Math.random): Pt[] { const o: Pt[] = [], n = Math.ceil(R / a) + 1; for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) { const p = { x: (x + (y & 1) * 0.5) * a + (r() - 0.5) * 0.5, y: y * a * 0.9 + (r() - 0.5) * 0.85, z: (z + (y & 1) * 0.5) * a + (r() - 0.5) * 0.5 }; if (Math.hypot(p.x, p.y, p.z) < R) o.push(p); } return o; }
/** Нейтрон p нүктесінен d бағытында ұшқанда бірінші тиетін ядро: [нөмірі, қашықтығы] немесе null */
export function firstHit(p: Pt, d: Pt, nuc: Pt[], alive: boolean[]): [number, number] | null { let b: [number, number] | null = null; nuc.forEach((q, i) => { if (!alive[i]) return; const X = q.x - p.x, Y = q.y - p.y, Z = q.z - p.z, t = X * d.x + Y * d.y + Z * d.z; if (t < 0.05) return; const e = X * X + Y * Y + Z * Z - t * t; if (e < HIT * HIT && (!b || t < b[1])) b = [i, t]; }); return b; }
export const dir = (r: () => number): Pt => { const z = r() * 2 - 1, a = r() * 6.28318, s = Math.sqrt(1 - z * z); return { x: s * Math.cos(a), y: z, z: s * Math.sin(a) }; };
/** Бүкіл тізбек (уақытсыз): қанша ядро бөлінді */
export function chain(nuc: Pt[], r: () => number): number { const alive = nuc.map(() => true); let c = 0; nuc.forEach((p, i) => { if (Math.hypot(p.x, p.y, p.z) < Math.hypot(nuc[c].x, nuc[c].y, nuc[c].z)) c = i; }); const q = [c]; alive[c] = false; let n = 0; while (q.length) { const i = q.shift()!; n++; for (let k = 0; k < NU[n % NU.length]; k++) { const h = firstHit(nuc[i], dir(r), nuc, alive); if (h) { alive[h[0]] = false; q.push(h[0]); } } } return n; }
/** Реактор: стержень x (0 — көтерілген, 1 — толық түскен) → көбейту коэффициенті */
export const kOf = (x: number) => 1.05 - 0.1 * x;
/** Есеп: 1 кг уран = 2500 т көмір, вагонға 70 т сияды */
export const wagons = (t = 2500, w = 70) => Math.ceil(t / w);
