import { H0, RE, circ, shoot } from '../sahna/sat/physics';

/* Тоқтаған оқтың әрі қарайғы үш жолы. Нүктелер — км, Жердің центрінен */
export type Key = 'A' | 'B' | 'C';
/** Оқ зеңбіректен осыншаға бұрылғанда уақыт тоқтайды, рад */
export const STOP = 1.0;
const V: Record<Key, number> = { A: 6.9, B: circ(H0), C: 12.5 };
export function route(k: Key, th = STOP, r0 = RE + H0): [number, number][] {
  const c = Math.cos(th), s = Math.sin(th);
  const ahead = (x: number, y: number) => Math.atan2(x, y); // тоқтаған жерден қанша бұрыш өтті
  const out: [number, number][] = [];
  for (const [x, y] of shoot(V[k], r0).path) {
    if (k === 'B' && ahead(x, y) > 0.95) break;
    if (k === 'C' && Math.hypot(x, y) > RE * 1.62) break;
    out.push([x * c + y * s, y * c - x * s]);
  }
  return out;
}

