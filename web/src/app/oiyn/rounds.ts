/* «Дәл тигіз»: көкжиекке бұрыш жасай лақтырылған дене. Таза физика мен ұпай, мұнда three.js те, React та жоқ.
   Ойыншының саны оқтың нақты ұшуына айналады, ұпай — нысанадан қанша метр ауытқығанынан. */
export type S2 = [string, string];
export const g = 10;
/** Ұшу: қисық бойымен t1 секунд; boom — ауада жарылады; wait — атуға дейінгі күту */
export interface Flight { v: number; sin: number; cos: number; t1: number; wait: number; end: [number, number]; miss: number; how: 'ok' | 'near' | 'far' | 'wall' | 'low' | 'high' | 'early' | 'late' }
export type Part = 'g30' | 'g37' | 'g45' | 'g53' | 'target' | 'wall' | 'tray' | 'h11' | 'h16' | 'h20' | 'r13' | 'r16' | 'r20';
export interface Round {
  key: 'dist' | 'wall' | 'boom' | 'ring' | 'boat'; title: S2; text: S2; ask: S2; unit: S2; max: number; ans: number; ansText: S2; zone: number;
  /** зеңбіректің сахнадағы бұрышы, ° */ deg: number; hint: S2; solve: S2[]; target: [number, number]; mark: S2; /** үстелдегі заттар және олардың орны, м */ parts: [Part, number][]; wall?: number; boat?: { from: number; u: number }; fly: (x: number) => Flight;
}
export const TOL = 1, WALL_H = 10;
const rad = Math.PI / 180, at = (v: number, s: number, c: number, t: number): [number, number] => [v * c * t, Math.max(0, v * s * t - (g * t * t) / 2)];
const ground = (v: number, sin: number, cos: number, X: number): Flight => { const t1 = (2 * v * sin) / g, e = at(v, sin, cos, t1), d = e[0] - X; return { v, sin, cos, t1, wait: 0, end: [e[0], 0], miss: Math.abs(d), how: Math.abs(d) <= TOL ? 'ok' : d < 0 ? 'near' : 'far' }; };
const n = (x: number) => String(Math.round(x * 1000) / 1000).replace('.', ',');
/** Есептегі бұрыштар: дөңгелек синустармен */
const A = { 30: { sin: 0.5, cos: Math.sqrt(3) / 2, deg: 30, gun: 'g30', t: ['sin 30° = 0,5', ''] }, 37: { sin: 0.6, cos: 0.8, deg: 36.87, gun: 'g37', t: ['sin 37° = 0,6', 'cos 37° = 0,8'] }, 53: { sin: 0.8, cos: 0.6, deg: 53.13, gun: 'g53', t: ['sin 53° = 0,8', 'cos 53° = 0,6'] } } as const;
type Ang = keyof typeof A;
const hTag = (H: number) => (H < 12 ? '11' : H < 13 ? '13' : H < 18 ? '16' : '20') as '11' | '13' | '16' | '20', G: S2 = [' g = 10 м/с².', ' g = 10 м/с².'], w = (a: string, b: string, t = true): S2 => (t ? [a + G[0], b + G[1]] : [a, b]);

const dist = (v: number): Round => { const L = (v * v) / g; return {
  key: 'dist', title: [`Нысана ${n(L)} метрде`, `Мишень в ${n(L)} ${Number.isInteger(L) ? 'метрах' : 'метра'}`], deg: 45, max: 200, ans: v, ansText: [`${v} м/с`, `${v} м/с`], zone: 15, target: [L, 0], mark: [`${n(L)} м`, `${n(L)} м`], unit: ['м/с', 'м/с'], parts: [['g45', 0], ['target', L]],
  text: w(`Зеңбірек 45° бұрышпен атады. Нысана ${n(L)} м қашықтықта тұр.`, `Пушка стреляет под углом 45°. Мишень стоит на расстоянии ${n(L)} м.`), ask: ['Доптың бастапқы жылдамдығы қандай болуы керек?', 'Какой должна быть начальная скорость ядра?'],
  hint: ['L = v₀²·sin 2α / g', 'L = v₀²·sin 2α / g'], solve: [[`v₀² = L·g / sin 90° = ${n(L)}·10 / 1 = ${v * v}`, `v₀² = L·g / sin 90° = ${n(L)}·10 / 1 = ${v * v}`], [`v₀ = ${v} м/с`, `v₀ = ${v} м/с`]], fly: (x) => ground(x, Math.SQRT1_2, Math.SQRT1_2, L) }; };

