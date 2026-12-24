import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { STEPS, TASKS, gradeOf } from '../../shared/labTask';
import { L } from '../lib/i18n';
import type { ClassRow } from '../lib/school';
import { T, common, deleteLabTask, deleteWork, giveLab, labUrl, loadLabTasks, loadWorks, mark, type LabTaskRow, type Marked, type WorkRow } from './zert';
import '../ubt/ubt.css';
import './zert.css';

/* «Оқушыларым» → «Зертхана»: сыныпқа тәжірибе беру, барысын тірі көру, нәтижесі */
const kz = (add: number) => new Date(Date.now() + 5 * 36e5 + add * 864e5).toISOString().slice(0, 10);

export default function LabTeacher({ classes, cname }: { classes: ClassRow[]; cname: (id: string | null) => string }) {
  const [sp] = useSearchParams(), want = sp.get('exp') || '', exps = Object.keys(TASKS), byGrade = (x: string) => classes.find((c) => c.grade === (x === want && Number(sp.get('g')) || gradeOf(x)))?.id || classes[0]?.id || '';
  const [list, setList] = useState<LabTaskRow[] | null>(null), [err, setErr] = useState('');
  const [exp, setExp] = useState(() => (TASKS[want] ? want : exps.find((x) => classes.some((c) => c.grade === gradeOf(x))) || exps[0])), [cls, setCls] = useState(() => byGrade(exp)), [due, setDue] = useState(kz(0));
  const [busy, setBusy] = useState(false), [open, setOpen] = useState<string | null>(null), [wall, setWall] = useState<string | null>(null), [ok, setOk] = useState('');
  const [works, setWorks] = useState<WorkRow[]>([]), [lost, setLost] = useState(false);
  const load = async () => { try { const l = await loadLabTasks(); setList(l); setErr(''); return l; } catch { setErr(L('Деректер жүктелмеді.', 'Данные не загрузились.')); return []; } };
  useEffect(() => { void load(); }, []);
  const at = wall || open;
  const pull = async (id: string) => { try { const w = await loadWorks(id); setWorks(w); setLost(false); } catch { setLost(true); } };
  useEffect(() => {
    if (!at) return;
    let dead = false, t = 0; setWorks((w) => w.filter((x) => x.task_id === at));
    const go = async () => { if (!document.hidden) { try { const w = await loadWorks(at); if (dead) return; setWorks(w); setLost(false); } catch { if (!dead) setLost(true); } } if (!dead) t = window.setTimeout(go, 4000); };
    void go(); return () => { dead = true; clearTimeout(t); };
  }, [at]);
  const give = async () => {
    setBusy(true); setErr('');
    try { const code = await giveLab(exp, cls || null, due), t = (await load()).find((x) => x.code === code); if (t) { setOpen(t.id); setWall(t.id); } }
    catch { setErr(L('Жұмыс берілмеді. Интернетті тексеріңіз.', 'Работа не выдана. Проверьте интернет.')); }
    setBusy(false);
  };
  const copy = async (u: string) => { try { await navigator.clipboard.writeText(u); setOk(u); setTimeout(() => setOk(''), 2000); } catch { prompt(L('Сілтеме', 'Ссылка'), u); } };
  const del = async (q: string, f: () => Promise<void>) => { if (!confirm(q)) return; try { await f(); } catch { alert(L('Өшірілмеді.', 'Не удалено.')); } };
  const wt = list?.find((t) => t.id === wall), roster = (id: string | null) => classes.find((c) => c.id === id)?.students || [];
  return (
    <section className="sch__sec">
      <div className="ub-give">
        <div><h2 className="t-headline">{L('Сыныпқа зертханалық жұмыс беру', 'Дать классу лабораторную работу')}</h2><p className="t-muted">{L('Тақтаға QR шығады. Оқушы телефонымен ашып, өз нұсқасын орындайды, тіркелмейді.', 'На доске появится QR. Ученик открывает его телефоном и выполняет свой вариант без регистрации.')}</p></div>
        <div className="ub-give__f">
          <label className="field"><span>{L('Жұмыс', 'Работа')}</span><select className="input" value={exp} onChange={(e) => { setExp(e.target.value); setCls(byGrade(e.target.value)); }}>{[7, 8, 9, 10, 11].map((g) => <optgroup key={g} label={L(`${g}-сынып`, `${g} класс`)}>{exps.filter((x) => gradeOf(x) === g).map((x) => <option key={x} value={x}>{T(TASKS[x].title)}</option>)}</optgroup>)}</select></label>
          <label className="field"><span>{L('Сынып', 'Класс')}</span><select className="input" value={cls} onChange={(e) => setCls(e.target.value)}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="">{L('Тізімсіз', 'Без списка')}</option></select></label>
          <label className="field"><span>{L('Соңғы күні', 'Последний день')}</span><input className="input" type="date" min={kz(0)} max={kz(60)} value={due} onChange={(e) => setDue(e.target.value)} /></label>
        </div>
        <div><button type="button" className="btn btn--primary" disabled={busy || !due} onClick={give}>{L('Сыныпқа беру', 'Дать классу')}</button></div>
        {err && <p className="sch__err" role="alert">{err}</p>}
      </div>
      {list?.map((t) => {
        const on = open === t.id, ms = on ? mark(t.exp, works.filter((w) => w.task_id === t.id)) : [], u = labUrl(t.code);
        return (
          <article key={t.id} className={`sch__row${on ? ' is-open' : ''}`}>
            <button type="button" className="sch__head" aria-expanded={on} onClick={() => setOpen(on ? null : t.id)}><span><small>{L('соңғы күні', 'до')} {t.due.split('-').reverse().join('.')} · {cname(t.class_id)}</small><b>{T(TASKS[t.exp].title)}</b></span>{on && <em className="tabular">{L('тапсырды', 'сдали')}: {ms.filter((m) => m.done).length}</em>}</button>
            {on && <div className="sch__body">
              {lost && <p className="sch__err" role="status">{L('Байланыс жоқ, деректер ескі болуы мүмкін.', 'Нет связи, данные могут быть устаревшими.')}</p>}
              {ms.length ? <Results t={t} ms={ms} onDel={(m) => del(L(`${m.w.name}: жұмысы өшірілсін бе? Содан кейін қайта бастай алады.`, `Удалить работу: ${m.w.name}? После этого можно начать заново.`), async () => { await deleteWork(m.w.id); await pull(t.id); })} />
                : <p className="t-muted">{L('Әзірге ешкім кірген жоқ.', 'Пока никто не вошёл.')}</p>}
              <div className="sch__btns">
                {t.due >= kz(0) && <button type="button" className="btn btn--primary" onClick={() => setWall(t.id)}>{L('Тақтаға шығару', 'Показать на доске')}</button>}
                <button type="button" className="btn" onClick={() => copy(u)}>{ok === u ? L('Көшірілді', 'Скопировано') : L('Сілтемені көшіру', 'Скопировать ссылку')}</button>
                <button type="button" className="btn btn--danger" onClick={() => del(L('Жұмыс оқушылардың нәтижесімен бірге өшірілсін бе?', 'Удалить работу вместе с результатами учеников?'), async () => { await deleteLabTask(t.id); setOpen(null); await load(); })}>{L('Өшіру', 'Удалить')}</button>
              </div>
            </div>}
          </article>
        );
      })}
      {wt && <Wall t={wt} ws={works.filter((w) => w.task_id === wt.id)} names={roster(wt.class_id)} lost={lost} onClose={() => setWall(null)} />}
    </section>
  );
}

