import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LAYOUTS, PLANS, passed, placeAt, placesOf, sectionsOf } from './route';
const F = '../public/lessons.json'; // CI-де public/ жүктелмейді: нақты ҚТЖ-мен салыстыру тек толық көшірмеде
describe('Физика елі', () => {
  const ls = [10, 6, 8, 8, 14, 7, 16].flatMap((n, k) => Array.from({ length: n }, () => `бөлім ${k + 1}`)).map((bolim, i) => ({ bolim, date: new Date(Date.UTC(2026, 8, 3 + 7 * Math.floor(i / 2))).toISOString().slice(0, 10) }));
  it('өткен сабақ күнмен есептеледі, бүгінгі сабақ әлі өткен жоқ', () => {
    expect(passed(ls, '2026-09-01')).toBe(0); expect(passed(ls, '2026-09-03')).toBe(0); expect(passed(ls, '2026-09-04')).toBe(2); expect(passed(ls, '2027-06-01')).toBe(ls.length);
  });
  it('әр картаға орын жетеді, мекен түрі қайталанбайды', () => {
    for (const p of Object.values(PLANS)) { const y = LAYOUTS[p.length]; expect(y.spots).toHaveLength(p.length); expect(y.edges).toHaveLength(p.length + 1); expect(new Set(p.map((x) => x[0])).size).toBe(p.length); }
  });
  it('ҚТЖ-да бөлім қосылса да, азайса да сабақ қалып қоймайды', () => {
    for (const x of [ls, [...ls, { bolim: 'жаңа', date: '2027-06-01' }], ls.slice(0, 20)]) { const p = placesOf('8', x); expect(p.reduce((s, q) => s + q.to - q.from + 1, 0)).toBe(x.length); expect(placeAt(p, x.length - 1)).toBe(p.length - 1); }
  });
  it.skipIf(!existsSync(F))('жоспар нақты ҚТЖ-ның бөлімдеріне дәл келеді', () => {
    const all = JSON.parse(readFileSync(F, 'utf8')) as { v: string; bolim: string }[], vs = [...new Set(all.map((l) => l.v))];
    expect(vs.sort()).toEqual(Object.keys(PLANS).sort());
    for (const v of vs) expect([v, PLANS[v].reduce((s, p) => s + p[1], 0)]).toEqual([v, sectionsOf(all.filter((l) => l.v === v)).length]);
  });
});
