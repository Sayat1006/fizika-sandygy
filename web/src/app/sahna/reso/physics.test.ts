import { describe, expect, it } from 'vitest';
import { gain, osc, period } from './physics';
describe('резонанс', () => {
  it('маятник периоды: 1 м — 2 с, 0,25 м — 1 с', () => { expect(period(1)).toBeCloseTo(2.007, 2); expect(period(0.25)).toBeCloseTo(1.004, 2); });
  it('амплитуда f = f₀ маңында ең үлкен, үйкеліс оны азайтады', () => { expect(gain(1, 0.05)).toBeCloseTo(10); expect(gain(1, 0.05)).toBeGreaterThan(gain(0.7, 0.05)); expect(gain(1, 0.05)).toBeGreaterThan(gain(1.4, 0.05)); expect(gain(1, 0.3)).toBeLessThan(gain(1, 0.05)); });
  it('модель формуламен сәйкес', () => { for (const r of [0.6, 1, 1.5]) { const w = 6, s = { x: 0, v: 0 }; let m = 0; for (let t = 0; t < 40; t += 0.01) { osc(s, w * w * Math.sin(r * w * t), w, 0.08, 0.01); if (t > 30) m = Math.max(m, Math.abs(s.x)); } expect(m / gain(r, 0.08)).toBeGreaterThan(0.94); expect(m / gain(r, 0.08)).toBeLessThan(1.06); } });
});