function Results({ t, ms, onDel }: { t: LabTaskRow; ms: Marked[]; onDel: (m: Marked) => void }) {
  const [all, setAll] = useState(false);
  const done = ms.filter((m) => m.done), bad = common(ms), head = ms[0].items;
  return (
    <>
      {done.length > 0 && <p>{L('Орташа ұпай', 'Средний балл')}: <b>{(done.reduce((s, m) => s + m.score, 0) / done.length).toFixed(1).replace('.', ',')} / 10</b></p>}
      {bad.length > 0 && <><h3>{L('Ортақ қателер', 'Частые ошибки')}</h3><ul>{bad.slice(0, 4).map((b) => <li key={b.note[0]}>{T(b.note)}: <b>{b.names.length}</b> <span className="t-muted">({b.names.slice(0, 6).join(', ')}{b.names.length > 6 ? '…' : ''})</span></li>)}</ul></>}
      <div className="sch__tbl"><table className="zt-t"><thead><tr><th>{L('Оқушы', 'Ученик')}</th>{head.map((x) => <th key={x.label[0]}>{T(x.label)}</th>)}<th>{L('Ұпай', 'Балл')}</th><th /></tr></thead>
        <tbody>{ms.map((m) => (
          <tr key={m.w.id}><th scope="row">{m.w.name}{all && <small>{T(TASKS[t.exp].key(m.w.num))}</small>}</th>
            {m.done ? <>{m.items.map((x) => <td key={x.label[0]} className={x.got === x.max ? 'ok' : 'no'}>{x.got} / {x.max}{all && x.note && x.got < x.max && <small>{T(x.note)}</small>}</td>)}<td><b>{m.score}</b></td></>
              : <td colSpan={head.length + 1} className="zt-now">{T(STEPS[m.w.step])}{m.w.step === 1 ? ` · ${m.w.state.rows?.length || 0} / ${TASKS[t.exp].minRows}` : ''}</td>}
            <td><button type="button" className="link" onClick={() => onDel(m)}>{L('Өшіру', 'Удалить')}</button></td></tr>
        ))}</tbody></table></div>
      <div><button type="button" className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? L('Түсіндірмені жасыру', 'Скрыть пояснения') : L('Қателері мен нұсқаларын көрсету', 'Показать ошибки и варианты')}</button></div>
      <p className="t-small">{L('Ұпайды жүйе ұсынады, бағаны өзіңіз қоясыз.', 'Балл предлагает система, оценку ставите вы.')}</p>
    </>
  );
}

