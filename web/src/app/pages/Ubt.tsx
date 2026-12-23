import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Footer, Nav } from '../ui/Layout';
import { Note } from '../ui/kit';
import { L } from '../lib/i18n';
import Question from '../ubt/Question';
import { SECTIONS, TOPICS, WEAK, addProg, answered, byTopic, check, getTask, getTopic, getVariant, level, mem, submitTask, topicName, type Ans, type Mark, type Prog, type Q, type TaskView } from '../ubt/ubt';
import './school.css';
import '../ubt/ubt.css';

/* /ubt — ҰБТ-ға дайындық (тіркелусіз): ?t=5 тақырып бойынша жаттығу, ?v=3 сынақ (&q=1 — қысқа), ?c=код — мұғалім берген жұмыс */
export default function Ubt() {
  const [sp, set] = useSearchParams();
  const t = +(sp.get('t') || 0), v = +(sp.get('v') || 0), c = (sp.get('c') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const go = (o?: Record<string, string>) => { set(o || {}); scrollTo(0, 0); };
  useEffect(() => { document.title = L('ҰБТ физика · Сабақтас', 'ЕНТ физика · Сабақтас'); }, []);
  if (c) return <Task key={c} code={c} onTopic={(n) => go({ t: String(n) })} onHome={() => go()} />;
  if (t >= 1 && t <= TOPICS.length) return <Practice key={t} t={t} onHome={() => go()} />;
  if (v >= 1 && v <= 20) { const short = sp.get('q') === '1'; return <Exam key={`${v}${short}`} v={v} short={short} onTopic={(n) => go({ t: String(n) })} onHome={() => go()} />; }
  return <Home go={go} />;
}

function Home({ go }: { go: (o: Record<string, string>) => void }) {
  const [n, setN] = useState(() => mem.get('next', 1));
  const prog = mem.get<Prog>('prog', {});
  return (
    <div className="shell ub">
      <Nav />
      <main className="container ub__main">
        <div><h1 className="t-title">{L('ҰБТ-ға дайындық: физика', 'Подготовка к ЕНТ: физика')}</h1>
          <p className="ub__lead">{L('Тақырыпты таңда да, жаттыға бер. Қателессең, шешуі бірден шығады. Тіркелу керек емес.', 'Выбери тему и тренируйся. Если ошибёшься, сразу увидишь решение. Регистрация не нужна. Вопросы пока на казахском языке.')}</p></div>
        <section className="ub-exam">
          <div><h2>{L('Сынақ тапсыру', 'Пробный тест')}</h2><p>{L('Нағыз ҰБТ-дағыдай: 40 тапсырма, 50 ұпай. Қысқасы: әр тақырыптан бір сұрақ.', 'Как на настоящем ЕНТ: 40 заданий, 50 баллов. Короткий: по одному вопросу на тему.')}</p></div>
          <div className="ub-exam__go">
            <select aria-label={L('Нұсқа', 'Вариант')} value={n} onChange={(e) => setN(+e.target.value)}>{Array.from({ length: 20 }, (_, i) => <option key={i} value={i + 1}>{L(`${i + 1}-нұсқа`, `Вариант ${i + 1}`)}</option>)}</select>
            <button type="button" className="btn btn--lg" onClick={() => go({ v: String(n) })}>{L('Толық сынақ', 'Полный тест')}</button>
            <button type="button" className="btn btn--lg btn--ghost" onClick={() => go({ v: String(n), q: '1' })}>{L('Қысқа, 25 сұрақ', 'Короткий, 25')}</button>
          </div>
        </section>
        {SECTIONS.map((s) => (
          <section key={s.t[0]} className="ub-sec"><h2>{L(s.t[0], s.t[1])}</h2>
            <div className="ub-topics">{s.n.map((t) => { const k = level(prog[t]); return <button key={t} type="button" className="ub-topic" onClick={() => go({ t: String(t) })}><span>{topicName(t)}</span>{k !== null && <em className={k < WEAK * 100 ? 'low' : ''}>{k}%</em>}</button>; })}</div>
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}

/* ───────── ортақ бөліктер ───────── */
function Shell({ title, right, bar, nums, onClose, foot, children }: { title: string; right?: ReactNode; bar?: number; nums?: ReactNode; onClose: () => void; foot?: ReactNode; children: ReactNode }) {
  return (
    <div className="ub-run">
      <header className="ub-top"><div className="ub-top__r"><button type="button" className="ub-x" aria-label={L('Жабу', 'Закрыть')} onClick={onClose}>×</button><b>{title}</b>{right && <span>{right}</span>}</div>
        {bar !== undefined && <div className="ub-bar"><i style={{ width: `${bar * 100}%` }} /></div>}{nums}</header>
      <main className="ub-body">{children}</main>
      {foot && <footer className="ub-foot"><div>{foot}</div></footer>}
    </div>
  );
}
const Wait = ({ err, retry }: { err: boolean; retry: () => void }) => err
  ? <div className="ub-q ub-fin"><h2>{L('Интернет жоқ', 'Нет интернета')}</h2><button type="button" className="btn btn--primary" onClick={retry}>{L('Қайталау', 'Повторить')}</button></div>
  : <div className="ub-q ub-fin"><div className="join__spin" /></div>;
const kindName = (q: Q) => (q.kind === 'single' ? L('1 ұпай', '1 балл') : L('2 ұпай', '2 балла'));
const netErr = () => L('Жауап жіберілмеді. Интернетті тексеріп, қайта бас.', 'Ответ не отправлен. Проверь интернет и нажми ещё раз.');

/** Нәтиже: ұпай, тақырыптар (әлсізі бірінші), қате сұрақтардың шешуі */
function Result({ qs, ans, marks, title, onTopic, onHome }: { qs: Q[]; ans: (Ans | undefined)[]; marks: Mark[]; title: string; onTopic: (n: number) => void; onHome: () => void }) {
  const score = marks.reduce((s, m) => s + m.points, 0), total = marks.reduce((s, m) => s + m.max, 0);
  const ts = byTopic(qs.map((q) => q.topic), marks.map((m) => m.points), marks.map((m) => m.max)), wrong = qs.map((q, i) => ({ q, i })).filter(({ i }) => marks[i].points < marks[i].max);
  return (
    <Shell title={title} onClose={onHome}>
      <div className="ub-q ub-fin"><h2>{L('Нәтижең', 'Твой результат')}</h2><div className="join__final"><b>{score}</b><span>/ {total}</span></div>
        {ts.length > 1 && <><p className="t-muted">{L('Әлсіз тақырыптарың жоғарыда тұр. Басып, бірден жаттыға аласың.', 'Слабые темы сверху. Нажми на тему, чтобы потренироваться.')}</p>
          <ul className="ub-tl">{ts.map((x) => <li key={x.t}><button type="button" onClick={() => onTopic(x.t)}><span>{topicName(x.t)}</span><em>{x.p} / {x.m}</em><div className={`ub-bar${x.k < WEAK ? ' low' : ''}`}><i style={{ width: `${x.k * 100}%` }} /></div></button></li>)}</ul></>}
        {ts.length === 1 && <button type="button" className="btn btn--primary" onClick={() => onTopic(ts[0].t)}>{L('Осы тақырыпқа жаттығу', 'Потренироваться по теме')}</button>}</div>
      {wrong.length > 0 && <h2 className="t-headline">{L('Қателермен жұмыс', 'Работа над ошибками')}</h2>}
      {wrong.map(({ q, i }) => <Question key={q.id} q={q} a={ans[i] || []} mark={marks[i]} head={<><span>{i + 1}. {topicName(q.topic)}</span><span>{marks[i].points} / {marks[i].max}</span></>} />)}
    </Shell>
  );
}

/* ───────── тақырып бойынша жаттығу ───────── */
function Practice({ t, onHome }: { t: number; onHome: () => void }) {
  const [qs, setQs] = useState<Q[] | null>(null), [i, setI] = useState(0), [a, setA] = useState<Ans>([]), [mark, setMark] = useState<Mark | null>(null);
  const [sum, setSum] = useState<[number, number]>([0, 0]), [err, setErr] = useState(false), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  const load = () => { setErr(false); setQs(null); setI(0); setA([]); setMark(null); setSum([0, 0]); getTopic(t, mem.get<string[]>('seen' + t, [])).then(setQs).catch(() => setErr(true)); };
  useEffect(load, [t]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!qs) return <Shell title={topicName(t)} onClose={onHome}><Wait err={err} retry={load} /></Shell>;
  const q = qs[i];
  if (!q) return (
    <Shell title={topicName(t)} onClose={onHome} foot={<><button type="button" className="btn btn--lg" onClick={onHome}>{L('Тақырыптар', 'Темы')}</button><button type="button" className="btn btn--lg btn--primary" onClick={() => { load(); scrollTo(0, 0); }}>{L('Тағы 10 сұрақ', 'Ещё 10 вопросов')}</button></>}>
      <div className="ub-q ub-fin"><h2>{topicName(t)}</h2><div className="join__final"><b>{sum[0]}</b><span>/ {sum[1]}</span></div>
        <p>{sum[0] >= sum[1] * 0.85 ? L('Керемет! Бұл тақырыпты жақсы білесің.', 'Отлично! Ты хорошо знаешь эту тему.') : sum[0] >= sum[1] * WEAK ? L('Жақсы. Тағы бір рет өтсең, бекиді.', 'Хорошо. Ещё один подход, и тема закрепится.') : L('Бұл тақырыпты қайталау керек. Шешулерін оқып, тағы көр.', 'Тему стоит повторить. Разбери решения и попробуй ещё раз.')}</p></div>
    </Shell>
  );
  const test = async () => {
    setBusy(true); setBad('');
    try {
      const [m] = await check([q], [a]); setMark(m); setSum([sum[0] + m.points, sum[1] + m.max]);
      mem.set('prog', addProg(mem.get<Prog>('prog', {}), t, m.points, m.max)); mem.set('seen' + t, [q.id, ...mem.get<string[]>('seen' + t, []).filter((x) => x !== q.id)].slice(0, 200));
    } catch { setBad(netErr()); }
    setBusy(false);
  };
  return (
    <Shell title={topicName(t)} right={`${i + 1} / ${qs.length}`} bar={(i + (mark ? 1 : 0)) / qs.length} onClose={onHome}
      foot={mark ? <button type="button" className="btn btn--lg btn--primary" onClick={() => { setI(i + 1); setA([]); setMark(null); scrollTo(0, 0); }}>{i + 1 < qs.length ? L('Келесі', 'Дальше') : L('Қорытынды', 'Итог')}</button>
        : <button type="button" className="btn btn--lg btn--primary" disabled={busy || !answered(q, a)} onClick={test}>{L('Тексеру', 'Проверить')}</button>}>
      <Question key={q.id} q={q} a={a} onA={setA} mark={mark || undefined} head={<><span>{L('Сұрақ', 'Вопрос')} {i + 1}</span><span>{kindName(q)}</span></>} />
      <Note>{bad}</Note>
    </Shell>
  );
}

/* ───────── бірнеше сұрақ, тексеру соңында: сынақ пен мұғалімнің жұмысы ───────── */
function Paper({ title, qs, ans, setAns, i, setI, right, onClose, onFinish, last }: { title: string; qs: Q[]; ans: Record<number, Ans>; setAns: (a: Record<number, Ans>) => void; i: number; setI: (i: number) => void; right?: ReactNode; onClose: () => void; onFinish: () => Promise<void>; last?: ReactNode }) {
  const [busy, setBusy] = useState(false), [bad, setBad] = useState(''), nums = useRef<HTMLDivElement>(null);
  const q = qs[i], left = qs.filter((x, k) => !answered(x, ans[k])).length, end = i === qs.length - 1;
  useEffect(() => { const b = nums.current?.children[i] as HTMLElement | undefined; if (b && nums.current) nums.current.scrollLeft = b.offsetLeft - nums.current.clientWidth / 2; scrollTo(0, 0); }, [i]);
  const fin = async () => {
    if (left && !confirm(L(`${left} сұраққа жауап берілмеген. Бәрібір аяқтайсың ба?`, `Без ответа вопросов: ${left}. Всё равно завершить?`))) return;
    setBusy(true); setBad(''); try { await onFinish(); } catch (e) { setBad(e instanceof Error && e.name === 'Say' ? e.message : netErr()); } setBusy(false);
  };
  return (
    <Shell title={title} right={right} onClose={onClose}
      nums={<div className="ub-nums" ref={nums} role="group" aria-label={L('Сұрақтар', 'Вопросы')}>{qs.map((x, k) => <button key={k} type="button" className={answered(x, ans[k]) ? 'on' : ''} aria-current={k === i || undefined} aria-label={`${k + 1}${answered(x, ans[k]) ? L(', жауап берілген', ', есть ответ') : ''}`} onClick={() => setI(k)}>{k + 1}</button>)}</div>}
      foot={<>{i > 0 && <button type="button" className="btn btn--lg" onClick={() => setI(i - 1)}>{L('Артқа', 'Назад')}</button>}{end ? <button type="button" className="btn btn--lg btn--primary" disabled={busy} onClick={fin}>{L('Аяқтау', 'Завершить')}</button> : <button type="button" className="btn btn--lg btn--primary" onClick={() => setI(i + 1)}>{L('Келесі', 'Дальше')}</button>}</>}>
      <Question key={q.id} q={q} a={ans[i] || []} onA={(a) => setAns({ ...ans, [i]: a })} head={<><span>{i + 1}. {topicName(q.topic)}</span><span>{kindName(q)}</span></>} />
      {end && last}
      <Note>{bad}</Note>
    </Shell>
  );
}
const list = (qs: Q[], a: Record<number, Ans>) => qs.map((_, i) => a[i]);
const saveProg = (qs: Q[], m: Mark[]) => mem.set('prog', qs.reduce((p, q, i) => addProg(p, q.topic, m[i].points, m[i].max), mem.get<Prog>('prog', {})));

function Exam({ v, short, onTopic, onHome }: { v: number; short: boolean; onTopic: (n: number) => void; onHome: () => void }) {
  const K = `ex${v}${short ? 's' : ''}`, [d, setD] = useState(() => mem.get<{ a: Record<number, Ans>; i: number; t0: number }>(K, { a: {}, i: 0, t0: Date.now() }));
  const [qs, setQs] = useState<Q[] | null>(null), [err, setErr] = useState(false), [marks, setMarks] = useState<Mark[] | null>(null), [now, setNow] = useState(Date.now());
  const load = () => { setErr(false); getVariant(v, short).then(setQs).catch(() => setErr(true)); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);
  const put = (x: Partial<typeof d>) => { const n = { ...d, ...x }; setD(n); mem.set(K, n); };
  const title = L(`${v}-нұсқа`, `Вариант ${v}`);
  if (!qs) return <Shell title={title} onClose={onHome}><Wait err={err} retry={load} /></Shell>;
  if (marks) return <Result qs={qs} ans={list(qs, d.a)} marks={marks} title={title} onTopic={onTopic} onHome={onHome} />;
  return <Paper title={title} qs={qs} ans={d.a} setAns={(a) => put({ a })} i={Math.min(d.i, qs.length - 1)} setI={(i) => put({ i })} right={`${Math.max(0, Math.floor((now - d.t0) / 60000))} ${L('мин', 'мин')}`} onClose={onHome}
    onFinish={async () => { const m = await check(qs, list(qs, d.a)); saveProg(qs, m); mem.set(K, null); if (!short) mem.set('next', (v % 20) + 1); setMarks(m); scrollTo(0, 0); }} />;
}

/* ───────── мұғалім берген жұмыс: бір рет тапсырылады ───────── */
function Task({ code, onTopic, onHome }: { code: string; onTopic: (n: number) => void; onHome: () => void }) {
  const [h, setH] = useState<TaskView | null | undefined>(undefined), [err, setErr] = useState(false);
  const [d, setD] = useState(() => mem.get<{ a: Record<number, Ans>; i: number }>('d' + code, { a: {}, i: 0 })), [marks, setMarks] = useState<Mark[] | null>(() => mem.get('r' + code, null));
  const [name, setName] = useState(() => { try { return localStorage.getItem('fs-live-name') || ''; } catch { return ''; } }), [on, setOn] = useState(false);
  const load = () => { setErr(false); getTask(code).then(setH).catch(() => setErr(true)); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  const put = (x: Partial<typeof d>) => { const n = { ...d, ...x }; setD(n); mem.set('d' + code, n); };
  if (h === undefined) return <Shell title={L('ҰБТ · Физика', 'ЕНТ · Физика')} onClose={onHome}><Wait err={err} retry={load} /></Shell>;
  if (h && marks && h.questions.length === marks.length) return <Result qs={h.questions} ans={list(h.questions, d.a)} marks={marks} title={h.title} onTopic={onTopic} onHome={onHome} />;
  if (!h || h.closed) return <Shell title={h?.title || L('ҰБТ · Физика', 'ЕНТ · Физика')} onClose={onHome}><div className="ub-q ub-fin"><h2>{h ? L('Жұмыстың мерзімі өтті', 'Срок работы истёк') : L('Жұмыс табылмады', 'Работа не найдена')}</h2><p className="t-muted">{h ? L('Өз бетіңмен жаттыға бере аласың.', 'Можно тренироваться самостоятельно.') : L('Сілтемені мұғалімнен қайта сұра.', 'Попроси у учителя ссылку ещё раз.')}</p><button type="button" className="btn btn--primary" onClick={onHome}>{L('Тақырыптар', 'Темы')}</button></div></Shell>;
  if (!on) return (
    <Shell title={L('ҰБТ · Физика', 'ЕНТ · Физика')} onClose={onHome}>
      <form className="ub-q" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; try { localStorage.setItem('fs-live-name', name.trim()); } catch { /* */ } setOn(true); }}>
        <h1 className="join__qtext">{h.title}</h1><p className="t-muted">{L(`${h.questions.length} тапсырма, мерзімі ${h.due.split('-').reverse().join('.')}. Жұмыс бір рет тапсырылады, нәтижеңді мұғалім көреді.`, `Заданий: ${h.questions.length}, срок ${h.due.split('-').reverse().join('.')}. Работа сдаётся один раз, результат увидит учитель. Вопросы на казахском языке.`)}</p>
        <label className="field"><span>{L('Атың және тегіңнің бірінші әрпі', 'Имя и первая буква фамилии')}</span><input className="input" maxLength={40} required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('Айгүл С.', 'Айгуль С.')} /></label>
        <button type="submit" className="btn btn--lg btn--primary btn--block" disabled={!name.trim()}>{L('Бастау', 'Начать')}</button>
      </form>
    </Shell>
  );
  const say = (m: string) => { const e = new Error(m); e.name = 'Say'; return e; };
  return <Paper title={h.title} qs={h.questions} ans={d.a} setAns={(a) => put({ a })} i={Math.min(d.i, h.questions.length - 1)} setI={(i) => put({ i })} onClose={onHome} last={<label className="ub-q field"><span>{L('Осы атпен тапсырылады', 'Работа будет сдана с этим именем')}</span><input className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></label>}
    onFinish={async () => {
      if (!name.trim()) throw say(L('Атыңды жаз.', 'Напиши имя.'));
      let m: Mark[];
      try { m = await submitTask(code, name.trim(), h.questions, list(h.questions, d.a)); } catch (e) {
        const s = String((e as { message?: string })?.message || '');
        if (s.includes('already')) throw say(L('Бұл атпен жұмыс тапсырылған. Басқа оқушы болсаң, тегіңді толық жаз.', 'Работа с таким именем уже сдана. Если это не ты, напиши фамилию полностью.'));
        if (s.includes('closed')) throw say(L('Жұмыстың мерзімі өтті.', 'Срок работы истёк.'));
        if (s.includes('not found')) throw say(L('Мұғалім бұл жұмысты өшірген.', 'Учитель удалил эту работу.'));
        throw e;
      }
      saveProg(h.questions, m); mem.set('r' + code, m); setMarks(m); scrollTo(0, 0);
    }} />;
}
