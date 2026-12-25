import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { answer, forgetMe, isCorrect, join, loadMe, saveMe, state, studentChannel, type LiveQuestion, type Me, type StudentState } from '../lib/live';
import { IcDone, Mark } from '../ui/icons';
import { Note } from '../ui/kit';
import { LangSwitch } from '../ui/Layout';
import { L } from '../lib/i18n';

/** /s — оқушы телефоннан сабаққа қосылады (тіркелусіз): код + аты → мұғалімнің сұрақтарына жауап */
export default function Join() {
  const [code, setCode] = useState(() => (new URLSearchParams(location.search).get('c') || '').replace(/\D/g, '').slice(0, 6));
  const [me, setMe] = useState<Me | null>(() => (code.length === 6 ? loadMe(code) : null));
  const [title, setTitle] = useState('');
  useEffect(() => { document.title = L('Сабаққа қосылу · SABAQTAS', 'Подключиться к уроку · SABAQTAS'); }, []);
  const leave = useCallback(() => { forgetMe(code); setMe(null); }, [code]);
  return (
    <div className="join">
      <header className="join__top"><Mark /><span>SABAQTAS</span>{me ? <b>{me.name}</b> : <LangSwitch className="lswitch--join" />}</header>
      <main className="join__main">
        {me ? <Room code={code} me={me} title={title} onLeave={leave} />
          : <Enter code={code} setCode={setCode} onJoined={(m, t) => { saveMe(code, m); setMe(m); setTitle(t); }} />}
      </main>
    </div>
  );
}

function Enter({ code, setCode, onJoined }: { code: string; setCode: (c: string) => void; onJoined: (m: Me, title: string) => void }) {
  const who = new URLSearchParams(location.search).get('m'), pair = who === 'pair', team = who === 'team';
  const [name, setName] = useState(() => { if (pair || team) return ''; try { return localStorage.getItem('fs-live-name') || ''; } catch { return ''; } });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await join(code, name.trim());
      if (!pair && !team) try { localStorage.setItem('fs-live-name', name.trim()); } catch { /* */ }
      onJoined({ pid: r.pid, secret: r.secret, name: name.trim() }, r.title);
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  return (
    <form className="join__card form" onSubmit={submit}>
      <h1>{L('Сабаққа қосылу', 'Подключиться к уроку')}</h1>
      <p className="t-muted">{team ? L('Бір топқа бір телефон жетеді.', 'На группу достаточно одного телефона.') : pair ? L('Екеуіңе бір телефон жетеді.', 'На двоих достаточно одного телефона.') : L('Тақтадағы кодты және атыңды жаз.', 'Введи код с доски и своё имя.')}</p>
      <label className="field"><span>{L('Код', 'Код')}</span>
        <input className="input join__code" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required pattern="[0-9]{6}" /></label>
      <label className="field"><span>{team ? L('Топтың атауы', 'Название группы') : pair ? L('Екеуіңнің атың', 'Ваши имена') : L('Атың және тегің', 'Имя и фамилия')}</span>
        <input className="input" autoComplete={pair || team ? 'off' : 'name'} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} required placeholder={team ? L('Сұңқарлар', 'Соколы') : pair ? L('Айгүл мен Арман', 'Айгуль и Арман') : L('Айгүл С.', 'Айгуль С.')} /></label>
      <Note>{err}</Note>
      <button className="btn btn--lg btn--primary btn--block" type="submit" disabled={busy || code.length !== 6 || !name.trim()}>{L('Қосылу', 'Подключиться')}</button>
    </form>
  );
}

/** Дұрыс жауапқа қысқа қуаныш */
function Burst() {
  return <i className="join__burst" aria-hidden>{Array.from({ length: 18 }, (_, k) => <em key={k} style={{ ['--a' as string]: `${k * 20}deg`, ['--r' as string]: `${70 + (k % 3) * 34}px`, background: ['#0a84ff', '#f5b800', '#30d158', '#ff375f', '#bf5af2'][k % 5] }} />)}</i>;
}

