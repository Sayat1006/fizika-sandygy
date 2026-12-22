import { describe, expect, it } from 'vitest';
import { A, PHASE, eff, heat, pin, stroke, valves } from './physics';
describe('іштен жану қозғалтқышы', () => {
  it('поршень жүрісі — екі иін', () => expect(pin(0) - pin(Math.PI)).toBeCloseTo(2 * A, 6));
  it('тактілер ретімен жүреді', () => expect([0.5, 1.5, 2.5, 3.5, 4.5].map((x) => stroke(x * Math.PI)[0])).toEqual([0, 1, 2, 3, 0]));
  it('сығу мен жұмыс жүрісінде екі клапан да жабық', () => { for (const x of [1.2, 1.8, 2.3, 2.9]) expect(valves(x * Math.PI)).toEqual([0, 0]); expect(valves(0.5 * Math.PI)[0]).toBeGreaterThan(0.9); expect(valves(3.5 * Math.PI)[1]).toBeGreaterThan(0.9); });
  it('газ жұмыс жүрісінің басында ең ыстық', () => { for (let x = 0; x < 4; x += 0.1) expect(heat(x * Math.PI)).toBeLessThanOrEqual(heat(2 * Math.PI)); });
  it('төрт цилиндр төрт тактіде, біреуі әрдайым жұмыс істейді', () => { for (const t of [0.3, 1.4, 2.6, 3.9]) expect(PHASE.map((p) => stroke(p + t * Math.PI)[0]).sort()).toEqual([0, 1, 2, 3]); });
  it('1-ші мен 4-ші поршень бірге қозғалады', () => expect(pin(PHASE[0] + 1)).toBeCloseTo(pin(PHASE[3] + 1), 6));
  it('1000 Дж алып, 600 Дж берсе, ПӘК 40%', () => { expect(eff(1000, 600)).toBeCloseTo(0.4); expect(eff(200, 150)).toBeCloseTo(0.25); });
});
