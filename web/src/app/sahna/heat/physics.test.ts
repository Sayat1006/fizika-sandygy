import { describe, expect, it } from 'vitest';
import { COLS, convect, plateStep, stepRod, tipWord, type Grip } from './physics';

const tip = (g: Grip, n = 6000) => { const t = new Float32Array(COLS); for (let i = 0; i < n; i++) stepRod(t, g, 1); expect(Math.max(...t)).toBeLessThanOrEqual(1); return t[COLS - 1]; };
describe('сахна физикасы', () => {
  it('мыс пен болат тұтқа қызады, ағаш салқын қалады', () => {
    expect(tip('copper')).toBeGreaterThan(tip('steel')); expect(tip('copper', 1200)).toBeGreaterThan(tip('steel', 1200) * 1.3);
    expect(tipWord(tip('steel'))).toBe('hot'); expect(tipWord(tip('wood', 40000))).toBe('cold');
  });
  it('су ортада көтеріліп, шетінен түседі; түбінде ортаға жиналады', () => {
    expect(convect(0.1, 0.5)[1]).toBeGreaterThan(0); expect(convect(0.9, 0.5)[1]).toBeLessThan(0);
    expect(convect(0.5, 0.1)[0]).toBeLessThan(0); expect(convect(0.5, 0.9)[0]).toBeGreaterThan(0);
  });
  it('қара бет ақ беттен ыстық', () => {
    let b = 0, w = 0; for (let i = 0; i < 900; i++) { b = plateStep(b, 0.92, 1 / 60); w = plateStep(w, 0.2, 1 / 60); }
    expect(b).toBeGreaterThan(w * 3); expect(b).toBeLessThan(1);
  });
});
