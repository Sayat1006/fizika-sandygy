import { describe, expect, it } from 'vitest';
import { demoShots, points, readNum, valid } from './core';

describe('ойынның көрсетілімі', () => {
  const mods = import.meta.glob('./*.ts', { eager: true }) as Record<string, Record<string, unknown>>;
  it('бірінші топ дәл табады, қалғандары мүмкін сан жібереді', () => {
    let k = 0;
    for (const m of Object.values(mods)) for (const b of Object.values(m)) {
      if (!Array.isArray(b) || !Array.isArray(b[0]) || !b[0][0]?.ansText) continue; k++;
      for (const r of b.flat()) { const s = demoShots(r).map(readNum); expect(points(r, s[0]), r.key).toBe(100); for (const x of s) expect(valid(r, x), r.key).toBe(true); expect(Math.min(...s.map((x) => points(r, x))), r.key).toBeLessThan(100); }
    }
    expect(k).toBeGreaterThan(20);
  });
});
