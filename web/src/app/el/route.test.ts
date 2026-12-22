import { describe, expect, it } from 'vitest';
import { EDGES, SPOTS, passed, placeAt, placesOf } from './route';
// 8-сынып ҚТЖ-сының пішіні: жеті бөлімнің сабақ саны; күндер аптасына екіден (CI-де public/ жүктелмейді)
const ls = [10, 6, 8, 8, 14, 7, 16].flatMap((n, k) => Array.from({ length: n }, () => `бөлім ${k + 1}`)).map((bolim, i) => ({ bolim, date: new Date(Date.UTC(2026, 8, 3 + 7 * Math.floor(i / 2))).toISOString().slice(0, 10) }));
describe('Физика елі', () => {
  it('8-сыныптың әр бөліміне мекен бар, сабақ қалып қоймайды', () => {
    const p = placesOf(ls); expect(p).toHaveLength(SPOTS.length); expect(EDGES).toHaveLength(SPOTS.length + 1);
    expect(p.reduce((s, x) => s + x.to - x.from + 1, 0)).toBe(ls.length); expect(placeAt(p, ls.length - 1)).toBe(6);
  });
  it('өткен сабақ күнмен есептеледі, бүгінгі сабақ әлі өткен жоқ', () => {
    expect(passed(ls, '2026-09-01')).toBe(0); expect(passed(ls, '2026-09-03')).toBe(0); expect(passed(ls, '2026-09-04')).toBe(2); expect(passed(ls, '2027-06-01')).toBe(ls.length);
  });
});