/** Командалық жарыс: ұпайлар, өз командасы белгіленген */
function Race({ r, pid }: { r: NonNullable<LiveQuestion['race']>; pid: string }) {
  const mine = r.who[pid], top = Math.max(1, ...r.teams.map((t) => t[1]));
  const place = mine === undefined ? 0 : 1 + r.teams.filter((t) => t[1] > r.teams[mine][1]).length;
  return (
    <div className="join__race">
      {place > 0 && <p>{L(`Командаң ${place}-орында`, `Твоя команда на ${place}-м месте`)}</p>}
      {r.teams.map(([name, s, c], i) => <div key={name} className={i === mine ? 'me' : ''}><span>{name}</span><i><em style={{ width: `${(s / top) * 100}%`, background: c }} /></i><b className="tabular">{s}</b></div>)}
    </div>
  );
}

function Room({ code, me, title, onLeave }: { code: string; me: Me; title: string; onLeave: () => void }) {
  const [st, setSt] = useState<StudentState | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const ch = useRef<RealtimeChannel | null>(null);
  const qid = st?.question?.id;
  // Оқушының өз нәтижесі: жауабы ашылған әр сұрақ — дұрыс/қате (құрылғыда сақталады)
  const [score, setScore] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem('fs-live-score-' + code) || '{}'); } catch { return {}; } });
  useEffect(() => {
    const q = st?.question;
    if (!q?.reveal || !q.correct || q.id in score) return;
    const next = { ...score, [q.id]: !!st?.mine && isCorrect(q, st.mine) === true };
    setScore(next); try { localStorage.setItem('fs-live-score-' + code, JSON.stringify(next)); } catch { /* */ }
  }, [st]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = Object.keys(score).length, good = Object.values(score).filter(Boolean).length;
  const chip = total > 0 && <p className="join__score">{L('Нәтижең', 'Твой результат')}: <b>{good}</b> / {total} {L('дұрыс', 'верно')}</p>;

  const refresh = useCallback(async () => {
    try { const s = await state(code, me); setSt(s); if (!s.ended && !s.joined) onLeave(); } catch { /* желі — келесі жолы */ }
  }, [code, me, onLeave]);
  useEffect(() => {
    void refresh();
    ch.current = studentChannel(code, () => void refresh());
    const t = setInterval(() => { if (!document.hidden) void refresh(); }, 4000); // хабар келмей қалса
    const v = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); void ch.current?.unsubscribe(); };
  }, [code, refresh]);
  useEffect(() => { setDraft(''); setErr(''); }, [qid]);

  const send = async (a: string) => {
    if (!st?.question) return;
    setSending(true); setErr('');
    try {
      const ok = await answer(code, me, st.question.id, a, ch.current);
      if (ok) { setSt({ ...st, mine: a }); if ('vibrate' in navigator) navigator.vibrate?.(30); }
      else { setErr(L('Жауап қабылданбады: сұрақ жабылған болуы мүмкін.', 'Ответ не принят: возможно, вопрос уже закрыт.')); void refresh(); }
    } catch { setErr(L('Желі қатесі. Қайталап көр.', 'Ошибка сети. Попробуй ещё раз.')); }
    setSending(false);
  };

  if (!st) return <div className="join__card join__wait"><div className="join__spin" /><p>{L('Қосылып жатыр…', 'Подключение…')}</p></div>;
  if (st.ended) return (
    <div className="join__card join__wait"><h2>{L('Сабақ аяқталды', 'Урок завершён')}</h2>
      {total > 0 && <div className="join__final"><b>{good}</b><span>/ {total}</span><p>{good === total ? L('Керемет! Бәрі дұрыс!', 'Отлично! Всё верно!') : good >= total / 2 ? L('Жақсы нәтиже! Жарайсың!', 'Хороший результат! Молодец!') : L('Келесі жолы міндетті түрде шығады!', 'В следующий раз обязательно получится!')}</p></div>}
      <p className="t-muted">{L('Қатысқаның үшін рахмет!', 'Спасибо за участие!')}</p></div>
  );
  const q = st.question;
  if (!q) return (
    <div className="join__card join__wait">
      <span className="join__live"><i />{L('Қосылды', 'Подключён')}</span>
      {(st.title || title) && <h2>{st.title || title}</h2>}
      <p className="t-muted">{L('Мұғалім сұрақ жібергенде осы жерде шығады.', 'Когда учитель отправит вопрос, он появится здесь.')}</p>{chip}
    </div>
  );

  const ok = q.reveal && st.mine ? isCorrect(q, st.mine) : null, shot = q.reveal ? q.game?.res?.[me.pid] : undefined;
  return (
    <div className="join__card join__q">
      <p className="join__qtext">{q.game?.text ? L(...q.game.text) : q.text}</p>
      {q.kind === 'choice' ? (
        <div className={`join__opts${(q.options?.length || 0) > 3 && q.options!.every((o) => o.length <= 5) ? ' join__opts--grid' : ''}`}>
          {q.options?.map((o, k) => {
            const picked = st.mine === o, right = q.reveal && q.correct === o;
            return <button key={o} type="button" disabled={!q.open || sending} aria-pressed={picked}
              className={`join__opt${picked ? ' join__opt--on' : ''}${right ? ' join__opt--ok' : ''}${q.reveal && picked && !right ? ' join__opt--bad' : ''}`} onClick={() => send(o)}>{(q.options?.length || 0) > 2 && o.length > 1 && <b className={`join__let join__let--${k}`}>{'ABCDEF'[k]}</b>}<span className="join__otx">{o}</span>{picked && !q.reveal && <IcDone className="join__tick" />}</button>;
          })}
        </div>
      ) : q.game?.skip?.includes(me.pid) ? <p className="join__sent"><b>{L('Сенікі дәл шықты!', 'У тебя уже верно!')}</b> {L('Қалғандары есебін түзетіп жатыр, тақтаға қара.', 'Остальные исправляют решение, смотри на доску.')}</p> : q.game && !q.open ? st.mine && <p className="join__sent">{L('Жауабың', 'Твой ответ')}: <b>{st.mine} {L(...q.game.unit)}</b></p> : (
        <>{q.game?.note?.[me.pid] && <p className="join__sent">{L('Алдыңғы жауабың', 'Прошлый ответ')}: <b>{L(...q.game.note[me.pid])}.</b> {L('Есебіңді түзет.', 'Исправь решение.')}</p>}<form className="form" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) void send(draft.trim()); }}>
          <input className="input join__text" inputMode={q.kind === 'number' ? 'decimal' : 'text'} maxLength={200} value={draft} disabled={!q.open}
            onChange={(e) => setDraft(e.target.value)} placeholder={st.mine ? `${L('Жауабың', 'Твой ответ')}: ${st.mine}` : q.game ? `${L('Жауабың', 'Ответ')}${q.game.unit[0] ? `, ${L(...q.game.unit)}` : ''}` : q.kind === 'number' ? L('Мысалы: 2,5', 'Например: 2,5') : L('Жауабың', 'Твой ответ')} />
          <button className="btn btn--lg btn--primary btn--block" type="submit" disabled={!q.open || sending || !draft.trim()}>{st.mine ? L('Жаңарту', 'Обновить') : L('Жіберу', 'Отправить')}</button>
        </form></>
      )}
      <Note>{err}</Note>
      {st.mine && !q.reveal && !(q.game && !q.open) && <p className="join__sent">✓ {L('Жауабың қабылданды', 'Ответ принят')}{q.open ? L('. Өзгертуге болады.', '. Можно изменить.') : '.'}</p>}
      {shot && (
        <div className={`join__res${shot[0] === 100 ? ' join__res--ok' : ''}`}>{L(...shot[3])}{shot[0] === 100 && <Burst key={q.id} />}
          <span>+{shot[0]} {L('ұпай', 'очков')} · {L('барлығы', 'всего')} <b>{shot[1]}</b> · <b>{L(`${shot[2]}-орын`, `${shot[2]} место`)}</b></span>
          {q.game?.ans && <span>{L('Дұрыс жауап', 'Правильный ответ')}: <b>{L(...q.game.ans)}</b></span>}
        </div>
      )}
      {q.reveal && !q.game && (
        <div className={`join__res${ok === true ? ' join__res--ok' : ok === false ? ' join__res--bad' : ''}`}>
          {ok === true ? L('Дұрыс! Жарайсың!', 'Верно! Молодец!') : ok === false ? L('Қате.', 'Неверно.') : st.mine ? L('Жауабың жіберілді.', 'Ответ отправлен.') : L('Сен жауап бермедің.', 'Ты не ответил(а).')}
          {ok === true && <Burst key={q.id} />}
          {q.correct && <span>{L('Дұрыс жауап', 'Правильный ответ')}: <b>{q.correct}</b></span>}
        </div>
      )}
      {q.reveal && q.race && <Race r={q.race} pid={me.pid} />}
      {!q.open && !q.reveal && <p className="t-muted">{q.game ? L(...q.game.look) : L('Жауап қабылдау жабылды.', 'Приём ответов закрыт.')}</p>}
      {chip}
    </div>
  );
}
