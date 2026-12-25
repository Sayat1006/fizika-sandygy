import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DeckData } from '../../deck/types';
import { TEAM_COLORS, answerOf, fastest, share, slideName, weak, type ReportData } from '../../lib/lesson';
import { isCorrect, quizOf, fromSlide, type SlideQ } from '../../lib/question';
import { IcClose } from '../../ui/icons';
import { L } from '../../lib/i18n';
import type { LessonCtl, Mode, SiteTools } from './useLesson';
import './lesson.css';

/* Сабақ өткізу режимінің тақтадағы көріністері: жол, бастау, сұрақ, командалар, қорытынды */

const mins = (m: number) => { const a = Math.max(0, Math.ceil(m)); return `${a} мин`; };
const clean = (s: string) => s.replace(/\*\*/g, '');
/** Презентациядағы нұсқалы сұрақтар (poll) */
export const pollsOf = (deck: DeckData | null): SlideQ[] => (deck?.slides || []).filter((s) => s.t === 'poll').flatMap((s) => fromSlide(s));

/* ───────── жоғарғы жіңішке жолақ + қалған уақыт ───────── */
const stageLeft = (c: LessonCtl) => (c.min >= c.run!.dur ? L('Уақыт бітті', 'Время вышло') : c.left > 0 ? mins(c.left) : L(`${c.late} мин кеш`, `на ${c.late} мин позже`));

/** Жоғарғы жолақтағы батырма: қазіргі кезең мен қалған уақыт, басса — сабақ жолы ашылады */
export function StageBtn({ c, open, onClick }: { c: LessonCtl; open: boolean; onClick: () => void }) {
  const w = c.way[c.stage];
  return (
    <button type="button" className={`ls-stage${c.late ? ' ls-stage--late' : ''}`} aria-expanded={open} onClick={onClick} title={L('Сабақ жолы', 'Ход урока')}>
      {w ? <><b>{w.s}</b><span className="tabular">{stageLeft(c)}</span></> : <b>{L('Сабақ жолы', 'Ход урока')}</b>}
    </button>
  );
}

/** Панельдер жасырынғанда ғана: төменгі бұрыштағы шағын белгі */
export function PathBar({ c, onOpen, hidden }: { c: LessonCtl; onOpen: () => void; hidden: boolean }) {
  if (!c.run || !c.way.length) return null;
  const w = c.way[c.stage];
  return (
    <>
      <div className="ls-bar" aria-hidden>
        {c.way.map((x, i) => <span key={i} className={i === c.stage ? 'on' : ''} style={{ flexGrow: Math.max(0.5, x.to - x.from) }}><i style={{ width: `${Math.max(0, Math.min(1, (c.min - x.from) / (x.to - x.from))) * 100}%` }} /></span>)}
      </div>
      {!hidden && <button type="button" className={`ls-chip${c.late ? ' ls-chip--late' : ''}`} onClick={onOpen} aria-label={L('Сабақ жолы', 'Ход урока')}>
        <b>{w.s}</b><span className="tabular">{stageLeft(c)}</span>
      </button>}
    </>
  );
}

