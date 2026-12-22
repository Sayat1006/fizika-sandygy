import { describe, expect, it } from 'vitest';
import { chain, kOf, lattice, wagons } from './physics';
const seed = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const mean = (R: number) => { let a = 0; for (let i = 1; i <= 60; i++) { const r = seed(i * 7919), n = lattice(R, 1.36, r); a += chain(n, r) / n.length; } return a / 60; };
describe('тізбекті реакция', () => {
  it('үлкен кесекте реакция өрістейді, кішісінде сөнеді', () => { expect(mean(4.4)).toBeGreaterThan(0.45); expect(mean(1.7)).toBeLessThan(0.4); });
  it('стержень ортада тұрғанда k = 1', () => { expect(kOf(0.5)).toBeCloseTo(1); expect(kOf(0)).toBeGreaterThan(1); expect(kOf(1)).toBeLessThan(1); });
  it('2500 т көмір — 36 вагон', () => expect(wagons()).toBe(36));
});