/** Тақтадағы көрініс: QR және кім қай кезеңде. Ұпай мен қате мұнда көрсетілмейді — оны тек мұғалім көреді */
function Wall({ t, ws, names, lost, onClose }: { t: LabTaskRow; ws: WorkRow[]; names: { n: number; name: string }[]; lost: boolean; onClose: () => void }) {
  const [img, setImg] = useState(''), u = labUrl(t.code), min = TASKS[t.exp].minRows;
  useEffect(() => { void import('qrcode').then((m) => m.default.toDataURL(u, { margin: 1, width: 720 })).then(setImg).catch(() => {}); }, [u]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', f); document.body.style.overflow = 'hidden'; return () => { removeEventListener('keydown', f); document.body.style.overflow = ''; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const by = new Map(ws.map((w) => [w.num, w])), list = [...names.map((s) => ({ n: s.n, name: s.name, w: by.get(s.n) })), ...ws.filter((w) => !names.some((s) => s.n === w.num)).map((w) => ({ n: w.num, name: w.name, w: w as WorkRow | undefined }))];
  const fill = (w?: WorkRow) => (!w ? 0 : w.step === 3 ? 100 : w.step === 2 ? 80 : w.step === 1 ? 15 + (55 * Math.min(w.state.rows?.length || 0, min)) / min : 6);
  return (
    <div className="zt" role="dialog" aria-modal="true" aria-label={L('Тақтадағы көрініс', 'Вид на доске')}>
      <header><h2>{T(TASKS[t.exp].title)}</h2>{lost && <span className="sch__err">{L('Байланыс жоқ', 'Нет связи')}</span>}<b className="tabular">{L('Тапсырды', 'Сдали')}: {ws.filter((w) => w.step === 3).length} / {Math.max(list.length, ws.length)}</b><button type="button" className="btn" onClick={onClose}>{L('Жабу', 'Закрыть')}</button></header>
      <div className="zt__in">
        <div className="zt__qr">{img && <img src={img} alt="QR-код" />}<p>{L('Телефон камерасымен ашыңдар', 'Откройте камерой телефона')}</p></div>
        {list.length ? <ul className={`zt__l${list.length > 24 ? ' many' : ''}`}>{list.map((x) => (
          <li key={x.n} className={x.w?.step === 3 ? 'ok' : x.w ? 'on' : ''}><b>{x.name}</b><span>{!x.w ? '' : x.w.step === 1 ? `${T(STEPS[1])} ${Math.min(x.w.state.rows?.length || 0, 99)} / ${min}` : T(STEPS[x.w.step])}</span><i><u style={{ width: fill(x.w) + '%' }} /></i></li>
        ))}</ul> : <p className="zt__e">{L('Кірген оқушылар осы жерде көрінеді.', 'Здесь появятся вошедшие ученики.')}</p>}
      </div>
    </div>
  );
}
