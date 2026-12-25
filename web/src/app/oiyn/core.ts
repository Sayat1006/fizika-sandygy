/* Үстел ойындарының ортақ бөлігі: сұрақтың пішімі, ұпай, орын. Сахнасы: desk.tsx, ойындары: games/ */
export type S2 = [string, string];
/** Раунд. miss — жауап бойынша не болғанының нысанадан ауытқуы (tol-ға дейін дәл, zone-нан асса 0 ұпай), say — сол туралы бір сөйлем */
export interface Q {
  key: string; title: S2; text: S2; ask: S2; unit: S2; /** бірлігі санға жабысып жазылады: 60° */ glue?: boolean; max: number; ans: number; ansText: S2; hint: S2; solve: S2[];
  /** үстелдегі дайын суреттер және олардың орны, м */ parts: [string, number][]; marks: { at: string; t: S2; soft?: boolean }[]; tol: number; zone: number; miss: (x: number) => number; say: (x: number) => S2;
}
export const VARIANTS = 12;
/** k — нешінші ойын: әр ойында сандары басқа; len — 3 не 5 раунд */
export const pickRounds = <R extends Q>(bank: R[][], short: number[], k: number, len: number): R[] => (len === 3 ? short : bank.map((_, i) => i)).map((i) => bank[i][k % bank[i].length]);
/** Түзеткенде жақсарған бөлігінің жартысы қосылады */
export const gain = (first: number, second: number) => Math.max(0, Math.round((second - first) / 2));
/** Оқушының жазуынан сан: «20 м/с», «1,5», «60°» */
export function readNum(s: string | null | undefined): number | null {
  const m = (s || '').replace(/\s+/g, ' ').trim().match(/^[^\d-]{0,12}(-?\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(',', '.')) : null;
}
/** Сынап көруге жарайтын сан ба */
export const valid = (r: Q, x: number | null): x is number => x !== null && Number.isFinite(x) && x >= 0 && x <= r.max;
/** Дәл болса — 100, аймақтан шықса — 0 */
export function points(r: Q, x: number | null) { if (!valid(r, x)) return 0; const m = r.miss(x); return m <= r.tol ? 100 : Math.max(0, Math.min(99, Math.round(95 * (1 - (m - r.tol) / (r.zone - r.tol))))); }
/** Санды жазу: ондық бөлшегі үтірмен */
export const f1 = (x: number) => (x < 10 ? x.toFixed(1) : String(Math.round(x))).replace('.', ',').replace(',0', '');
export const num = (x: number) => String(Math.round(x * 1000) / 1000).replace('.', ',');
/** Не болғаны, бір сөйлем */
export const said = (r: Q, x: number | null): S2 => (x === null ? ['Жауап болмады', 'Ответа не было'] : !valid(r, x) ? ['Мұндай шама мүмкін емес', 'Такое значение невозможно'] : r.say(x));
/** Көрсетілімдегі төрт топтың жауабы: біріншісі дәл, қалғандары аз не көп қателеседі */
export const demoShots = (r: Q): string[] => [1, 0.92, 1.1, 0.8].map((k) => { const x = Number((r.ans * k).toPrecision(k === 1 ? 4 : 2)); return num(valid(r, x) ? x : Number((r.ans * 0.95).toPrecision(2))); });
export type Mode = 'solo' | 'pair' | 'team';
/** Есептеуге берілетін уақыт, с */
export const TIME: Record<Mode, number> = { solo: 120, pair: 150, team: 180 };
export interface Player { id: string; name: string; score: number }
/** Орын: ұпайы тең болса, орны да тең */
export const placeOf = (all: Player[], id: string) => { const me = all.find((p) => p.id === id); return me ? 1 + all.filter((p) => p.score > me.score).length : 0; };
export const HUES = ['#ff5a4d', '#2f8dff', '#ffc021', '#35c76a', '#b56cff', '#ff8a1f', '#17c3c9', '#ff6fb0'];
export const same = (a: string): S2 => [a, a];
/** Қатесі салыстырмалы есептер: 3%-ға дейін дәл, 30%-дан асса 0. say: d = 0 — дәл, −1 — кем, 1 — артық */
export const rel = (q: { ans: number; unit: S2 }, say: (x: number, d: -1 | 0 | 1) => S2): Pick<Q, 'miss' | 'say' | 'tol' | 'zone' | 'parts' | 'ansText'> => { const miss = (x: number) => Math.abs(x - q.ans) / q.ans; return { parts: [], tol: 0.03, zone: 0.3, ansText: [`${num(q.ans)} ${q.unit[0]}`, `${num(q.ans)} ${q.unit[1]}`], miss, say: (x) => say(x, miss(x) <= 0.03 ? 0 : x > q.ans ? 1 : -1) }; };
