/* «Дәл тигіз»: көкжиекке бұрыш жасай лақтырылған дене. Таза физика мен ұпай, мұнда three.js те, React та жоқ.
   Ойыншының саны оқтың нақты ұшуына айналады, ұпай — нысанадан қанша метр ауытқығанынан. */
export type S2 = [string, string];
export const g = 10;
/** Ұшу: қисық бойымен t1 секунд; boom — ауада жарылады; wait — атуға дейінгі күту */
export interface Flight { v: number; sin: number; cos: number; t1: number; wait: number; end: [number, number]; miss: number; how: 'ok' | 'near' | 'far' | 'wall' | 'low' | 'high' | 'early' | 'late' }
export interface Round {
  key: 'dist' | 'wall' | 'boom' | 'ring' | 'boat'; title: S2; text: S2; ask: S2; unit: S2; max: number; ans: number; ansText: S2; zone: number;
  /** зеңбіректің сахнадағы бұрышы, ° */ deg: number; hint: S2; solve: S2[]; target: [number, number]; fly: (x: number) => Flight;
}
export const TOL = 1, WALL = { x: 17.3, h: 10 }, BOAT = { from: 80, u: 4 };
const rad = Math.PI / 180, at = (v: number, s: number, c: number, t: number): [number, number] => [v * c * t, Math.max(0, v * s * t - (g * t * t) / 2)];
const ground = (v: number, sin: number, cos: number, X: number): Flight => { const t1 = (2 * v * sin) / g, e = at(v, sin, cos, t1), d = e[0] - X; return { v, sin, cos, t1, wait: 0, end: [e[0], 0], miss: Math.abs(d), how: Math.abs(d) <= TOL ? 'ok' : d < 0 ? 'near' : 'far' }; };

