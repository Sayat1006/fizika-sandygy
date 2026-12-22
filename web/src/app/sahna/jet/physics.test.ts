import { describe, expect, it } from 'vitest';
import { ASTRO, modelV, recoil, tsiolkovsky } from './physics';
describe('реактивті қозғалыс', () => {
  it('есеп: ≈ 10,5 м/с', () => expect(modelV()).toBeCloseTo(10.53, 2));
  it('импульс сақталады', () => expect(ASTRO * recoil(12, 5, ASTRO)).toBeCloseTo(60));
  it('сатылап ұшу тиімді', () => { const one = tsiolkovsky(3, 100, 14), two = tsiolkovsky(3, 100, 28) + tsiolkovsky(3, 20, 6); expect(two).toBeGreaterThan(one); });
});
