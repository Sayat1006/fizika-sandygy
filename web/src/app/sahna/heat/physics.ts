/* Сахнаның физикасы (графикасыз): тұтқа бойымен жылудың таралуы, судың айналымы, қара/ақ беттің қызуы.
   Шамалар шартты (0 — салқын, 1 — отқа тиген жер), бірақ заңдылықтары дұрыс: материалдардың реті, ағынның бағыты. */
export type Grip = 'wood' | 'steel' | 'copper';
export const COLS = 24, METAL_COLS = 10;
/** Бағандар арасындағы жылуөткізгіштік (шартты): мыс > болат >> ағаш */
const K: Record<Grip, number> = { copper: 0.48, steel: 0.16, wood: 0.004 };
const LOSS = 0.0006;

/** Бір қадам: сол шеті шәйнекке тиіп тұр, оң шеті — тұтқаның ортасы (симметрия, ары қарай ағын жоқ) */
export function stepRod(t: Float32Array, grip: Grip, hot: number) {
  const k = (i: number) => (i < METAL_COLS ? K.steel * 2 : K[grip]); // i мен i+1 арасы
  let left = k(0) * 2 * (hot - t[0]);
  for (let i = 0; i < COLS; i++) {
    const right = i < COLS - 1 ? k(i + 1) * (t[i] - t[i + 1]) : 0;
    t[i] += left - right - LOSS * t[i];
    left = right;
  }
}
export const tipWord = (x: number) => (x > 0.25 ? 'hot' : x > 0.1 ? 'warm' : 'cold');

/** Ыдыстағы ағын: r — осьтен қашықтық 0…1, y — биіктік 0…1. Ортада жоғары, шетінде төмен. [vr, vy] */
export const convect = (r: number, y: number): [number, number] => [-Math.sin(Math.PI * r) * Math.cos(Math.PI * y), Math.cos(Math.PI * r) * Math.sin(Math.PI * y)];

/** Күн астындағы бет: жұтқаны − айналаға бергені */
export const plateStep = (t: number, absorb: number, dt: number) => t + dt * (0.32 * absorb - 0.3 * t);
