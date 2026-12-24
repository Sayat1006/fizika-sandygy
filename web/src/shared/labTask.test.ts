import { describe, expect, it } from 'vitest';
import { LAB3D } from '../app/lib/config';
import { EXPERIMENTS, getExperiment } from '../lab/data/experiments';
import { BuoyancySim } from '../lab/engines/simulation/buoyancy';
import { CircuitSim } from '../lab/engines/simulation/circuit';
import { LensSim } from '../lab/engines/simulation/lens';
import { LeverSim } from '../lab/engines/simulation/lever';
import { PendulumSim } from '../lab/engines/simulation/pendulum';
import { PullSim } from '../lab/engines/simulation/pull';
import { RefractionSim } from '../lab/engines/simulation/refraction';
import { SpringSim } from '../lab/engines/simulation/spring';
import { TrackSim } from '../lab/engines/simulation/track';
import { FIXED_DT, type Simulation } from '../lab/engines/simulation/types';
import { TASKS, parseNum, sum } from './labTask';

type V = Record<string, number>;
const G = 9.81, avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length, max = (r: V[], k: string) => r.reduce((a, b) => (b[k] > a[k] ? b : a));
const SIMS: Record<string, () => Simulation> = { spring: () => new SpringSim(), surface: () => new PullSim(), archimedes: () => new BuoyancySim(), track: () => new TrackSim(), pendulum: () => new PendulumSim(), lever: () => new LeverSim(), circuit: () => new CircuitSim(), lens: () => new LensSim(), refraction: () => new RefractionSim() };
const rh = [0, 0.2, 0.4, 0.6, 0.9].map((x) => ({ sw: 1, rh: x }));
const at = (k: string, a: number[], more: V = {}) => a.map((x) => ({ ...more, [k]: x }));
/** Ұқыпты оқушы: [өлшеулер (әрқайсысы — параметр қадамдары), кестеден негізгі шаманы есептеу] */
const DO: Record<string, [((p: V, sim: Simulation) => (V | V[])[]), (r: V[], n: number) => number]> = {
  'g7-1': [() => [0, 1, 2].map((body) => [0, 1, 2].map((edge) => ({ body, edge }))), (r) => r[0].a * r[0].b * r[0].c * 1e6],
  'g7-2': [() => at('n', [10, 20, 30, 40]), (r) => max(r, 'n').L / max(r, 'n').n * 1000],
  'g7-3': [() => [0, 1, 2].map((s) => [{ s, place: 1 }, { s, place: 2 }]), (r) => avg(r.map((x) => x.m / x.V))],
  'g7-4': [() => at('n', [1, 2, 3, 4]), (r) => avg(r.map((x) => x.F / x.x))],
  'g7-5': [() => at('n', [0, 1, 2, 3]), (r) => avg(r.map((x) => x.F / x.P))],
  'g7-6': [() => [{ body: 0, holder: 0.3 }, { body: 0, holder: 0.01 }, { body: 1, holder: 0.3 }, { body: 1, holder: 0.01 }, { body: 1, holder: 0.05 }, { body: 2, holder: 0.3 }, { body: 2, holder: 0.01 }], (r) => { const x = max(r, 'V'); return (x.P - x.P1) / (G * x.V); }],
  'g7-7': [() => at('m', [0, 0.004, 0.008, 0.012, 0.02]), (r) => max(r, 'm').m / max(r, 'm').V],
  'g7-8': [() => [0, 1, 2].map((s) => [{ s, h: 0 }, { s, h: 1 }]), (r) => r[0].y * 100],
  'g7-9': [() => [[1, 0.1, 1, 0.1], [2, 0.1, 1, 0.2], [1, 0.2, 2, 0.1], [2, 0.15, 3, 0.1]].map(([nL, lL, nR, lR]) => ({ nL, lL, nR, lR })), (_, n) => parseNum(TASKS['g7-9'].key(n)[0].match(/= ([\d,]+)/)![1])],
  'g7-10': [() => at('angle', [20, 30, 35, 40]), (r) => { const x = r.find((q) => q.angle === 30)!; return (100 * x.P * x.h) / (x.F * x.l); }],
  'g8-1': [() => at('m2', [0.1, 0.15, 0.2]), (r) => 4.2 * r[0].m2 * (r[0].t2 - r[0].t)],
  'g8-2': [() => at('m', [0.02, 0.025, 0.03, 0.035, 0.04, 0.045, 0.05, 0.055, 0.06]), (r, n) => { const g = 20 + 5 * ((n * 4) % 9), x = r.find((q) => Math.round(q.m * 1000) === g)!; return 4.2 * x.m1 * (x.t1 - x.t); }],
  'g8-3': [() => at('pos', [1, 2, 3], { sw: 1 }), (r) => 60 * avg(r.map((x) => x.I))],
  'g8-4': [() => rh, (r) => avg(r.map((x) => x.U / x.I))],
  'g8-5': [() => rh, (r) => { const x = max(r, 'I'); return (x.U1 + x.U2) / x.I; }],
  'g8-6': [() => rh, (r) => max(r, 'I').U / max(r, 'I').I],
  'g8-7': [() => rh, (r) => r[0].U * r[0].I],
  'g8-8': [() => at('r', [0.1, 0.07, 0.12, 0.15, 0.2], { a: 0 }), (r) => r[0].B * 1000],
  'g8-9': [() => at('I', [1, 0.5, 1.5, 2], { n: 1 }), (r) => r[0].B * 1000],
  'g8-10': [() => at('alpha', [30, 40, 50, 60, 70]), (r) => avg(r.map((x) => Math.sin(x.alpha * Math.PI / 180) / Math.sin(x.beta * Math.PI / 180)))],
  'g8-11': [(p) => [0.24, 0.3, 0.36, 0.42].map((d) => ({ d, f: Math.round((d * p.F) / (d - p.F) / 0.002) * 0.002 })), (r) => 100 * avg(r.map((x) => (x.d * x.f) / (x.d + x.f)))],
  'g9-1': [() => at('start', [0.4, 0.6, 0.8, 1]), (r) => avg(r.map((x) => (2 * x.s) / x.t ** 2))],
  'mech-n2': [() => at('M', [0.4, 0.6, 0.8, 1]), (r) => (2 * r[0].s) / r[0].t ** 2],
  'g9-2': [() => at('H', [0.2, 0.3, 0.4, 0.5]), (r) => avg(r.map((x) => x.l / Math.sqrt((2 * x.H) / G)))],
  'g9-3': [() => at('L', [0.4, 0.5, 0.6, 0.75]), (r) => avg(r.map((x) => (4 * Math.PI ** 2 * x.L * x.N ** 2) / x.t ** 2))],
  'g9-4': [() => at('nu', [3, 5, 7, 10]), (r) => avg(r.map((x) => (x.L / 3) * x.nu))],
  'g10-force': [() => at('a', [30, 60, 90, 120]), (r) => Math.sqrt(r[0].F1 ** 2 + r[0].F2 ** 2 + 2 * r[0].F1 * r[0].F2 * Math.cos((75 * Math.PI) / 180))],
  'g10-stokes': [() => at('r', [0, 1, 2, 3]), (r) => avg(r.map((x) => (2 * x.r ** 2 * G * 6540 * x.t) / (9 * 0.2)))],
  'g10-mix': [() => at('U0', [3, 4.5, 6], { sw: 1 }), (r) => avg(r.map((x) => x.U / x.I))],
  'g10-emf': [() => [0, 0.2, 0.5, 1].map((x) => [{ sw: 0, rh: x }, { sw: 1, rh: x }]), (r) => (r[0].E - r[0].U) / r[0].I],
  'g10-vac': [() => [...at('U', [6, 4, 2], { el: 0 }), ...at('U', [6, 4, 2], { el: 1 })], (r) => r[0].U / r[0].I],
  'g10-ion': [() => at('t', [600, 900, 1200]), (r) => (r[0].I * 600) / 1.6e-19 / 1e21],
  'g11-sound': [(p) => [[1, 1], [1, 2], [0, 1]].map(([k, m]) => ({ k, L: Math.round((((2 * m - 1) * p.c) / [440, 512, 1000][k] / 4 - 0.0108) / 0.002) * 0.002 })), (r) => avg(r.map((x) => (4 * x.nu * (x.L + 0.011)) / (2 * x.n - 1)))],
  'g11-trafo': [() => at('N', [20, 30, 40, 50], { U1: 40 }), (r) => avg(r.map((x) => (x.N * x.U1) / x.U))],
  'g11-grating': [() => at('L', [0.3, 0.4, 0.5], { d: 1 }), (r) => 1e9 * avg(r.map((x) => (x.d * x.x) / Math.hypot(x.x, x.L)))],
  'g11-polar': [() => at('a', [0, 20, 40, 60, 80]), (r) => r[0].E * Math.cos((37 * Math.PI) / 180) ** 2],
  'g11-spectra': [(p) => [[434, 486, 656], [447, 502, 588, 668], [436, 546, 578]][p.src].map((l) => ({ l })), (r, n) => { const m = Math.floor(n / 3), g = n % 3; return 1240 / r[g === 1 ? (m + 2) % 4 : m % 3].l; }],
  'g11-tracks': [(p) => [0, 1, 2, 3].map((k) => ({ k, r: Math.round(1000 / (p.B * [9.58, 4.79, 4.82, 3.2][(k + p.sh) % 4])) / 1000 })), (r, n) => 1 / (TASKS['g11-tracks'].vary(n).B * r[0].r)],
  'g11-decay': [() => [{}], (r) => avg(r.map((x) => x.t / Math.log2(x.N0 / x.N)))],
};
const nums = [...Array.from({ length: 36 }, (_, i) => i + 1), 101, 117];
const cache: Record<string, V[]> = {};
/** Нағыз модельмен өлшеу жасайды */
function run(id: string, n: number): V[] {
  const k = id + '#' + n; if (cache[k]) return cache[k];
  const def = getExperiment(id)!, sim = def.make ? def.make() : SIMS[def.scene](), T = TASKS[id], v = T.vary(n);
  const p: V = { ...Object.fromEntries(def.params.map((d) => [d.key, d.def])), ...v }; sim.reset(p); Object.assign(p, v);
  const step = (s: number, till = false) => { for (let i = 0; i < s / FIXED_DT; i++) { Object.assign(p, sim.step(FIXED_DT, p) ?? {}); if (till && i % 20 === 0 && sim.readings(p).canRecord) return; } };
  const act = def.actions?.[0].id, out: V[] = [];
  const take = () => { const r = sim.readings(p); expect([id, n, p, r.canRecord, r.hint]).toEqual([id, n, p, true, r.hint]); out.push({ ...r.values }); };
  for (const s of DO[id][0](v, sim)) {
    const parts = Array.isArray(s) ? s : [s];
    if (id === 'g7-5' || id === 'g7-10') sim.reset(p);
    for (const q of parts) {
      Object.assign(p, q);
      if (id === 'g7-1') for (let x = 0; x <= 0.15; x += 0.001) { p.x = Number(x.toFixed(3)); sim.step(FIXED_DT, p); }
      if (id === 'g7-8') { step(8); sim.action!(act!, p); }
      if (id === 'g9-3') (sim as PendulumSim).th = 0.12;
      if (id === 'g7-3' || id === 'g7-6') step(3);
      if (id === 'g10-emf') step(0.05);
    }
    if (act && id !== 'g7-8') { step(0.05); if (id === 'g7-5' || id === 'g7-10') { sim.action!(act, p); step(1.5); step(4, true); step(1); } else { sim.action!(act, p); step(40, true); } }
    else step(id === 'g7-4' ? 5 : id === 'g7-9' || id === 'g7-7' ? 6 : 0.1);
    if (id === 'g7-6' && p.holder > 0.29) continue;
    if (id === 'g11-decay') { for (let i = 0; i < 5; i++) { step(v.T / 20 / 3); take(); } } else take();
  }
  return (cache[k] = out);
}
const okPick = (id: string, n: number) => TASKS[id].asks(n)[2].options!.findIndex((_, i) => TASKS[id].grade(n, { a: { c: String(i) } })[4].got === 1);
const value = (id: string, n: number, i: number, l = 0) => parseNum(TASKS[id].key(n)[l].split('; ')[i].match(/= ([\d,]+)/)![1]);

