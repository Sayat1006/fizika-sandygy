import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { TASKS, sum } from '../../../shared/labTask';
import { getExperiment } from '../../data/experiments';
import type { ExperimentDef } from '../../data/types';
import { newSession, useApp, useLab } from '../../lib/store';
import { Experiment } from '../experiment/ExperimentPage';
import { B, rpc, stateOf, type Join } from './task';

interface View { exp: string; due: string; closed: boolean; names: { n: number; name: string; taken: boolean }[] }
const key = (c: string) => 'lab-task-' + c;
const load = (c: string): Join | null => { try { return JSON.parse(localStorage.getItem(key(c)) || 'null'); } catch { return null; } };
const store = (c: string, j: Join | null) => { try { if (j) localStorage.setItem(key(c), JSON.stringify(j)); else localStorage.removeItem(key(c)); } catch { /* */ } };

/** /lab/t?c=код — мұғалім берген зертханалық жұмыс. Оқушы тіркелмейді, тізімнен өзін таңдайды. */
export default function TaskPage() {
  const [code] = useState(() => (new URLSearchParams(location.search).get('c') || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
  const [v, setV] = useState<View | null | undefined>(undefined), [net, setNet] = useState(false);
  const [join, setJoin] = useState(() => load(code)), [msg, setMsg] = useState('');
  const get = () => { setNet(false); rpc<View | null>('lab_get', { p_code: code }).then(setV).catch(() => setNet(true)); };
  useEffect(get, [code]);
  useEffect(() => { useLab.setState({ blind: true }); return () => useLab.setState({ blind: false }); }, []);
  const spec = v ? TASKS[v.exp] : undefined, id = 't-' + code;
  const def = useMemo<ExperimentDef | null>(() => {
    const d = v && getExperiment(v.exp); if (!d || !spec || !join) return null;
    const p = spec.vary(join.num);
    return { ...d, id, base: d.id, title: B(spec.title), minRows: spec.minRows, columns: d.columns.filter((c) => c.kind === 'measured'),
      params: [
        ...d.params.map((x) => (x.key in p ? { ...x, options: undefined, min: p[x.key], max: p[x.key], def: p[x.key] } : { ...x, advanced: false, ...(spec.opt?.[x.key] && { max: spec.opt[x.key].length - 1, options: spec.opt[x.key].map((t, value) => ({ value, label: B(t) })) }) })),
        // модельдің жасырын мәндері: басқару элементі шықпайды
        ...Object.keys(p).filter((k) => !d.params.some((x) => x.key === k)).map((k) => ({ key: k, label: k, min: p[k], max: p[k], step: 1, def: p[k] })),
      ] };
  }, [v, spec, join, id]);
  const put = (j: Join | null) => { store(code, j); setJoin(j); };

  if (net && !def) return <Card title={B(['Интернет жоқ', 'Нет интернета'])}><button className="btn primary" onClick={get}>{B(['Қайталау', 'Повторить'])}</button></Card>;
  if (v === undefined) return <p className="empty center">Жүктелуде…</p>;
  if (!v || !spec) return <Card title={B(['Жұмыс табылмады', 'Работа не найдена'])}><p>{B(['Сілтемені мұғалімнен қайта сұраңыз.', 'Попросите у учителя ссылку ещё раз.'])}</p></Card>;
  if (join?.done) return <Done id={id} num={join.num} name={join.name} exp={v.exp} />;
  if (v.closed) return <Card title={B(['Жұмыстың мерзімі өтті', 'Срок работы истёк'])} />;
  if (join && def) return (
    <Experiment key={join.id} def={def} task={{ code, spec, join, onDone: () => put({ ...join, done: true }),
      onGone: (why) => { if (why === 'closed') { get(); return; } put(null); useApp.getState().resetSession(id); setMsg(B(['Мұғалім жұмысыңызды қайта ашты. Атыңызды таңдап, қайтадан бастаңыз.', 'Учитель сбросил вашу работу. Выберите имя и начните заново.'])); get(); } }} />
  );
  return <Pick v={v} title={B(spec.title)} msg={msg} again={get} go={async (num, name) => {
    const j = await rpc<Join>('lab_join', { p_code: code, p_num: num, p_name: name });
    useApp.getState().resetSession(id); put(j);
  }} />;
}

const Card = ({ title, children }: { title: string; children?: React.ReactNode }) => <div className="tk"><h1>{title}</h1>{children}</div>;

function Pick({ v, title, msg, go, again }: { v: View; title: string; msg: string; go: (n: number | null, name: string) => Promise<void>; again: () => void }) {
  const [sel, setSel] = useState<number | null>(null), [own, setOwn] = useState(!v.names.length), [name, setName] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const start = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await go(own ? null : sel, name.trim()); }
    catch (x) {
      const m = (x as Error).message; setBusy(false);
      if (m.includes('taken')) { setSel(null); again(); }
      setErr(B(m.includes('taken') ? ['Бұл атпен жұмыс басталып қойған. Ол сіз болсаңыз, мұғалімге айтыңыз.', 'Под этим именем работу уже начали. Если это вы, скажите учителю.'] : m.includes('full') ? ['Орын толды. Мұғалімге айтыңыз.', 'Мест больше нет. Скажите учителю.'] : ['Байланыс үзілді. Қайталап көріңіз.', 'Связь прервалась. Попробуйте ещё раз.']));
    }
  };
  return (
    <form className="tk" onSubmit={start}>
      <small>{B(['Зертханалық жұмыс', 'Лабораторная работа'])}</small>
      <h1>{title}</h1>
      {msg && <p className="tk-msg" role="status">{msg}</p>}
      {own ? (
        <label className="field"><span>{B(['Атыңыз бен тегіңіз', 'Имя и фамилия'])}</span><input autoFocus maxLength={40} required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
      ) : (
        <>
          <p>{B(['Тізімнен атыңызды таңдаңыз.', 'Выберите своё имя в списке.'])}</p>
          <div className="tk-names" role="radiogroup">{v.names.map((x) => <button type="button" key={x.n} role="radio" aria-checked={sel === x.n} disabled={x.taken} className={sel === x.n ? 'on' : ''} onClick={() => setSel(x.n)}>{x.name}</button>)}</div>
        </>
      )}
      {v.names.length > 0 && <button type="button" className="link" onClick={() => setOwn(!own)}>{own ? B(['Тізімнен таңдау', 'Выбрать из списка']) : B(['Атым тізімде жоқ', 'Меня нет в списке'])}</button>}
      {err && <p className="ask-err" role="alert">{err}</p>}
      <div className="tk-go"><button className="btn primary lg" disabled={busy || (own ? !name.trim() : sel === null)}>{B(['Бастау', 'Начать'])}</button></div>
    </form>
  );
}

function Done({ id, num, name, exp }: { id: string; num: number; name: string; exp: string }) {
  const s = useApp((x) => x.sessions[id]) ?? newSession(id), items = TASKS[exp].grade(num, stateOf(s));
  return (
    <Card title={B(['Жұмысыңыз қабылданды', 'Работа принята'])}>
      <p>{name}</p>
      <ul className="tk-items">{items.map((x) => <li key={x.label[0]} className={x.got === x.max ? 'ok' : ''}><div><strong>{B(x.label)}</strong>{x.note && x.got < x.max && <span>{B(x.note)}</span>}</div><b>{x.got} / {x.max}</b></li>)}</ul>
      <p className="tk-sum"><b>{sum(items)}</b> / {items.reduce((k, x) => k + x.max, 0)}</p>
      <p className="note">{B(['Бұл — жүйе ұсынған ұпай. Бағаны мұғалім қояды.', 'Это балл, предложенный системой. Оценку ставит учитель.'])}</p>
    </Card>
  );
}