const wall = (v: number, a: 60 | 75): Round => { const s2 = a === 60 ? 0.866 : 0.5, L = (v * v * Math.sin(2 * a * rad)) / g, W = L / 2, H = (x: number) => (v * Math.sin(x * rad)) ** 2 / (2 * g), l = n(a === 60 ? Math.round(L * 10) / 10 : L), h1 = n(Math.round(H(90 - a) * 10) / 10), h2 = n(Math.round(H(a))), st = a === 60 ? 'sin 60° = 0,866' : 'sin 30° = 0,5'; return {
  key: 'wall', title: ['Қабырғаның ар жағы', 'За стеной'], deg: 45, max: 90, ans: a, ansText: [`${a}°`, `${a}°`], zone: 12, target: [L, 0], mark: [`${l} м`, `${l} м`], unit: ['°', '°'], parts: [['g45', 0], ['target', L], ['wall', W]], wall: W,
  text: [`Жылдамдығы ${v} м/с. Нысана ${l} м қашықтықта, дәл ортасында биіктігі 10 м қабырға тұр. ${st}, g = 10 м/с².`, `Скорость ${v} м/с. Мишень на расстоянии ${l} м, ровно посередине стена высотой 10 м. ${st}, g = 10 м/с².`], ask: ['Қандай бұрышпен ату керек?', 'Под каким углом нужно стрелять?'],
  hint: ['sin 2α = L·g / v₀². Екі бұрыш шығады, қайсысы қабырғадан асады?', 'sin 2α = L·g / v₀². Углов получится два: какой из них перелетит стену?'],
  solve: [[`sin 2α = ${l}·10 / ${v * v} = ${n(s2)}, демек α = ${90 - a}° немесе ${a}°`, `sin 2α = ${l}·10 / ${v * v} = ${n(s2)}, значит α = ${90 - a}° или ${a}°`], [`${90 - a}°: H = ${h1} м, қабырғаға соғылады. ${a}°: H ≈ ${h2} м, асып өтеді`, `${90 - a}°: H = ${h1} м, попадёт в стену. ${a}°: H ≈ ${h2} м, перелетит`]],
  fly(x) { const sin = Math.sin(x * rad), cos = Math.cos(x * rad), f = ground(v, sin, cos, L), t = cos > 1e-6 ? W / (v * cos) : Infinity, y = v * sin * t - (g * t * t) / 2; return f.end[0] > W && y < WALL_H ? { ...f, t1: t, end: [W, y], miss: f.miss + 20, how: 'wall' } : f; } }; };

const boom = (k: Ang, v: number): Round => { const { sin, cos, deg, gun, t } = A[k], T = (v * sin) / g, [X, H] = at(v, sin, cos, T); return {
  key: 'boom', title: ['Отшашу', 'Салют'], deg, max: 60, ans: T, ansText: [`${n(T)} с`, `${n(T)} с`], zone: 12, target: [X, H], mark: ['Ең биік нүкте', 'Верхняя точка'], unit: ['с', 'с'], parts: [[gun, 0], [`h${hTag(H)}` as Part, X]],
  text: [`Отшашу ${k}° бұрышпен, ${v} м/с жылдамдықпен ұшады. Ол ең биік нүктеде жарылуы керек. ${t[0]}, g = 10 м/с².`, `Заряд салюта летит под углом ${k}° со скоростью ${v} м/с. Он должен взорваться в самой высокой точке. ${t[0]}, g = 10 м/с².`], ask: ['Атқаннан кейін неше секундта жарылуы керек?', 'Через сколько секунд после выстрела он должен взорваться?'],
  hint: ['Ең биік нүктеде v_y = 0', 'В самой высокой точке v_y = 0'], solve: [['v₀·sin α − g·t = 0', 'v₀·sin α − g·t = 0'], [`t = ${v}·${n(sin)} / 10 = ${n(T)} с`, `t = ${v}·${n(sin)} / 10 = ${n(T)} с`]],
  fly(x) { const t1 = Math.min(x, 2 * T), e = at(v, sin, cos, t1), m = Math.hypot(e[0] - X, e[1] - H); return { v, sin, cos, t1, wait: 0, end: e, miss: m, how: m <= TOL ? 'ok' : x < T ? 'early' : 'late' }; } }; };