describe('зертхана сыныпқа', () => {
  it('барлық тәжірибенің тапсырмасы бар, сайттағы сабақтардікі де', () => {
    expect(Object.keys(TASKS).sort()).toEqual(EXPERIMENTS.map((e) => e.id).sort());
    expect(Object.values(LAB3D).flatMap((x) => (typeof x === 'object' ? Object.values(x) : [x])).filter((x) => !TASKS[x as string])).toEqual([]);
  });
  for (const id of Object.keys(TASKS)) describe(id, () => {
    const T = TASKS[id];
    it('ұқыпты оқушы өз өлшеуімен 10 ұпай алады', () => {
      for (const n of nums) {
        const rows = run(id, n), m = DO[id][1](rows, n), r = Number.isNaN(m) ? value(id, n, 0) : Number(m.toPrecision(3));
        const s = T.grade(n, { hyp: 1, rows, a: { r: String(r), i: String(value(id, n, 1)), c: String(okPick(id, n)) } });
        expect([n, T.key(n)[0], r, ...s.filter((x) => x.got < x.max).map((x) => x.label[0] + x.note?.[0] + JSON.stringify(rows).slice(0, 300))]).toEqual([n, T.key(n)[0], r]);
      }
    }, 60000);
    it('көршісінің жауабы сай келмейді', () => {
      const bad: number[] = [];
      for (let n = 1; n < 36; n++) if (T.grade(n, { a: { r: String(value(id, n + 1, 0)) } })[2].got === 3) bad.push(n);
      expect(bad.length).toBeLessThan(3);
    });
    it('қатесін атайды, бос жұмыс 0 ұпай, мәтіндері екі тілде', () => {
      expect(sum(T.grade(3, {}))).toBe(0);
      expect(sum(T.grade(3, { rows: [null, 5, {}] as never }))).toBeLessThan(2);
      for (const x of T.grade(3, { a: { r: '1e', i: '-7', c: '9' } })) if (x.note) { expect(x.note[0]).toBeTruthy(); expect(x.note[1]).not.toMatch(/[әғқңөұүһі]/i); }
      const ru = [T.title, ...T.guide, ...[1, 2, 3, 4, 5, 6].flatMap((n) => T.asks(n).flatMap((q) => [q.q, ...(q.options || [])]))];
      for (const t of ru) { expect(t[1]).not.toMatch(/[әғқңөұүһі]/i); expect(t.join()).not.toMatch(/undefined|NaN/); }
    });
  });
  it('Ом заңының қателерін атайды', () => {
    const T = TASKS['g8-4'], R = T.vary(3).R1, note = (s: object, k: number) => T.grade(3, s)[k].note?.[0] || '';
    expect(note({ a: { r: String(1 / R) } }, 2)).toContain('керісінше');
    expect(note({ a: { i: String(12 * R) } }, 3)).toContain('көбейткен');
    expect(note({ rows: Array(5).fill(run('g8-4', 3)[0]) }, 1)).toContain('жылжытпаған');
  });
  it('сан оқу', () => { expect(parseNum('4,5')).toBe(4.5); expect(parseNum(' 4 ')).toBe(4); expect(parseNum('')).toBeNaN(); expect(parseNum('4a')).toBeNaN(); });
});
