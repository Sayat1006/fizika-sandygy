/* Қай сабақта қандай ойын бар (three.js мұнда жоқ) */
const G: Record<string, string> = { '10-zhmb-3:7': 'dop', '10-zhmb-3:8': 'dop', '10-zhmb-2:5': 'dop' };
export const gameOf = (v: string, n: number): string | null => G[`${v}:${n}`] || null;
