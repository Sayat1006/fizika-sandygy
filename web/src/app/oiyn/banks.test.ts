import { describe, expect, it } from 'vitest';
import { points, said, type Q } from './core';
import { ARBA, FAR, JOL, TEJEU } from './road';
import { HULL, KEME } from './tank';
import { AINA, TOP } from './beam';
import { HALF, TARAZY, lean } from './lever';
import { KOTERGISH } from './press';
import { BURN, SHAM } from './lamp';
import { MAYATNIK, period } from './swing';
import { ALTYN } from './gold';
import { SERIPPE } from './spring';
import { KRAN } from './crane';
import { TOBESHIK } from './hill';

const G: Record<string, Q[][]> = { jol: JOL, tejeu: TEJEU, arba: ARBA, keme: KEME, aina: AINA, tarazy: TARAZY, kotergish: KOTERGISH, sham: SHAM, mayatnik: MAYATNIK, altyn: ALTYN, serippe: SERIPPE, kran: KRAN, tobeshik: TOBESHIK };
describe('Үстел ойындары', () => {
  for (const [id, bank] of Object.entries(G)) {
    it(`${id}: дұрыс жауап дәл, екі еседей қате 0 ұпай`, () => { expect(bank.length).toBe(5); for (const r of bank.flat()) { expect([r.key, r.ans, points(r, r.ans)]).toEqual([r.key, r.ans, 100]); expect(r.miss(r.ans)).toBeLessThan(0.01); expect([r.key, r.ans, points(r, r.ans * 2.2)]).toEqual([r.key, r.ans, 0]); expect([r.key, points(r, 0)]).toEqual([r.key, 0]); expect(points(r, Math.round(r.ans * 1000) / 1000)).toBe(100); expect(String(r.ans).length, `${r.key} ${r.ans}`).toBeLessThan(20); } });
    it(`${id}: жауабы қысқа сан, көрші нұсқаларда қайталанбайды`, () => { for (const b of bank) b.forEach((r, i) => { expect(Math.abs(r.ans * 100 - Math.round(r.ans * 100)), `${r.key} ${r.ans}`).toBeLessThan(1e-6); expect(r.ans).toBeGreaterThan(0); expect(b[(i + 1) % b.length].ans, `${r.key} ${i}`).not.toBe(r.ans); }); });
    it(`${id}: орысшасында қазақ әрпі жоқ, қай санға да сөз бар`, () => { for (const r of bank.flat()) { for (const t of [r.title, r.text, r.ask, r.unit, r.hint, r.ansText, ...r.solve, ...r.marks.map((m) => m.t)]) { expect(t[1]).not.toMatch(/[әғқңөұүһі]/i); expect(t.join()).not.toMatch(/NaN|undefined|Infinity|\d\.\d/); } for (const x of [null, -1, 0, 0.1, 0.5, 1, 2, 5, 10, 20, 45, 60, 89, 90, 100, 1e9]) { expect(said(r, x)[1]).toBeTruthy(); expect(said(r, x).join()).not.toMatch(/NaN|Infinity/); expect(points(r, x)).toBeGreaterThanOrEqual(0); } } });
  }
  it('жиі қателер ұпай әкелмейді', () => {
    const bad: [Q, number[]][] = [[JOL[1][0], [70 / 36]], [JOL[3][0], [9, 18]], [JOL[4][0], [9]], [TEJEU[0][0], [5, 0.25]], [TEJEU[3][0], [2.86]], [TEJEU[4][0], [0.86]], [ARBA[0][0], [10]], [ARBA[2][0], [6, 4]], [ARBA[3][0], [28]], [KEME[0][0], [3]], [KEME[1][0], [300]], [KEME[2][0], [2, 3.2]], [KEME[3][0], [5, 7]], [KEME[4][0], [2.4]], [AINA[1][0], [30]], [AINA[2][0], [60]], [AINA[3][0], [25]], [AINA[4][0], [45, 60]], [AINA[4][1], [8]], [TARAZY[0][0], [45, 5]], [TARAZY[1][0], [5.33]], [TARAZY[2][0], [13.3]], [TARAZY[3][0], [20]], [TARAZY[4][0], [20]], [KOTERGISH[0][0], [480000, 30]], [KOTERGISH[1][0], [2]], [KOTERGISH[3][0], [15000]], [KOTERGISH[4][0], [40]], [SHAM[0][0], [24]], [SHAM[1][0], [4.8]], [SHAM[3][0], [20, 12]], [SHAM[4][0], [12000, 0.012]], [MAYATNIK[0][0], [0.36, 60]], [MAYATNIK[1][0], [32400]], [MAYATNIK[3][0], [400]], [MAYATNIK[4][0], [0.7, 14]], [ALTYN[0][0], [48250, 0.05]], [ALTYN[2][0], [386000, 965]], [ALTYN[4][0], [29.8]], [SERIPPE[0][0], [1000, 40]], [SERIPPE[2][0], [3, 48]], [SERIPPE[4][0], [4.86, 14]], [KRAN[1][0], [30, 6000]], [KRAN[4][0], [6000, 360]], [TOBESHIK[0][0], [6]], [TOBESHIK[1][0], [12, 72, 6]], [TOBESHIK[2][0], [10, 100]], [TOBESHIK[3][0], [3, 2.1]], [TOBESHIK[4][0], [2, 1.8]]];
    for (const [r, xs] of bad) for (const x of xs) expect([r.key, x, points(r, x)]).toEqual([r.key, x, 0]);
  });
  it('бәрі үстелге сыяды', () => {
    for (const r of [JOL, TEJEU, ARBA].flat(2)) { if (r.line !== null) expect(r.line).toBeLessThanOrEqual(90); const q = r.run(r.ans); expect(q.T).toBeLessThan(25); if (q.tow) for (const t of [0, q.T]) { expect(q.tow(t)).toBeGreaterThanOrEqual(0); expect(q.tow(t)).toBeLessThanOrEqual(95); } expect(q.main(q.T)).toBeLessThan(FAR); }
    for (const r of KEME.flat()) if (r.depth) { expect(r.depth(r.ans)).toBeCloseTo(r.line!, 6); expect(r.line!).toBeLessThan(r.h!); if (r.kind === 'load') { expect(r.d0!).toBeLessThan(r.line! - 1); expect(HULL).toBeGreaterThan(r.line!); } }
    for (const r of AINA.flat()) if (r.aim !== null) { expect(r.aim).toBeLessThan(TOP); expect(r.board).toBeLessThanOrEqual(90); expect(r.board).toBeGreaterThanOrEqual(60); }
  });
  it('жаңа ойындар: дұрыс жауапта сахна да дұрыс, қате қай жаққа болса, сахна да сол жаққа ауады', () => {
    for (const r of TARAZY.flat()) { expect(lean(r, r.ans)).toBeCloseTo(0, 9); expect(Math.abs(lean(r, r.ans * 1.1))).toBeGreaterThan(0.03); expect(lean(r, r.ans * 1.1) * lean(r, r.ans * 0.9)).toBeLessThan(0); if (r.kind === 'arm') expect(r.ans).toBeLessThanOrEqual(HALF); for (const [, l] of r.loads) expect(Math.abs(l)).toBeLessThanOrEqual(HALF); }
    for (const r of KOTERGISH.flat()) { expect(r.rise(r.ans)).toBe(1); expect(r.rise(r.ans * 0.8) < 1).toBe(r.key !== 'mass'); expect(r.rise(r.ans * 1.2) > 1).toBe(r.key !== 'mass'); }
    for (const r of SHAM.flat()) { expect(r.cur(r.ans)).toBeCloseTo(1, 9); const up = r.unit[0] === 'В'; expect(r.cur(r.ans * 1.3) > BURN).toBe(up); expect(r.cur(r.ans * 0.7) > BURN).toBe(!up); }
    for (const r of MAYATNIK.flat()) { expect(period(r.len(r.ans), r.g), r.key).toBeCloseTo(r.T0, 6); expect(r.len(r.ans)).toBeLessThanOrEqual(1.01); }
  });
  it('серіппе, кран, төбешік: дұрыс жауап белгіге дәл келеді, қатесі дұрыс жаққа ауады', () => {
    for (const r of SERIPPE.flat()) { expect(r.ext(r.ans)).toBeCloseTo(1, 9); expect(r.ext(r.ans * 1.2) > 1).toBe(r.key !== 'stiff'); }
    for (const r of KRAN.flat()) { expect(r.rise(r.ans)).toBeCloseTo(1, 9); expect(r.rise(r.ans * 1.2) > 1).toBe(r.key !== 'mass'); }
    for (const r of TOBESHIK.flat()) { if (r.flag) expect(r.flag(r.ans)).toBeCloseTo(r.reach(r.ans), 9); else expect(r.reach(r.ans)).toBeCloseTo(1, 9); expect(r.from(r.ans)).toBeLessThan(1.6); }
  });
  it('қозғалыс физикаға сай', () => { const b = TEJEU[0][0].run(2.5); expect(b.T).toBeCloseTo(8, 6); expect(b.main(4)).toBeCloseTo(20 * 4 - (2.5 * 16) / 2, 6); const c = ARBA[0][0].run(25); expect(c.main(c.hit!)).toBeCloseTo(30, 6); expect(2 * 25).toBeCloseTo(5 * (c.main(c.T) - 30) / 5, 6); });
});
