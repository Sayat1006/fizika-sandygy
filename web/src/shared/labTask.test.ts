import { describe, expect, it } from 'vitest';
import { getExperiment } from '../lab/data/experiments';
import { CircuitSim } from '../lab/engines/simulation/circuit';
import { TASKS, parseNum, sum } from './labTask';

const T = TASKS['g8-4'];
/** Оқушының тәжірибесі: нағыз модельмен реостатты жылжытып, бес өлшеу */
const run = (n: number, rhs = [0, 0.2, 0.4, 0.6, 0.9]) => {
  const sim = new CircuitSim(), base = Object.fromEntries(getExperiment('g8-4')!.params.map((p) => [p.key, p.def]));
  return rhs.map((rh) => { const r = sim.readings({ ...base, ...T.vary(n), sw: 1, rh }); expect(r.canRecord).toBe(true); return r.values; });
};
const nums = [...Array.from({ length: 40 }, (_, i) => i + 1), 101, 117];

describe('зертхана сыныпқа: Ом заңы', () => {
  it('әр нұсқада дұрыс орындаған оқушы толық ұпай алады, құрал шкаласынан шықпайды', () => {
    for (const n of nums) {
      const rows = run(n), r = rows.reduce((s, x) => s + x.U / x.I, 0) / rows.length;
      expect(Math.max(...rows.map((x) => x.I))).toBeLessThan(2); expect(Math.max(...rows.map((x) => x.U))).toBeLessThan(6);
      expect([n, sum(T.grade(n, { hyp: 1, rows, a: { r: r.toFixed(1).replace('.', ','), i: (12 / r).toFixed(2), c: '2' } }))]).toEqual([n, 10]);
    }
  });
  it('24 нөмірдің кедергісі әртүрлі, көршінікі сай келмейді', () => {
    expect(new Set(nums.slice(0, 24).map((n) => T.vary(n).R1)).size).toBe(24);
    for (let n = 1; n < 40; n++) expect(T.grade(n, { a: { r: String(T.vary(n + 1).R1) } })[2].got).toBe(0);
  });
  it('қатені атайды', () => {
    const R = T.vary(3).R1, note = (s: object, k: number) => T.grade(3, s)[k].note?.[0] || '';
    expect(note({ a: { r: String(1 / R) } }, 2)).toContain('керісінше');
    expect(note({ a: { i: String(12 * R) } }, 3)).toContain('көбейткен');
    expect(note({ rows: run(3, [0.3, 0.3, 0.3, 0.3, 0.3]) }, 1)).toContain('жылжытпаған');
    expect(sum(T.grade(3, {}))).toBe(0);
  });
  it('сан оқу', () => { expect(parseNum('4,5')).toBe(4.5); expect(parseNum(' 4 ')).toBe(4); expect(parseNum('')).toBeNaN(); expect(parseNum('4a')).toBeNaN(); });
});
