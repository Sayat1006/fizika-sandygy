import { describe, expect, it } from 'vitest';
import { HG, P0, WATER, airTons, column, mmHg, pressure, pull } from './physics';
describe('атмосфералық қысым', () => {
  it('теңіз деңгейінде 760 мм сынап', () => { expect(mmHg(pressure(0))).toBeCloseTo(760, 0); expect(column(P0, HG)).toBeCloseTo(0.76, 2); expect(column(P0, WATER)).toBeCloseTo(10.3, 1); });
  it('биікте азаяды: Хан Тәңірі, 7010 м', () => { expect(mmHg(pressure(7010))).toBeGreaterThan(300); expect(mmHg(pressure(7010))).toBeLessThan(315); });
  it('1 м² үстінде шамамен 10 т ауа', () => expect(airTons()).toBeCloseTo(10.3, 1));
  it('радиусы 25 см шарларды шамамен 20 кН ұстап тұр', () => { expect(pull(0.25, 0) / 1000).toBeCloseTo(19.9, 1); expect(pull(0.25, 1)).toBe(0); });
});
