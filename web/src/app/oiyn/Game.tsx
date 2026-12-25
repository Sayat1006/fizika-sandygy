import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAccount } from '../lib/account';
import { L } from '../lib/i18n';
import { loadRoom, type LiveQuestion } from '../lib/live';
import { useRoom, type Room } from '../lib/room';
import { play } from '../missiya/sound';
import { IcClose } from '../ui/icons';
import { logGame, srcOf } from '../lib/gameUse';
import { bestOf, saveBest } from './best';
import { HUES, TIME, VARIANTS, demoShots, gain, pickRounds, placeOf, points, readNum, said, valid, type Mode, type Player, type S2 } from './core';
import { Desk, Tag, useDesk, useFrame, type GameDef } from './desk';
import './oiyn.css';

/* Үстел ойындары («Дәл тигіз» т.б.): жеке, жұппен немесе топпен. Есептің жауабы сахнада сол күйінде іске асады.
   Телефонмен: оқушы /s бетінен жауап жібереді. Телефонсыз: жауапты мұғалім тақтада тереді. */
type Phase = 'setup' | 'lobby' | 'solve' | 'fly' | 'result' | 'final';
interface State { gid: string; sid: string | null; mode: Mode; phones: boolean; count: number; phase: Phase; r: number; score: Record<string, number>; out: string[]; shots: Record<string, number | null>; till: number;
  /** k — сандардың нешінші нұсқасы, len — раунд саны, go — нешінші ату, p — осы раундтың ұпайы, seen — шешуі көрсетілді */ k: number; len: number; go: 1 | 2; p: Record<string, number>; seen: boolean; stat: { hit: number; n: number }[] }
/** «Дәл тигіз» бұрынғы кілтін сақтайды, қалған ойындардікі бөлек */
const keyOf = (id: string) => (id === 'dop' ? 'sb-oiyn' : `sb-oiyn-${id}`), kOf = (id: string) => `${keyOf(id)}-k`;
const nextK = (id: string) => { try { return (Number(localStorage.getItem(kOf(id))) || 0) % VARIANTS; } catch { return 0; } };
const fresh = (id: string): State => ({ gid: Math.random().toString(36).slice(2, 8), sid: null, mode: 'team', phones: true, count: 4, phase: 'setup', r: 0, score: {}, out: [], shots: {}, till: 0, k: nextK(id), len: 5, go: 1, p: {}, seen: false, stat: [] });
/** Үйде: бір оқушы, телефон қосылмайды, уақыт шектелмейді. Көрсетілім: төрт топ, бір раунд өзі ойналады */
const demoState = (id: string): State => ({ ...fresh(id), gid: 'demo', phones: false, len: 3, phase: 'solve', till: Date.now() + TIME.team * 1000 });
const init = (id: string, home: boolean): State => (home ? { ...fresh(id), mode: 'solo', phones: false, count: 1 } : fresh(id));
/** len — сабақтан келсе, 10 минуттық үш раунд */
const saved = (id: string, home: boolean, len: number): State => { try { const s = { ...init(id, home), ...(home ? {} : { len }), ...JSON.parse(sessionStorage.getItem(keyOf(id) + (home ? '-h' : '')) || '{}') } as State; return s.phase === 'fly' ? { ...s, phase: 'solve' } : s; } catch { return { ...init(id, home), ...(home ? {} : { len }) }; } };
const MODES = (): [Mode, string, string][] => [['solo', L('Жеке', 'По одному'), L('Әркім өзі есептейді', 'Каждый считает сам')], ['pair', L('Жұппен', 'В парах'), L('Екі оқушыға бір телефон', 'Один телефон на двоих')], ['team', L('Топпен', 'В группах'), L('Бір топқа бір телефон', 'Один телефон на группу')]];
const colorOf = (i: number, n: number) => (n <= HUES.length ? HUES[i % HUES.length] : `hsl(${Math.round((i * 137.5) % 360)}, 78%, ${i % 2 ? 58 : 66}%)`);
const nb = (s: string) => s.replace(/(\d) (?=[а-яәіңғүұқөһ°=/]{1,4}([ .,!?/-]|$))/gi, '$1\u00a0').replace(/ ([=≈]) /g, '\u00a0$1\u00a0');

