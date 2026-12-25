import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gain, pickRounds, placeOf, points, readNum, said } from './core';
import { BANK, g } from './rounds';
import { LIST, NAMES, gameOf } from './games';

const F = '../public/lessons.json'; // CI-де public/ жүктелмейді: сабақтар тізімімен салыстыру тек толық көшірмеде
describe('Дәл тигіз', () => {
  const ALL = BANK.flat(), ROUNDS = pickRounds(BANK, [0, 1, 3], 0, 5);
  it('әр нұсқада дұрыс жауап дәл тиеді, жақын жауап та бірталай ұпай алады', () => {
    for (const r of ALL) { expect([r.text[0], r.fly(r.ans).how, points(r, r.ans)]).toEqual([r.text[0], 'ok', 100]); expect(r.fly(r.ans).miss).toBeLessThan(0.1); }
    expect(points(ROUNDS[0], 19)).toBeGreaterThan(60); expect(points(ROUNDS[0], 19)).toBeLessThan(96);
  });
  it('екі рет қатар ойнағанда жауабы бірдей болмайды, бәрі үстелге сыяды', () => {
    for (const b of BANK) b.forEach((r, i) => { const q = b[(i + 1) % b.length]; expect(q.ans).not.toBe(r.ans); });
    for (const r of ALL) { expect(r.target[0]).toBeLessThan(97); if (r.boat) { expect(r.boat.from).toBeLessThan(93); expect(r.ans).toBeGreaterThan(0); } const f = r.fly(r.ans); expect((f.v * f.sin) ** 2 / 20).toBeLessThan(30); }
  });
  it('әр заттың суреті бар', () => { for (const r of ALL) for (const [p] of r.parts) expect(existsSync(`src/app/oiyn/img/${p}.webp`), p).toBe(true); });
  it('қабырғаның қашықтығы дұрыс жазылады', () => { expect(BANK[1].map((r) => r.mark[0])).toEqual(['34,6 м', '31,25 м', '54,1 м', '20 м']); });
  it('қабырға: кіші бұрыш әрқашан соғылады, екі бұрыш та нысанаға есептелген', () => { for (const r of BANK[1]) { const f = r.fly(90 - r.ans); expect(f.how).toBe('wall'); expect(f.end[1]).toBeLessThan(8); } });
  it('жиі қателер ұпай әкелмейді', () => {
    const bad: [number, number[]][] = [[0, [400, 4, 28.3]], [1, [30, 90, 0, 120]], [2, [3, 0, 10]], [3, [20, 400]], [4, [5, 6, 20]]];
    for (const [i, xs] of bad) for (const x of xs) expect([i, x, points(ROUNDS[i], x)]).toEqual([i, x, 0]);
  });
  it('түзетіп ату: жақсарғанының жартысы, нашарласа ештеңе алынбайды', () => { expect([gain(50, 100), gain(0, 100), gain(80, 20)]).toEqual([25, 50, 0]); });
  it('ұшу қисығы физикаға сай', () => { const f = ROUNDS[0].fly(20); expect(f.t1).toBeCloseTo((2 * 20 * Math.SQRT1_2) / g, 6); expect(f.end[0]).toBeCloseTo(40, 6); });
  it('жауапты оқу және орын', () => {
    expect([readNum('20 м/с'), readNum('1,5'), readNum('α = 60°'), readNum('v=20'), readNum(''), readNum('білмеймін')]).toEqual([20, 1.5, 60, 20, null, null]);
    const p = [{ id: 'a', name: '', score: 5 }, { id: 'b', name: '', score: 9 }, { id: 'c', name: '', score: 5 }]; expect(['a', 'b', 'c'].map((x) => placeOf(p, x))).toEqual([2, 1, 2]);
  });
  it('орысша мәтінде қазақша әріп жоқ, қате хабар әр санда бар', () => {
    for (const r of ALL) { for (const t of [r.title, r.mark, r.text, r.ask, r.unit, r.hint, r.ansText, ...r.solve]) expect(t[1]).not.toMatch(/[әғқңөұүһі]/i); for (const x of [null, -1, 0, 0.5, 1, 2, 3, 10, 30, 60, 90, 1e9]) expect(said(r, x)[1]).toBeTruthy(); }
  });
it.skipIf(!existsSync(F))('әр ойын өз тақырыбында тұр', () => {
    const W: Record<string, RegExp> = { dop: /бұрыш жасай лақтырылған|снарядтың/, jol: /бірқалыпты|жылдамдықты есептеу/, keme: /Архимед|жүзу/, aina: /шағылу/, tejeu: /теңайнымалы/, arba: /[Ии]мпульс/, tarazy: /[Ии]інді/, kotergish: /[Гг]идравлика/, sham: /Ом заңы|кедергі/, mayatnik: /маятник/, altyn: /[Тт]ығызды/, serippe: /[Сс]ерпімді/, kran: /Қуат/, tobeshik: /[Ээ]нергия|Есептер шығару/, samauryn: /[Жж]ылу|Отын|су/, muz: /балқу/, zariad: /заряд|өрісі/, shana: /Ньютонның екінші/, ydyrau: /ыдырау/, tejeu10: /кинематикасы/, shana10: /Ньютон/, arba10: /импульс пен энергия/, tobeshik10: /импульс пен энергия/, samauryn10: /[Жж]ылу мөлшері|Термодинамика заңдарын/, muz10: /Фазалық/, zariad10: /заряды|өрісі/, sham10: /Толық тізбек/, mayatnik11: /[Гг]армоникалық|маятник/, synu: /сыну|Толық ішкі/, ydyrau11: /ыдырау/ }, seen = new Set<string>();
    for (const l of JSON.parse(readFileSync(F, 'utf8')) as { v: string; n: number; topic: string }[]) { const g = gameOf(String(l.v), l.n); if (g) { seen.add(g); expect(l.topic).toMatch(W[g]); expect(NAMES[g]).toBeTruthy(); } } expect(seen.size).toBe(Object.keys(NAMES).length);
  });
});
it('тізімде барлық ойын бар, қайталанбайды', () => { expect(LIST.map((x) => x.id).sort()).toEqual(Object.keys(NAMES).sort()); for (const x of LIST) expect(x.t[1]).not.toMatch(/[әғқңөұүһі]/i); });
