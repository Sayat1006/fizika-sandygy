import { describe, expect, it } from 'vitest';
import { LEVELS, Pace, ratio } from './quality';
const run = (p: Pace, fps: number, s: number) => { let n = 0; for (let t = 0; t < s; t += 1 / fps) if (p.feed(1 / fps)) n++; return n; };
describe('сахна сапасы', () => {
  it('60 және 30 кадрда ештеңе өзгермейді', () => { const p = new Pace(); expect(run(p, 60, 20)).toBe(0); expect(run(p, 30, 20)).toBe(0); expect(p.lv).toBe(0); });
  it('өте баяу тақтада (секундына 2 кадр) да жеңілдейді', () => { const p = new Pace(); run(p, 2, 12); expect(p.lv).toBe(LEVELS.length - 1); });
  it('ең жеңіл деңгейде де баяу болса, белгі береді', () => { const p = new Pace(4); run(p, 5, 6); expect(p.poor).toBe(true); });
  it('бір рет кідіріс деңгейді түсірмейді', () => { const p = new Pace(); run(p, 60, 3); p.feed(0.4); expect(run(p, 60, 5)).toBe(0); });
  it('4K экранда пиксель саны шектеледі', () => { const k = ratio(1, 3840, 2160, 0); expect(3840 * 2160 * k * k).toBeLessThan(3.8e6); expect(ratio(1, 1280, 720, 0)).toBe(1); });
});
