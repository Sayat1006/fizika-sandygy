import { sb } from '../lib/data';
import { getLang } from '../lib/i18n';
import type { Item, T2, WorkState } from '../../shared/labTask';
import { TASKS, sum } from '../../shared/labTask';

/* Зертхана сыныпқа: мұғалімнің жағы (Supabase, RLS: тек өзінікі) */
export interface LabTaskRow { id: string; class_id: string | null; code: string; exp: string; due: string; created_at: string }
export interface WorkRow { id: string; task_id: string; num: number; name: string; step: number; state: WorkState; updated_at: string }
const must = <T,>(r: { data: T | null; error: unknown }): T => { if (r.error) throw r.error; return r.data as T; };

export const T = (t: T2) => t[getLang() === 'ru' ? 1 : 0];
export const labUrl = (code: string) => `${location.origin}/lab/t?c=${code}${getLang() === 'ru' ? '&lang=ru' : ''}`;
export const loadLabTasks = async () => (must(await sb.from('lab_tasks').select('*').order('created_at', { ascending: false }).limit(60)) as LabTaskRow[]).filter((t) => TASKS[t.exp]);
export const loadWorks = async (task: string) => must(await sb.from('lab_works').select('id,task_id,num,name,step,state,updated_at').eq('task_id', task).order('num')) as WorkRow[];
export const giveLab = async (exp: string, cls: string | null, due: string) => must(await sb.rpc('lab_assign', { p_class: cls, p_exp: exp, p_due: due })) as string;
export const deleteLabTask = async (id: string) => { must(await sb.from('lab_tasks').delete().eq('id', id)); };
export const deleteWork = async (id: string) => { must(await sb.from('lab_works').delete().eq('id', id)); };

export interface Marked { w: WorkRow; items: Item[]; score: number; done: boolean }
export const mark = (exp: string, ws: WorkRow[]): Marked[] => ws.map((w) => { const items = TASKS[exp].grade(w.num, w.state); return { w, items, score: sum(items), done: w.step === 3 }; });
/** Тапсырғандардың ортақ қателері, көбінен азына қарай */
export function common(ms: Marked[]): { note: T2; names: string[] }[] {
  const by = new Map<string, { note: T2; names: string[] }>();
  for (const m of ms) if (m.done) for (const x of m.items) if (x.note && x.got < x.max && !/\d/.test(x.note[0].replace('12', ''))) { const g = by.get(x.note[0]) || { note: x.note, names: [] }; g.names.push(m.w.name); by.set(x.note[0], g); }
  return [...by.values()].sort((a, b) => b.names.length - a.names.length);
}
