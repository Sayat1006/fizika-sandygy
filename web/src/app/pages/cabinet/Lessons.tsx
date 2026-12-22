import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from '../../lib/account';
import { GRADES, VARIANT, labOf, week } from '../../lib/config';
import { dm, downloadFile, type Lesson } from '../../lib/data';
import { IcBusy, IcDone, IcKmzh, IcLab, IcList, IcLock, IcSearch } from '../../ui/icons';
import { Segmented, useToast } from '../../ui/kit';
import { keyOf } from '../../lib/next';
import LessonActions from './LessonActions';
import { Thumb } from '../../ui/Fam';
import { famOfLesson, famName } from '../../lib/topic';
import WeekPack from './WeekPack';
import { hasEl } from '../../el/route';
import { L } from '../../lib/i18n';

const DOW = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'];
const DOW_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const dowOf = (d: string) => L(DOW, DOW_RU)[((Date.parse(d) / 864e5 + 3) % 7 + 7) % 7];
/** сынып осы кіргенде ғана есте қалады: келесі жолы жақын сабақтың сыныбы ашылады */
export const ses = { get: () => { try { return +(sessionStorage.getItem('fs-g') || 0); } catch { return 0; } }, set: (g: number) => { try { sessionStorage.setItem('fs-g', String(g)); } catch { /* */ } } };
const store = { get: (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* жеке режим */ } } };

/** Сабақтар: «Осы апта» (карточкалар) және «Тақырыптар» (бүкіл ҚТЖ, іздеу, зертханалық жұмыстар) */
export default function Lessons({ lessons, first, onView, onLock, onClasses, sel, onSelect }: {
  lessons: Lesson[]; /** жақын сабақтың сыныбы */ first: number; onView: (l: Lesson) => void; onLock: (g: number) => void; onClasses: () => void;
  /** кең экран: таңдалған сабақ оң жақта ашылады */ sel?: string | null; onSelect?: (l: Lesson | null, auto?: boolean) => void;
}) {
  const { profile, subOf } = useAccount();
  const ready = useMemo(() => new Set(lessons.map((l) => l.v)), [lessons]);
  const mine = profile?.variants || [];
  const teaches = (g: number) => mine.some((v) => v === String(g) || v.startsWith(g + '-'));
  const myVariants = (g: number) => mine.filter((v) => VARIANT[v]?.grade === g && ready.has(v));
  const grades = GRADES.filter(teaches);

  const [mode, setMode] = useState<'week' | 'all'>(() => (store.get('fs-mode', 'week') === 'all' ? 'all' : 'week'));
  const [grade, setGrade] = useState<number>(ses.get);
  const [query, setQuery] = useState('');
  const [labOnly, setLabOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const g = grades.includes(grade as never) ? grade : grades.includes(first as never) ? first : grades[0];
  const w = week();

  if (!grades.length) {
    return (
      <div className="need rise">
        <h3>{L('Сыныптарыңызды бекітіңіз', 'Укажите свои классы')}</h3>
        <p>{L('Қай сыныптарда сабақ беретініңізді белгілесеңіз, кабинетте тек солардың сабақтары шығады.', 'Отметьте классы, в которых вы ведёте уроки, — в кабинете будут только они.')}</p>
        <button className="btn btn--primary" type="button" onClick={onClasses}>{L('Сыныптарды таңдау', 'Выбрать классы')}</button>
      </div>
    );
  }
  const vs = myVariants(g), sub = subOf(g);
  const pick = (x: number) => { setGrade(x); ses.set(x); setOpen(null); };
  const switchMode = (m: 'week' | 'all') => { setMode(m); store.set('fs-mode', m); };

  return (
    <section className="lessons">
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'week'} onClick={() => switchMode('week')}>{L('Осы апта', 'Эта неделя')}</button>
        <button type="button" role="tab" aria-selected={mode === 'all'} onClick={() => switchMode('all')}>{L('Тақырыптар', 'Темы')}</button>
      </div>
      {(grades.length > 1 || !sub) && (
        <div className="lessons__bar">
          {grades.length > 1 && <Segmented label={L('Сынып', 'Класс')} value={g} onChange={pick} items={grades.map((x) => ({ value: x, label: L(`${x}-сынып`, `${x} класс`) }))} />}
          {!sub && <button className="link lessons__lock" type="button" onClick={() => onLock(g)}><IcLock width={13} height={13} />{L('Бұл сыныпқа жазылым жоқ', 'На этот класс нет подписки')}</button>}
        </div>
      )}

      {!vs.length ? (
        <div className="empty">{L('Бұл бағыттың материалдары әзірленуде.', 'Материалы этого направления готовятся.')} <button className="link" type="button" onClick={onClasses}>{L('Сабақ кестем', 'Моё расписание')}</button></div>
      ) : mode === 'week' ? (
        <WeekView key={g} lessons={lessons} vs={vs} g={g} w={w} onView={onView} onAll={() => switchMode('all')} sel={sel} onSelect={onSelect} />
      ) : (
        <AllView key={g} lessons={lessons} vs={vs} g={g} w={w} query={query} setQuery={setQuery} labOnly={labOnly} setLabOnly={setLabOnly} open={open} setOpen={(k) => { setOpen(k); const l = k && lessons.find((x) => `${x.v}|${x.n}` === k); if (l) onSelect?.(l); }} onView={onView} onLock={onLock} sel={sel} onSelect={onSelect}
          others={grades.filter((x) => x !== g).flatMap((x) => myVariants(x))} onOther={(l) => { const x = VARIANT[l.v]?.grade || l.grade; setGrade(x); ses.set(x); const k = `${l.v}|${l.n}`; setOpen(k); onSelect?.(l); }} />
      )}

      <div className="tools" aria-label={L('Құралдар', 'Инструменты')}>
        <WeekPack lessons={lessons} />
        {vs.map((v) => <KtzhBtn key={v} v={v} g={g} label={g >= 10 ? VARIANT[v].short : ''} locked={!sub} onLock={() => onLock(g)} />)}
        <Link className="tool" to="/class"><IcList /><span><b>{L('Оқушыларым', 'Мои ученики')}</b><small>{L('Тізім, карточка, қорытынды', 'Списки, карточки, итоги')}</small></span></Link>
        {vs[0] && hasEl(vs[0]) && <Link className="tool" to={`/el/${vs[0]}`}><IcMap /><span><b>{L('Физика елі', 'Страна физики')}</b><small>{(() => { const y = lessons.filter((l) => l.v === vs[0]), d = y.filter((l) => l.date < w.today).length; return L(`${d} / ${y.length} сабақ өтті`, `пройдено ${d} из ${y.length}`); })()}</small></span></Link>}
      </div>
    </section>
  );
}

