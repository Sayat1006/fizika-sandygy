import { useEffect, useState } from 'react';
import { L } from '../lib/i18n';
import type { ClassRow } from '../lib/school';
import { TOPICS, WEAK, assign, byTopic, deleteResult, deleteTask, loadTasks, taskUrl, topicName, type ResultRow, type TaskRow } from './ubt';
import './ubt.css';

/* «Оқушыларым» → «ҰБТ»: сыныпқа жұмыс беру және кім қай тақырыптан қиналатынын көру */
const kz = (add: number) => new Date(Date.now() + 5 * 36e5 + add * 864e5).toISOString().slice(0, 10);
const pct = (k: number) => Math.round(k * 100) + '%';

export default function UbtTeacher({ classes, cname }: { classes: ClassRow[]; cname: (id: string | null) => string }) {
  const [d, setD] = useState<{ list: TaskRow[]; results: ResultRow[] } | null>(null), [err, setErr] = useState('');
  const [what, setWhat] = useState('t1'), [count, setCount] = useState(10), [cls, setCls] = useState(classes[0]?.id || ''), [due, setDue] = useState(kz(3));
  const [url, setUrl] = useState(''), [ok, setOk] = useState(''), [busy, setBusy] = useState(false), [open, setOpen] = useState<string | null>(null);
  const load = async () => { try { setD(await loadTasks()); setErr(''); } catch { setErr(L('Деректер жүктелмеді.', 'Данные не загрузились.')); } };
  useEffect(() => { void load(); }, []);
  const copy = async (u: string) => { try { await navigator.clipboard.writeText(u); setOk(u); setTimeout(() => setOk(''), 2000); } catch { /* сілтеме экранда тұр */ } };
  const give = async () => {
    setBusy(true); setErr(''); setUrl('');
    try {
      const n = +what.slice(1), base = { cls: cls || null, due };
      const code = await assign(what === 'all' ? { ...base, title: L('ҰБТ: барлық тақырып', 'ЕНТ: все темы'), topics: TOPICS.map((_, i) => i + 1), count: 25 } : what[0] === 'v' ? { ...base, title: L(`ҰБТ: ${n}-нұсқа`, `ЕНТ: вариант ${n}`), variant: n } : { ...base, title: L('ҰБТ: ', 'ЕНТ: ') + topicName(n), topics: [n], count });
      setUrl(taskUrl(code)); void load();
    } catch { setErr(L('Сілтеме жасалмады. Интернет пен мерзімді тексеріңіз.', 'Ссылка не создана. Проверьте интернет и срок.')); }
    setBusy(false);
  };
  const del = async (q: string, f: () => Promise<void>) => { if (!confirm(q)) return; try { await f(); await load(); } catch { alert(L('Өшірілмеді.', 'Не удалено.')); } };
  return (
    <section className="sch__sec">
      <div className="ub-give">
        <div><h2 className="t-headline">{L('Сыныпқа ҰБТ жұмысын беру', 'Дать классу работу ЕНТ')}</h2><p className="t-muted">{L('Сілтемені сынып чатына жібересіз. Оқушы тіркелмей шығарады, жүйе өзі тексереді.', 'Отправьте ссылку в чат класса. Ученики решают без регистрации, система проверяет сама. Вопросы пока на казахском языке.')} <a className="link" href="/ubt" target="_blank" rel="noopener">{L('Оқушы қалай көреді', 'Как это видит ученик')}</a></p></div>
        <div className="ub-give__f">
          <label className="field"><span>{L('Не береміз', 'Что даём')}</span><select className="input" value={what} onChange={(e) => setWhat(e.target.value)}>
            <option value="all">{L('Әр тақырыптан бір сұрақ (25)', 'По одному вопросу на тему (25)')}</option>
            <optgroup label={L('Тақырып', 'Тема')}>{TOPICS.map((_, i) => <option key={i} value={`t${i + 1}`}>{topicName(i + 1)}</option>)}</optgroup>
            <optgroup label={L('Толық нұсқа, 40 тапсырма', 'Полный вариант, 40 заданий')}>{Array.from({ length: 20 }, (_, i) => <option key={i} value={`v${i + 1}`}>{L(`${i + 1}-нұсқа`, `Вариант ${i + 1}`)}</option>)}</optgroup></select></label>
          {what[0] === 't' && <label className="field"><span>{L('Сұрақ саны', 'Вопросов')}</span><select className="input" value={count} onChange={(e) => setCount(+e.target.value)}>{[5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}</select></label>}
          <label className="field"><span>{L('Сынып', 'Класс')}</span><select className="input" value={cls} onChange={(e) => setCls(e.target.value)}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="">{L('Тізімсіз', 'Без списка')}</option></select></label>
          <label className="field"><span>{L('Мерзімі', 'Срок')}</span><input className="input" type="date" min={kz(0)} max={kz(60)} value={due} onChange={(e) => setDue(e.target.value)} /></label>
        </div>
        {url ? <div className="ub-link" role="status"><code>{url}</code><button type="button" className="btn btn--primary" onClick={() => copy(url)}>{ok === url ? L('Көшірілді', 'Скопировано') : L('Сілтемені көшіру', 'Скопировать ссылку')}</button><button type="button" className="btn" onClick={() => setUrl('')}>{L('Тағы біреу', 'Ещё одну')}</button></div>
          : <div><button type="button" className="btn btn--primary" disabled={busy || !due} onClick={give}>{L('Сілтеме жасау', 'Создать ссылку')}</button></div>}
        {err && <p className="sch__err" role="alert">{err}</p>}
      </div>
      {d?.list.map((t) => {
        const rs = d.results.filter((r) => r.task_id === t.id), n = classes.find((c) => c.id === t.class_id)?.students.length, many = new Set(t.topics).size > 1;
        const max = rs[0]?.maxes || [], all = byTopic(t.topics, t.topics.map((_, i) => rs.reduce((s, r) => s + (r.points[i] || 0), 0)), t.topics.map((_, i) => (max[i] || 0) * rs.length)), avg = rs.length ? rs.reduce((s, r) => s + r.score / r.total, 0) / rs.length : 0;
        return (
          <article key={t.id} className={`sch__row${open === t.id ? ' is-open' : ''}`}>
            <button type="button" className="sch__head" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}><span><small>{L('мерзімі', 'срок')} {t.due.split('-').reverse().join('.')} · {cname(t.class_id)}</small><b>{t.title}</b></span><em className="tabular">{rs.length}{n ? ` / ${n}` : ''} {L('тапсырды', 'сдали')}</em></button>
            {open === t.id && <div className="sch__body">
              {!rs.length ? <p className="t-muted">{L('Әзірге ешкім тапсырған жоқ.', 'Пока никто не сдал.')}</p> : <>
                <p>{L('Сыныптың орташа нәтижесі', 'Средний результат класса')}: <b>{pct(avg)}</b></p>
                {many && <><h3>{L('Ең қиын тақырыптар', 'Самые сложные темы')}</h3><ul className="ub-tl">{all.slice(0, 6).map((x) => <li key={x.t}><div><span>{topicName(x.t)}</span><em>{pct(x.k)}</em><div className={`ub-bar${x.k < WEAK ? ' low' : ''}`}><i style={{ width: pct(x.k) }} /></div></div></li>)}</ul></>}
                <h3>{L('Оқушылар', 'Ученики')}</h3>
                <div className="sch__tbl"><table><thead><tr><th>{L('Оқушы', 'Ученик')}</th><th>{L('Ұпай', 'Баллы')}</th>{many && <th>{L('Қиналған тақырыптары', 'Сложные темы')}</th>}<th /></tr></thead><tbody>{rs.map((r) => { const w = byTopic(t.topics, r.points, r.maxes).filter((x) => x.k < 0.5); return (
                  <tr key={r.id}><th scope="row">{r.name}</th><td className="tabular">{r.score} / {r.total}</td>{many && <td style={{ whiteSpace: 'normal', textAlign: 'left', minWidth: 260 }}>{w.length ? w.slice(0, 3).map((x) => topicName(x.t)).join('; ') + (w.length > 3 ? L(` және тағы ${w.length - 3}`, ` и ещё ${w.length - 3}`) : '') : '—'}</td>}
                    <td><button type="button" className="link" onClick={() => del(L(`${r.name}: жұмысы өшірілсін бе? Содан кейін қайта тапсыра алады.`, `Удалить работу: ${r.name}? После этого можно сдать заново.`), () => deleteResult(r.id))}>{L('Өшіру', 'Удалить')}</button></td></tr>); })}</tbody></table></div>
              </>}
              <div className="sch__btns"><button type="button" className="btn btn--primary" onClick={() => copy(taskUrl(t.code))}>{ok === taskUrl(t.code) ? L('Көшірілді', 'Скопировано') : L('Сілтемені көшіру', 'Скопировать ссылку')}</button><button type="button" className="btn btn--danger" onClick={() => del(L('Жұмыс оқушылардың нәтижесімен бірге өшірілсін бе?', 'Удалить работу вместе с результатами учеников?'), () => deleteTask(t.id))}>{L('Өшіру', 'Удалить')}</button></div>
            </div>}
          </article>
        );
      })}
    </section>
  );
}
