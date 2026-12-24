import { describe, expect, it } from 'vitest';
import { points, said, type Q } from './core';
import { ARBA, FAR, JOL, TEJEU } from './road';
import { HULL, KEME } from './tank';
import { AINA, TOP } from './beam';

const G: Record<string, Q[][]> = { jol: JOL, tejeu: TEJEU, arba: ARBA, keme: KEME, aina: AINA };
describe('Үстел ойындары', () => {
  for (const [id, bank] of Object.entries(G)) {
    it(`${id}: дұрыс жауап дәл, екі еседей қате 0 ұпай`, () => { expect(bank.length).toBe(5); for (const r of bank.flat()) { expect([r.key, r.ans, points(r, r.ans)]).toEqual([r.key, r.ans, 100]); expect(r.miss(r.ans)).toBeLessThan(0.01); expect([r.key, r.ans, points(r, r.ans * 2.2)]).toEqual([r.key, r.ans, 0]); expect([r.key, points(r, 0)]).toEqual([r.key, 0]); expect(points(r, Math.round(r.ans * 1000) / 1000)).toBe(100); expect(String(r.ans).length, `${r.key} ${r.ans}`).toBeLessThan(20); } });
    it(`${id}: жауабы қысқа сан, көрші нұсқаларда қайталанбайды`, () => { for (const b of bank) b.forEach((r, i) => { expect(Math.abs(r.ans * 100 - Math.round(r.ans * 100)), `${r.key} ${r.ans}`).toBeLessThan(1e-6); expect(r.ans).toBeGreaterThan(0); expect(b[(i + 1) % b.length].ans, `${r.key} ${i}`).not.toBe(r.ans); }); });
    it(`${id}: орысшасында қазақ әрпі жоқ, қай санға да сөз бар`, () => { for (const r of bank.flat()) { for (const t of [r.title, r.text, r.ask, r.unit, r.hint, r.ansText, ...r.solve, ...r.marks.map((m) => m.t)]) { expect(t[1]).not.toMatch(/[әғқңөұүһі]/i); expect(t.join()).not.toMatch(/NaN|undefined|Infinity|\d\.\d/); } for (const x of [null, -1, 0, 0.1, 0.5, 1, 2, 5, 10, 20, 45, 60, 89, 90, 100, 1e9]) { expect(said(r, x)[1]).toBeTruthy(); expect(said(r, x).join()).not.toMatch(/NaN|Infinity/); expect(points(r, x)).toBeGreaterThanOrEqual(0); } } });
  }
  it('жиі қателер ұпай әкелмейді', () => {
    const bad: [Q, number[]][] = [[JOL[1][0], [70 / 36]], [JOL[3][0], [9, 18]], [JOL[4][0], [9]], [TEJEU[0][0], [5, 0.25]], [TEJEU[3][0], [2.86]], [TEJEU[4][0], [0.86]], [ARBA[0][0], [10]], [ARBA[2][0], [6, 4]], [ARBA[3][0], [28]], [KEME[0][0], [3]], [KEME[1][0], [300]], [KEME[2][0], [2, 3.2]], [KEME[3][0], [5, 7]], [KEME[4][0], [2.4]], [AINA[1][0], [30]], [AINA[2][0], [60]], [AINA[3][0], [25]], [AINA[4][0], [45, 60]], [AINA[4][1], [8]]];
    for (const [r, xs] of bad) for (const x of xs) expect([r.key, x, points(r, x)]).toEqual([r.key, x, 0]);
  });
  it('бәрі үстелге сыяды', () => {
    for (const r of [JOL, TEJEU, ARBA].flat(2)) { if (r.line !== null) expect(r.line).toBeLessThanOrEqual(90); const q = r.run(r.ans); expect(q.T).toBeLessThan(25); if (q.tow) for (const t of [0, q.T]) { expect(q.tow(t)).toBeGreaterThanOrEqual(0); expect(q.tow(t)).toBeLessThanOrEqual(95); } expect(q.main(q.T)).toBeLessThan(FAR); }
    for (const r of KEME.flat()) if (r.depth) { expect(r.depth(r.ans)).toBeCloseTo(r.line!, 6); expect(r.line!).toBeLessThan(r.h!); if (r.kind === 'load') { expect(r.d0!).toBeLessThan(r.line! - 1); expect(HULL).toBeGreaterThan(r.line!); } }
    for (const r of AINA.flat()) if (r.aim !== null) { expect(r.aim).toBeLessThan(TOP); expect(r.board).toBeLessThanOrEqual(90); expect(r.board).toBeGreaterThanOrEqual(60); }
  });
  it('қозғалыс физикаға сай', () => { const b = TEJEU[0][0].run(2.5); expect(b.T).toBeCloseTo(8, 6); expect(b.main(4)).toBeCloseTo(20 * 4 - (2.5 * 16) / 2, 6); const c = ARBA[0][0].run(25); expect(c.main(c.hit!)).toBeCloseTo(30, 6); expect(2 * 25).toBeCloseTo(5 * (c.main(c.T) - 30) / 5, 6); });
});