/* ───────── сабақ жолы (сол жақ панель) ───────── */
/** Ойын мен жарысқа лайық кезең: есеп шығару, жаттығу; табылмаса екінші кезең */
export const workOf = (way: { s: string }[]) => Math.max(1, way.findIndex((w) => /практика|есеп|задач|топтық|жарыс|джигсо/i.test(w.s)));
export function PathPanel({ open, onClose, c, deck, slide, site, skip, onSkip, onSlide, onAct, game }: {
  game?: { url: string; name: [string, string] };
  open: boolean; onClose: () => void; c: LessonCtl; deck: DeckData | null; slide: number; site?: SiteTools; skip: number | null; onSkip: (i: number) => void; onSlide: (i: number) => void;
  onAct: (a: 'start' | 'warm' | 'join' | 'game' | 'quiz' | 'home' | 'remote' | 'end') => void;
}) {
  const last = c.way.length - 1;
  const work = workOf(c.way);
  const acts = (i: number): [string, () => void, boolean?][] => [
    ...(i === 0 && site?.warm.length ? [[L(`Өткенді еске түсіру: ${site.warm.length} сұрақ`, `Повторение: ${site.warm.length} вопроса`), () => onAct('warm')] as [string, () => void]] : []),
    ...(i === 0 && site?.online ? [[L('Оқушылардың телефонын қосу', 'Подключить телефоны учеников'), () => onAct('join')] as [string, () => void]] : []),
    ...(i === work && i !== last && (deck?.quiz?.length || pollsOf(deck).length) ? [[L('Командалық жарыс', 'Командное соревнование'), () => onAct('game')] as [string, () => void]] : []),
    ...(i === last && deck?.quiz?.length ? [[L(`Қорытынды тест: ${deck.quiz.length} сұрақ`, `Итоговый тест: ${deck.quiz.length} вопроса`), () => onAct('quiz')] as [string, () => void]] : []),
    ...(i === last && site?.online ? [[L('Үй тапсырмасын сілтемемен беру', 'Домашнее задание по ссылке'), () => onAct('home')] as [string, () => void]] : []),
  ];
  return (
    <aside className={`ls-path${open ? ' ls-path--open' : ''}`} aria-label={L('Сабақ жолы', 'Ход урока')} aria-hidden={!open} inert={!open}>
      <div className="bd-live__head"><b>{L('Сабақ жолы', 'Ход урока')}</b><button className="bd-x" type="button" onClick={onClose} aria-label={L('Жабу', 'Закрыть')}><IcClose /></button></div>
      {!c.run ? <button type="button" className="bd-pill ls-go" onClick={() => onAct('start')}>{L('Сабақты бастау', 'Начать урок')}</button> : (
        <div className="ls-time"><b className="tabular">{Math.floor(c.min)}</b><span>/ {c.run.dur} мин</span>
          {c.late > 0 ? <em className="late">{L(`жоспардан ${c.late} мин кеш`, `отставание ${c.late} мин`)}</em> : c.stage > c.plan ? <em>{L('жоспардан ерте', 'с опережением')}</em> : <em>{L('жоспар бойынша', 'по плану')}</em>}</div>
      )}
      {c.run && c.late > 0 && skip !== null && (
        <div className="ls-tip"><p>{L('Уақыт үнемдеу үшін мына слайдты өткізіп жіберуге болады:', 'Чтобы сэкономить время, можно пропустить слайд:')} <b>{skip + 1}. {slideName(deck?.slides[skip])}</b></p>
          <button type="button" onClick={() => onSkip(skip)}>{L('Өткізу', 'Пропустить')}</button></div>
      )}
      <ol className="ls-stages">
        {c.way.map((w, i) => {
          const on = i === c.stage;
          return (
            <li key={i} className={`${on ? 'on' : ''}${i < c.stage ? ' done' : ''}`}>
              <button type="button" disabled={!w.f} onClick={() => onSlide(w.f - 1)}><i>{i + 1}</i><span><b>{w.s}</b><small>{Math.round(w.from)}–{Math.round(w.to)} мин{w.f ? ` · ${L('слайд', 'слайды')} ${w.f}–${w.l}` : ''}</small></span></button>
              {on && deck && w.f > 0 && <div className="ls-slides">{deck.slides.slice(w.f - 1, w.l).map((s, k) => { const n = w.f - 1 + k; return <button key={n} type="button" aria-current={n === slide} title={slideName(s)} onClick={() => onSlide(n)}>{n + 1}</button>; })}</div>}
              {game && i === work && <a className="ls-act" href={game.url}>{L('Ойын', 'Игра')}: {L(...game.name)}</a>}
              {acts(i).map(([t, f]) => <button key={t} type="button" className="ls-act" onClick={f}>{t}</button>)}
            </li>
          );
        })}
      </ol>
      {!c.way.length && <p className="bd-live__muted">{L('Бұл сабақтың кезеңдері жоқ.', 'Этапов у этого урока нет.')}</p>}
      <div className="ls-foot">
        {site?.online && <button type="button" onClick={() => onAct('remote')}>{site.remote.on ? L('Пульт қосулы', 'Пульт подключён') : L('Телефонды пульт ету', 'Телефон как пульт')}</button>}
        {c.run && <button type="button" className="ls-end" onClick={() => onAct('end')}>{L('Сабақты аяқтау', 'Завершить урок')}</button>}
      </div>
    </aside>
  );
}

