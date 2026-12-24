import { useEffect, useRef, useState } from 'react';
import { CONFIG } from '../../../app/lib/config';
import { parseNum, type LabTask, type T2, type WorkState } from '../../../shared/labTask';
import type { ExperimentDef } from '../../data/types';
import { sub } from '../../lib/format';
import { useApp, type Session } from '../../lib/store';
import DataTable from '../experiment/DataTable';

/* Сыныпқа берілген жұмыс: оқушының телефоны мен сервер арасы, есептеу беті */
export interface Join { id: string; secret: string; num: number; name: string; done?: boolean }
export interface TaskCtx { code: string; spec: LabTask; join: Join; onDone: () => void; onGone: (why: 'gone' | 'closed') => void }

export const B = (t: T2) => t[useApp.getState().lang === 'ru' ? 1 : 0];
export async function rpc<T>(fn: string, body: object): Promise<T> {
  const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: CONFIG.supabaseKey, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j as { message?: string } | null)?.message || String(r.status));
  return j as T;
}

export const answersOf = (s: Session): Record<string, string> => { try { return JSON.parse(s.conclusion[0] || '{}'); } catch { return {}; } };
export const stateOf = (s: Session): WorkState => ({ hyp: s.hypothesis, rows: s.rows.slice(-20).map((r) => r.values), a: answersOf(s) });
const send = (t: TaskCtx, step: number, s: Session) => rpc<'ok' | 'gone' | 'closed' | 'done'>('lab_save', { p_id: t.join.id, p_secret: t.join.secret, p_step: step, p_state: stateOf(s) });

/** Барысын мұғалімге жіберіп отыру. Желі үзілсе, қайталай береді; өлшеулер телефонда сақтаулы */
export function useSync(task: TaskCtx | undefined, session: Session, step: number) {
  const [off, setOff] = useState(false);
  const ref = useRef(task); ref.current = task;
  useEffect(() => {
    if (!task) return;
    let dead = false, t = 0;
    const go = async () => {
      try {
        const r = await send(task, step, session); if (dead) return;
        setOff(false);
        if (r === 'done') ref.current?.onDone(); else if (r !== 'ok') ref.current?.onGone(r);
      } catch { if (!dead) { setOff(true); t = window.setTimeout(go, 5000); } }
    };
    t = window.setTimeout(go, 900);
    return () => { dead = true; clearTimeout(t); };
  }, [task?.join.id, session, step]); // eslint-disable-line react-hooks/exhaustive-deps
  return off ? B(['Интернет жоқ', 'Нет интернета']) : '';
}

export function Guide({ task, def }: { task: TaskCtx; def: ExperimentDef }) {
  return (
    <>
      <h3>Қалай орындау керек</h3>
      <ol>{task.spec.guide.map((g) => <li key={g[0]}>{B(g)}</li>)}</ol>
      <h3>Формулалар</h3>
      {def.theory.formulas.map((f) => <div key={f.expr} className="formula"><code>{sub(f.expr)}</code><span>{f.note}</span></div>)}
    </>
  );
}

export function Ask({ task, session, def }: { task: TaskCtx; session: Session; def: ExperimentDef }) {
  const patch = useApp((s) => s.patchSession);
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const a = answersOf(session), asks = task.spec.asks(task.join.num);
  const set = (k: string, v: string) => { setErr(''); patch(def.id, { conclusion: [JSON.stringify({ ...a, [k]: v.slice(0, 12) })] }); };
  const submit = async () => {
    const bad = asks.find((q) => !a[q.key] || (!q.options && Number.isNaN(parseNum(a[q.key]))));
    if (bad) { setErr(B(a[bad.key] ? ['Жауапты санмен жазыңыз, мысалы 4,5.', 'Запишите ответ числом, например 4,5.'] : ['Барлық сұраққа жауап беріңіз.', 'Ответьте на все вопросы.'])); return; }
    if (session.rows.length < task.spec.minRows && !confirm(B([`Өлшеу аз: ${session.rows.length}. Сонда да тапсырасыз ба?`, `Измерений мало: ${session.rows.length}. Всё равно сдать?`]))) return;
    setBusy(true);
    try { const r = await send(task, 3, session); if (r === 'ok' || r === 'done') task.onDone(); else task.onGone(r); }
    catch { setErr(B(['Жіберілмеді. Интернетті тексеріп, қайта басыңыз. Жауаптарыңыз сақтаулы.', 'Не отправлено. Проверьте интернет и нажмите ещё раз. Ответы сохранены.'])); }
    setBusy(false);
  };
  return (
    <>
      <DataTable def={def} session={session} compact readOnly />
      {asks.map((q, i) => q.options ? (
        <div className="ask" key={q.key} role="radiogroup" aria-label={B(q.q)}>
          <p>{i + 1}. {B(q.q)}</p>
          <div className="options">{q.options.map((o, k) => <button key={k} role="radio" aria-checked={a[q.key] === String(k)} className={a[q.key] === String(k) ? 'on' : ''} onClick={() => set(q.key, String(k))}>{B(o)}</button>)}</div>
        </div>
      ) : (
        <label className="ask" key={q.key}><p>{i + 1}. {B(q.q)}</p><span><input inputMode="decimal" autoComplete="off" value={a[q.key] ?? ''} onChange={(e) => set(q.key, e.target.value)} />{q.unit && (typeof q.unit === 'string' ? q.unit : B(q.unit))}</span></label>
      ))}
      {err && <p className="ask-err" role="alert">{err}</p>}
      <button className="btn primary lg" disabled={busy} onClick={submit}>{B(['Жұмысты тапсыру', 'Сдать работу'])}</button>
    </>
  );
}
