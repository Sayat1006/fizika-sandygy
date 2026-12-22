import { useEffect, useMemo, useReducer, useState } from 'react';
import { L } from '../lib/i18n';
import Shell, { Answer, Btn, Home, Pin, Say, useEngine, type Step } from '../sahna/Shell';
import type { SceneProps } from '../sahna/scenes';
import { MEM, type Mem } from './mem';
import { play } from './sound';
import { outOf, type Meter, type Mission, type S2, type World4 } from './types';
import './missiya.css';

/* Миссия-сабақтың ортақ барысы. Жауаптың дұрысын мұғалім емес, тақтадағы көрініс көрсетеді. */
const nb = (s: string) => s.replace(/\/(?=[а-яА-Я(])/g, '/\u2060').replace(/(\d) (?=[А-ЯA-Zа-яa-z°%]|\d{3}(?!\d))/g, '$1\u00a0').replace(/ ([–—]) /g, '\u00a0$1 ').replace(/(^|[\s(])([\p{L}₀-₉]{1,2}) = (?=[\d√])/gu, '$1$2\u00a0=\u00a0');
const t2 = (x: string | S2) => (typeof x === 'string' ? x : nb(L(...x)));
const grp = (i: number) => L(`${i + 1}-топ`, `Группа ${i + 1}`);
const Meters = ({ m }: { m: Meter[] }) => <div className="ms-m">{m.map(([a, b], i) => <p key={a[0]}><span>{t2(a)}</span><b className={i === m.length - 1 ? 'hot' : ''}>{t2(b)}</b></p>)}</div>;
const useForce = () => useReducer((x: number) => x + 1, 0)[1];
type P = { api: World4; next: () => void };
const isNum = (v: number | null): v is number => v !== null;

function flow(id: string, M: Mission) {
  const fresh = (): Mem => ({ alarm: -1, labs: M.labs.map(() => []), law: false, st: M.tasks.map(() => ({ v: null, o: 'off' })), end: 0 });
  const mem = MEM.get(id) || fresh(); MEM.set(id, mem);
  const out = M.out || outOf, last = M.labs.length - 1;
  /** алаңда соңғы тәжірибенің нәтижесі тұрады */
  const useRest = (api: World4) => useEffect(() => { const a = M.labs[last].xs; api.lab(last, mem.labs[last].at(-1) ?? a[a.length - 1]); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function Alarm({ api }: P) {
    const re = useForce(), A = M.alarm, g = mem.alarm; useEffect(() => api.lab(-1, null), [api]);
    return <><Say><h1 className="sx-big">{t2(A.h)}</h1><p>{t2(A.p)}</p>
      {g < 0 ? <><p className="sx-res">{t2(A.q)}</p><div className="ms-col">{A.opts.map((x, i) => <button type="button" key={x[0]} onClick={() => { mem.alarm = i; re(); }}>{t2(x)}</button>)}</div></>
        : <><Meters m={A.m} /><p>{g === A.ok ? L('Дәл таптыңдар. ', 'Верно. ') : L('Аспаптарға қарайық. ', 'Посмотрим на приборы. ')}{t2(A.why)}</p></>}</Say>{A.pin && <Pin at="lab">{t2(A.pin)}</Pin>}</>;
  }
  const Try = (k: number) => function TryLab({ api }: P) {
    const re = useForce(), T = M.labs[k], rows = mem.labs[k]; useEffect(() => { api.lab(k, rows.at(-1) ?? null); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return <><Say><h1>{t2(T.h)}</h1><p>{t2(T.p)}</p>
      <div className="ms-tw"><table className="ms-t"><tbody><tr><th>{t2(T.x)}</th>{T.xs.map((x) => <td key={x}><button type="button" aria-pressed={rows.includes(x)} onClick={() => { api.lab(k, x); if (rows.includes(x)) rows.splice(rows.indexOf(x), 1); rows.push(x); re(); }}>{String(x).replace('.', ',')}</button></td>)}</tr><tr><th>{t2(T.y)}</th>{T.xs.map((x) => <td key={x}>{rows.includes(x) ? <b>{t2(T.f(x))}</b> : '?'}</td>)}</tr></tbody></table></div>
      {rows.length === T.xs.length && <p className="sx-res">{t2(T.end)}</p>}</Say>{M.labPin && <Pin at="lab">{t2(M.labPin)}</Pin>}</>;
  };
  function Law({ api }: P) {
    const re = useForce(), W = M.law; useRest(api);
    return <Say><h1>{t2(W.h)}</h1><p>{t2(W.p)}</p>{mem.law ? <><p className="sx-f">{W.f}</p>{W.more && <p className="ms-f2">{W.more.map((x) => <span key={x}>{x}</span>)}</p>}<p>{t2(W.note)}</p></> : <Btn onClick={() => { mem.law = true; re(); play('ok'); }}>{L('Формуланы ашу', 'Открыть формулу')}</Btn>}</Say>;
  }
  function Timer() {
    const re = useForce(), left = Math.max(0, Math.ceil((mem.end - Date.now()) / 1000)); useEffect(() => { const t = setInterval(re, 500); return () => clearInterval(t); }, [re]);
    if (!mem.end) return <Btn onClick={() => { mem.end = Date.now() + 600e3; re(); }}>{L('10 минутты бастау', 'Начать 10 минут')}</Btn>;
    return <div className="ms-time"><b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b><button type="button" onClick={() => { mem.end = Math.max(Date.now(), mem.end) + 60e3; re(); }}>{L('+1 минут', '+1 минута')}</button></div>;
  }
  const Cards = ({ api }: P) => { useRest(api); return <><Say><h1>{nb(L('Әр топқа бір тапсырма', 'Каждой группе — задание'))}</h1><p>{L('Есепті дәптерге шығарыңдар. ', 'Решите задачу в тетради. ')}{t2(M.cards)}</p><Timer /></Say>
    <ol className="ms-cards">{M.tasks.map((t, i) => <li key={t.name[0]}><h2>{grp(i)}<small>{t.level}</small></h2><p>{t2(t.text)}</p></li>)}</ol></>; };

  function Power({ api, next }: P) {
    useRest(api); const e = useEngine(), S = mem.st, re = useForce(), [i, pick] = useState(-1), [v, setV] = useState('');
    const go = (n: number) => { pick(n); setV(''); e.to(n < 0 ? 'all' : 's' + n); }, okN = S.filter((x) => x.o === 'ok').length, all = okN === S.length, s = M.tasks[i], m = S[i], open = i >= 0 && m.v === null;
    const type = (k: string) => setV((x) => (k === '<' ? x.slice(0, -1) : k === ',' ? (x.includes(',') ? x : (x || '0') + ',') : x.length > 6 ? x : x === '0' ? k : x + k));
    const fire = () => { const a = parseFloat(v.replace(',', '.')); if (!Number.isFinite(a)) return; const k = s.k(a), o = out(k); S[i] = { v: a, o }; api.feed(i, k, o); play(o === 'ok' ? 'ok' : o === 'boom' ? 'burn' : 'dim'); setV(''); re(); };
    useEffect(() => {
      if (!open) return;
      // тақтаның өз пернелерінен (Enter — келесі, Backspace — артқа) бұрын ұстаймыз
      const k = (ev: KeyboardEvent) => { const onBtn = !!(ev.target as HTMLElement).closest?.('button, a'); if (/^[0-9]$/.test(ev.key)) type(ev.key); else if (ev.key === ',' || ev.key === '.') type(','); else if (ev.key === 'Backspace' && v) type('<'); else if (ev.key === 'Enter' && v && !onBtn) fire(); else return; ev.preventDefault(); ev.stopImmediatePropagation(); };
      addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true);
    });
    const back = <button type="button" className="ms-ln" onClick={() => go(-1)}>{L('Барлық топ', 'Все группы')}</button>;
    if (i < 0) return <><Say><h1>{t2(all ? M.end.done : M.act.h)}</h1><div className="ms-col">{M.tasks.map((n, k) => <button type="button" key={n.name[0]} data-s={S[k].o} onClick={() => go(k)}><span>{grp(k)}. {t2(n.name)}</span><em>{t2(M.say(S[k].o, k)[0])}</em></button>)}</div>{all && <Btn onClick={next}>{L('Қорытындыға өту', 'К итогам')}</Btn>}</Say>{M.tasks.map((n, k) => <Pin key={n.name[0]} at={`s${k}`}>{k + 1}</Pin>)}</>;
    return <Say><h1>{grp(i)}. {t2(s.name)}</h1>
      {!isNum(m.v) ? <><p>{t2(s.text)}</p><p className="ms-in"><span>{s.sym} =</span><b>{v || ' '}</b><span>{t2(s.unit)}</span></p>
        <div className="ms-keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', ',', '<'].map((k) => <button type="button" key={k} onClick={() => type(k)} aria-label={k === '<' ? L('Өшіру', 'Стереть') : undefined}>{k === '<' ? '⌫' : k}</button>)}</div>
        <div className="ms-act"><button type="button" className="sx-btn" disabled={!v} onClick={fire}>{t2(M.act.fire)}</button>{back}</div></>
        : <><Meters m={s.m(m.v)} /><p className="sx-res">{t2(M.say(m.o, i)[1])}</p>
          {m.o === 'ok' ? <Btn onClick={() => go([1, 2, 3].map((k) => (i + k) % 4).find((k) => S[k].o !== 'ok') ?? -1)}>{all ? L('Барлығын көру', 'Посмотреть всё') : L('Келесі топ', 'Следующая группа')}</Btn>
            : <><p>{t2(M.hint(i))} {L('Бүкіл сынып болып қатесін табайық.', 'Найдём ошибку всем классом.')}</p><div className="ms-act"><button type="button" className="sx-btn" onClick={() => { S[i] = { v: null, o: 'off' }; api.feed(i, null, 'off'); re(); }}>{t2(M.act.retry)}</button>{back}</div></>}</>}</Say>;
  }
  function End({ api }: P) { useRest(api); const n = mem.st.filter((x) => x.o !== 'ok').length; return <Answer title={n ? t2(M.end.left(n)) : L('Миссия орындалды!', 'Миссия выполнена!')} q={t2(M.end.q)} a={t2(M.end.a)} />; }
  const Hw = ({ api }: P) => { useRest(api); return <><Home items={M.home.map(t2) as [string, string, string]} /><button type="button" className="ms-ln ms-again" onClick={() => { Object.assign(mem, fresh()); mem.st.forEach((_, i) => api.feed(i, null, 'off')); ctl.home(); }}>{L('Басқа сыныппен қайта бастау', 'Начать заново с другим классом')}</button></>; };

  const ctl = { home: () => {} };
  const steps: Step<World4>[] = [{ cam: 'all', View: Alarm }, ...M.labs.map((_, k) => ({ cam: 'lab', View: Try(k) })), { cam: 'lab', View: Law }, { cam: 'all', View: Cards }, { cam: 'all', View: Power }, { cam: 'wide', View: End }, { cam: 'wide', View: Hw }];
  const make = () => { const s = M.make(); mem.st.forEach((x, i) => { if (isNum(x.v)) s.api.feed(i, M.tasks[i].k(x.v), x.o); }); return s; };
  return { steps, make, ctl };
}
export const stepNames = (M: Pick<Mission, 'labs' | 'act' | 'end'>): S2[] => [['Дабыл', 'Тревога'], ...M.labs.map((x) => x.tab), ['Заң', 'Закон'], ['Топқа есеп', 'Задачи групп'], M.act.tab, M.end.tab, ['Үйге', 'На дом']];
export default function Flow({ id, M, ...p }: SceneProps & { id: string; M: Mission }) { const f = useMemo(() => flow(id, M), [id, M]); f.ctl.home = () => p.onI(0); return <div className="ms"><Shell {...p} make={f.make} steps={f.steps} names={stepNames(M)} /></div>; }
