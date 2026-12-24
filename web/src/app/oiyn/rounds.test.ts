import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROUNDS, g, placeOf, points, readNum, said } from './rounds';
import { gameOf } from './games';

const F = '../public/lessons.json'; // CI-де public/ жүктелмейді: сабақтар тізімімен салыстыру тек толық көшірмеде
describe('Дәл тигіз', () => {
  it('дұрыс жауап дәл тиеді, жақын жауап та бірталай ұпай алады', () => {
    for (const r of ROUNDS) { expect([r.key, r.fly(r.ans).how, points(r, r.ans)]).toEqual([r.key, 'ok', 100]); expect(r.fly(r.ans).miss).toBeLessThan(0.1); }
    expect(points(ROUNDS[0], 19)).toBeGreaterThan(60); expect(points(ROUNDS[0], 19)).toBeLessThan(96);
  });
  it('жиі қателер ұпай әкелмейді', () => {
    const bad: [number, number[]][] = [[0, [400, 4, 28.3]], [1, [30, 90, 0, 120]], [2, [3, 0, 10]], [3, [20, 400]], [4, [5, 0.0 + 6, 20]]];
    for (const [i, xs] of bad) for (const x of xs) expect([i, x, points(ROUNDS[i], x)]).toEqual([i, x, 0]);
    expect(ROUNDS[1].fly(30).how).toBe('wall'); expect(ROUNDS[1].fly(30).end[1]).toBeCloseTo(5, 0);
  });
  it('ұшу қисығы физикаға сай', () => { const f = ROUNDS[0].fly(20); expect(f.t1).toBeCloseTo((2 * 20 * Math.SQRT1_2) / g, 6); expect(f.end[0]).toBeCloseTo(40, 6); });
  it('жауапты оқу және орын', () => {
    expect([readNum('20 м/с'), readNum('1,5'), readNum('α = 60°'), readNum('v=20'), readNum(''), readNum('білмеймін')]).toEqual([20, 1.5, 60, 20, null, null]);
    const p = [{ id: 'a', name: '', score: 5 }, { id: 'b', name: '', score: 9 }, { id: 'c', name: '', score: 5 }]; expect(['a', 'b', 'c'].map((x) => placeOf(p, x))).toEqual([2, 1, 2]);
  });
  it('орысша мәтінде қазақша әріп жоқ, қате хабар әр санда бар', () => {
    for (const r of ROUNDS) { for (const t of [r.title, r.text, r.ask, r.unit, r.hint, r.ansText, ...r.solve]) expect(t[1]).not.toMatch(/[әғқңөұүһі]/i); for (const x of [null, -1, 0, 0.5, 1, 2, 3, 10, 30, 60, 90, 1e9]) expect(said(r, x)[1]).toBeTruthy(); }
  });
  it.skipIf(!existsSync(F))('ойын көкжиекке бұрыш жасай лақтыру сабақтарында тұр', () => { for (const l of JSON.parse(readFileSync(F, 'utf8')) as { v: string; n: number; topic: string }[]) if (gameOf(l.v, l.n)) expect(l.topic).toContain('бұрыш жасай лақтырылған'); });
});
