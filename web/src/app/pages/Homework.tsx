import { useEffect, useState, type FormEvent } from 'react';
import { Mark } from '../ui/icons';
import { Note } from '../ui/kit';
import { LangSwitch } from '../ui/Layout';
import { L } from '../lib/i18n';
import { hwGet, hwSubmit, type HwView } from '../lib/school';
import './school.css';

/** /h?c=код — үй тапсырмасы: оқушы тіркелусіз орындайды, жүйе өзі тексереді. Бір рет тапсырылады */
type Done = { score: number; total: number; wrong: number[] };
export default function Homework() {
  const [code] = useState(() => (new URLSearchParams(location.search).get('c') || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
  const [h, setH] = useState<HwView | null | undefined>(undefined);
  const [name, setName] = useState(() => { try { return localStorage.getItem('fs-live-name') || ''; } catch { return ''; } });
  const [ans, setAns] = useState<Record<number, string>>(() => { try { return JSON.parse(localStorage.getItem('fs-hw-draft-' + code) || '{}'); } catch { return {}; } });
  const [done, setDone] = useState<Done | null>(() => { try { return JSON.parse(localStorage.getItem('fs-hw-' + code) || 'null'); } catch { return null; } });
  const [err, setErr] = useState(''), [net, setNet] = useState(false), [busy, setBusy] = useState(false);
  const load = () => { setNet(false); hwGet(code).then(setH).catch(() => setNet(true)); };
  useEffect(() => { document.title = L('Үй тапсырмасы · SABAQTAS', 'Домашнее задание · SABAQTAS'); load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (i: number, o: string) => { const n = { ...ans, [i]: o }; setAns(n); try { localStorage.setItem('fs-hw-draft-' + code, JSON.stringify(n)); } catch { /* */ } };
  const left = h ? h.questions.filter((_, i) => !ans[i]).length : 0;
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!h) return;
    if (left) { const f = h.questions.findIndex((_, i) => !ans[i]); document.querySelectorAll('.hw__form fieldset')[f]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); setErr(L(`Тағы ${left} сұраққа жауап бер.`, `Ответь ещё на вопросы: ${left}.`)); return; }
    setBusy(true); setErr('');
    try {
      const r = await hwSubmit(code, name.trim(), h.questions.map((_, i) => ans[i]));
      if ('error' in r) setErr(r.error.includes('already') ? L('Бұл атпен жұмыс тапсырылған. Басқа оқушы болсаң, тегіңді толық жаз.', 'Работа с таким именем уже сдана. Если это не ты, напиши фамилию полностью.')
        : r.error.includes('closed') ? L('Тапсырманың мерзімі өтті.', 'Срок задания истёк.')
        : r.error.includes('bad name') ? L('Атың мен тегіңді жаз.', 'Напиши имя и фамилию.') : L('Жіберілмеді. Қайталап көр.', 'Не отправлено. Попробуй ещё раз.'));
      else { setDone(r); try { localStorage.setItem('fs-hw-' + code, JSON.stringify(r)); localStorage.setItem('fs-live-name', name.trim()); localStorage.removeItem('fs-hw-draft-' + code); } catch { /* */ } scrollTo(0, 0); }
    } catch { setErr(L('Желі қатесі. Жауаптарың сақталды, қайталап көр.', 'Ошибка сети. Ответы сохранены, попробуй ещё раз.')); }
    setBusy(false);
  };
  return (
    <div className="join">
      <header className="join__top"><Mark /><span>SABAQTAS</span><LangSwitch className="lswitch--join" /></header>
      <main className="join__main hw">
        {net ? <div className="join__card join__wait"><h2>{L('Интернет жоқ', 'Нет интернета')}</h2><button className="btn btn--primary" type="button" onClick={load}>{L('Қайталау', 'Повторить')}</button></div>
          : h === undefined ? <div className="join__card join__wait"><div className="join__spin" /></div>
          : !h ? <div className="join__card join__wait"><h2>{L('Тапсырма табылмады', 'Задание не найдено')}</h2><p className="t-muted">{L('Сілтемені мұғалімнен қайта сұра.', 'Попроси у учителя ссылку ещё раз.')}</p></div>
          : <>
            <div className="join__card hw__head"><small>{L('Үй тапсырмасы', 'Домашнее задание')} · {L('мерзімі', 'срок')} {h.due.slice(0, 10).split('-').reverse().join('.')}</small><h1>{h.title}</h1>{h.note && <p className="hw__note">{h.note}</p>}</div>
            {done && <div className="join__card join__wait"><h2>{L('Жұмысың қабылданды', 'Работа принята')}</h2><div className="join__final"><b>{done.score}</b><span>/ {done.total}</span></div>
              {done.wrong.length > 0 && <p>{L('Қате сұрақтар', 'Ошибки в вопросах')}: <b>{done.wrong.join(', ')}</b>. {L('Осыларды қайталап шық.', 'Повтори эти темы.')}</p>}</div>}
            {!done && h.closed && <div className="join__card join__wait"><h2>{L('Тапсырманың мерзімі өтті', 'Срок задания истёк')}</h2></div>}
            {!done && !h.closed && (
              <form className="hw__form" onSubmit={submit}>
                <label className="join__card field"><span>{L('Атың және тегің', 'Имя и фамилия')}</span><input className="input" maxLength={40} required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('Айгүл С.', 'Айгуль С.')} /></label>
                {h.questions.map((q, i) => (
                  <fieldset key={i} className="join__card join__q" aria-label={`${i + 1}`}><p className="join__qtext">{i + 1}. {q.text}</p>
                    <div className="join__opts">{q.options.map((o, k) => <button key={o} type="button" aria-pressed={ans[i] === o} className={`join__opt${ans[i] === o ? ' join__opt--on' : ''}`} onClick={() => pick(i, o)}><b className="join__let">{'ABCDEF'[k]}</b><span className="join__otx">{o}</span></button>)}</div>
                  </fieldset>
                ))}
                <Note>{err}</Note>
                <button className="btn btn--lg btn--primary btn--block" type="submit" disabled={busy || !name.trim()}>{left ? L(`Тапсыру · ${left} сұрақ қалды`, `Сдать · осталось: ${left}`) : L('Тапсыру', 'Сдать работу')}</button>
                <p className="t-small hw__once">{L('Жұмыс бір рет тапсырылады.', 'Работа сдаётся один раз.')}</p>
              </form>
            )}
          </>}
      </main>
    </div>
  );
}
