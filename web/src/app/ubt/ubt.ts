import { sb } from '../lib/data';
import { getLang } from '../lib/i18n';

/* «ҰБТ» бөлімі. Сұрақтар мен жауаптар тек дерекқорда: бет сұрақты жауапсыз алады, жауапты сервер тексереді
   (supabase/migrations/20261223110000_ubt.sql). */

export type Kind = 'single' | 'multi' | 'match';
export type P = [number, number];
export type Geo =
  | { t: 'segment'; a: P; b: P; dashed?: boolean; arrow?: boolean } | { t: 'polygon'; points: P[]; fill?: boolean; dashed?: boolean }
  | { t: 'circle'; c: P; r: number; fill?: boolean; dashed?: boolean } | { t: 'rect'; p: P; w: number; h: number; fill?: boolean }
  | { t: 'point'; p: P; label?: string; pos?: string } | { t: 'label'; p: P; text: string; size?: number }
  | { t: 'angle'; at: P; from: P; to: P; label?: string; right?: boolean };
export type Figure =
  | { kind: 'plot'; alt: string; x: P; y: P; step?: P; xLabel?: string; yLabel?: string; xPi?: boolean; series: { points: P[]; label?: string; dashed?: boolean }[]; marks?: { p: P; label?: string }[] }
  | { kind: 'geometry'; alt: string; view: [number, number, number, number]; shapes: Geo[] };
export interface Q { id: string; topic: number; kind: Kind; level: 'A' | 'B' | 'C'; text: string; options: string[]; items?: string[]; context?: string; figure?: Figure }
/** single, multi — таңдалған нұсқалар; match — әр жолға таңдалған нұсқа (таңдалмаса null) */
export type Ans = (number | null)[];
export interface Mark { points: number; max: number; key: number[]; expl: string }

/** Ресми спецификациядағы 25 тақырып, ретімен */
export const TOPICS: [string, string][] = [
  ['Кинематика', 'Кинематика'], ['Динамика', 'Динамика'], ['Статика', 'Статика'], ['Сақталу заңдары', 'Законы сохранения'], ['Сұйықтар мен газдардың механикасы', 'Механика жидкостей и газов'],
  ['Молекулалы-кинетикалық теория', 'Молекулярно-кинетическая теория'], ['Газ заңдары', 'Газовые законы'], ['Термодинамика негіздері', 'Основы термодинамики'], ['Сұйық және қатты денелер', 'Жидкие и твёрдые тела'],
  ['Электростатика', 'Электростатика'], ['Тұрақты ток', 'Постоянный ток'], ['Әртүрлі ортадағы электр тогы', 'Ток в различных средах'], ['Магнит өрісі', 'Магнитное поле'], ['Электромагниттік индукция', 'Электромагнитная индукция'],
  ['Механикалық тербелістер', 'Механические колебания'], ['Электромагниттік тербелістер. Айнымалы ток', 'Электромагнитные колебания. Переменный ток'], ['Толқындық қозғалыс', 'Волновое движение'], ['Электромагниттік толқындар', 'Электромагнитные волны'],
  ['Толқындық оптика', 'Волновая оптика'], ['Геометриялық оптика', 'Геометрическая оптика'],
  ['Салыстырмалылық теориясы', 'Теория относительности'], ['Атомдық және кванттық физика', 'Атомная и квантовая физика'], ['Атом ядросының физикасы', 'Физика атомного ядра'], ['Нанотехнология', 'Нанотехнологии'], ['Космология', 'Космология'],
];
export const topicName = (n: number) => TOPICS[n - 1]?.[getLang() === 'ru' ? 1 : 0] || '';
export const SECTIONS: { t: [string, string]; n: number[] }[] = [
  { t: ['Механика', 'Механика'], n: [1, 2, 3, 4, 5] },
  { t: ['Жылу', 'Тепло'], n: [6, 7, 8, 9] },
  { t: ['Электр және магнетизм', 'Электричество и магнетизм'], n: [10, 11, 12, 13, 14] },
  { t: ['Тербелістер мен толқындар', 'Колебания и волны'], n: [15, 16, 17, 18] },
  { t: ['Оптика', 'Оптика'], n: [19, 20] },
  { t: ['Қазіргі заманғы физика', 'Современная физика'], n: [21, 22, 23, 24, 25] },
];
/** Тақырыпқа сай тірі сахна: мекенжайы (/sahna/…) мен атауы */
const SCENE: Record<number, [string, string, string]> = {
  2: ['9-29', 'Жер серіктері', 'Спутники Земли'], 4: ['9-34', 'Реактивті қозғалыс', 'Реактивное движение'], 5: ['7-44', 'Архимед күші', 'Сила Архимеда'], 8: ['8-21', 'Жылу қозғалтқышы', 'Тепловой двигатель'],
  11: ['8-37', 'Ом заңы', 'Закон Ома'], 14: ['8-51', 'Электромагниттік индукция', 'Электромагнитная индукция'], 15: ['9-45', 'Резонанс', 'Резонанс'], 20: ['8-58', 'Жарықтың сынуы', 'Преломление света'], 23: ['9-63', 'Ядроның бөлінуі', 'Деление ядра'],
};
export const sceneFor = (n: number) => { const s = SCENE[n]; return s ? { to: `/sahna/${s[0]}`, name: getLang() === 'ru' ? s[2] : s[1] } : null; };
/** ҰБТ бөлімінен ашылатын сахналар (Sahna.tsx) */
export const UBT_SCENES = new Set(Object.values(SCENE).map((s) => s[0].replace('-', ':')));