export const ROUNDS: Round[] = [
  { key: 'dist', title: ['Нысана 40 метрде', 'Мишень в 40 метрах'], deg: 45, max: 200, ans: 20, ansText: ['20 м/с', '20 м/с'], zone: 15, target: [40, 0], unit: ['м/с', 'м/с'],
    text: ['Зеңбірек 45° бұрышпен атады. Нысана 40 м қашықтықта тұр. g = 10 м/с².', 'Пушка стреляет под углом 45°. Мишень стоит на расстоянии 40 м. g = 10 м/с².'], ask: ['Доптың бастапқы жылдамдығы қандай болуы керек?', 'Какой должна быть начальная скорость ядра?'],
    hint: ['L = v₀²·sin 2α / g', 'L = v₀²·sin 2α / g'], solve: [['v₀² = L·g / sin 90° = 40·10 / 1 = 400', 'v₀² = L·g / sin 90° = 40·10 / 1 = 400'], ['v₀ = 20 м/с', 'v₀ = 20 м/с']], fly: (v) => ground(v, Math.SQRT1_2, Math.SQRT1_2, 40) },
  { key: 'wall', title: ['Қабырғаның ар жағы', 'За стеной'], deg: 45, max: 90, ans: 60, ansText: ['60°', '60°'], zone: 12, target: [20 * Math.sqrt(3), 0], unit: ['°', '°'],
    text: ['Жылдамдығы 20 м/с. Нысана 34,6 м қашықтықта, дәл ортасында биіктігі 10 м қабырға тұр. sin 60° = 0,866, g = 10 м/с².', 'Скорость 20 м/с. Мишень на расстоянии 34,6 м, ровно посередине стена высотой 10 м. sin 60° = 0,866, g = 10 м/с².'], ask: ['Қандай бұрышпен ату керек?', 'Под каким углом нужно стрелять?'],
    hint: ['sin 2α = L·g / v₀². Екі бұрыш шығады, қайсысы қабырғадан асады?', 'sin 2α = L·g / v₀². Углов получится два: какой из них перелетит стену?'], solve: [['sin 2α = 34,6·10 / 400 = 0,866, демек α = 30° немесе 60°', 'sin 2α = 34,6·10 / 400 = 0,866, значит α = 30° или 60°'], ['30°: H = 5 м, қабырғаға соғылады. 60°: H = 15 м, асып өтеді', '30°: H = 5 м, попадёт в стену. 60°: H = 15 м, перелетит']],
    fly(a) {
      const v = 20, sin = Math.sin(a * rad), cos = Math.cos(a * rad), f = ground(v, sin, cos, 20 * Math.sqrt(3)), t = cos > 1e-6 ? WALL.x / (v * cos) : Infinity, y = v * sin * t - (g * t * t) / 2;
      return f.end[0] > WALL.x && y < WALL.h ? { ...f, t1: t, end: [WALL.x, y], miss: f.miss + 20, how: 'wall' } : f;
    } },
  { key: 'boom', title: ['Отшашу', 'Салют'], deg: 30, max: 60, ans: 1.5, ansText: ['1,5 с', '1,5 с'], zone: 12, target: [22.5 * Math.sqrt(3), 11.25], unit: ['с', 'с'],
    text: ['Отшашу 30° бұрышпен, 30 м/с жылдамдықпен ұшады. Ол ең биік нүктеде жарылуы керек. g = 10 м/с².', 'Заряд салюта летит под углом 30° со скоростью 30 м/с. Он должен взорваться в самой высокой точке. g = 10 м/с².'], ask: ['Атқаннан кейін неше секундта жарылуы керек?', 'Через сколько секунд после выстрела он должен взорваться?'],
    hint: ['Ең биік нүктеде v_y = 0', 'В самой высокой точке v_y = 0'], solve: [['v₀·sin α − g·t = 0', 'v₀·sin α − g·t = 0'], ['t = 30·0,5 / 10 = 1,5 с', 't = 30·0,5 / 10 = 1,5 с']],
    fly(t) { const v = 30, sin = 0.5, cos = Math.sqrt(3) / 2, t1 = Math.min(t, 3), e = at(v, sin, cos, t1), m = Math.hypot(e[0] - 22.5 * Math.sqrt(3), e[1] - 11.25); return { v, sin, cos, t1, wait: 0, end: e, miss: m, how: m <= TOL ? 'ok' : t < 1.5 ? 'early' : 'late' }; } },
  { key: 'ring', title: ['Биіктегі шығыршық', 'Кольцо на высоте'], deg: 53.13, max: 200, ans: 25, ansText: ['25 м/с', '25 м/с'], zone: 12, target: [30, 20], unit: ['м/с', 'м/с'],
    text: ['Зеңбірек 53° бұрышпен атады, sin 53° = 0,8. Доп ең биік нүктесінде 20 м биіктіктегі шығыршықтан өтуі керек. g = 10 м/с².', 'Пушка стреляет под углом 53°, sin 53° = 0,8. В верхней точке ядро должно пройти через кольцо на высоте 20 м. g = 10 м/с².'], ask: ['Доптың бастапқы жылдамдығы қандай болуы керек?', 'Какой должна быть начальная скорость ядра?'],
    hint: ['H = v₀²·sin²α / 2g', 'H = v₀²·sin²α / 2g'], solve: [['v₀·sin α = √(2gH) = √(2·10·20) = 20 м/с', 'v₀·sin α = √(2gH) = √(2·10·20) = 20 м/с'], ['v₀ = 20 / 0,8 = 25 м/с', 'v₀ = 20 / 0,8 = 25 м/с']],
    fly(v) { const sin = 0.8, cos = 0.6, t1 = (2 * v * sin) / g, x = (v * v * sin * cos) / g, y = (v * sin) ** 2 / (2 * g), m = Math.hypot(x - 30, y - 20); return { v, sin, cos, t1, wait: 0, end: [2 * x, 0], miss: m, how: m <= TOL ? 'ok' : y < 20 ? 'low' : 'high' }; } },
  { key: 'boat', title: ['Жүзіп келе жатқан қайық', 'Плывущая лодка'], deg: 36.87, max: 30, ans: 2, ansText: ['2 с', '2 с'], zone: 12, target: [60, 0], unit: ['с', 'с'],
    text: ['Доп 37° бұрышпен, 25 м/с жылдамдықпен атылады: sin 37° = 0,6, cos 37° = 0,8. Қайық 80 м қашықтықта, бізге 4 м/с жылдамдықпен жүзіп келеді. g = 10 м/с².', 'Ядро вылетает под углом 37° со скоростью 25 м/с: sin 37° = 0,6, cos 37° = 0,8. Лодка в 80 м от нас и плывёт к нам со скоростью 4 м/с. g = 10 м/с².'], ask: ['Неше секунд күтіп барып ату керек?', 'Сколько секунд нужно подождать перед выстрелом?'],
    hint: ['Доптың ұшу уақыты мен қай жерге түсетінін тап. Қайық сол жерге қашан жетеді?', 'Найди время полёта и место падения ядра. Когда туда придёт лодка?'], solve: [['Ұшу уақыты: t = 2·25·0,6 / 10 = 3 с, түсетін жері: L = 25·0,8·3 = 60 м', 'Время полёта: t = 2·25·0,6 / 10 = 3 с, место падения: L = 25·0,8·3 = 60 м'], ['Қайық 60 метрге (80 − 60) / 4 = 5 с-та жетеді. Күту: 5 − 3 = 2 с', 'Лодка придёт к 60 м за (80 − 60) / 4 = 5 с. Подождать: 5 − 3 = 2 с']],
    fly(w) { const m = Math.abs(w - 2) * BOAT.u; return { v: 25, sin: 0.6, cos: 0.8, t1: 3, wait: w, end: [60, 0], miss: m, how: m <= TOL ? 'ok' : w < 2 ? 'early' : 'late' }; } },
];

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
    case 'late': return r.key === 'boat' ? [`Кеш: қайық ${m} м өтіп кетті`, `Поздно: лодка прошла ${m} м`] : x >= 3 ? ['Жерге түсіп кетті', 'Упал на землю'] : [`Кеш жарылды, ${m} м ауытқыды`, `Поздно: отклонение ${m} м`];
  }
}
export type Mode = 'solo' | 'pair' | 'team';
/** Есептеуге берілетін уақыт, с */
export const TIME: Record<Mode, number> = { solo: 120, pair: 150, team: 180 };
export interface Player { id: string; name: string; score: number }
/** Орын: ұпайы тең болса, орны да тең */
export const placeOf = (all: Player[], id: string) => { const me = all.find((p) => p.id === id); return me ? 1 + all.filter((p) => p.score > me.score).length : 0; };
export const HUES = ['#ff5a4d', '#2f8dff', '#ffc021', '#35c76a', '#b56cff', '#ff8a1f', '#17c3c9', '#ff6fb0'];
