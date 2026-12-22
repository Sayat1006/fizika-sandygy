import { describe, expect, it } from 'vitest';
import { SQ, STREETS, amps, bright, right, run, stateOf } from './ohm';
describe('«Ауылға жарық» миссиясы', () => {
  it('алаң: кедергі тым үлкен болса, шам жанбайды; 12 Ом-да қалыпты', () => { expect(amps(SQ.U, SQ.stuck)).toBeCloseTo(0.02); expect(stateOf(amps(SQ.U, SQ.stuck), SQ.norm)).toBe('off'); expect(stateOf(amps(24, 12), SQ.norm)).toBe('ok'); });
  it('топ жауаптары', () => { expect(STREETS.map(right)).toEqual([18, 30, 60, 36]); STREETS.forEach((s) => expect(run(s, right(s)).state).toBe('ok')); });
  it('4-көшенің кешегі дерегі сол кедергіні береді', () => expect(9 / 0.5).toBe(STREETS[3].R));
  it('жиі қателер: көбейту, миллиамперді ауыстырмау, кері бөлу', () => {
    expect(run(STREETS[0], 72).state).toBe('dim'); expect(run(STREETS[2], 0.06).state).toBe('burn'); expect(run(STREETS[1], 7.5).state).toBe('dim'); expect(run(STREETS[3], 72).state).toBe('burn'); expect(run(STREETS[0], 0).state).toBe('burn'); expect(run(STREETS[1], 0).state).toBe('off');
  });
  it('ток артса, шам жарығырақ', () => { expect(bright(1, 2)).toBeLessThan(bright(2, 2)); expect(bright(2, 2)).toBe(1); });
});
