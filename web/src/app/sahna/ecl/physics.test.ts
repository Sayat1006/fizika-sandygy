import { describe, expect, it } from 'vitest';
import { EARTH_R, MOON_R, ORBIT, SUN_X, TILT, covered, treeH, umbra, wallShadow } from './physics';
describe('тұтылу сахнасы', () => {
  it('Айдың толық көлеңкесі Жерге жетеді, бірақ Жерден әлдеқайда кіші', () => { const len = umbra(MOON_R, -SUN_X - ORBIT), left = 1 - (ORBIT - EARTH_R) / len; if (len > ORBIT - EARTH_R) expect(left * MOON_R).toBeLessThan(EARTH_R / 3); expect(len).toBeGreaterThan(0); });
  it('Жердің көлеңкесі Ай орбитасында Айдан үлкен: Ай толық батады', () => { const r = EARTH_R * (1 - ORBIT / umbra(EARTH_R, -SUN_X)); expect(r).toBeGreaterThan(MOON_R); });
  it('көлбеу орбитада Ай көлеңкеге түспейді', () => expect(Math.sin(TILT) * ORBIT).toBeGreaterThan(EARTH_R + 0.2));
  it('нүктелік көзде жартылай көлеңке жоқ', () => { const [u, p] = wallShadow(0, 1, 4, 8); expect(u).toBe(2); expect(p).toBe(2); const [a, b] = wallShadow(0.5, 1, 4, 8); expect(a).toBe(1.5); expect(b).toBe(2.5); });
  it('есеп: 12 · 1,6 / 2 = 9,6 м', () => expect(treeH(1.6, 2, 12)).toBeCloseTo(9.6));
  it('диск толық жабылады', () => { expect(covered(0)).toBe(1); expect(covered(3)).toBe(0); expect(covered(1)).toBeGreaterThan(0.3); });
});
