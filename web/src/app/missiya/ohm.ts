/* «Ауылға жарық» миссиясының есебі. Кернеу В, кедергі Ом, ток А. Кедергі — көше тізбегінің жалпы кедергісі. */
export const amps = (U: number, R: number) => (R > 0 ? U / R : U > 0 ? Infinity : 0);
export type State = 'off' | 'dim' | 'ok' | 'hot' | 'burn';
/** Ток қалыптыдан қанша ауытқыса, шам солай жанады */
export function stateOf(I: number, norm: number): State {
  const k = I / norm; return k < 0.05 ? 'off' : k < 0.97 ? 'dim' : k <= 1.03 ? 'ok' : k <= 1.25 ? 'hot' : 'burn';
}
/** Шамның жарықтығы 0…1,6: әлсіз токта қыл әрең қызарады */
export const bright = (I: number, norm: number) => Math.min(1.6, Math.max(0, I / norm) ** 1.7);
export const SQ = { norm: 2, U: 24, stuck: 1200 };

export interface Street { find: 'R' | 'U'; U?: number; R?: number; norm: number; level: 'A' | 'B' | 'C' }
export const STREETS: Street[] = [
  { find: 'R', U: 36, norm: 2, level: 'A' },
  { find: 'U', R: 15, norm: 2, level: 'A' },
  { find: 'R', U: 24, norm: 0.4, level: 'B' },
  { find: 'U', R: 18, norm: 2, level: 'C' },
];
export const right = (s: Street) => (s.find === 'R' ? s.U! / s.norm : s.norm * s.R!);
/** Топтың жауабын тізбекке қою */
export const run = (s: Street, v: number) => { const I = s.find === 'R' ? amps(s.U!, v) : amps(v, s.R!); return { I, state: stateOf(I, s.norm) }; };
