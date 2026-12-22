import { describe, expect, it } from 'vitest';
import { LAMP_R, LAMP_U, MAINS, amps, glow } from './physics';
describe('Ом заңы сахнасы', () => {
  it('графиктегі нүктелер мен презентациядағы есеп', () => { expect(amps(8, 4)).toBe(2); expect(amps(8, 8)).toBe(1); expect(amps(4, 20)).toBeCloseTo(0.2); });
  it('220 В-та шамның тогы 18 еседей артық', () => { expect(amps(LAMP_U, LAMP_R)).toBe(2); expect(amps(MAINS, LAMP_R) / 2).toBeCloseTo(18.3, 1); });
  it('кедергі азайса, ток та, қызу да артады', () => { expect(glow(8, 4)).toBeGreaterThan(glow(8, 8)); expect(glow(0, 4)).toBe(0); });
});