interface Run { def: GameDef; s: State; set: (p: Partial<State>) => void; room: Room; back?: string; home: boolean; /** өзі ойнап көрсетеді */ demo: boolean; /** осы ойынның мекенжайы, how — home не demo */ url: (how?: string) => string; login: boolean; m: string; onMode: (m: string) => void }
const Ctx = createContext<Run>(null!);

/** Түрлердің белгісі: бір, екі, төрт адам */
const Who = ({ n }: { n: number }) => <svg viewBox="0 0 64 28" aria-hidden>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${i * 14} 0)`}><circle cx="10" cy="8" r="5" /><path d="M1.5 27c0-7 3.5-11 8.5-11s8.5 4 8.5 11z" /></g>).reverse()}</svg>;

function Clock({ till }: { till: number }) {
  const [now, setNow] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.ceil((till - now) / 1000)); return <b className={`dg-clock tabular${s === 0 ? ' dg-clock--0' : ''}`} role="timer">{s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : L('Уақыт бітті', 'Время вышло')}</b>;
}

function View() {
  const { def, s, set, room, back, home, demo, url, login, onMode } = useContext(Ctx), api = useDesk(), ROUNDS = pickRounds(def.bank, def.short, s.k, s.len), R = ROUNDS[s.r], qid = `dt-${s.gid}-${s.r}${s.go === 2 ? '-2' : ''}`;
  const [typed, setTyped] = useState<Record<string, string>>({}), [hint, setHint] = useState(false), [solve, setSolve] = useState(false), [busy, setBusy] = useState(false), landed = useRef(false);
  const word = s.mode === 'solo' ? L('оқушы', 'ученик') : s.mode === 'pair' ? L('жұп', 'пара') : L('топ', 'группа');
  const players: Player[] = useMemo(() => (s.phones ? room.people.filter((p) => !s.out.includes(p.id)).map((p) => ({ id: p.id, name: p.name, score: s.score[p.id] || 0 }))
    : Array.from({ length: s.count }, (_, i) => ({ id: 'm' + i, name: home ? L('Сен', 'Ты') : L(`${i + 1}-${word}`, `${word[0].toUpperCase()}${word.slice(1)} ${i + 1}`), score: s.score['m' + i] || 0 }))), [s, room.people, word, home]);
  const ids = players.map((p) => p.id).join(), color = (id: string) => colorOf(players.findIndex((p) => p.id === id), players.length);
  const answers: Record<string, string> = s.phones ? Object.fromEntries(room.answers.filter((a) => a.qid === qid).map((a) => [a.participant_id, a.answer])) : typed;
  // екінші атуға бірінші ретте дәл тигізбегендер ғана қатысады
  const active = s.go === 2 ? players.filter((p) => s.p[p.id] !== 100) : players, canFix = s.phase === 'result' && s.go === 1 && !s.seen && players.some((p) => s.p[p.id] !== 100);
  const done = active.filter((p) => answers[p.id]?.trim()).length;

  useEffect(() => { if (s.phase !== 'fly' && s.phase !== 'setup') api.load(players.map((p) => color(p.id))); }, [api, ids, s.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.round(R); setHint(false); setSolve(false); setTyped({}); }, [api, s.r, s.gid, s.len, s.k]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.view(['result', 'final', 'setup'].includes(s.phase)); }, [api, s.phase]);
  // бастапқы бетте сахна бос тұрмасын: ара-арасында үш доп ұшып тұрады
  useEffect(() => { if (s.phase !== 'setup') return; const D = ROUNDS[0], go = () => { api.load([HUES[1], HUES[0], HUES[2]]); api.fire([0.88, 1, 1.1].map((v) => v * D.ans)); }, a = setTimeout(go, 1200), b = setInterval(go, 8000); return () => { clearTimeout(a); clearInterval(b); api.calm(); }; }, [api, s.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  // бет жаңартылса, нәтиже кезеңінде доптар қайта ұшып шығады
  const shown = useRef(s.phase !== 'result');
  useEffect(() => { if (!shown.current && s.phase === 'result' && players.length) { shown.current = true; landed.current = true; api.fire(players.map((p) => { const x = s.shots[p.id] ?? null; return valid(R, x) ? x : null; })); } }, [api, ids, s.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const val = (x: number | null | undefined) => (x == null ? '' : `${String(x).replace('.', ',')}${R.glue || !R.unit[0] ? '' : '\u00a0'}${L(...R.unit)}. `), val2 = (x: number | null | undefined): S2 => [0, 1].map((i) => (x == null ? '' : `${String(x).replace('.', ',')}${R.glue ? '' : '\u00a0'}${R.unit[i]}. `) + said(R, x ?? null)[i]) as S2;
  const question = (r: number, id = `dt-${s.gid}-${r}`): LiveQuestion => ({ id, kind: 'number', text: `${L(...ROUNDS[r].text)} ${L(...ROUNDS[r].ask)}`, open: true, reveal: false, game: { unit: ROUNDS[r].unit, text: [0, 1].map((i) => `${ROUNDS[r].text[i]} ${ROUNDS[r].ask[i]}`) as S2, look: def.look } });
  const begin = async (r: number) => { if (r === 0) try { localStorage.setItem(kOf(def.id), String((s.k + 1) % VARIANTS)); } catch { /* */ }
    set({ phase: 'solve', r, till: Date.now() + TIME[s.mode] * 1000, shots: {}, go: 1, p: {}, seen: false }); setTyped({}); if (s.phones) await room.put(question(r)); };
  /** Түзетіп ату: қатесін көрген соң есебін түзетіп, тағы бір рет атады */
  const fix = async () => {
    setTyped({}); set({ phase: 'solve', go: 2, till: Date.now() + TIME[s.mode] * 500 }); api.calm();
    if (s.phones) { const q = question(s.r, `dt-${s.gid}-${s.r}-2`); await room.put({ ...q, game: { ...q.game!, skip: players.filter((p) => s.p[p.id] === 100).map((p) => p.id), note: Object.fromEntries(players.filter((p) => s.p[p.id] !== 100).map((p) => [p.id, val2(s.shots[p.id])])) } }); }
  };
  const solution = () => { setSolve(!solve); if (!s.seen) { set({ seen: true }); if (s.phones && s.go === 1) void room.put(reveal(s.p, s.score, true)); } };
  const lobby = async () => {
    setBusy(true); onMode(s.mode);
    // жеке ойында сабаққа бұрын қосылған телефондар қала береді; жұп пен топқа бір-бір телефон ғана керек, сондықтан бөлме жаңадан ашылады
    if (s.mode === 'solo' && room.s) set({ phase: 'lobby', sid: room.s.id }); else if (await room.start()) set({ phase: 'lobby', sid: null });
    setBusy(false);
  };
  const fire = async () => {
    setBusy(true); let got = answers;
    if (s.phones && room.s) {
      await room.put({ ...question(s.r, qid), open: false });
      const last = await loadRoom(room.s.id).catch(() => null); if (last?.answers.length) got = Object.fromEntries(last.answers.filter((a) => a.qid === qid).map((a) => [a.participant_id, a.answer]));
    }
    const shots = { ...s.shots, ...Object.fromEntries(active.filter((p) => s.go === 1 || got[p.id]?.trim()).map((p) => [p.id, readNum(got[p.id])])) }, now = new Set(active.filter((p) => s.go === 1 || got[p.id]?.trim()).map((p) => p.id));
    landed.current = false; api.load(players.map((p) => color(p.id))); api.fire(players.map((p) => { const x = now.has(p.id) ? shots[p.id] : null; return valid(R, x) ? x : null; }));
    set({ phase: 'fly', shots }); setBusy(false);
  };
  /** Телефондарға нәтиже; дұрыс жауап түзетіп атуға мүмкіндік қалмағанда ғана жіберіледі */
  const reveal = (p: Record<string, number>, score: Record<string, number>, ans: boolean): LiveQuestion => {
    const all = players.map((x) => ({ ...x, score: score[x.id] || 0 }));
    const q = question(s.r, qid); return { ...q, open: false, reveal: true, game: { ...q.game!, ...(ans ? { ans: R.ansText } : {}), res: Object.fromEntries(players.map((x) => [x.id, [p[x.id] || 0, score[x.id] || 0, placeOf(all, x.id), said(R, s.shots[x.id] ?? null)]])) } };
  };
  const land = () => {
    const score = { ...s.score }, p = { ...s.p }; let hit = 0;
    for (const x of players) { const now = points(R, s.shots[x.id] ?? null), add = s.go === 1 ? now : p[x.id] === 100 ? 0 : gain(p[x.id] || 0, now); if (now === 100) hit++; p[x.id] = (s.go === 1 ? 0 : p[x.id] || 0) + add; score[x.id] = (score[x.id] || 0) + add; }
    set({ phase: 'result', score, p, ...(s.go === 1 ? { stat: [...s.stat.slice(0, s.r), { hit, n: players.length }] } : {}) }); if (hit) play('ok');
    if (s.phones) void room.put(reveal(p, score, s.go === 2 || hit === players.length));
  };
  // көрсетілім: топтар жауабын біртіндеп жібереді, сосын бәрі бірге іске асады
  const fireRef = useRef(fire); fireRef.current = fire;
  useEffect(() => {
    if (!demo) return; const T: ReturnType<typeof setTimeout>[] = [], at = (ms: number, f: () => void) => void T.push(setTimeout(f, ms));
    if (s.phase === 'solve') { demoShots(R).forEach((x, i) => at(4200 + i * 700, () => setTyped((t) => ({ ...t, ['m' + i]: x })))); at(8200, () => void fireRef.current()); }
    if (s.phase === 'result') at(6500, () => set({ phase: 'final' }));
    return () => T.forEach(clearTimeout);
  }, [demo, s.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const Cap = ({ t }: { t: [string, string] }) => <p className="dg-cap" role="status">{L(...t)}</p>;
  useFrame(() => { if (s.phase === 'fly' && !landed.current && api.done()) { landed.current = true; land(); } });

  const again = () => { if (s.phones) void room.put(null); set({ ...fresh(def.id), mode: s.mode, phones: s.phones, count: s.count, len: s.len }); api.calm(); };
  const next = () => { if (s.r + 1 < ROUNDS.length) void begin(s.r + 1); else { if (home) saveBest(def.id, s.score.m0 || 0); api.party(); set({ phase: 'final' }); if (s.phones) void room.put(null); play('ok'); } };
  const round = <p className="dg-round">{L(`${s.r + 1}-раунд, барлығы ${ROUNDS.length}`, `Раунд ${s.r + 1} из ${ROUNDS.length}`)}</p>;
  const rank = [...players].sort((a, b) => b.score - a.score);
  const Row = ({ p, k, pts }: { p: Player; k: number; pts?: number }) => <li><i style={{ background: color(p.id) }} /><b>{k}</b><span>{p.name}{pts !== undefined && <small>{!(canFix && pts === 100) && val(s.shots[p.id])}{L(...said(R, s.shots[p.id] ?? null))}</small>}</span>{pts !== undefined && <em>+{pts}</em>}<strong className="tabular">{p.score}</strong></li>;

  if (home && s.phase === 'setup') return (
    <section className="sx-text dg-text dg-setup dg-home">
      <h1>{L(...def.title)}</h1>
      <p>{L('Бес есеп бар. Жауабың үстелде сол күйінде іске асады. Қателессең, бір рет түзетуге болады.', 'Пять задач. Твой ответ сразу сбывается на столе. Если ошибёшься, сможешь один раз исправить.')}</p>
      {bestOf(def.id) !== null && <p className="sx-res">{L('Ең жақсы ұпайың', 'Твой лучший результат')}: {bestOf(def.id)} / 500</p>}
      <div className="sx-row"><button type="button" className="sx-btn" onClick={() => void begin(0)}>{L('Бастау', 'Начать')}</button><Link className="sx-btn dg-ghost" to="/oiyn">{L('Барлық ойын', 'Все игры')}</Link></div>
    </section>
  );
  if (s.phase === 'setup') return (
    <section className="sx-text dg-text dg-setup">
      <h1>{L(...def.title)}</h1>
      <p>{L(...def.intro)}</p>
      <div className="dg-modes" role="group" aria-label={L('Ойын түрі', 'Вид игры')}>{MODES().map(([k, a, b]) => <button key={k} type="button" aria-pressed={s.mode === k} onClick={() => set({ mode: k, count: k === 'team' ? 4 : 6 })}><Who n={k === 'solo' ? 1 : k === 'pair' ? 2 : 4} /><b>{a}</b><span>{b}</span></button>)}</div>
      <div className="sx-seg" role="group" aria-label={L('Жауап беру жолы', 'Способ ответа')}>
        <button type="button" aria-pressed={s.phones} onClick={() => set({ phones: true })}>{L('Телефонмен', 'С телефонами')}</button><button type="button" aria-pressed={!s.phones} onClick={() => set({ phones: false })}>{L('Телефонсыз', 'Без телефонов')}</button>
      </div>
      <div className="sx-seg" role="group" aria-label={L('Ұзақтығы', 'Длительность')}>{([[3, L('3 раунд, 10 минут', '3 раунда, 10 минут')], [5, L('5 раунд, 20 минут', '5 раундов, 20 минут')]] as [number, string][]).map(([k, t]) => <button key={k} type="button" aria-pressed={s.len === k} onClick={() => set({ len: k })}>{t}</button>)}</div>
      {!s.phones && <div className="dg-count"><span>{L(`Неше ${word}?`, s.mode === 'solo' ? 'Сколько игроков?' : s.mode === 'pair' ? 'Сколько пар?' : 'Сколько групп?')}</span><button type="button" aria-label={L('Азайту', 'Меньше')} disabled={s.count <= 2} onClick={() => set({ count: s.count - 1 })}>−</button><b className="tabular">{s.count}</b><button type="button" aria-label={L('Көбейту', 'Больше')} disabled={s.count >= 8} onClick={() => set({ count: s.count + 1 })}>+</button></div>}
      {!s.phones && <p className="dg-hint">{L('Жауапты қағазға жазып, бірге көтереді. Сандарды тақтада өзіңіз тересіз.', 'Ответы пишут на листах и поднимают одновременно. Числа вы вводите на доске.')}</p>}
      {s.phones && !login ? <p className="dg-hint">{L('Телефон қосу үшін ', 'Чтобы подключить телефоны, ')}<Link to="/app">{L('кабинетке кіріңіз', 'войдите в кабинет')}</Link>.</p>
        : <div className="sx-row"><button type="button" className="sx-btn" disabled={busy} onClick={() => (s.phones ? void lobby() : void begin(0))}>{s.phones ? L('Әрі қарай', 'Далее') : L('Бастау', 'Начать')}</button><Link className="sx-btn dg-ghost" to={url('demo')}>{L('Қалай өтетінін көру', 'Как это проходит')}</Link></div>}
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
      {round}<h1>{s.go === 2 ? L('Түзетіп, қайта көр', 'Исправьте и попробуйте ещё') : L(...R.title)}</h1><p>{nb(L(...R.text))}</p><p className="sx-res">{nb(L(...R.ask))}</p>{hint && <p className="dg-f">{L(...R.hint)}</p>}
    </section>
    {!home && <aside className="dg-side"><Clock till={s.till} />{s.phones && <p><b className="tabular">{done} / {active.length}</b>{L('жауап берді', 'ответили')}</p>}</aside>}
    <Marks />
    <footer className="dg-foot">
      {home && <form className="dg-type dg-one" onSubmit={(e) => { e.preventDefault(); if (done && !busy) void fire(); }}><label><input aria-label={L('Жауабың', 'Твой ответ')} placeholder={L('Жауабың', 'Ответ')} inputMode="decimal" enterKeyHint="go" maxLength={8} autoComplete="off" value={typed.m0 || ''} onChange={(x) => setTyped({ m0: x.target.value })} /><span>{L(...R.unit)}</span></label></form>}
      {demo && <Cap t={done ? ['Әр топ жауабын телефоннан жібереді', 'Каждая группа отправляет ответ с телефона'] : ['Есеп тақтада, топтар есептеп жатыр', 'Задача на доске, группы считают']} />}
      {!s.phones && !home && <div className="dg-type">{active.map((p) => <label key={p.id} title={p.name}><i style={{ background: color(p.id) }} /><span>{players.indexOf(p) + 1}</span><input aria-label={p.name} inputMode="decimal" maxLength={8} autoComplete="off" readOnly={demo} tabIndex={demo ? -1 : undefined} value={typed[p.id] || ''} onChange={(x) => setTyped({ ...typed, [p.id]: x.target.value })} /></label>)}</div>}
      {!demo && <><button type="button" className="sx-btn dg-ghost" aria-pressed={hint} onClick={() => setHint(!hint)}>{L('Көмек', 'Подсказка')}</button>
      <button type="button" className="sx-btn dg-fire" disabled={busy || !done} onClick={() => void fire()}>{L(...def.go)}</button></>}
    </footer>
  </>;
  if (s.phase === 'fly') return <><Marks />{demo && <footer className="dg-foot"><Cap t={['Жауаптар үстелде сол күйінде іске асады', 'Ответы сбываются на столе']} /></footer>}</>;
  if (s.phase === 'result') {
    const pts = (p: Player) => s.p[p.id] || 0, hits = players.filter((p) => points(R, s.shots[p.id] ?? null) === 100).length, order = [...players].sort((a, b) => pts(b) - pts(a) || b.score - a.score), few = players.length > 8;
    return <>
      <section className="sx-text dg-text dg-res" key={'r' + s.r + solve}>
        {round}<h1>{home ? (hits ? L('Дәл таптың!', 'Точно!') : L(`+${pts(players[0])} ұпай`, `+${pts(players[0])} баллов`)) : hits ? L(`${hits} ${word} дәл тапты`, `Точных ответов: ${hits}`) : L('Дәл тапқан жоқ', 'Точных ответов нет')}</h1>
        {solve ? <div className="dg-solve">{R.solve.map((x) => <p key={x[0]}>{nb(L(...x))}</p>)}<p className="sx-res">{L('Жауабы', 'Ответ')}: {L(...R.ansText)}</p></div>
          : home ? <><p>{val(s.shots.m0)}{L(...said(R, s.shots.m0 ?? null))}</p><p className="sx-res">{L('Барлығы', 'Всего')}: {s.score.m0 || 0} / {(s.r + 1) * 100}</p></> : <ol className="dg-rank">{order.slice(0, few ? 5 : 8).map((p) => <Row key={p.id} p={p} k={placeOf(players, p.id)} pts={pts(p)} />)}</ol>}
        {!solve && few && <p className="dg-hint">{L('Қалғандары нәтижесін телефонынан көреді.', 'Остальные видят результат в телефоне.')}</p>}
        {demo ? <Cap t={['Ұпайды сайт өзі санайды. Қателескен топ бір рет түзете алады.', 'Баллы считает сайт. Кто ошибся, может один раз исправить.']} /> : <div className="sx-row dg-btns">{canFix && <button type="button" className="sx-btn" onClick={() => void fix()}>{L('Түзетіп көру', 'Исправить')}</button>}<button type="button" className={`sx-btn${canFix ? ' dg-ghost' : ''}`} onClick={next}>{s.r + 1 < ROUNDS.length ? L('Келесі раунд', 'Следующий раунд') : L('Қорытынды', 'Итог')}</button><button type="button" className="sx-btn dg-ghost" aria-pressed={solve} onClick={solution}>{solve ? L('Нәтижесі', 'Результаты') : L('Шешуі', 'Решение')}</button></div>}
      </section><Marks />
    </>;
  }
  const st = ROUNDS.map((x, i) => ({ t: L(...x.title), ...(s.stat[i] || { hit: 0, n: 0 }) })), share = st.map((x) => (x.n ? x.hit / x.n : 1)), low = Math.min(...share), weak = share.every((x) => x === low) ? -1 : low;
  if (demo) return (
    <section className="sx-text dg-text dg-setup dg-end">
      <h1>{L('Сабақта осылай өтеді', 'Так проходит на уроке')}</h1>
      <p>{L('Үш раунд 10 минут алады. Телефон жоқ болса, жауапты қағазға жазып көтереді.', 'Три раунда занимают 10 минут. Если телефонов нет, ответы пишут на листах.')}</p>
      <div className="sx-row"><Link className="sx-btn" to={url()}>{L('Сыныппен бастау', 'Начать с классом')}</Link><Link className="sx-btn dg-ghost" to={url('home')}>{L('Өзім ойнап көру', 'Сыграть самому')}</Link>{login && <Link className="sx-btn dg-ghost" to="/app">{L('Кабинетке', 'В кабинет')}</Link>}</div>
    </section>
  );
  if (home) { const hard = st.filter((x) => !x.hit).map((x) => x.t), sum = s.score.m0 || 0; return (
    <section className="sx-text dg-text dg-res">
      <h1>{sum} / {ROUNDS.length * 100}</h1>
      <p>{hard.length ? `${L('Бірден шықпағаны', 'Не вышло с первого раза')}: ${hard.map((x) => `«${x}»`).join(', ')}.` : L('Бәрін бірінші реттен таптың!', 'Всё верно с первого раза!')}</p>
      {(bestOf(def.id) || 0) > sum && <p>{L('Ең жақсы ұпайың', 'Твой лучший результат')}: {bestOf(def.id)}</p>}
      <div className="sx-row dg-btns"><button type="button" className="sx-btn" onClick={again}>{L('Қайта ойнау', 'Играть ещё раз')}</button><Link className="sx-btn dg-ghost" to="/oiyn">{L('Барлық ойын', 'Все игры')}</Link></div>
      <p className="dg-hint">{L('Қайта ойнағанда есептердің сандары өзгереді.', 'В новой игре числа в задачах будут другими.')}</p>
    </section>
  ); }
  return <>
    <section className="sx-text dg-text dg-res">
      <h1>{rank.length > 1 && rank[0].score === rank[1].score ? L('Бірінші орын бөлінді', 'Первое место разделили') : L(`Жеңімпаз: ${rank[0]?.name || ''}`, `Победитель: ${rank[0]?.name || ''}`)}</h1>
      <ol className="dg-rank dg-rank--end">{rank.slice(0, players.length > 8 ? 5 : 8).map((p) => <Row key={p.id} p={p} k={placeOf(players, p.id)} />)}</ol>
      <div className="sx-row dg-btns">{back && <Link className="sx-btn" to={back}>{L('Сабаққа оралу', 'Вернуться к уроку')}</Link>}<button type="button" className={`sx-btn${back ? ' dg-ghost' : ''}`} onClick={again}>{L('Қайта ойнау', 'Играть ещё раз')}</button>{!back && <Link className="sx-btn dg-ghost" to="/oiyn">{L('Барлық ойын', 'Все игры')}</Link>}</div>
      <p className="dg-hint">{L('Қайта ойнағанда есептердің сандары өзгереді.', 'В новой игре числа в задачах будут другими.')}</p>
    </section>
    {/* мұғалімге: қай есеп қиын болды; аты-жөнсіз, бірінші атудың нәтижесі */}
    <aside className="dg-stat"><h2>{L('Бірінші реттен дәл шыққаны', 'Верно с первого раза')}</h2><ul>{st.map((x) => <li key={x.t} className={weak >= 0 && weak < 0.7 && x.n && x.hit / x.n === weak ? 'weak' : ''}><span>{x.t}</span><i><u style={{ width: `${x.n ? (100 * x.hit) / x.n : 0}%` }} /></i><b className="tabular">{x.hit} / {x.n}</b></li>)}</ul>{weak >= 0 && weak < 0.7 && <p>{L('Белгіленген есепті тағы бір талдаған жөн.', 'Отмеченную задачу стоит разобрать ещё раз.')}</p>}</aside>
  </>;
}
/** Сахнадағы өлшемдер */
function Marks() {
  const { def, s } = useContext(Ctx), r = pickRounds(def.bank, def.short, s.k, s.len)[s.r];
  return <>{r.marks.map((m) => <Tag key={m.at} at={m.at} soft={m.soft}>{L(...m.t)}</Tag>)}</>;
}

export default function Game({ def, back }: { def: GameDef; back?: string }) {
  const { session } = useAccount(), [q] = useSearchParams(), home = q.has('home'), demo = !home && q.has('demo'), [s, setS] = useState(() => (demo ? demoState(def.id) : saved(def.id, home, q.has('v') ? 3 : 5))), [m, onMode] = useState<string>(s.mode), room = useRoom(L(...def.title), m === 'solo' ? '' : m);
  const set = useCallback((p: Partial<State>) => setS((x) => ({ ...x, ...p })), []);
  useEffect(() => { if (demo) return; try { sessionStorage.setItem(keyOf(def.id) + (home ? '-h' : ''), JSON.stringify(s)); } catch { /* */ } }, [s, def.id, home, demo]);
  const v = q.get('v'), n = Number(q.get('n')), src = srcOf(q.get('from')), url = (how?: string) => { const p = [how, v && n ? `v=${encodeURIComponent(v)}&n=${n}` : '', src && `from=${src}`].filter(Boolean).join('&'); return `/oiyn/${def.id}${p ? '?' + p : ''}`; };
  // әкімші есебіне: ойын басталды, соңына жетті
  const uid = session?.user.id, mark = s.phase === 'final' ? (home || demo ? null : 'finish') : s.phase === 'solve' && s.r === 0 && s.go === 1 ? (demo ? 'demo' : home ? 'home' : 'start') : null;
  useEffect(() => { if (mark) logGame(uid, mark, def.id, { v, n, src, phones: s.phones ? room.people.length : 0 }); }, [mark, uid]); // eslint-disable-line react-hooks/exhaustive-deps
  // басқа бөлме ашылса (басқа сыныптың сабағы), ескі ойын жалғаспайды
  const sid = room.s?.id; useEffect(() => { if (!s.phones || s.phase === 'setup' || !sid) return; if (!s.sid) set({ sid }); else if (s.sid !== sid) setS({ ...fresh(def.id), mode: s.mode }); }, [sid, s.sid, s.phase, s.phones, s.mode, set, def.id]);
  return <div className={`dg dg--${s.phase} dg-g-${def.id}${home ? ' dg--home' : demo ? ' dg--demo' : ''}`}><Ctx.Provider value={{ def, s, set, room, back, home, demo, url, login: !!session, m, onMode }}><Desk def={def} round={pickRounds(def.bank, def.short, s.k, s.len)[s.r]}><View /></Desk></Ctx.Provider></div>;
}