/* ───────── толық экранды терезе ───────── */
export function Full({ title, sub, onClose, children }: { title: string; sub?: string; onClose?: () => void; children: ReactNode }) {
  useEffect(() => { if (!onClose) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [onClose]);
  return (
    <div className="ls-full" role="dialog" aria-modal aria-label={title}>
      <div className="ls-card">
        <header><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{onClose && <button className="bd-x" type="button" onClick={onClose} aria-label={L('Жабу', 'Закрыть')}><IcClose /></button>}</header>
        {children}
      </div>
    </div>
  );
}
function Pick<T extends string | number>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { v: T; t: string; d?: string }[] }) {
  return <div className="ls-pick" role="group">{items.map((x) => <button key={String(x.v)} type="button" aria-pressed={x.v === value} onClick={() => onChange(x.v)}><b>{x.t}</b>{x.d && <small>{x.d}</small>}</button>)}</div>;
}

/* ───────── сабақты бастау ───────── */
export function StartCard({ topic, grade, site, onStart, onClose }: { topic: string; grade: number; site?: SiteTools; onStart: (o: { dur: number; classId: string | null; mode: Mode }) => void; onClose: () => void }) {
  const get = (k: string, d: string) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
  const cls = (site?.classes || []).filter((x) => !x.grade || x.grade === grade);
  const [dur, setDur] = useState(() => +get('fs-ls-dur', '45') || 45);
  const [mode, setMode] = useState<Mode>(() => (site?.online ? (get('fs-ls-mode', 'hand') as Mode) : 'hand'));
  const [c, setC] = useState<string>(() => { const x = get('fs-ls-cls-' + grade, ''); return cls.some((y) => y.id === x) ? x : cls.length === 1 ? cls[0].id : ''; });
  const go = () => { try { localStorage.setItem('fs-ls-dur', String(dur)); localStorage.setItem('fs-ls-mode', mode); localStorage.setItem('fs-ls-cls-' + grade, c); } catch { /* */ } onStart({ dur, mode, classId: c || null }); };
  return (
    <Full title={L('Сабақты бастау', 'Начать урок')} sub={topic} onClose={onClose}>
      {cls.length > 0 && <><h3>{L('Сынып', 'Класс')}</h3><Pick value={c} onChange={setC} items={[...cls.map((x) => ({ v: x.id, t: x.name, d: L(`${x.students.length} оқушы`, `учеников: ${x.students.length}`) })), { v: '', t: L('Тізімсіз', 'Без списка') }]} /></>}
      {site?.online && <><h3>{L('Оқушылар сұраққа қалай жауап береді?', 'Как ученики отвечают на вопросы?')}</h3>
        <Pick<Mode> value={mode} onChange={setMode} items={[
          { v: 'phone', t: L('Телефонмен', 'С телефона'), d: L('QR-код арқылы қосылады', 'Подключаются по QR-коду') },
          { v: 'card', t: L('Қағаз карточкамен', 'Бумажными карточками'), d: L('Сіз телефон камерасымен санайсыз', 'Вы считываете камерой телефона') },
          { v: 'hand', t: L('Қол көтеріп', 'Поднимая руку'), d: L('Нәтиже жазылмайды', 'Результаты не записываются') }]} /></>}
      <h3>{L('Сабақтың ұзақтығы', 'Длительность урока')}</h3>
      <Pick value={dur} onChange={setDur} items={[45, 40, 35, 30].map((v) => ({ v, t: `${v} мин` }))} />
      <div className="ls-btns"><button type="button" className="bd-pill" onClick={go}>{L('Бастау', 'Начать')}</button></div>
    </Full>
  );
}