const IcMap = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 4L3 6.5v13L9 17l6 3 6-2.5v-13L15 7zM9 4v13M15 7v13" /></svg>;

/** Бағыттың жылдық ҚТЖ-сын жүктеу (жазылыммен; жүктеу шегіне кірмейді) */
function KtzhBtn({ v, g, label, locked, onLock }: { v: string; g: number; label: string; locked: boolean; onLock: () => void }) {
  const toast = useToast();
  const [st, setSt] = useState<'idle' | 'busy' | 'done'>('idle');
  const run = async () => {
    setSt('busy');
    try { await downloadFile(v, 0, 'ktzh'); setSt('done'); setTimeout(() => setSt('idle'), 2200); }
    catch (e) { toast((e as Error).message); setSt('idle'); }
  };
  return (
    <button className="tool" type="button" onClick={locked ? onLock : run} disabled={st === 'busy'} title={locked ? L('Жазылыммен ашылады', 'Доступно по подписке') : L('Күнтізбелік-тақырыптық жоспар (Word)', 'Календарно-тематическое планирование (Word)')}>
      {locked ? <IcLock /> : st === 'busy' ? <IcBusy className="spin" /> : st === 'done' ? <IcDone /> : <IcKmzh />}
      <span><b>{L('ҚТЖ жүктеу', 'Скачать КТП')}</b><small>{L(`${g}-сынып`, `${g} класс`)}{label ? ` · ${label}` : L(', жылдық жоспар', ', план на год')}</small></span>
    </button>
  );
}

