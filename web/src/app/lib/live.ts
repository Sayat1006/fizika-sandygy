import type { RealtimeChannel } from '@supabase/supabase-js';
import { sb } from './data';
import { L, getLang } from './i18n';
import type { LiveQuestion } from './question';

/* Сабақ кезінде оқушылардың телефоннан қосылуы (Supabase: live_sessions / live_participants / live_answers).
   Мұғалім тақтадан сұрақ жібереді → оқушылар /s бетінде жауап береді → тақтада нәтиже бірден көрінеді. */

export * from './question';
export interface LiveSession { id: string; code: string; title: string; question: LiveQuestion | null; created_at: string; ended_at: string | null }
export interface Participant { id: string; name: string; joined_at: string }
export interface Answer { participant_id: string; qid: string; answer: string; created_at?: string }

export const joinUrl = (code: string, m = '') => `${location.origin}/s?c=${code}${m ? '&m=' + m : ''}${getLang() === 'ru' ? '&lang=ru' : ''}`; // оқушының телефоны мұғалімнің тілінде ашылады
/* ───────── мұғалім ───────── */
export async function myOpenSession(): Promise<LiveSession | null> {
  const { data } = await sb.from('live_sessions').select('*').is('ended_at', null).gt('created_at', new Date(Date.now() - 4 * 3600e3).toISOString()).order('created_at', { ascending: false }).limit(1);
  return (data?.[0] as LiveSession) || null;
}
export async function startSession(title: string): Promise<LiveSession> {
  const { data, error } = await sb.rpc('live_start', { p_title: title });
  if (error) throw error;
  return data as LiveSession;
}
export async function endSession(id: string) { await sb.from('live_sessions').update({ ended_at: new Date().toISOString() }).eq('id', id); }
export async function setQuestion(s: LiveSession, q: LiveQuestion | null, ch?: RealtimeChannel | null) {
  const { error } = await sb.from('live_sessions').update({ question: q }).eq('id', s.id);
  if (error) throw error;
  ch?.send({ type: 'broadcast', event: 'q', payload: { t: Date.now() } });
}
export async function loadRoom(id: string) {
  const [p, a] = await Promise.all([
    sb.from('live_participants').select('id,name,joined_at').eq('session_id', id).order('joined_at'),
    sb.from('live_answers').select('participant_id,qid,answer,created_at').eq('session_id', id),
  ]);
  return { people: (p.data as Participant[]) || [], answers: (a.data as Answer[]) || [] };
}
/** Мұғалімнің арнасы: оқушыларға «сұрақ өзгерді» хабары + қатысушылар мен жауаптардың өзгерісі */
export function teacherChannel(s: LiveSession, onChange: () => void) {
  const ch = sb.channel(`live:${s.code}`, { config: { broadcast: { self: false } } })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'live_answers', filter: `session_id=eq.${s.id}` }, onChange)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_participants', filter: `session_id=eq.${s.id}` }, onChange)
    .on('broadcast', { event: 'a' }, onChange)
    .subscribe();
  return ch;
}

/* ───────── оқушы ───────── */
export interface Me { pid: string; secret: string; name: string }
const meKey = (code: string) => `fs-live-${code}`;
export const loadMe = (code: string): Me | null => { try { return JSON.parse(localStorage.getItem(meKey(code)) || 'null'); } catch { return null; } };
export const forgetMe = (code: string) => { try { localStorage.removeItem(meKey(code)); } catch { /* */ } };
export const saveMe = (code: string, me: Me) => { try { localStorage.setItem(meKey(code), JSON.stringify(me)); } catch { /* жеке режим */ } };

export async function join(code: string, name: string): Promise<Me & { title: string }> {
  const { data, error } = await sb.rpc('live_join', { p_code: code, p_name: name });
  if (error) throw new Error(/not found/.test(error.message) ? L('Мұндай код жоқ немесе сабақ аяқталған.', 'Такого кода нет или урок завершён.') : /full/.test(error.message) ? L('Сабаққа қосылғандар саны шегіне жетті.', 'Достигнут лимит участников урока.') : /bad name/.test(error.message) ? L('Атыңды жаз (40 таңбаға дейін).', 'Напиши имя (до 40 символов).') : L('Қосылу мүмкін болмады. Қайталап көр.', 'Не удалось подключиться. Попробуй ещё раз.'));
  return { pid: data.pid, secret: data.secret, name, title: data.title };
}
export interface StudentState { ended: boolean; title?: string; question: LiveQuestion | null; mine: string | null; joined: boolean }
export async function state(code: string, me: Me | null): Promise<StudentState> {
  const { data, error } = await sb.rpc('live_state', { p_code: code, p_pid: me?.pid ?? null, p_secret: me?.secret ?? null });
  if (error) throw error;
  return data as StudentState;
}
export async function answer(code: string, me: Me, qid: string, a: string, ch?: RealtimeChannel | null) {
  const { data, error } = await sb.rpc('live_answer', { p_code: code, p_pid: me.pid, p_secret: me.secret, p_qid: qid, p_answer: a });
  if (error) throw error;
  if (data) ch?.send({ type: 'broadcast', event: 'a', payload: { t: Date.now() } });
  return !!data;
}
export function studentChannel(code: string, onQuestion: () => void) {
  return sb.channel(`live:${code}`, { config: { broadcast: { self: false } } }).on('broadcast', { event: 'q' }, onQuestion).subscribe();
}
