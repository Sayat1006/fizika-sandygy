import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from '../lib/account';
import { L } from '../lib/i18n';
import { loadRoom, type LiveQuestion } from '../lib/live';
import { useRoom, type Room } from '../lib/room';
import { play } from '../missiya/sound';
import { IcClose } from '../ui/icons';
import { HUES, ROUNDS, TIME, placeOf, points, readNum, said, valid, type Mode, type Player } from './rounds';
import { Desk, Tag, useDesk, useFrame } from './desk';
import './oiyn.css';

/* «Дәл тигіз»: жеке, жұппен немесе топпен. Есептің жауабы — оқтың нақты ұшуы.
   Телефонмен: оқушы /s бетінен жауап жібереді. Телефонсыз: жауапты мұғалім тақтада тереді. */
type Phase = 'setup' | 'lobby' | 'solve' | 'fly' | 'result' | 'final';
interface State { gid: string; sid: string | null; mode: Mode; phones: boolean; count: number; phase: Phase; r: number; score: Record<string, number>; out: string[]; shots: Record<string, number | null>; till: number }
const KEY = 'sb-oiyn', fresh = (): State => ({ gid: Math.random().toString(36).slice(2, 8), sid: null, mode: 'team', phones: true, count: 4, phase: 'setup', r: 0, score: {}, out: [], shots: {}, till: 0 });
const saved = (): State => { try { const s = { ...fresh(), ...JSON.parse(sessionStorage.getItem(KEY) || '{}') } as State; return s.phase === 'fly' ? { ...s, phase: 'solve' } : s; } catch { return fresh(); } };
const MODES = (): [Mode, string, string][] => [['solo', L('Жеке', 'По одному'), L('Әркім өзі есептейді', 'Каждый считает сам')], ['pair', L('Жұппен', 'В парах'), L('Екі оқушыға бір телефон', 'Один телефон на двоих')], ['team', L('Топпен', 'В группах'), L('Бір топқа бір телефон', 'Один телефон на группу')]];
const colorOf = (i: number, n: number) => (n <= HUES.length ? HUES[i % HUES.length] : `hsl(${Math.round((i * 137.5) % 360)}, 78%, ${i % 2 ? 58 : 66}%)`);
const nb = (s: string) => s.replace(/(\d) (?=[а-яәіңғүұқөһ°=/]{1,4}([ .,!?/]|$))/gi, '$1\u00a0').replace(/ = /g, '\u00a0=\u00a0');

interface Run { s: State; set: (p: Partial<State>) => void; room: Room; back?: string; login: boolean; m: string; onMode: (m: string) => void }
const Ctx = createContext<Run>(null!);

