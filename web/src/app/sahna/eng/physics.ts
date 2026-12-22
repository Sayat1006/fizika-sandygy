/* Төрт тактілі қозғалтқыш. th — иінді біліктің бұрышы, 0…4π; 0 — поршень ең жоғарыда, сору басталады */
export const A = 0.75, ROD = 2.4;
/** Поршень саусағының биліктен биіктігі */
export const pin = (th: number) => A * Math.cos(th) + Math.sqrt(ROD * ROD - (A * Math.sin(th)) ** 2);
/** 0 сору, 1 сығу, 2 жұмыс жүрісі, 3 шығару және тактінің қанша бөлігі өткені */
export function stroke(th: number): [number, number] { const x = ((((th / Math.PI) % 4) + 4) % 4); const k = Math.min(3, Math.floor(x)); return [k, x - k]; }
/** Клапан қаншалықты ашық: [кіргізетін, шығаратын] */
export function valves(th: number): [number, number] { const [k, s] = stroke(th), o = Math.sin(Math.PI * s) ** 0.6; return [k === 0 ? o : 0, k === 3 ? o : 0]; }
/** Газдың шартты температурасы, 0…1 */
export function heat(th: number) { const [k, s] = stroke(th); return k === 0 ? 0.08 : k === 1 ? 0.08 + 0.34 * s * s : k === 2 ? 1 - 0.42 * s : 0.55 - 0.1 * s; }
/** Рет: 1-3-4-2. Бір сәтте әр цилиндр өз тактісінде */
export const PHASE = [2, 3, 1, 0].map((k) => k * Math.PI);
export const eff = (q1: number, q2: number) => (q1 - q2) / q1;