const ring = (k: 37 | 53, v: number): Round => { const { sin, cos, deg, gun, t } = A[k], vy = v * sin, H = (vy * vy) / (2 * g), X = (v * v * sin * cos) / g; return {
  key: 'ring', title: ['Биіктегі шығыршық', 'Кольцо на высоте'], deg, max: 200, ans: v, ansText: [`${v} м/с`, `${v} м/с`], zone: 12, target: [X, H], mark: [`Биіктігі ${n(H)} м`, `Высота ${n(H)} м`], unit: ['м/с', 'м/с'], parts: [[gun, 0], [`r${hTag(H)}` as Part, X]],
  text: w(`Зеңбірек ${k}° бұрышпен атады, ${t[0]}. Доп ең биік нүктесінде ${n(H)} м биіктіктегі шығыршықтан өтуі керек.`, `Пушка стреляет под углом ${k}°, ${t[0]}. В верхней точке ядро должно пройти через кольцо на высоте ${n(H)} м.`), ask: ['Доптың бастапқы жылдамдығы қандай болуы керек?', 'Какой должна быть начальная скорость ядра?'],
  hint: ['H = v₀²·sin²α / 2g', 'H = v₀²·sin²α / 2g'], solve: [[`v₀·sin α = √(2gH) = √(2·10·${n(H)}) = ${n(vy)} м/с`, `v₀·sin α = √(2gH) = √(2·10·${n(H)}) = ${n(vy)} м/с`], [`v₀ = ${n(vy)} / ${n(sin)} = ${v} м/с`, `v₀ = ${n(vy)} / ${n(sin)} = ${v} м/с`]],
  fly(q) { const x = (q * q * sin * cos) / g, y = (q * sin) ** 2 / (2 * g), m = Math.hypot(x - X, y - H); return { v: q, sin, cos, t1: (2 * q * sin) / g, wait: 0, end: [2 * x, 0], miss: m, how: m <= TOL ? 'ok' : y < H ? 'low' : 'high' }; } }; };

const boat = (from: number, u: number): Round => { const all = (from - 60) / u, ans = all - 3; return {
  key: 'boat', title: ['Жүзіп келе жатқан қайық', 'Плывущая лодка'], deg: A[37].deg, max: 30, ans, ansText: [`${ans} с`, `${ans} с`], zone: 12, target: [60, 0], mark: [`← ${u} м/с`, `← ${u} м/с`], unit: ['с', 'с'], parts: [['g37', 0], ['tray', 0]], boat: { from, u },
  text: [`Доп 37° бұрышпен, 25 м/с жылдамдықпен атылады: sin 37° = 0,6, cos 37° = 0,8. Қайық ${from} м қашықтықта, бізге ${u} м/с жылдамдықпен жүзіп келеді. g = 10 м/с².`, `Ядро вылетает под углом 37° со скоростью 25 м/с: sin 37° = 0,6, cos 37° = 0,8. Лодка в ${from} м от нас и плывёт к нам со скоростью ${u} м/с. g = 10 м/с².`], ask: ['Неше секунд күтіп барып ату керек?', 'Сколько секунд нужно подождать перед выстрелом?'],
  hint: ['Доптың ұшу уақыты мен қай жерге түсетінін тап. Қайық сол жерге қашан жетеді?', 'Найди время полёта и место падения ядра. Когда туда придёт лодка?'], solve: [['Ұшу уақыты: t = 2·25·0,6 / 10 = 3 с, түсетін жері: L = 25·0,8·3 = 60 м', 'Время полёта: t = 2·25·0,6 / 10 = 3 с, место падения: L = 25·0,8·3 = 60 м'], [`Қайық 60 метрге (${from} − 60) / ${u} = ${all} с-та жетеді. Күту: ${all} − 3 = ${ans} с`, `Лодка придёт к 60 м за (${from} − 60) / ${u} = ${all} с. Подождать: ${all} − 3 = ${ans} с`]],
  fly(x) { const m = Math.abs(x - ans) * u; return { v: 25, sin: 0.6, cos: 0.8, t1: 3, wait: x, end: [60, 0], miss: m, how: m <= TOL ? 'ok' : x < ans ? 'early' : 'late' }; } }; };

