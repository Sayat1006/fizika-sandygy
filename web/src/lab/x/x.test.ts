import { describe, expect, it } from 'vitest';
import { analyze } from '../features/experiment/analysis';
import { FIXED_DT } from '../engines/simulation/types';
import { DEFS7 } from './defs7';
import { DEFS10 } from './defs10';

/** Әр тәжірибені оқушы сияқты орындап шығады: параметрді таңдау → әрекет → жазу. */
const PLAN: Record<string, Record<string, number>[]> = {
  'g7-1': [{ edge: 0, x: 0.082 }, { edge: 1, x: 0.054 }, { edge: 2, x: 0.031 }],
  'g7-3': [{ s: 0, place: 1 }, { s: 0, place: 2 }], 'g7-8': [{ h: 0 }, { h: 1 }],
  'g8-9': [{ I: 1 }], 'g10-mix': [{ sw: 1 }], 'g10-emf': [{ sw: 0 }, { sw: 1 }],
  'g11-sound': [{ L: 0.156 }], 'g11-spectra': [{ l: 486 }], 'g11-tracks': [{ r: 0.052 }],
};
describe('жаңа зертханалық жұмыстар', () => {
  for (const def of [...DEFS7, ...DEFS10]) it(def.id, () => {
    const sim = def.make!(), p: Record<string, number> = Object.fromEntries(def.params.map((d) => [d.key, d.def]));
    sim.reset(p);
    for (const st of PLAN[def.id] ?? [{}]) {
      Object.assign(p, st);
      const run = (s: number) => { for (let i = 0; i < s / FIXED_DT; i++) { Object.assign(p, sim.step(FIXED_DT, p) ?? {}); if (def.actions && i > 600 && sim.readings(p).canRecord) break; } };
      run(def.id === 'g7-8' ? 6 : def.actions ? 0.1 : 4);
      if (def.actions) { sim.action!(def.actions[0].id, p); run(15); }
    }
    const r = sim.readings(p);
    expect(r.canRecord).toBe(true);
    const a = analyze(def, [{ id: '1', values: r.values, errors: r.errors, ref: r.ref }]);
    expect(a.valid.length).toBe(1);
    expect(a.deviation!).toBeLessThan(def.id === 'g11-decay' ? 15 : 7);
    expect(def.calcSteps(r.values, a.valid[0].all).join()).not.toMatch(/NaN|undefined|Infinity/);
    for (const c of def.columns) expect(Number.isFinite(a.valid[0].all[c.key]), c.key).toBe(true);
    expect(def.hypothesis.options[def.hypothesis.correct]).toBeTruthy();
  });
});
