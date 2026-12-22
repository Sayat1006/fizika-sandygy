import { sb } from './data';
import { getLang } from './i18n';
import type { ReportData, Student } from './lesson';
import type { SlideQ } from './live';

/* Мұғалімнің сыныптары, сабақ қорытындылары және үй тапсырмалары (Supabase, RLS: тек өзінікі) */

export interface ClassRow { id: string; name: string; grade: number | null; students: Student[]; created_at: string }
export interface ReportRow { id: string; class_id: string | null; v: string; n: number; topic: string; started_at: string; ended_at: string; data: ReportData }
export interface HwQ { text: string; options: string[]; correct: string }
export interface HwRow { id: string; class_id: string | null; code: string; v: string; n: number; title: string; note: string; questions: HwQ[]; due: string; created_at: string }
export interface HwAnswer { id: string; homework_id: string; name: string; answers: string[]; score: number; total: number; created_at: string }

const must = <T,>(r: { data: T | null; error: unknown }): T => { if (r.error) throw r.error; return r.data as T; };

export const loadClasses = async () => must(await sb.from('classes').select('*').order('grade').order('name')) as ClassRow[];
export const saveClass = async (c: { id?: string; name: string; grade: number | null; students: Student[] }) =>
  must(await (c.id ? sb.from('classes').update({ name: c.name, grade: c.grade, students: c.students }).eq('id', c.id) : sb.from('classes').insert({ name: c.name, grade: c.grade, students: c.students })).select().single()) as ClassRow;
export const deleteClass = async (id: string) => { must(await sb.from('classes').delete().eq('id', id)); };

/* Қорытынды: интернет үзілсе, құрылғыда күтіп тұрады да, келесі жолы жіберіледі */
type NewReport = Omit<ReportRow, 'id'>;
const PK = 'fs-rep-wait';
const waiting = (): { uid: string; r: NewReport }[] => { try { return JSON.parse(localStorage.getItem(PK) || '[]'); } catch { return []; } };
const setWaiting = (a: { uid: string; r: NewReport }[]) => { try { if (a.length) localStorage.setItem(PK, JSON.stringify(a)); else localStorage.removeItem(PK); } catch { /* */ } };
export async function saveReport(uid: string, r: NewReport): Promise<boolean> {
  try { must(await sb.from('lesson_reports').insert(r)); return true; } catch { setWaiting([...waiting(), { uid, r }].slice(-20)); return false; }
}
export async function flushReports(uid: string) {
  const all = waiting(), mine = all.filter((x) => x.uid === uid); if (!mine.length || !navigator.onLine) return;
  const left = all.filter((x) => x.uid !== uid);
  for (const x of mine) { const { error } = await sb.from('lesson_reports').insert(x.r); if (error && !/^(23|42|22)/.test(error.code || '')) left.push(x); }
  setWaiting(left);
}
export const loadReports = async () => must(await sb.from('lesson_reports').select('*').order('ended_at', { ascending: false }).limit(200)) as ReportRow[];
export const deleteReport = async (id: string) => { must(await sb.from('lesson_reports').delete().eq('id', id)); };

/* Үй тапсырмасы */
const code8 = () => { const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => abc[x % abc.length]).join(''); };
export const hwUrl = (code: string) => `${location.origin}/h?c=${code}${getLang() === 'ru' ? '&lang=ru' : ''}`;
/** Тест сұрақтарынан тапсырма сұрақтары (тек нұсқалы, қайталанбайды) */
export function hwQuestions(qs: SlideQ[]): HwQ[] {
  const seen = new Set<string>();
  return qs.filter((q) => q.kind === 'choice' && q.options && q.correct && q.options.includes(q.correct) && !seen.has(q.text) && seen.add(q.text)).slice(0, 12).map((q) => ({ text: q.text, options: q.options!, correct: q.correct! }));
}
export async function createHomework(h: Pick<HwRow, 'class_id' | 'v' | 'n' | 'title' | 'note' | 'questions' | 'due'>): Promise<HwRow> {
  return must(await sb.from('homeworks').insert({ ...h, code: code8() }).select().single()) as HwRow;
}
export const loadHomeworks = async () => {
  const [h, a] = await Promise.all([sb.from('homeworks').select('*').order('created_at', { ascending: false }).limit(100), sb.from('homework_answers').select('*').order('created_at').limit(1000)]);
  return { list: must(h) as HwRow[], answers: must(a) as HwAnswer[] };
};
export const deleteHomework = async (id: string) => { must(await sb.from('homeworks').delete().eq('id', id)); };
export const deleteHwAnswer = async (id: string) => { must(await sb.from('homework_answers').delete().eq('id', id)); };

/* оқушы */
export interface HwView { title: string; note: string; due: string; closed: boolean; questions: { text: string; options: string[] }[] }
export const hwGet = async (code: string) => must(await sb.rpc('hw_get', { p_code: code })) as HwView | null;
export async function hwSubmit(code: string, name: string, answers: string[]): Promise<{ score: number; total: number; wrong: number[] } | { error: string }> {
  const { data, error } = await sb.rpc('hw_submit', { p_code: code, p_name: name, p_answers: answers });
  return error ? { error: error.message } : data;
}
