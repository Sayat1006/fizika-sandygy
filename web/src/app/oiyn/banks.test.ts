import { describe, expect, it } from 'vitest';
import { points, said, type Q } from './core';
import { ARBA, ARBA10, FAR, JOL, TEJEU, TEJEU10 } from './road';
import { HULL, KEME } from './tank';
import { AINA, TOP } from './beam';
import { HALF, TARAZY, lean } from './lever';
import { KOTERGISH } from './press';
import { BURN, SHAM, SHAM10 } from './lamp';
import { MAYATNIK, MAYATNIK11, period } from './swing';
import { ALTYN } from './gold';
import { SERIPPE } from './spring';
import { KRAN } from './crane';
import { TOBESHIK, TOBESHIK10 } from './hill';
import { SAMAURYN, SAMAURYN10 } from './heat';
import { MUZ, MUZ10 } from './ice';
import { ZARIAD, ZARIAD10 } from './charge';
import { SHANA, SHANA10 } from './sled';
import { YDYRAU, YDYRAU11 } from './decay';
import { SYNU } from './refr';

const G: Record<string, Q[][]> = { jol: JOL, tejeu: TEJEU, arba: ARBA, keme: KEME, aina: AINA, tarazy: TARAZY, kotergish: KOTERGISH, sham: SHAM, mayatnik: MAYATNIK, altyn: ALTYN, serippe: SERIPPE, kran: KRAN, tobeshik: TOBESHIK, samauryn: SAMAURYN, muz: MUZ, zariad: ZARIAD, shana: SHANA, ydyrau: YDYRAU, tejeu10: TEJEU10, shana10: SHANA10, arba10: ARBA10, tobeshik10: TOBESHIK10, samauryn10: SAMAURYN10, muz10: MUZ10, zariad10: ZARIAD10, sham10: SHAM10, mayatnik11: MAYATNIK11, synu: SYNU, ydyrau11: YDYRAU11 };
describe('Үстел ойындары', () => {
  for (const [id, bank] of Object.entries(G)) {
    it(`${id}: дұрыс жауап дәл, екі еседей қате 0 ұпай`, () => { expect(bank.length).toBe(5); for (const r of bank.flat()) { expect([r.key, r.ans, points(r, r.ans)]).toEqual([r.key, r.ans, 100]); expect(r.miss(r.ans)).toBeLessThan(0.01); expect([r.key, r.ans, points(r, r.ans * 2.2)]).toEqual([r.key, r.ans, 0]); expect([r.key, points(r, 0)]).toEqual([r.key, 0]); expect(points(r, Math.round(r.ans * 1000) / 1000)).toBe(100); expect(String(r.ans).length, `${r.key} ${r.ans}`).toBeLessThan(20); } });
    it(`${id}: жауабы қысқа сан, көрші нұсқаларда қайталанбайды`, () => { for (const b of bank) b.forEach((r, i) => { expect(Math.abs(r.ans * 100 - Math.round(r.ans * 100)), `${r.key} ${r.ans}`).toBeLessThan(1e-6); expect(r.ans).toBeGreaterThan(0); expect(b[(i + 1) % b.length].ans, `${r.key} ${i}`).not.toBe(r.ans); }); });
    it(`${id}: орысшасында қазақ әрпі жоқ, қай санға да сөз бар`, () => { for (const r of bank.flat()) { for (const t of [r.title, r.text, r.ask, r.unit, r.hint, r.ansText, ...r.solve, ...r.marks.map((m) => m.t)]) { expect(t[1]).not.toMatch(/[әғқңөұүһі]/i); expect(t.join()).not.toMatch(/NaN|undefined|Infinity|\d\.\d/); } for (const x of [null, -1, 0, 0.1, 0.5, 1, 2, 5, 10, 20, 45, 60, 89, 90, 100, 1e9]) { expect(said(r, x)[1]).toBeTruthy(); expect(said(r, x).join()).not.toMatch(/NaN|Infinity/); expect(points(r, x)).toBeGreaterThanOrEqual(0); } } });
  }
  it('жиі қателер ұпай әкелмейді', () => {
    const bad: [Q, number[]][] = [[JOL[1][0], [70 / 36]], [JOL[3][0], [9, 18]], [JOL[4][0], [9]], [TEJEU[0][0], [5, 0.25]], [TEJEU[3][0], [2.86]], [TEJEU[4][0], [0.86]], [ARBA[0][0], [10]], [ARBA[2][0], [6, 4]], [ARBA[3][0], [28]], [KEME[0][0], [3]], [KEME[1][0], [300]], [KEME[2][0], [2, 3.2]], [KEME[3][0], [5, 7]], [KEME[4][0], [2.4]], [AINA[1][0], [30]], [AINA[2][0], [60]], [AINA[3][0], [25]], [AINA[4][0], [45, 60]], [AINA[4][1], [8]], [TARAZY[0][0], [45, 5]], [TARAZY[1][0], [5.33]], [TARAZY[2][0], [13.3]], [TARAZY[3][0], [20]], [TARAZY[4][0], [20]], [KOTERGISH[0][0], [480000, 30]], [KOTERGISH[1][0], [2]], [KOTERGISH[3][0], [15000]], [KOTERGISH[4][0], [40]], [SHAM[0][0], [24]], [SHAM[1][0], [4.8]], [SHAM[3][0], [20, 12]], [SHAM[4][0], [12000, 0.012]], [MAYATNIK[0][0], [0.36, 60]], [MAYATNIK[1][0], [32400]], [MAYATNIK[3][0], [400]], [MAYATNIK[4][0], [0.7, 14]], [ALTYN[0][0], [48250, 0.05]], [ALTYN[2][0], [386000, 965]], [ALTYN[4][0], [29.8]], [SERIPPE[0][0], [1000, 40]], [SERIPPE[2][0], [3, 48]], [SERIPPE[4][0], [4.86, 14]], [KRAN[1][0], [30, 6000]], [KRAN[4][0], [6000, 360]], [TOBESHIK[0][0], [6]], [TOBESHIK[1][0], [12, 72, 6]], [TOBESHIK[2][0], [10, 100]], [TOBESHIK[3][0], [3, 2.1]], [TOBESHIK[4][0], [2, 1.8]], [SAMAURYN[0][0], [588, 42]], [SAMAURYN[2][0], [12.6, 168]], [SAMAURYN[3][0], [56, 28]], [SAMAURYN[4][0], [4, 7]], [MUZ[0][0], [165, 6600]], [MUZ[2][0], [42]], [MUZ[3][0], [0.2, 100]], [MUZ[4][0], [1.4, 8.4]], [ZARIAD[0][0], [90, 0.9]], [ZARIAD[1][0], [10, 1000]], [ZARIAD[2][0], [100, 1]], [ZARIAD[3][0], [2, 0.02]], [SHANA[0][0], [50, 400]], [SHANA[2][0], [100, 70]], [SHANA[3][0], [32]], [SHANA[4][0], [80, 40]], [YDYRAU[0][0], [8, 64]], [YDYRAU[1][0], [3, 24]], [YDYRAU[2][0], [5700, 22800]], [YDYRAU[3][0], [24, 1]], [YDYRAU[4][0], [27, 640]]];
    for (const [r, xs] of bad) for (const x of xs) expect([r.key, x, points(r, x)]).toEqual([r.key, x, 0]);
  });
  it('бәрі үстелге сыяды', () => {
    for (const r of [JOL, TEJEU, ARBA, TEJEU10, ARBA10, SHANA10].flat(2)) { if (r.line !== null) expect(r.line).toBeLessThanOrEqual(90); const q = r.run(r.ans); expect(q.T).toBeLessThan(25); if (q.tow) for (const t of [0, q.T]) { expect(q.tow(t)).toBeGreaterThanOrEqual(0); expect(q.tow(t)).toBeLessThanOrEqual(95); } expect(q.main(q.T)).toBeLessThan(FAR); }
    for (const r of KEME.flat()) if (r.depth) { expect(r.depth(r.ans)).toBeCloseTo(r.line!, 6); expect(r.line!).toBeLessThan(r.h!); if (r.kind === 'load') { expect(r.d0!).toBeLessThan(r.line! - 1); expect(HULL).toBeGreaterThan(r.line!); } }
    for (const r of AINA.flat()) if (r.aim !== null) { expect(r.aim).toBeLessThan(TOP); expect(r.board).toBeLessThanOrEqual(90); expect(r.board).toBeGreaterThanOrEqual(60); }
  });
  it('жаңа ойындар: дұрыс жауапта сахна да дұрыс, қате қай жаққа болса, сахна да сол жаққа ауады', () => {
    for (const r of TARAZY.flat()) { expect(lean(r, r.ans)).toBeCloseTo(0, 9); expect(Math.abs(lean(r, r.ans * 1.1))).toBeGreaterThan(0.03); expect(lean(r, r.ans * 1.1) * lean(r, r.ans * 0.9)).toBeLessThan(0); if (r.kind === 'arm') expect(r.ans).toBeLessThanOrEqual(HALF); for (const [, l] of r.loads) expect(Math.abs(l)).toBeLessThanOrEqual(HALF); }
    for (const r of KOTERGISH.flat()) { expect(r.rise(r.ans)).toBe(1); expect(r.rise(r.ans * 0.8) < 1).toBe(r.key !== 'mass'); expect(r.rise(r.ans * 1.2) > 1).toBe(r.key !== 'mass'); }
    for (const r of [...SHAM, ...SHAM10.filter((b) => b[0].key !== 'inner')].flat()) { expect(r.cur(r.ans)).toBeCloseTo(1, 9); const up = r.unit[0] === 'В'; expect(r.cur(r.ans * 1.3) > BURN).toBe(up); expect(r.cur(r.ans * 0.7) > BURN).toBe(!up); }
    for (const r of [...MAYATNIK, ...MAYATNIK11].flat()) { expect(period(r.len(r.ans), r.g), r.key).toBeCloseTo(r.T0, 6); expect(r.len(r.ans)).toBeLessThanOrEqual(1.01); }
  });
  it('серіппе, кран, төбешік: дұрыс жауап белгіге дәл келеді, қатесі дұрыс жаққа ауады', () => {
    for (const r of SERIPPE.flat()) { expect(r.ext(r.ans)).toBeCloseTo(1, 9); expect(r.ext(r.ans * 1.2) > 1).toBe(r.key !== 'stiff'); }
    for (const r of KRAN.flat()) { expect(r.rise(r.ans)).toBeCloseTo(1, 9); expect(r.rise(r.ans * 1.2) > 1).toBe(r.key !== 'mass'); }
    for (const r of [...TOBESHIK, ...TOBESHIK10].flat()) { if (r.flag) expect(r.flag(r.ans)).toBeCloseTo(r.reach(r.ans), 9); else expect(r.reach(r.ans)).toBeCloseTo(1, 9); expect(r.from(r.ans)).toBeLessThan(1.6); }
  });
  it('самаурын, мұз, зарядтар: дұрыс жауап белгіге дәл келеді', () => {
    for (const r of [...SAMAURYN, ...SAMAURYN10].flat()) { expect(r.temp(r.ans)).toBeCloseTo(r.goal, 6); expect(r.goal).toBeLessThan(96); expect(r.temp(r.ans * 1.2) > r.goal).toBe(r.key !== 'mass'); }
    for (const r of [...MUZ, ...MUZ10].flat()) { expect(r.melt(r.ans)).toBeCloseTo(1, 9); expect(r.melt(r.ans * 1.2) > 1).toBe(r.key !== 'mass'); }
    for (const r of [...ZARIAD, ...ZARIAD10].flat()) { expect(r.pos(r.ans)).toBeCloseTo(1, 9); if (r.ring) expect(r.ring(r.ans)).toBeCloseTo(1, 9); else expect(r.pos(r.ans * 1.2) > 1).toBe(r.key !== 'force' && r.key !== 'mass'); }
    const N = 9e9 * 1e-7 * 1e-7; expect(ZARIAD[0][0].ans).toBeCloseTo((N / 0.01) * 1000, 9); expect(ZARIAD[4][0].ans).toBeCloseTo(((0.001 * 10) / 50000) * 1e9, 6);
  });
  it('шана мен ыдырау: дұрыс жауап сызыққа, атом санына дәл келеді', () => {
    for (const r of [...SHANA, ...SHANA10].flat()) { const q = r.run(r.ans); expect(q.main(q.T)).toBeCloseTo(r.line!, 6); }
    expect(SHANA[0][0].ans).toBe(100); expect(SHANA[2][0].ans).toBe(130); expect(SHANA[4][0].ans).toBeCloseTo(120, 9);
    for (const r of [...YDYRAU, ...YDYRAU11].flat()) { const [a, b] = [r.a[1], r.b(r.ans)[1]]; expect(b).toBeCloseTo(a, 9); expect(a).toBeGreaterThanOrEqual(2); expect(Math.abs(a - Math.round(a))).toBeLessThan(1e-9); }
    expect(YDYRAU[2][0].ans).toBe(11400);
  });
  it('қозғалыс физикаға сай', () => { const b = TEJEU[0][0].run(2.5); expect(b.T).toBeCloseTo(8, 6); expect(b.main(4)).toBeCloseTo(20 * 4 - (2.5 * 16) / 2, 6); const c = ARBA[0][0].run(25); expect(c.main(c.hit!)).toBeCloseTo(30, 6); expect(2 * 25).toBeCloseTo(5 * (c.main(c.T) - 30) / 5, 6); });
  it('10–11: қолмен тексерілген жауаптар және жиі қателер', () => {
    const A: [Q[][], number[]][] = [[TEJEU10, [8, 1.5, 8, 1.25, 1]], [SHANA10, [100, 0.05, 10, 100, 100]], [ARBA10, [800, 5, 20, 24, 20]], [TOBESHIK10, [10, 50, 10, 4, 3]], [SAMAURYN10, [500, 80, 400, 0.42, 800]], [MUZ10, [220, 2, 1.8, 330, 780]], [ZARIAD10, [1.8, 100, 20, 100, 2]], [SHAM10, [6, 20, 12, 7, 22]], [MAYATNIK11, [100, 50, 50, 30, 50]], [SYNU, [15, 1.5, 18, 1.25, 0.84]], [YDYRAU11, [24, 8, 40, 30, 24]]];
    for (const [b, xs] of A) expect(b.map((r) => Math.round(r[0].ans * 1e6) / 1e6)).toEqual(xs);
    const bad: [Q, number[]][] = [[TEJEU10[1][0], [2.5]], [SHANA10[0][0], [80]], [SHANA10[3][0], [137.5, 110]], [ARBA10[1][0], [1.25]], [ARBA10[3][0], [16]], [TOBESHIK10[2][0], [7.75]], [TOBESHIK10[4][0], [4]], [SAMAURYN10[2][0], [300]], [SAMAURYN10[4][0], [600]], [MUZ10[0][0], [132]], [MUZ10[3][0], [390]], [ZARIAD10[2][0], [40]], [SHAM10[0][0], [5]], [SHAM10[3][0], [6, 5]], [MAYATNIK11[3][0], [25 * 0.8]], [SYNU[2][0], [32]], [SYNU[3][0], [0.8]], [YDYRAU11[1][0], [24, 72]]];
    for (const [r, xs] of bad) for (const x of xs) expect([r.key, x, points(r, x) < 60]).toEqual([r.key, x, true]);
  });
});
