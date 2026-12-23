import { describe, expect, it } from 'vitest';
import { H0, RE, shoot } from '../sahna/sat/physics';
import { STOP, route } from './routes';

const R = (p: [number, number]) => Math.hypot(...p);
describe('«Тоқта! Не болады?» — оқтың үш жолы', () => {
  it('үшеуі де оқ тоқтаған жерден басталады', () => {
    for (const k of ['A', 'B', 'C'] as const) { const [x, y] = route(k)[0]; expect(Math.atan2(x, y)).toBeCloseTo(STOP, 2); expect(R([x, y])).toBeCloseTo(RE + H0, 0); }
  });
  it('A Жерге түседі, B биіктігін сақтайды, C алыстайды', () => {
    expect(R(route('A').at(-1)!)).toBeLessThanOrEqual(RE + 1);
    for (const p of route('B')) expect(Math.abs(R(p) - RE - H0)).toBeLessThan(5);
    expect(R(route('C').at(-1)!)).toBeGreaterThan(RE * 1.5);
  });
  it('7,9 км/с шынымен айналып келеді', () => { expect(shoot(7.9).end).toBe('orbit'); });
});
