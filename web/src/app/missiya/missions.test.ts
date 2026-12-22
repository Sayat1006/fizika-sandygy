import { describe, expect, it, vi } from 'vitest';
vi.mock('./sound', () => ({ play: () => {} }));
import { LOAD, MISSIONS } from './missions';
import { img } from './m-lens';
import { period } from './m-clock';
import { orbit, v1 } from './m-sat';
import { energy } from './m-pulse';
import { flux, wien } from './m-forge';
import { full } from './m-beacon';
import { radius } from './m-beam';
import { left } from './m-dose';
import { crit, outAngle, spot } from './m-lake';
import { n2, outOf, q2 } from './types';

/* Оқушылардың жиі қатесі: бірлікті ауыстырмау, керісінше бөлу, көбейту. Ешқайсысы «дұрыс» болып шықпауы керек. */
const WRONG: Record<string, number[][]> = {
  '7:12': [[54000, 0.067, 10], [2.25, 0.44], [1.2, 72, 1200], [14.3, 25, 10]], '7:47': [[500, 1000], [0.33, 3000000], [515000, 500, 2.06], [4000, 3200, 7200]], '7:60': [[900, 1200, 300], [0.25, 1.5], [20, 2000, 20000], [125, 800, 150]],
  '8:7': [[420000, 840, 100], [15, 5, 7.5], [126000, 168, 252], [840, 92, 932000]], '8:37': [[72, 0.055], [7.5, 13], [0.06, 9.6], [72, 18]], '8:62': [[16.7, 80, 20], [9.2, 100, 10], [0.29, 40, 150], [18.75, 20, 60, 3]],
  '9:5': [[2, 0.1, 10], [50, 10, 200], [6.48, 1, 0.09], [1.2, 4, 0.5]], '9:30': [[0.05, 1650, 52], [3547, 0.11], [10.38, 7338], [8, 11.3, 4]], '9:43': [[0.62, 2, 4], [0.5, 1], [0.99, 20, 9], [0.99, 0.32]],
  '10-zhmb-3:68': [[6, 24, 7], [10.5, 5.3], [8, 1, 7.75, 5], [9, 5, 18, 2]], '10-zhmb-3:86': [[2.5, 0.025, 0.004], [0.15, 1.5, 1.67], [0.25, 0.005, 1], [0.15, 0.003, 0.6]],
  '11-zhmb-3:53': [[1.77, 1.5, 2.67], [3.84, 4.53, 2.55], [4, 1.7, 3.01], [1.33, 1.13, 2.5]], '11-zhmb-3:72': [[400, 50, 1200], [64, 3, 16], [150, 250, 6.25], [1200, 1125, 4800]],
  '10-zhmb-3:62': [[4, 1.41, 2000], [75, 300, 0.15], [1.06, 2.25, 1500], [1.5, 2.12, 4.5]], '11-zhmb-3:62': [[5800, 1177, 1723], [0.4, 0.0025, 3.3], [1250, 1523, 0.8], [16000, 4000, 1450]],
};
for (const [k, of] of [['10-zhmb-2:40', '10-zhmb-3:62'], ['10-kgb-2:38', '10-zhmb-3:62'], ['10-zhmb-2:44', '10-zhmb-3:68'], ['10-kgb-2:41', '10-zhmb-3:68'], ['10-zhmb-2:55', '10-zhmb-3:86'], ['10-kgb-2:56', '10-zhmb-3:86'], ['11-kgb-1:15', '11-zhmb-3:53'], ['11-kgb-2:41', '11-zhmb-3:72'], ['11-kgb-1:22', '11-zhmb-3:72']]) WRONG[k] = WRONG[of];
describe('миссиялар', () => {
  for (const [key, load] of Object.entries(LOAD)) it(key, async () => {
    const M = (await load()).default, out = M.out || outOf, I = MISSIONS[key];
    expect(M.tasks).toHaveLength(4); expect(M.labs).toHaveLength(2); expect(M.tasks.map((t) => t.level).join('')).toBe('AABC');
    expect(I.steps[1]).toEqual(M.labs[0].tab); expect(I.steps[2]).toEqual(M.labs[1].tab); expect(I.steps[5]).toEqual(M.act.tab); expect(I.steps[6]).toEqual(M.end.tab);
    M.tasks.forEach((t, i) => { expect(out(t.k(t.ans)), `${i + 1}-топ`).toBe('ok'); for (const w of WRONG[key][i]) expect(out(t.k(w)), `${i + 1}-топ, ${w}`).not.toBe('ok'); expect(out(t.k(0)), `${i + 1}-топ, 0`).not.toBe('ok'); });
    // барлық мәтін екі тілде де бар, түсініксіз мән жоқ
    const walk = (x: unknown, p: string) => { if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${p}.${i}`)); else if (typeof x === 'string') expect(/NaN|undefined|Infinity/.test(x) || !x.trim(), `${p}: ${x}`).toBe(false); else if (x && typeof x === 'object') Object.entries(x).forEach(([k, y]) => walk(y, `${p}.${k}`)); };
    walk(M, key); M.tasks.forEach((t, i) => { for (const v of [t.ans, 0, 0.01, 999999]) walk(t.m(v), `m${i}`); for (const o of ['lo', 'ok', 'hi', 'boom'] as const) walk(M.say(o, i), `say${i}`); walk(M.hint(i), 'hint'); }); M.labs.forEach((l) => l.xs.forEach((x) => walk(l.f(x), 'lab')));
  });
  it('есептеулер', () => {
    expect(img(20, 25)).toBeCloseTo(100); expect(img(20, 30)).toBeCloseTo(60); expect(img(12, 15)).toBeCloseTo(60); expect(img(20, 20)).toBe(Infinity);
    expect(period(1.43)).toBeCloseTo(2.4, 1); expect(period(1)).toBeCloseTo(2, 1); expect([6400, 3600, 1600].map((r) => v1(10, r))).toEqual([8, 6, 4]);
  });
  it('серік: баяуы құлайды, дәлі шеңбер, артығы эллипс, одан да артығы ұшып кетеді', () => { expect([0.75, 0.875, 0.96].map((k) => orbit(k))).toEqual(['fall', 'fall', 'fall']); expect(orbit(1)).toBe('circle'); expect(orbit(9 / 8)).toBe('ellipse'); expect(orbit(1.45, 400)).toBe('escape'); });
  it('10–11-сынып есептеулері', () => {
    expect(full(12, 5, 1)).toBe(2); expect(full(18, 4, 2)).toBe(3); expect(full(18, 10, 2)).toBe(1.5); expect(radius(10, 0.5)).toBeCloseTo(0.2); expect(radius(10, 0.5, 2)).toBeCloseTo(0.4); expect(radius(12, 0.3)).toBeCloseTo(0.4);
    // протонның нағыз m/q мәні есепте алынған 10⁻⁸-ден 5 %-дан аспай ауытқиды
    expect(1.6726e-27 / 1.6022e-19 / 1e-8).toBeCloseTo(1.044, 2); expect(crit(4 / 3)).toBeCloseTo(48.6, 1); expect(outAngle(45)).toBeCloseTo(70.5, 1); expect(outAngle(50)).toBeNull(); expect(spot(3)).toBeCloseTo(3.4, 1); expect(spot(2, 5 / 3)).toBeCloseTo(1.5); expect(left(800, 24, 8)).toBe(100); expect(left(400, 330, 110)).toBe(50);
    expect(energy(100, 2)).toBe(200); expect(energy(50, 3)).toBe(225); expect(wien(2)).toBe(1450); expect(flux(1000)).toBeCloseTo(56.7); expect(flux(2000) / flux(1000)).toBeCloseTo(16);
  });
  it('сандар оқылады', () => { expect(n2(12800)).toBe('12\u00a0800'); expect(n2(0.055)).toBe('0,055'); expect(q2(20, 'м')[0]).toBe('20\u00a0м'); expect(n2(7.5)).toBe('7,5'); });
});
