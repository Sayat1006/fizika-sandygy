import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyDays } from './days';

const l = (v: string, n: number, date: string) => ({ v, n, date });
const all = [l('8', 1, '2026-12-17'), l('8', 2, '2026-12-17'), l('8', 3, '2026-12-24'), l('7', 1, '2026-12-17')];
describe('applyDays', () => {
  it('аптаның екі сабағы мұғалімнің екі күніне бөлінеді', () => expect(applyDays(all, { '8': [4, 1] }).map((x) => x.date)).toEqual(['2026-12-14', '2026-12-17', '2026-12-21', '2026-12-17']));
  it('бір күн белгіленсе — екеуі де сол күні', () => expect(applyDays(all, { '8': [6] }).slice(0, 2).map((x) => x.date)).toEqual(['2026-12-19', '2026-12-19']));
  it('күн белгіленбесе — ҚТЖ күні', () => expect(applyDays(all, {})).toBe(all));
  it('боттағы көшірмесі бірдей', () => {
    const body = (p: string) => readFileSync(p, 'utf8').split('\n').slice(2).join('\n');
    expect(body('../supabase/functions/telegram/days.ts')).toBe(body('src/app/lib/days.ts'));
  });
});