type W = ReturnType<typeof week>;

function WeekView({ lessons, vs, g, w, onView, onAll, sel, onSelect }: {
  lessons: Lesson[]; vs: string[]; g: number; w: W; onView: (l: Lesson) => void; onAll: () => void;
  sel?: string | null; onSelect?: (l: Lesson | null, auto?: boolean) => void;
}) {
  const act = onSelect || onView; // кең экран: оң жақ панельде, телефон: қарау терезесінде (тақта мен жүктеу сол жерде)
  const shown = useMemo(() => lessons.filter((l) => vs.includes(l.v) && l.date >= w.from && l.date <= w.to), [lessons, vs, w.from, w.to]);
  // кең экранда: көрсетілген сабақтардың бірі әрқашан таңдаулы (бүгінгісі не біріншісі)
  useEffect(() => {
    if (!onSelect || shown.some((l) => keyOf(l) === sel)) return;
    onSelect(shown.find((l) => l.date >= w.today) || shown[0] || null, true);
  }, [shown.map(keyOf).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {!shown.length ? (
        <div className="empty">{L('Бұл аптада сабақ жоқ.', 'На этой неделе уроков нет.')} <button className="link" type="button" onClick={onAll}>{L('Тақырыптар', 'Темы')}</button></div>
      ) : (
        <div className="cards">
          {shown.map((l, i) => (
            <article key={l.v + l.n} className={`card rise${l.date === w.today ? ' card--today' : ''} card--pick${sel === keyOf(l) ? ' card--sel' : ''}`} style={{ animationDelay: `${i * 0.05}s` }}
              onClick={(e) => { if (!(e.target as HTMLElement).closest('a, button')) act(l); }}>
              <div className="card__date"><b>{+l.date.slice(8)}</b><span>{dowOf(l.date)}</span></div>
              <div className="card__body">
                <h3><button type="button" onClick={() => act(l)}>{l.topic}</button></h3>
                <small>№{l.disp}{g >= 10 ? ` · ${VARIANT[l.v].short}` : ''} · {l.bolim}</small>
              </div>
              <Thumb l={l} />
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function AllView({ lessons, vs, g, w, query, setQuery, labOnly, setLabOnly, open, setOpen, onView, onLock, sel, others, onOther, onSelect }: {
  lessons: Lesson[]; vs: string[]; g: number; w: W; query: string; setQuery: (s: string) => void; labOnly: boolean; setLabOnly: (b: boolean) => void;
  open: string | null; setOpen: (k: string | null) => void; onView: (l: Lesson) => void; onLock: (g: number) => void; sel?: string | null;
  others: string[]; onOther: (l: Lesson) => void; onSelect?: (l: Lesson | null, auto?: boolean) => void;
}) {
  const q = query.trim().toLowerCase();
  const labCount = lessons.filter((l) => vs.includes(l.v) && labOf(l)).length;
  const now = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState<Record<string, boolean>>({}); // қолмен ашқан-жапқан бөлімдер
  useEffect(() => { if (!q && !labOnly) now.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const firstNow = lessons.find((l) => vs.includes(l.v) && l.date >= w.from && l.date <= w.to);
  // кең экранда «Тақырыптар» ашылғанда да панель бос тұрмасын — осы аптаның сабағы
  useEffect(() => { if (onSelect && !sel && firstNow) onSelect(firstNow, true); }, [firstNow?.v, firstNow?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  let hits = 0;
  const lists = vs.map((v) => {
    const rows = lessons.filter((l) => l.v === v && (!q || (l.disp + ' ' + l.topic).toLowerCase().includes(q)) && (!labOnly || labOf(l)));
    hits += rows.length;
    // бөлімдер: қатар тұрған бір бөлімнің сабақтары
    const sects: { bol: string; rows: Lesson[] }[] = [];
    for (const l of rows) { const last = sects[sects.length - 1]; if (last && last.bol === l.bolim) last.rows.push(l); else sects.push({ bol: l.bolim, rows: [l] }); }
    const cur = Math.max(0, sects.findIndex((s) => s.rows.some((l) => l.date >= w.from)));
    return (
      <div key={v}>
        {vs.length > 1 && <h3 className="topics__variant">{VARIANT[v].short}</h3>}
        {sects.map((s, si) => {
          const id = `${v}|${si}`, all = !!q || labOnly, isCur = si === cur;
          const opened = all || (flip[id] ?? (isCur || (!onSelect && s.rows.some((l) => open === `${l.v}|${l.n}`))));
          return (
            <section key={id} className={`sect fam--${famOfLesson(s.rows[0])}`}>
              {!q && <button type="button" className="sect__head" aria-expanded={opened} disabled={all} onClick={() => setFlip((f) => ({ ...f, [id]: !opened }))} title={famName(famOfLesson(s.rows[0]))}>
                <b>{s.bol}</b><span className={isCur && !all ? 'on' : ''}>{isCur && !all ? L('қазір', 'сейчас') : L(`${s.rows.length} сабақ`, `${s.rows.length} ур.`)}</span><i className="topic__chev" aria-hidden />
              </button>}
              {opened && <div className="sect__list">{s.rows.map((l) => {
                const k = `${l.v}|${l.n}`, isNow = l.date >= w.from && l.date <= w.to, lab = labOf(l), isOpen = !onSelect && open === k;
                return (
                  <div key={k} className={`topic${isOpen ? ' topic--open' : ''}${isNow ? ' topic--now' : ''}${sel === k ? ' topic--sel' : ''}`} ref={firstNow === l ? now : undefined}>
                    {/* кең экранда сабақ оң жақта ашылады, телефонда — осы жерде */}
                    <button className="topic__head" type="button" {...(onSelect ? { 'aria-pressed': sel === k } : { 'aria-expanded': isOpen })} onClick={() => setOpen(!onSelect && isOpen ? null : k)}>
                      <span className="topic__n tabular">{l.disp}</span><Thumb l={l} />
                      <span className="topic__t">{l.topic}{lab?.exp && <small><IcLab width={14} height={14} />{L('3D тәжірибе бар', 'Есть 3D-опыт')}</small>}</span>
                      <span className="topic__d tabular">{isNow ? L('осы апта', 'эта неделя') : dm(l.date)}</span>
                      {!onSelect && <i className="topic__chev" aria-hidden />}
                    </button>
                    {!onSelect && <div className="topic__body"><div>{isOpen && <LessonActions l={l} grade={g} onView={onView} onLock={onLock} />}</div></div>}
                  </div>
                );
              })}</div>}
            </section>
          );
        })}
      </div>
    );
  });
  return (
    <>
      <label className="search"><IcSearch /><input type="search" placeholder={L('Тақырыпты немесе нөмірін іздеу', 'Поиск по теме или номеру')} value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" aria-label={L('Іздеу', 'Поиск')} /></label>
      {labCount > 0 && (
        <button className="filter" type="button" aria-pressed={labOnly} onClick={() => setLabOnly(!labOnly)}><IcLab />{L('Зертханалық жұмыстар', 'Лабораторные работы')} <b>{labCount}</b></button>
      )}
      {!hits && q && <div className="empty">{L('Бұл сыныпта табылмады.', 'В этом классе не найдено.')}</div>}
      <div className="topics">{lists}</div>
      {q && (() => {
        const more = lessons.filter((l) => others.includes(l.v) && (l.disp + ' ' + l.topic).toLowerCase().includes(q)).slice(0, 12);
        return more.length > 0 && (
          <div className="topics topics--other">
            <h4 className="topics__bol">{L('Басқа сыныптарда', 'В других классах')} · {more.length}</h4>
            {more.map((l) => (
              <button key={l.v + l.n} type="button" className="topic__head topic__head--other" onClick={() => onOther(l)}>
                <span className="topic__n tabular">{VARIANT[l.v]?.grade || l.grade}·{l.disp}</span><span className="topic__t">{l.topic}</span><span className="topic__d tabular">{VARIANT[l.v]?.short || ''}</span>
              </button>
            ))}
          </div>
        );
      })()}
      {!hits && !q && <div className="empty">{L('Ештеңе табылмады.', 'Ничего не найдено.')}</div>}
    </>
  );
}
