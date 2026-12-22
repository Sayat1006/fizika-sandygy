import { describe, expect, it } from 'vitest';
import { emf, flux, frameEmf, wind } from './physics';
describe('индукция сахнасы', () => {
  it('магнит тыныш тұрса ток жоқ; кіргенде және шыққанда таңбасы қарсы', () => { expect(emf(1, 1, 0.1)).toBeCloseTo(0); expect(emf(3, 1, 0.1) * emf(1, 3, 0.1)).toBeLessThan(0); });
  it('жылдам қозғалыс үлкен ЭҚК береді', () => expect(Math.abs(emf(3, 1, 0.1))).toBeCloseTo(5 * Math.abs(emf(3, 1, 0.5))));
  it('ағын магнит ортада тұрғанда ең үлкен', () => expect(flux(0)).toBeGreaterThan(flux(0.5)));
  it('рамка екі есе жылдам айналса, ЭҚК екі есе үлкен', () => expect(frameEmf(2, 1.57)).toBeCloseTo(2 * frameEmf(1, 1.57)));
  it('жел', () => { expect(wind(2)).toBe(0); expect(wind(6)).toBeCloseTo(0.125); expect(wind(20)).toBe(1); });
});
