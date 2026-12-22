import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EDGES, SPOTS, passed, placeAt, placesOf } from './route';
const ls = (JSON.parse(readFileSync('../public/lessons.json', 'utf8')) as { v: string; date: string; bolim: string }[]).filter((l) => l.v === '8');
describe('Физика елі', () => {
  it('8-сыныптың әр бөліміне мекен бар, сабақ қалып қоймайды', () => {
    const p = placesOf(ls); expect(p).toHaveLength(SPOTS.length); expect(EDGES).toHaveLength(SPOTS.length + 1);
    expect(p.reduce((s, x) => s + x.to - x.from + 1, 0)).toBe(ls.length); expect(placeAt(p, ls.length - 1)).toBe(6);
  });
  it('өткен сабақ күнмен есептеледі, бүгінгі сабақ әлі өткен жоқ', () => {
    expect(passed(ls, '2026-09-01')).toBe(0); expect(passed(ls, '2026-12-22')).toBe(30); expect(passed(ls, '2026-12-24')).toBe(30); expect(passed(ls, '2027-06-01')).toBe(ls.length);
  });
});
