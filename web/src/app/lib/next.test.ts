import { describe, expect, it } from 'vitest';
import { nextDay } from './next';
import type { Lesson } from './data';

const l = (v: string, n: number, date: string) => ({ v, n, date, grade: +v, disp: String(n), topic: '', bolim: '' }) as unknown as Lesson;
const all = [l('8', 2, '2026-12-24'), l('8', 1, '2026-12-22'), l('7', 5, '2026-12-24'), l('9', 1, '2026-12-22')];
describe('nextDay', () => {
  it('бүгін сабақ болса — тек бүгінгі', () => expect(nextDay(all, ['7', '8'], '2026-12-22').map((x) => x.v + x.n)).toEqual(['81']));
  it('бүгін болмаса — келесі күн, сынып ретімен', () => expect(nextDay(all, ['7', '8'], '2026-12-23').map((x) => x.v + x.n)).toEqual(['75', '82']));
  it('алда сабақ қалмаса — бос', () => expect(nextDay(all, ['7'], '2027-06-01')).toEqual([]));
});
