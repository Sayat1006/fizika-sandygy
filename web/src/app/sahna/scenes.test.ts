import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SCENES } from './scenes';
interface D { slides: { t: string; items?: [string, string][] }[] }
describe('тірі сахналар тізімі', () => {
  for (const [key, s] of Object.entries(SCENES)) it(`${key}: сабақ бар, «Сыныптан жауап алу» сұрақ слайдына сілтейді`, () => {
    const d = JSON.parse(readFileSync(new URL(`../../../../materials/decks/${key.replace(':', '-')}.json`, import.meta.url), 'utf8')) as D;
    expect(s.steps.length).toBeGreaterThan(7);
    for (const [step, i] of Object.entries(s.ask || {})) { expect(+step).toBeLessThan(s.steps.length); expect(d.slides[i].t).toBe('poll'); }
  });
});