/* ───────── телефонды пульт ету ───────── */
export function RemotePair({ site, cards, onClose }: { site: SiteTools; cards: boolean; onClose: () => void }) {
  const r = site.remote;
  const [img, setImg] = useState('');
  useEffect(() => { if (!r.on) r.pair().catch(() => {}); return () => r.cancel(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (r.url) void import('qrcode').then((m) => m.default.toDataURL(r.url, { margin: 1, width: 640 })).then(setImg); }, [r.url]);
  return (
    <Full title={r.on ? L('Телефон қосылды', 'Телефон подключён') : L('Телефоныңызды пульт етіңіз', 'Сделайте телефон пультом')} onClose={onClose}
      sub={r.on ? undefined : L('Бұл код тек мұғалімге. Бірінші қосылған телефон ғана қабылданады.', 'Этот код только для учителя. Примется только первый подключившийся телефон.')}>
      {r.on ? (<>
        <p className="ls-note">{L('Слайдты телефоннан ауыстырасыз. Жазбалар мен дұрыс жауаптар тек телефонда көрінеді.', 'Листайте слайды с телефона. Заметки и правильные ответы видны только на телефоне.')}</p>
        <div className="ls-btns"><button type="button" className="bd-pill" onClick={onClose}>{L('Жалғастыру', 'Продолжить')}</button><button type="button" className="bd-pill bd-pill--ghost" onClick={() => { r.off(); setTimeout(() => void r.pair(), 300); }}>{L('Басқа телефон қосу', 'Подключить другой телефон')}</button></div>
      </>) : (
        <div className="ls-qr">{img ? <img src={img} alt="QR-код" /> : <span>{L('Дайындалуда…', 'Подготовка…')}</span>}
          <ol><li>{L('Телефоныңыздың камерасын кодқа бағыттаңыз.', 'Наведите камеру телефона на код.')}</li><li>{L('Шыққан сілтемені ашыңыз. Кабинетке кіру керек емес.', 'Откройте появившуюся ссылку. Входить в кабинет не нужно.')}</li>{cards && <li>{L('Карточкаларды да осы телефонмен санайсыз.', 'Этим же телефоном вы будете считывать карточки.')}</li>}</ol></div>
      )}
    </Full>
  );
}

/* ───────── сұрақ толық экранда ───────── */
export function Show({ c, mode, remoteOn }: { c: LessonCtl; mode: Mode; remoteOn: boolean }) {
  const s = c.show!, q = c.q!;
  const lq = c.live(q, true, s.reveal);
  const opts = q.options || [];
  const all = c.people.map((p) => answerOf(p, lq, c.phones, c.cards)).filter((x): x is string => x !== null);
  const total = Math.max(c.people.length, all.length), max = Math.max(1, all.length);
  const right = all.filter((a) => isCorrect(lq, a) === true).length;
  const fast = s.reveal ? fastest(lq, c.people, c.phones) : [];
  const name = { warm: L('Өткенді еске түсіру', 'Повторение'), quiz: L('Қорытынды тест', 'Итоговый тест'), game: L('Командалық жарыс', 'Командное соревнование'), slide: L('Сұрақ', 'Вопрос') }[s.kind] || '';
  return (
    <div className="ls-show" role="dialog" aria-label={name}>
      <header><span>{name}{s.qs.length > 1 && ` · ${s.at + 1} / ${s.qs.length}`}</span>
        {(all.length > 0 || c.people.length > 0) && <span className="ls-show__n tabular">{L('Жауап берді', 'Ответили')}: <b>{all.length}</b> / {total}</span>}
        <button className="bd-x" type="button" onClick={c.closeShow} aria-label={L('Жабу', 'Закрыть')}><IcClose /></button></header>
      <div className="ls-show__main">
        <p className={`ls-show__q${q.text.length > 110 ? ' ls-show__q--s' : ''}`}>{clean(q.text)}</p>
        {opts.length > 0 ? (
          <div className="ls-opts">
            {opts.map((o, k) => {
              const n = all.filter((a) => a === o).length, ok = q.correct === o;
              return <div key={k} className={`ls-opt ls-opt--${k}${s.reveal ? (ok ? ' ok' : ' no') : ''}`}>{s.reveal && all.length > 0 && <i style={{ width: `${(n / max) * 100}%` }} />}<b>{'ABCDEF'[k]}</b><span>{clean(o)}</span>{s.reveal && all.length > 0 && <em className="tabular">{Math.round((n / max) * 100)}%</em>}</div>;
            })}
          </div>
        ) : s.reveal && q.correct && <p className="ls-show__ans">{clean(q.correct)}</p>}
        {s.reveal && all.length > 0 && <p className="ls-show__sum">{L('Дұрыс жауап бергендер', 'Верно ответили')}: <b>{Math.round((right / all.length) * 100)}%</b>{fast.length > 0 && <> · {L('Ең жылдам', 'Самые быстрые')}: <b>{fast.join(', ')}</b></>}</p>}
        {!s.reveal && mode === 'card' && <p className="ls-show__hint">{remoteOn ? L('Карточканы жауабың жоғары тұратындай етіп көтер', 'Подними карточку так, чтобы твой ответ был сверху') : L('Карточкаларды санау үшін «Сабақ жолы» → «Телефонды пульт ету»', 'Чтобы считать карточки: «Ход урока» → «Телефон как пульт»')}</p>}
      </div>
      {c.teams && s.kind === 'game' && <TeamBar c={c} />}
      <footer>
        {s.at > 0 && <button type="button" className="bd-pill bd-pill--ghost" onClick={c.back}>{L('Алдыңғы', 'Назад')}</button>}
        <button type="button" className="bd-pill" onClick={c.advance}>{!s.reveal ? L('Жауапты көрсету', 'Показать ответ') : s.at < s.qs.length - 1 ? L('Келесі сұрақ', 'Следующий вопрос') : L('Аяқтау', 'Завершить')}</button>
      </footer>
    </div>
  );
}

/* ───────── командалар ───────── */
export function TeamBar({ c }: { c: LessonCtl }) {
  const top = Math.max(...c.scores);
  return (
    <div className="ls-teams">
      {c.teams!.map((t, k) => (
        <div key={k} style={{ ['--tc' as string]: TEAM_COLORS[k] }} className={top > 0 && c.scores[k] === top ? 'top' : ''}>
          <button type="button" onClick={() => c.bonus(k, -1)} aria-label={`${t.name} −1`}>−</button>
          <span><small>{t.name}</small><b className="tabular">{c.scores[k]}</b></span>
          <button type="button" onClick={() => c.bonus(k, 1)} aria-label={`${t.name} +1`}>+</button>
        </div>
      ))}
    </div>
  );
}
export function GameCard({ c, deck, onClose }: { c: LessonCtl; deck: DeckData | null; onClose: () => void }) {
  const qs = useMemo(() => {
    const used = new Set(c.asked.map((x) => x.text)), out: SlideQ[] = [];
    [...pollsOf(deck), ...quizOf(deck)].forEach((x) => { if (!used.has(x.text) && !out.some((y) => y.text === x.text)) out.push(x); });
    return out.length ? out : [...pollsOf(deck), ...quizOf(deck)];
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Full title={L('Командалық жарыс', 'Командное соревнование')} sub={L(`${qs.length} сұрақ. Команда ұпайы — дұрыс жауап бергендердің үлесі, сондықтан оқушы саны тең болмаса да әділ.`, `Вопросов: ${qs.length}. Баллы команды — доля верно ответивших, поэтому честно и при разном числе учеников.`)} onClose={onClose}>
      <h3>{L('Неше команда?', 'Сколько команд?')}</h3>
      <Pick value={c.teams?.length || 0} onChange={(n) => c.setTeams(n)} items={[2, 3, 4].map((v) => ({ v, t: String(v) }))} />
      {c.teams && <>
        <div className="ls-roster">{c.teams.map((t, k) => <div key={k} style={{ ['--tc' as string]: TEAM_COLORS[k] }}><b>{t.name}</b>{t.ids.length ? t.ids.map((id) => <span key={id}>{c.people.find((p) => p.id === id)?.name}</span>) : <small>{L('Қатар бойынша бөліңіз', 'Разделите по рядам')}</small>}</div>)}</div>
        {!c.people.length && <p className="ls-note">{L('Телефон да, карточка да қосылмаған: ұпайды + және − батырмаларымен өзіңіз қоясыз.', 'Телефоны и карточки не подключены: баллы ставите сами кнопками + и −.')}</p>}
        <div className="ls-btns"><button type="button" className="bd-pill" onClick={() => { onClose(); c.openShow('game', qs); }}>{L('Жарысты бастау', 'Начать')}</button>{c.people.length > 1 && <button type="button" className="bd-pill bd-pill--ghost" onClick={() => c.setTeams(c.teams!.length)}>{L('Қайта араластыру', 'Перемешать')}</button>}</div>
      </>}
    </Full>
  );
}

/* ───────── үй тапсырмасы ───────── */
const plusDays = (d: number) => new Date(Date.now() + d * 864e5 + 5 * 3600e3).toISOString().slice(0, 10); // Қазақстан уақыты (UTC+5)
export function HomeCard({ classId, deck, site, onClose }: { classId: string | null; deck: DeckData | null; site: SiteTools; onClose: () => void }) {
  const qs = useMemo(() => { const o: SlideQ[] = []; [...quizOf(deck), ...pollsOf(deck)].forEach((x) => { if (!o.some((y) => y.text === x.text)) o.push(x); }); return o; }, [deck]);
  const [note, setNote] = useState(() => { const h = deck?.slides.find((s) => s.t === 'home') as { items?: [string, string][] } | undefined; return (h?.items || []).map(([a, b]) => clean(`${a}: ${b}`)).join('\n').slice(0, 900); });
  const [due, setDue] = useState(plusDays(3));
  const [url, setUrl] = useState(''), [img, setImg] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ok, setOk] = useState(false);
  const make = async () => {
    setBusy(true); setErr('');
    try { const u = await site.makeHomework({ class_id: classId, note, due, qs }); setUrl(u); setImg(await (await import('qrcode')).default.toDataURL(u, { margin: 1, width: 640 })); }
    catch { setErr(L('Тапсырма жасалмады. Интернетті тексеріңіз.', 'Не удалось создать задание. Проверьте интернет.')); }
    setBusy(false);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(url); setOk(true); setTimeout(() => setOk(false), 2000); } catch { /* */ } };
  if (url) return (
    <Full title={L('Үй тапсырмасы дайын', 'Домашнее задание готово')} sub={L(`Мерзімі: ${due.split('-').reverse().join('.')} (қоса алғанда)`, `Срок: ${due.split('-').reverse().join('.')} (включительно)`)} onClose={onClose}>
      <div className="ls-qr">{img && <img src={img} alt="QR-код" />}<div><p>{L('Оқушылар кодты түсіріп алады немесе сілтемені сынып чатына жібересіз.', 'Ученики сканируют код, или отправьте ссылку в чат класса.')}</p><code>{url.replace(/^https?:\/\//, '')}</code><div className="ls-btns"><button type="button" className="bd-pill" onClick={copy}>{ok ? L('Көшірілді', 'Скопировано') : L('Сілтемені көшіру', 'Скопировать ссылку')}</button></div></div></div>
    </Full>
  );
  return (
    <Full title={L('Үй тапсырмасы', 'Домашнее задание')} sub={L(`Осы сабақтан ${Math.min(12, qs.length)} тест сұрағы. Жүйе өзі тексереді, нәтижесі «Оқушыларым» бетінде көрінеді.`, `Вопросов по уроку: ${Math.min(12, qs.length)}. Проверка автоматическая, результаты — на странице «Мои ученики».`)} onClose={onClose}>
      <h3>{L('Мерзімі', 'Срок')}</h3>
      <Pick value={due} onChange={setDue} items={[[1, L('Ертең', 'Завтра')], [3, L('3 күн', '3 дня')], [7, L('1 апта', '1 неделя')]].map(([d, t]) => ({ v: plusDays(d as number), t: String(t) }))} />
      <h3>{L('Қосымша тапсырма (оқушыға көрінеді)', 'Дополнительно (видно ученику)')}</h3>
      <textarea className="ls-area" value={note} maxLength={1000} rows={4} onChange={(e) => setNote(e.target.value)} />
      {err && <p className="bd-live__err">{err}</p>}
      <div className="ls-btns"><button type="button" className="bd-pill" disabled={busy || !qs.length} onClick={make}>{L('Сілтеме жасау', 'Создать ссылку')}</button></div>
    </Full>
  );
}

/* ───────── қорытынды: тақтада тек сынып бойынша жалпы нәтиже, жеке қателер — мұғалімнің кабинетінде ───────── */
export function Summary({ data, saved, site, onHome, onClose }: { data: ReportData; saved: boolean | null; site?: SiteTools; onHome: () => void; onClose: () => void }) {
  const ks = data.questions.map((_, i) => share(data, i)).filter((x): x is number => x !== null);
  const avg = ks.length ? Math.round(ks.reduce((a, b) => a + b, 0) / ks.length * 100) : null;
  const top = data.people.map((p) => ({ name: p.name, k: p.a.filter(Boolean).length })).filter((p) => p.k > 0).sort((a, b) => b.k - a.k).slice(0, 3);
  const w = weak(data).slice(0, 3);
  return (
    <Full title={L('Сабақ аяқталды', 'Урок завершён')} onClose={onClose}>
      {avg !== null ? <>
        <div className="ls-stats"><div><b>{avg}%</b><small>{L('дұрыс жауап', 'верных ответов')}</small></div><div><b>{data.questions.length}</b><small>{L('сұрақ', 'вопросов')}</small></div><div><b>{data.people.filter((p) => p.a.some((x) => x !== null)).length}</b><small>{L('оқушы жауап берді', 'учеников ответили')}</small></div></div>
        {data.teams && <p className="ls-note">{data.teams.map((t) => `${t.name}: ${t.score}`).join(' · ')}</p>}
        {top.length > 0 && <p className="ls-note">{L('Үздіктер', 'Лучшие')}: <b>{top.map((t) => t.name).join(', ')}</b></p>}
        {w.length > 0 && <><h3>{L('Қайталау керек', 'Стоит повторить')}</h3><ul className="ls-weak">{w.map((x) => <li key={x.i}><b>{Math.round(x.k! * 100)}%</b>{clean(x.q.text)}</li>)}</ul></>}
      </> : <p className="ls-note">{L('Бұл сабақта жауап жиналған жоқ. Келесі жолы оқушылардың телефонын немесе қағаз карточкаларды қосып көріңіз: кім не түсінбегені көрінеді.', 'Ответы на этом уроке не собирались. В следующий раз подключите телефоны учеников или бумажные карточки: станет видно, кто что не понял.')}</p>}
      {site && saved !== null && <p className="ls-note">{saved ? L('Қорытынды «Оқушыларым» бетінде сақталды.', 'Итоги сохранены на странице «Мои ученики».') : L('Интернет жоқ: қорытынды осы құрылғыда тұр, интернет қосылғанда өзі жіберіледі.', 'Нет интернета: итоги сохранены на этом устройстве и отправятся сами, когда он появится.')}</p>}
      <div className="ls-btns">{site?.online && <button type="button" className="bd-pill" onClick={onHome}>{L('Үй тапсырмасын беру', 'Дать домашнее задание')}</button>}<button type="button" className="bd-pill bd-pill--ghost" onClick={onClose}>{L('Жабу', 'Закрыть')}</button></div>
    </Full>
  );
}
