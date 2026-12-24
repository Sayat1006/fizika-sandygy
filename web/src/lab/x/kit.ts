/* Жаңа тәжірибелерге ортақ қысқа құралдар: параметр, баған, өлшеу жазбасы. */
import type { ColumnDef, ExperimentDef, ParamDef } from '../data/types';
import { fmt } from '../engines/physics/uncertainty';
import type { Params, Readings, Simulation } from '../engines/simulation/types';

export const f = fmt;
export type V = Record<string, number>;
/** Бөлік құнына дейін дөңгелектеу */
export const rd = (x: number, d: number) => Number((Math.round(x / d) * d).toFixed(9));
export const S = (key: string, label: string, unit: string, min: number, max: number, step: number, def: number, scale = 1, digits = 0, more: Partial<ParamDef> = {}): ParamDef => ({ key, label, unit, min, max, step, def, scale, digits, ...more });
export const O = (key: string, label: string, names: string[], def = 0, more: Partial<ParamDef> = {}): ParamDef => ({ key, label, min: 0, max: names.length - 1, step: 1, def, options: names.map((n, value) => ({ value, label: n })), ...more });
export const M = (key: string, label: string, unit: string, digits: number, scale = 1): ColumnDef => ({ key, label, unit, digits, scale, kind: 'measured' });
export const C = (key: string, label: string, unit: string, digits: number, scale = 1): ColumnDef => ({ key, label, unit, digits, scale, kind: 'computed' });

type XDef = Omit<ExperimentDef, 'scene' | 'make'> & { make: () => Simulation };
export const X = (d: XDef): ExperimentDef => ({ ...d, scene: 'x' });

/** Күйсіз немесе қарапайым күйі бар модельдің негізі. `key` өзгерсе, күй тазарады. */
export abstract class Sim implements Simulation {
  phase: 'ready' | 'running' | 'done' = 'ready';
  t = 0;
  private last = '';
  /** өзгергенде тәжірибе қайта басталатын параметрлер */
  keys: string[] = [];
  init(_p: Params) {}
  tick(_dt: number, _p: Params): Partial<Params> | void {}
  abstract read(p: Params): Readings;
  private sync(p: Params) {
    const k = this.keys.map((x) => p[x]).join();
    if (k !== this.last) { this.last = k; this.phase = 'ready'; this.t = 0; this.init(p); }
  }
  reset(p: Params) { this.last = '-'; this.sync(p); }
  step(dt: number, p: Params) { this.sync(p); if (this.phase === 'running') this.t += dt; return this.tick(dt, p); }
  readings(p: Params) { this.sync(p); return this.read(p); }
  action(_id: string, p: Params) { this.sync(p); this.init(p); this.t = 0; this.phase = 'running'; }
}
export const R = (values: V, errors: V, ref: number, canRecord: boolean, hint: string, show: [string, string][]): Readings =>
  ({ values, errors, ref, canRecord, hint, display: show.map(([label, text]) => ({ label, text, instrument: '' })) });
export const g = 9.81;
/** Қайталанатын аз кездейсоқ ауытқу (−1…1): оқудағы шашырау */
export const jit = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return 2 * (x - Math.floor(x)) - 1; };
