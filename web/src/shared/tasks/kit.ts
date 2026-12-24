/* Сыныпқа берілетін жұмыстың ортақ құралы. Мәтіндер — [қазақша, орысша].
   Әр жұмыста 10 ұпай: болжам 1, өлшеу 3, негізгі есеп 3, қолдану 2, қорытынды 1. */
export type T2 = [string, string];
export type Row = Record<string, number>;
export interface WorkState { hyp?: number | null; rows?: Row[]; a?: Record<string, string> }
export interface Ask { key: string; q: T2; unit?: string | T2; options?: T2[] }
/** own — ескерту тек осы оқушыға қатысты, ортақ қателерге жиналмайды */
export interface Item { label: T2; got: number; max: number; note?: T2; own?: boolean }
export interface LabTask {
  title: T2;
  /** Оқушының нұсқасы: параметрлер бекітіледі, басқару элементтерінен алынады */
  vary: (num: number) => Record<string, number>;
  /** Таңдаудағы атаулар нұсқада басқаша болса */
  opt?: Record<string, T2[]>;
  /** Мұғалімге: нұсқаның дұрыс жауабы */
  key: (num: number) => T2;
  guide: T2[];
  minRows: number;
  asks: (num: number) => Ask[];
  grade: (num: number, s: WorkState) => Item[];
}

export const parseNum = (s: unknown) => { const x = String(s ?? '').trim().replace(',', '.').replace('−', '-'); return /^-?\d*\.?\d+$/.test(x) ? Number(x) : NaN; };
const near = (x: number, y: number, k: number) => Math.abs(x / y - 1) <= k;
export const f = (x: number, d = 1) => x.toFixed(d).replace('.', ',');
/** Нұсқаның мәні a…b аралығында: 24 нөмірдікі әртүрлі, көршілердікі бір-бірінен алшақ */
export const st = (n: number, a: number, b: number, d = 2) => Number((a + ((b - a) * ((n * 7) % 24)) / 23).toFixed(d));
/** Екінші, біріншіге тәуелсіз мән */
export const st2 = (n: number, a: number, b: number, d = 2) => Number((a + ((b - a) * ((n * 5) % 24)) / 23).toFixed(d));

type Wrong = [value: (n: number) => number, note: T2];
interface Num {
  label: T2; q: T2 | ((n: number) => T2); unit?: string | T2; sym: string; d?: number;
  ans: (n: number) => number;
  tol?: number; half?: number;
  wrong?: Wrong[];
}
interface Next extends Num {
  /** Негізгі жауабынан шығару: оқушы өз санымен дұрыс есептесе де ұпай алады */
  from?: (main: number, n: number) => number;
}
export interface Spec {
  title: T2; vary: LabTask['vary']; opt?: LabTask['opt']; guide: T2[];
  rows: { n: number; by: (r: Row) => unknown; same: T2 };
  main: Num; next: Next;
  /** Негізгі шаманы оқушының өз өлшеулерінен табу (кездейсоқтығы бар тәжірибелерге) */
  own?: (rows: Row[]) => number;
  pick: { q: T2; options: T2[]; ok: number | ((n: number) => number); note: T2 };
}

const NONE: T2 = ['Есептемеген', 'Не вычислено'], BAD: T2 = ['Қате есептеген', 'Вычислено неверно'], ROUGH: T2 = ['Есебі дұрыс, бірақ дәл емес', 'Ход верный, но неточно'];
const put = (label: T2, note: T2): T2 => [`${label[0]}: ${note[0].charAt(0).toLowerCase()}${note[0].slice(1)}`, `${label[1]}: ${note[1].charAt(0).toLowerCase()}${note[1].slice(1)}`];

export function lab(s: Spec): LabTask {
  const { main: m, next: x, pick } = s, tol = m.tol ?? 0.06, half = m.half ?? tol * 2;
  const why = (q: Num, v: number, n: number): T2 => {
    if (Number.isNaN(v)) return put(q.label, NONE);
    return q.wrong?.find(([w]) => near(v, w(n), 0.05))?.[1] ?? put(q.label, BAD);
  };
  const qOf = (q: Num, n: number) => (typeof q.q === 'function' ? q.q(n) : q.q);
  return {
    title: s.title, vary: s.vary, opt: s.opt, guide: s.guide, minRows: s.rows.n,
    key: (n) => [0, 1].map((l) => [m, x].map((q) => `${q.sym} = ${f(q.ans(n), q.d ?? 1)}${q.unit ? ' ' + (typeof q.unit === 'string' ? q.unit : q.unit[l]) : ''}`).join('; ')) as T2,
    asks: (n) => [{ key: 'r', unit: m.unit, q: qOf(m, n) }, { key: 'i', unit: x.unit, q: qOf(x, n) }, { key: 'c', q: pick.q, options: pick.options }],
    grade: (n, w) => {
      const rows = (Array.isArray(w.rows) ? w.rows : []).filter((r) => r && typeof r === 'object'), diff = new Set(rows.map((r) => String(s.rows.by(r)))).size, need = s.rows.n;
      const r = parseNum(w.a?.r), i = parseNum(w.a?.i), R = m.ans(n), I = x.ans(n), mine = s.own && rows.length ? s.own(rows) : NaN;
      const hit = (k: number) => near(r, R, k) || (near(mine, R, 0.3) && near(r, mine, k / 2));
      const got = hit(tol) ? 3 : hit(half) ? 2 : 0;
      const iOk = near(i, I, x.tol ?? tol) || (got > 0 && !!x.from && near(i, x.from(r, n), 0.04));
      const c = w.a?.c === String(typeof pick.ok === 'function' ? pick.ok(n) : pick.ok);
      return [
        { label: ['Болжам', 'Гипотеза'], got: w.hyp === null || w.hyp === undefined ? 0 : 1, max: 1 },
        { label: ['Өлшеу', 'Измерения'], got: Math.floor((3 * Math.min(diff, need)) / need), max: 3, own: true,
          note: diff >= need ? undefined : rows.length > diff ? [`${rows.length} өлшеудің ${diff}-і ғана әртүрлі: ${s.rows.same[0]}`, `Из ${rows.length} измерений разных только ${diff}: ${s.rows.same[1]}`] : [`${diff} өлшеу жасаған, ${need} керек`, `Измерений: ${diff}, нужно ${need}`] },
        { label: m.label, got, max: 3, note: got === 3 ? undefined : got ? put(m.label, ROUGH) : why(m, r, n) },
        { label: x.label, got: iOk ? 2 : 0, max: 2, note: iOk ? undefined : why(x, i, n) },
        { label: ['Қорытынды', 'Вывод'], got: c ? 1 : 0, max: 1, note: c ? undefined : pick.note },
      ];
    },
  };
}
/** Соңғы нұсқау: бәріне ортақ */
export const CALC: T2 = ['Кестедегі сандар бойынша сұрақтарға жауап беріңіз.', 'По числам из таблицы ответьте на вопросы.'];
