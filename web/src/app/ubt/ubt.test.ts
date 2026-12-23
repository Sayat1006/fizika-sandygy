import { describe, expect, it } from 'vitest';
import { SCENES } from '../sahna/scenes';
import { SECTIONS, TOPICS, UBT_SCENES, addProg, answered, byTopic, level, mathParts, pick, type Q } from './ubt';
const q = (kind: Q['kind']): Q => ({ id: 'x', topic: 1, kind, level: 'A', text: '', options: ['a', 'b', 'c', 'd'], items: kind === 'match' ? ['1', '2'] : undefined });

describe('ҰБТ', () => {
  it('25 тақырып бөлімдерге бір реттен бөлінген', () => { expect(TOPICS.length).toBe(25); expect(SECTIONS.flatMap((s) => s.n)).toEqual(TOPICS.map((_, i) => i + 1)); });
  it('тақырыпқа берілген сахналар бар', () => { for (const k of UBT_SCENES) expect(SCENES[k], k).toBeTruthy(); });
  it('жауап таңдау', () => {
    expect(pick(q('single'), [1], 2)).toEqual([2]);
    expect(pick(q('multi'), [2], 0)).toEqual([0, 2]); expect(pick(q('multi'), [0, 2], 0)).toEqual([2]);
    const m = pick(q('match'), [], 3, 1); expect(m).toEqual([null, 3]); expect(answered(q('match'), m)).toBe(false); expect(answered(q('match'), pick(q('match'), m, 0, 0))).toBe(true);
    expect(answered(q('single'), undefined)).toBe(false);
  });
  it('тақырып бойынша жинау: әлсізі бірінші', () => { expect(byTopic([1, 2, 1], [1, 0, 1], [1, 2, 2]).map((x) => [x.t, x.p, x.m])).toEqual([[2, 0, 2], [1, 2, 3]]); });
  it('деңгей соңғы 20 сұрақтан', () => { let p = {}; for (let i = 0; i < 30; i++) p = addProg(p, 1, i < 10 ? 0 : 1, 1); expect(level((p as Record<number, [number, number][]>)[1])).toBe(100); expect(level(undefined)).toBe(null); });
  it('формула жазуы', () => {
    expect(mathParts('n = √6/2')).toEqual(['n = ', { r: ['6'] }, '/2']);
    expect(mathParts('√(2h/g) м')).toEqual([{ r: ['2h/g'] }, ' м']);
    expect(mathParts('10^(−3) В')).toEqual(['10', { s: ['−3'] }, ' В']);
    expect(mathParts('жай мәтін')).toEqual(['жай мәтін']);
  });
});