/** Әр раундтың төрт (не үш) нұсқасы бар: ойын қайталанғанда сандары да, жауабы да өзгереді */
export const BANK: Round[][] = [
  [dist(20), dist(25), dist(30), dist(15)], [wall(20, 60), wall(25, 75), wall(25, 60), wall(20, 75)], [boom(30, 30), boom(53, 25), boom(37, 30)], [ring(53, 25), ring(37, 30), ring(53, 20)], [boat(80, 4), boat(90, 5), boat(75, 3), boat(84, 4)],
];
/** k — нешінші ойын; len — 3 не 5 раунд */
export const roundsOf = (k: number, len: number): Round[] => (len === 3 ? [0, 1, 3] : [0, 1, 2, 3, 4]).map((i) => BANK[i][k % BANK[i].length]);
export const VARIANTS = 12;
/** Түзетіп атқанда жақсарған бөлігінің жартысы қосылады */
export const gain = (first: number, second: number) => Math.max(0, Math.round((second - first) / 2));

/** Оқушының жазуынан сан: «20 м/с», «1,5», «60°» */
export function readNum(s: string | null | undefined): number | null {
  const m = (s || '').replace(/\s+/g, ' ').trim().match(/^[^\d-]{0,12}(-?\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(',', '.')) : null;
}
/** Атуға жарайтын сан ба */
export const valid = (r: Round, x: number | null): x is number => x !== null && Number.isFinite(x) && x >= 0 && x <= r.max;
/** Нысанаға тисе — 100, аймақтан шықса — 0 */
export function points(r: Round, x: number | null) { if (!valid(r, x)) return 0; const m = r.fly(x).miss; return m <= TOL ? 100 : Math.max(0, Math.round(95 * (1 - (m - TOL) / (r.zone - TOL)))); }
const f1 = (x: number) => (x < 10 ? x.toFixed(1) : String(Math.round(x))).replace('.', ',').replace(',0', '');
/** Не болғаны, бір сөйлем */
export function said(r: Round, x: number | null): S2 {
  if (x === null) return ['Жауап болмады', 'Ответа не было'];
  if (!valid(r, x)) return ['Мұндай шамамен ату мүмкін емес', 'С таким значением выстрелить нельзя'];
  const f = r.fly(x), m = f1(f.miss);
  switch (f.how) {
    case 'ok': return ['Дәл тиді!', 'Точно в цель!'];
    case 'wall': return ['Қабырғаға соғылды', 'Попало в стену'];
    case 'near': return [`${m} м жетпей түсті`, `Недолёт ${m} м`];
    case 'far': return [`${m} м асып кетті`, `Перелёт ${m} м`];
    case 'low': return ['Шығыршықтан төмен өтті', 'Прошло ниже кольца'];
    case 'high': return ['Шығыршықтан жоғары өтті', 'Прошло выше кольца'];
    case 'early': return r.key === 'boat' ? [`Ерте: қайыққа ${m} м қалды`, `Рано: до лодки ${m} м`] : [`Ерте жарылды, ${m} м қалды`, `Рано: не долетел ${m} м`];
    case 'late': return r.key === 'boat' ? [`Кеш: қайық ${m} м өтіп кетті`, `Поздно: лодка прошла ${m} м`] : x >= 2 * r.ans ? ['Жерге түсіп кетті', 'Упал на землю'] : [`Кеш жарылды, ${m} м ауытқыды`, `Поздно: отклонение ${m} м`];
  }
}
export type Mode = 'solo' | 'pair' | 'team';
/** Есептеуге берілетін уақыт, с */
export const TIME: Record<Mode, number> = { solo: 120, pair: 150, team: 180 };
export interface Player { id: string; name: string; score: number }
/** Орын: ұпайы тең болса, орны да тең */
export const placeOf = (all: Player[], id: string) => { const me = all.find((p) => p.id === id); return me ? 1 + all.filter((p) => p.score > me.score).length : 0; };
export const HUES = ['#ff5a4d', '#2f8dff', '#ffc021', '#35c76a', '#b56cff', '#ff8a1f', '#17c3c9', '#ff6fb0'];