/* ───────── жауап ───────── */
export const pick = (q: Q, a: Ans, k: number, row = 0): Ans => {
  if (q.kind === 'single') return [k];
  if (q.kind === 'multi') return a.includes(k) ? a.filter((x) => x !== k) : [...a, k].sort((x, y) => x! - y!);
  const n = (q.items || []).map((_, i) => a[i] ?? null); n[row] = n[row] === k ? null : k; return n;
};
export const answered = (q: Q, a?: Ans) => !!a && (q.kind === 'match' ? (q.items || []).every((_, i) => a[i] != null) : a.length > 0);

/** Ұпайларды тақырып бойынша жинау: әлсізі бірінші */
export function byTopic(topics: number[], points: number[], maxes: number[]) {
  const m = new Map<number, { p: number; m: number }>();
  topics.forEach((t, i) => { const x = m.get(t) || { p: 0, m: 0 }; x.p += points[i] || 0; x.m += maxes[i] || 0; m.set(t, x); });
  return [...m].map(([t, x]) => ({ t, ...x, k: x.m ? x.p / x.m : 0 })).sort((a, b) => a.k - b.k || a.t - b.t);
}
export const WEAK = 0.6;

/** «a^b», «a^(…)», «√x», «√(…)» жазуын бөліктерге бөлу */
export type Part = string | { r: Part[] } | { s: Part[] };
const G = "\\((?:[^()]|\\([^()]*\\))*\\)|[0-9A-Za-zα-ωΑ-Ω₀-₉'′]+(?:,[0-9]+)?|[−+-][0-9A-Za-z]*";
export function mathParts(s: string): Part[] {
  const out: Part[] = []; let last = 0; const strip = (x: string) => (x[0] === '(' ? x.slice(1, -1) : x);
  for (const m of s.matchAll(new RegExp(`√(${G})|\\^(${G})`, 'g'))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(m[1] !== undefined ? { r: mathParts(strip(m[1])) } : { s: mathParts(strip(m[2])) }); last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

/* ───────── сервер ───────── */
const rpc = async <T,>(f: string, a: object): Promise<T> => { const { data, error } = await sb.rpc(f, a); if (error) throw error; return data as T; };
export const getTopic = (topic: number, seen: string[]) => rpc<Q[]>('ubt_topic', { p_topic: topic, p_seen: seen });
export const getVariant = (n: number, short: boolean) => rpc<Q[]>('ubt_variant', { p_n: n, p_short: short });
export const check = (qs: Q[], ans: (Ans | undefined)[]) => rpc<Mark[]>('ubt_check', { p_ids: qs.map((q) => q.id), p_answers: qs.map((_, i) => ans[i] || []) });
export interface TaskView { title: string; due: string; closed: boolean; questions: Q[] }
export const getTask = (code: string) => rpc<TaskView | null>('ubt_task_get', { p_code: code });
export const submitTask = (code: string, name: string, qs: Q[], ans: (Ans | undefined)[]) => rpc<Mark[]>('ubt_task_submit', { p_code: code, p_name: name, p_answers: qs.map((_, i) => ans[i] || []) });

/* мұғалім */
export interface TaskRow { id: string; class_id: string | null; code: string; title: string; topics: number[]; due: string; created_at: string }
export interface ResultRow { id: string; task_id: string; name: string; points: number[]; maxes: number[]; score: number; total: number }
const must = <T,>(r: { data: T | null; error: unknown }): T => { if (r.error) throw r.error; return r.data as T; };
export async function loadTasks() {
  const list = must(await sb.from('ubt_tasks').select('id,class_id,code,title,topics,due,created_at').order('created_at', { ascending: false }).limit(60)) as TaskRow[];
  return { list, results: list.length ? must(await sb.from('ubt_results').select('id,task_id,name,points,maxes,score,total').in('task_id', list.map((x) => x.id)).order('name').limit(1000)) as ResultRow[] : [] };
}
export const assign = (a: { cls: string | null; title: string; variant?: number; topics?: number[]; count?: number; due: string }) =>
  rpc<string>('ubt_assign', { p_class: a.cls, p_title: a.title, p_variant: a.variant ?? null, p_topics: a.topics ?? null, p_count: a.count ?? 10, p_due: a.due });
export const deleteTask = async (id: string) => { must(await sb.from('ubt_tasks').delete().eq('id', id)); };
export const deleteResult = async (id: string) => { must(await sb.from('ubt_results').delete().eq('id', id)); };
export const taskUrl = (code: string) => `${location.origin}/ubt?c=${code}${getLang() === 'ru' ? '&lang=ru' : ''}`;

/* ───────── құрылғыдағы жады ───────── */
export const mem = {
  get<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem('fs-ubt-' + k) || '') as T; } catch { return d; } },
  set(k: string, v: unknown) { try { if (v === null) localStorage.removeItem('fs-ubt-' + k); else localStorage.setItem('fs-ubt-' + k, JSON.stringify(v)); } catch { /* */ } },
};
/** Тақырып бойынша нәтиже: соңғы 20 сұрақтың ұпайы */
export type Prog = Record<number, [number, number][]>;
export const addProg = (p: Prog, t: number, pts: number, max: number): Prog => ({ ...p, [t]: [...(p[t] || []), [pts, max] as [number, number]].slice(-20) });
export const level = (a?: [number, number][]) => (a?.length ? Math.round((a.reduce((s, x) => s + x[0], 0) / a.reduce((s, x) => s + x[1], 0)) * 100) : null);
