import { describe, expect, it } from 'vitest';
import { SCENES } from '../sahna/scenes';
import { LOAD, TOQTA, toqtaOf } from './toqta';

describe('«Тоқта! Не болады?»', () => {
  for (const [k, load] of Object.entries(LOAD)) it(`${k}: екі тілде толық, жауабы біреу`, async () => {
    const m = (await load()).default, all = [m.title, m.text, m.act, m.q, ...m.opts, m.res, m.why, ...(m.note ? [m.note] : []), ...Object.values(m.tags || {}).flatMap((x) => (x || []).map((y) => y.t))];
    for (const [kk, ru] of all) { expect(kk.trim()).toBeTruthy(); expect(ru.trim()).toBeTruthy(); expect(ru).not.toMatch(/[әіңғүұқөһ]/i); }
    expect(new Set(m.opts.map((o) => o[0])).size).toBe(3); expect(m.opts[m.right]).toBeTruthy(); expect(TOQTA[k].steps).toHaveLength(3);
  });
  it('тірі сахнасы бар әр сабақта бар, басқа сабақта жоқ', () => { for (const k of Object.keys(SCENES)) { const [v, n] = k.split(':'); expect(toqtaOf(v, +n), k).toBeTruthy(); } expect(toqtaOf('7', 1)).toBeNull(); });
});