/** Түрлердің белгісі: бір, екі, төрт адам */
const Who = ({ n }: { n: number }) => <svg viewBox="0 0 64 28" aria-hidden>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${i * 14} 0)`}><circle cx="10" cy="8" r="5" /><path d="M1.5 27c0-7 3.5-11 8.5-11s8.5 4 8.5 11z" /></g>).reverse()}</svg>;

function Clock({ till }: { till: number }) {
  const [now, setNow] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.ceil((till - now) / 1000)); return <b className={`dg-clock tabular${s === 0 ? ' dg-clock--0' : ''}`} role="timer">{s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : L('Уақыт бітті', 'Время вышло')}</b>;
}

function View() {
  const { s, set, room, back, login, onMode } = useContext(Ctx), api = useDesk(), R = ROUNDS[s.r], qid = `dt-${s.gid}-${s.r}`;
  const [typed, setTyped] = useState<Record<string, string>>({}), [hint, setHint] = useState(false), [solve, setSolve] = useState(false), [busy, setBusy] = useState(false), landed = useRef(false);
  const word = s.mode === 'solo' ? L('оқушы', 'ученик') : s.mode === 'pair' ? L('жұп', 'пара') : L('топ', 'группа');
  const players: Player[] = useMemo(() => (s.phones ? room.people.filter((p) => !s.out.includes(p.id)).map((p) => ({ id: p.id, name: p.name, score: s.score[p.id] || 0 }))
    : Array.from({ length: s.count }, (_, i) => ({ id: 'm' + i, name: L(`${i + 1}-${word}`, `${word[0].toUpperCase()}${word.slice(1)} ${i + 1}`), score: s.score['m' + i] || 0 }))), [s, room.people, word]);
  const ids = players.map((p) => p.id).join(), color = (id: string) => colorOf(players.findIndex((p) => p.id === id), players.length);
  const answers: Record<string, string> = s.phones ? Object.fromEntries(room.answers.filter((a) => a.qid === qid).map((a) => [a.participant_id, a.answer])) : typed;
  const done = players.filter((p) => answers[p.id]?.trim()).length;

  useEffect(() => { if (s.phase !== 'fly' && s.phase !== 'setup') api.load(players.map((p) => color(p.id))); }, [api, ids, s.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.round(s.r); setHint(false); setSolve(false); setTyped({}); }, [api, s.r, s.gid]);
  useEffect(() => { api.view(['result', 'final', 'setup'].includes(s.phase)); }, [api, s.phase]);
  // бастапқы бетте сахна бос тұрмасын: ара-арасында үш доп ұшып тұрады
  useEffect(() => { if (s.phase !== 'setup') return; const go = () => { api.load([HUES[1], HUES[0], HUES[2]]); api.fire([17.5, 20, 23].map((v) => ROUNDS[0].fly(v))); }, a = setTimeout(go, 1200), b = setInterval(go, 8000); return () => { clearTimeout(a); clearInterval(b); api.calm(); }; }, [api, s.phase]);
  // бет жаңартылса, нәтиже кезеңінде доптар қайта ұшып шығады
  const shown = useRef(s.phase !== 'result');
  useEffect(() => { if (!shown.current && s.phase === 'result' && players.length) { shown.current = true; landed.current = true; api.fire(players.map((p) => { const x = s.shots[p.id] ?? null; return valid(R, x) ? R.fly(x) : null; })); } }, [api, ids, s.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const question = (r: number): LiveQuestion => ({ id: `dt-${s.gid}-${r}`, kind: 'number', text: `${L(...ROUNDS[r].text)} ${L(...ROUNDS[r].ask)}`, open: true, reveal: false, game: { unit: L(...ROUNDS[r].unit) } });
  const begin = async (r: number) => { set({ phase: 'solve', r, till: Date.now() + TIME[s.mode] * 1000, shots: {} }); setTyped({}); if (s.phones) await room.put(question(r)); };
  const lobby = async () => {
    setBusy(true); onMode(s.mode);
    // жеке ойында сабаққа бұрын қосылған телефондар қала береді; жұп пен топқа бір-бір телефон ғана керек, сондықтан бөлме жаңадан ашылады
    if (s.mode === 'solo' && room.s) set({ phase: 'lobby', sid: room.s.id }); else if (await room.start()) set({ phase: 'lobby', sid: null });
    setBusy(false);
  };
  const fire = async () => {
    setBusy(true); let got = answers;
    if (s.phones && room.s) {
      await room.put({ ...question(s.r), open: false });
      const last = await loadRoom(room.s.id).catch(() => null); if (last?.answers.length) got = Object.fromEntries(last.answers.filter((a) => a.qid === qid).map((a) => [a.participant_id, a.answer]));
    }
    const shots = Object.fromEntries(players.map((p) => [p.id, readNum(got[p.id])]));
    landed.current = false; api.load(players.map((p) => color(p.id))); api.fire(players.map((p) => { const x = shots[p.id]; return valid(R, x) ? R.fly(x) : null; }));
    set({ phase: 'fly', shots }); setBusy(false);
  };
  const land = () => {
    const pts = Object.fromEntries(players.map((p) => [p.id, points(R, s.shots[p.id] ?? null)])), score = { ...s.score }; for (const k in pts) score[k] = (score[k] || 0) + pts[k];
    const all = players.map((p) => ({ ...p, score: score[p.id] })); set({ phase: 'result', score }); if (Object.values(pts).some((x) => x === 100)) play('ok');
    if (s.phones) void room.put({ ...question(s.r), open: false, reveal: true, game: { unit: L(...R.unit), ans: L(...R.ansText), res: Object.fromEntries(players.map((p) => [p.id, [pts[p.id], score[p.id], placeOf(all, p.id), L(...said(R, s.shots[p.id] ?? null))]])) } });
  };
  useFrame(() => { if (s.phase === 'fly' && !landed.current && api.done()) { landed.current = true; land(); } });

  const again = () => { if (s.phones) void room.put(null); set({ ...fresh(), mode: s.mode, phones: s.phones, count: s.count }); api.calm(); };
  const next = () => { if (s.r + 1 < ROUNDS.length) void begin(s.r + 1); else { api.calm(); set({ phase: 'final' }); if (s.phones) void room.put(null); play('ok'); } };
  const round = <p className="dg-round">{L(`${s.r + 1}-раунд, барлығы ${ROUNDS.length}`, `Раунд ${s.r + 1} из ${ROUNDS.length}`)}</p>;
  const rank = [...players].sort((a, b) => b.score - a.score);
  const Row = ({ p, k, pts }: { p: Player; k: number; pts?: number }) => <li><i style={{ background: color(p.id) }} /><b>{k}</b><span>{p.name}{pts !== undefined && <small>{s.shots[p.id] != null && `${String(s.shots[p.id]).replace('.', ',')}${R.key === 'wall' ? '' : '\u00a0'}${L(...R.unit)}. `}{L(...said(R, s.shots[p.id] ?? null))}</small>}</span>{pts !== undefined && <em>+{pts}</em>}<strong className="tabular">{p.score}</strong></li>;

  if (s.phase === 'setup') return (
    <section className="sx-text dg-text dg-setup">
      <h1>{L('Дәл тигіз', 'Точно в цель')}</h1>
      <p>{L('Есепті шығарыңдар. Жауаптарың бойынша зеңбірек атады, доптың қайда түскенін бәрі көреді.', 'Решите задачу. Пушка выстрелит по вашему ответу, и все увидят, куда попадёт ядро.')}</p>
      <div className="dg-modes" role="group" aria-label={L('Ойын түрі', 'Вид игры')}>{MODES().map(([k, a, b]) => <button key={k} type="button" aria-pressed={s.mode === k} onClick={() => set({ mode: k, count: k === 'team' ? 4 : 6 })}><Who n={k === 'solo' ? 1 : k === 'pair' ? 2 : 4} /><b>{a}</b><span>{b}</span></button>)}</div>
      <div className="sx-seg" role="group" aria-label={L('Жауап беру жолы', 'Способ ответа')}>
        <button type="button" aria-pressed={s.phones} onClick={() => set({ phones: true })}>{L('Телефонмен', 'С телефонами')}</button><button type="button" aria-pressed={!s.phones} onClick={() => set({ phones: false })}>{L('Телефонсыз', 'Без телефонов')}</button>
      </div>
      {!s.phones && <div className="dg-count"><span>{L(`Неше ${word}?`, s.mode === 'solo' ? 'Сколько игроков?' : s.mode === 'pair' ? 'Сколько пар?' : 'Сколько групп?')}</span><button type="button" aria-label={L('Азайту', 'Меньше')} disabled={s.count <= 2} onClick={() => set({ count: s.count - 1 })}>−</button><b className="tabular">{s.count}</b><button type="button" aria-label={L('Көбейту', 'Больше')} disabled={s.count >= 8} onClick={() => set({ count: s.count + 1 })}>+</button></div>}
      {!s.phones && <p className="dg-hint">{L('Жауапты қағазға жазып, бірге көтереді. Сандарды тақтада өзіңіз тересіз.', 'Ответы пишут на листах и поднимают одновременно. Числа вы вводите на доске.')}</p>}
      {s.phones && !login ? <p className="dg-hint">{L('Телефон қосу үшін ', 'Чтобы подключить телефоны, ')}<Link to="/app">{L('кабинетке кіріңіз', 'войдите в кабинет')}</Link>.</p>
        : <div className="sx-row"><button type="button" className="sx-btn" disabled={busy} onClick={() => (s.phones ? void lobby() : void begin(0))}>{s.phones ? L('Әрі қарай', 'Далее') : L('Бастау', 'Начать')}</button></div>}
      {room.err && <p className="dg-hint">{room.err}</p>}
    </section>
  );
  if (s.phase === 'lobby') return (
    <section className="dg-lobby">
      <div className="dg-qr">{room.qr ? <img src={room.qr} alt={L('Ойынға қосылу QR-коды', 'QR-код для подключения')} /> : <i />}</div>
      <div className="dg-in">
        <h1>{s.mode === 'solo' ? L('Телефоныңмен қосыл', 'Подключись с телефона') : s.mode === 'pair' ? L('Жұптан бір телефон', 'Один телефон от пары') : L('Топтан бір телефон', 'Один телефон от группы')}</h1>
        <p>{location.host}/s · {L('код', 'код')} <b className="dg-code tabular">{room.s?.code.replace(/(\d{3})(\d{3})/, '$1 $2')}</b></p>
        <ul className="dg-names">{players.map((p) => <li key={p.id}><i style={{ background: color(p.id) }} />{p.name}<button type="button" aria-label={L(`${p.name}: тізімнен алу`, `${p.name}: убрать`)} onClick={() => set({ out: [...s.out, p.id] })}><IcClose /></button></li>)}</ul>
        <div className="sx-row"><button type="button" className="sx-btn" disabled={!players.length} onClick={() => void begin(0)}>{players.length ? L(`Бастау: ${players.length} ойыншы`, `Начать, игроков: ${players.length}`) : L('Оқушыларды күтіп тұрмыз…', 'Ждём учеников…')}</button><button type="button" className="sx-btn dg-ghost" onClick={() => set({ phase: 'setup' })}>{L('Артқа', 'Назад')}</button></div>
      </div>
    </section>
  );
  if (s.phase === 'solve') return <>
    <section className="sx-text dg-text dg-task" key={s.r}>
      {round}<h1>{L(...R.title)}</h1><p>{nb(L(...R.text))}</p><p className="sx-res">{nb(L(...R.ask))}</p>{hint && <p className="dg-f">{L(...R.hint)}</p>}
    </section>
    <aside className="dg-side"><Clock till={s.till} />{s.phones && <p><b className="tabular">{done} / {players.length}</b>{L('жауап берді', 'ответили')}</p>}</aside>
    <Marks />
    <footer className="dg-foot">
      {!s.phones && <div className="dg-type">{players.map((p, i) => <label key={p.id} title={p.name}><i style={{ background: color(p.id) }} /><span>{i + 1}</span><input aria-label={p.name} inputMode="decimal" maxLength={8} autoComplete="off" value={typed[p.id] || ''} onChange={(x) => setTyped({ ...typed, [p.id]: x.target.value })} /></label>)}</div>}
      <button type="button" className="sx-btn dg-ghost" aria-pressed={hint} onClick={() => setHint(!hint)}>{L('Көмек', 'Подсказка')}</button>
      <button type="button" className="sx-btn dg-fire" disabled={busy || !done} onClick={() => void fire()}>{L('Ату!', 'Огонь!')}</button>
    </footer>
  </>;
  if (s.phase === 'fly') return <Marks />;
  if (s.phase === 'result') {
    const pts = (p: Player) => points(R, s.shots[p.id] ?? null), hits = players.filter((p) => pts(p) === 100).length, order = [...players].sort((a, b) => pts(b) - pts(a) || b.score - a.score), few = players.length > 8;
    return <>
      <section className="sx-text dg-text dg-res" key={'r' + s.r + solve}>
        {round}<h1>{hits ? L(`${hits} ${word} дәл тигізді`, `Точных попаданий: ${hits}`) : L('Дәл тиген жоқ', 'Точных попаданий нет')}</h1>
        {solve ? <div className="dg-solve">{R.solve.map((x) => <p key={x[0]}>{nb(L(...x))}</p>)}<p className="sx-res">{L('Жауабы', 'Ответ')}: {L(...R.ansText)}</p></div>
          : <ol className="dg-rank">{order.slice(0, few ? 5 : 8).map((p) => <Row key={p.id} p={p} k={placeOf(players, p.id)} pts={pts(p)} />)}</ol>}
        {!solve && few && <p className="dg-hint">{L('Қалғандары нәтижесін телефонынан көреді.', 'Остальные видят результат в телефоне.')}</p>}
        <div className="sx-row dg-btns"><button type="button" className="sx-btn" onClick={next}>{s.r + 1 < ROUNDS.length ? L('Келесі раунд', 'Следующий раунд') : L('Қорытынды', 'Итог')}</button><button type="button" className="sx-btn dg-ghost" aria-pressed={solve} onClick={() => setSolve(!solve)}>{solve ? L('Нәтижесі', 'Результаты') : L('Шешуі', 'Решение')}</button></div>
      </section><Marks />
    </>;
  }
  return (
    <section className="sx-text dg-text dg-res">
      <h1>{rank.length > 1 && rank[0].score === rank[1].score ? L('Бірінші орын бөлінді', 'Первое место разделили') : L(`Жеңімпаз: ${rank[0]?.name || ''}`, `Победитель: ${rank[0]?.name || ''}`)}</h1>
      <ol className="dg-rank dg-rank--end">{rank.slice(0, players.length > 8 ? 5 : 8).map((p) => <Row key={p.id} p={p} k={placeOf(players, p.id)} />)}</ol>
      <div className="sx-row dg-btns">{back && <Link className="sx-btn" to={back}>{L('Сабаққа оралу', 'Вернуться к уроку')}</Link>}<button type="button" className={`sx-btn${back ? ' dg-ghost' : ''}`} onClick={again}>{L('Қайта ойнау', 'Играть ещё раз')}</button></div>
    </section>
  );
}
/** Сахнадағы өлшемдер */
function Marks() {
  const { s } = useContext(Ctx), r = ROUNDS[s.r];
  const t: Record<string, string> = { dist: L('40 м', '40 м'), wall: L('34,6 м', '34,6 м'), boom: L('Ең биік нүкте', 'Верхняя точка'), ring: L('20 м биіктікте', 'Высота 20 м') };
  return <>
    <Tag key="g" at="gun">{r.key === 'wall' ? 'α = ?' : `α = ${Math.round(r.deg)}°`}</Tag>
    {r.key === 'boat' ? <Tag key="b" at="boat">{L('← 4 м/с', '← 4 м/с')}</Tag> : <Tag key="t" at="target" soft={r.key === 'ring'}>{t[r.key]}</Tag>}
    {r.key === 'wall' && <Tag key="w" at="wall">10 м</Tag>}
  </>;
}

export default function Game({ back }: { back?: string }) {
  const { session } = useAccount(), [s, setS] = useState(saved), [m, onMode] = useState<string>(s.mode), room = useRoom(L('Дәл тигіз', 'Точно в цель'), m === 'solo' ? '' : m);
  const set = useCallback((p: Partial<State>) => setS((x) => ({ ...x, ...p })), []);
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* */ } }, [s]);
  // басқа бөлме ашылса (басқа сыныптың сабағы), ескі ойын жалғаспайды
  const sid = room.s?.id; useEffect(() => { if (!s.phones || s.phase === 'setup' || !sid) return; if (!s.sid) set({ sid }); else if (s.sid !== sid) setS({ ...fresh(), mode: s.mode }); }, [sid, s.sid, s.phase, s.phones, s.mode, set]);
  return <div className={`dg dg--${s.phase}`}><Ctx.Provider value={{ s, set, room, back, login: !!session, m, onMode }}><Desk round={s.r}><View /></Desk></Ctx.Provider></div>;
}
