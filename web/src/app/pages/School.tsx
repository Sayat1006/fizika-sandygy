import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAccount } from '../lib/account';
import { AccountNav, Footer } from '../ui/Layout';
import { Segmented } from '../ui/kit';
import { L } from '../lib/i18n';
import { GRADES, VARIANT } from '../lib/config';
import { MAX_CARDS, grid } from '../lib/markers';
import { share, weak, type Student } from '../lib/lesson';
import { deleteClass, deleteHomework, deleteHwAnswer, deleteReport, flushReports, hwUrl, loadClasses, loadHomeworks, loadReports, saveClass, type ClassRow, type HwAnswer, type HwRow, type ReportRow } from '../lib/school';
import { shortName } from '../lib/names';
import UbtTeacher from '../ubt/Teacher';
import './school.css';

const LabTeacher = lazy(() => import('../zert/Teacher'));

/* /class — мұғалімнің сыныптары: тізім, қағаз карточкалар, сабақ қорытындылары, үй тапсырмаларының нәтижесі */

type Tab = 'classes' | 'reports' | 'home' | 'lab' | 'ubt';
const day = (s: string) => new Date(s).toLocaleDateString('ru-RU', { timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', year: 'numeric' });
const pct = (k: number | null) => (k === null ? '—' : Math.round(k * 100) + '%');
const clean = (s: string) => s.replace(/\*\*/g, '');
const board = (v: string, n: number) => `/board?v=${encodeURIComponent(v)}&n=${n}`;
export default function School() {
  const { session, ready } = useAccount();
  const uid = session?.user.id;
  const [sp, setSp] = useSearchParams();
  const tab = (['classes', 'reports', 'home', 'lab', 'ubt'].includes(sp.get('t') || '') ? sp.get('t') : 'classes') as Tab;
  const [classes, setClasses] = useState<ClassRow[] | null>(null);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [hw, setHw] = useState<{ list: HwRow[]; answers: HwAnswer[] }>({ list: [], answers: [] });
  const [err, setErr] = useState(false);
  const [print, setPrint] = useState<Student[] | null>(null);
  const load = async () => { if (!uid) return; setErr(false); try { await flushReports(uid); const [c, r, h] = await Promise.all([loadClasses(), loadReports(), loadHomeworks()]); setClasses(c); setReports(r); setHw(h); } catch { setErr(true); } };
  useEffect(() => { document.title = L('Оқушыларым · SABAQTAS', 'Мои ученики · SABAQTAS'); void load(); }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!print) return; const f = () => setPrint(null); addEventListener('afterprint', f); const t = setTimeout(() => window.print(), 200); return () => { clearTimeout(t); removeEventListener('afterprint', f); }; }, [print]);
  const cname = (id: string | null) => classes?.find((c) => c.id === id)?.name || L('Тізімсіз', 'Без списка');
  return (
    <>
      <div className="shell sch">
        <AccountNav />
        <main className="container sch__main">
          <h1 className="t-title">{L('Оқушыларым', 'Мои ученики')}</h1>
          {ready && !session ? <p className="t-muted">{L('Бұл бет кабинетке кіргеннен кейін ашылады.', 'Эта страница откроется после входа в кабинет.')} <Link to="/app">{L('Кіру', 'Войти')}</Link></p>
            : err ? <p>{L('Деректер жүктелмеді.', 'Данные не загрузились.')} <button type="button" className="link" onClick={load}>{L('Қайталау', 'Повторить')}</button></p>
            : !classes ? <p className="t-muted">{L('Жүктелуде…', 'Загрузка…')}</p> : <>
              <Segmented label={L('Бөлім', 'Раздел')} value={tab} onChange={(t: Tab) => setSp({ t }, { replace: true })} items={[{ value: 'classes', label: L('Тізім', 'Списки') }, { value: 'reports', label: L('Қорытындылар', 'Итоги') }, { value: 'home', label: L('Үй тапсырмасы', 'Домашнее') }, { value: 'lab', label: L('Зертхана', 'Лаборатория') }, { value: 'ubt', label: L('ҰБТ', 'ЕНТ') }]} />
              {tab === 'classes' && <Classes list={classes} reload={load} onPrint={setPrint} />}
              {tab === 'reports' && <Reports list={reports} cname={cname} reload={load} />}
              {tab === 'lab' && <Suspense fallback={<p className="t-muted">{L('Жүктелуде…', 'Загрузка…')}</p>}><LabTeacher classes={classes} cname={cname} /></Suspense>}
              {tab === 'ubt' && <UbtTeacher classes={classes} cname={cname} />}
              {tab === 'home' && <Homeworks {...hw} cname={cname} classes={classes} reload={load} />}
            </>}
        </main>
        <Footer />
      </div>
      {print && <div className="cards-print">{print.map((s) => <PaperCard key={s.n} s={s} />)}</div>}
    </>
  );
}

/* ───────── сыныптар ───────── */
function Classes({ list, reload, onPrint }: { list: ClassRow[]; reload: () => Promise<void>; onPrint: (s: Student[]) => void }) {
  const [edit, setEdit] = useState<ClassRow | 'new' | null>(null);
  const nums = Array.from({ length: 30 }, (_, i) => ({ n: i + 1, name: '' }));
  if (edit) return <Editor c={edit === 'new' ? null : edit} onDone={async (ch) => { setEdit(null); if (ch) await reload(); }} />;
  return (
    <section className="sch__sec">
      <div className="sch__grid">
        {list.map((c) => (
          <article key={c.id} className="sch__card">
            <h2>{c.name}</h2><p className="t-muted">{L(`${c.students.length} оқушы`, `Учеников: ${c.students.length}`)}</p>
            <div className="sch__btns"><button type="button" className="btn btn--primary" disabled={!c.students.length} onClick={() => onPrint(c.students)}>{L('Карточкаларын басып шығару', 'Распечатать карточки')}</button><button type="button" className="btn" onClick={() => setEdit(c)}>{L('Өзгерту', 'Изменить')}</button></div>
          </article>
        ))}
        <button type="button" className="sch__add" onClick={() => setEdit('new')}><b>+</b>{L('Сынып қосу', 'Добавить класс')}</button>
      </div>
      <div className="sch__help">
        <div><h2 className="t-headline">{L('Қағаз карточкалар қалай жұмыс істейді?', 'Как работают бумажные карточки?')}</h2>
          <ol>
            <li>{L('Әр оқушыға өз нөмірі бар карточка беріледі. Ол жыл бойы қолданылады.', 'Каждый ученик получает карточку со своим номером. Она служит весь год.')}</li>
            <li>{L('Сұрақ шыққанда оқушы карточканы жауабы (A, B, C немесе D) жоғары тұратындай етіп көтереді.', 'На вопрос ученик поднимает карточку так, чтобы его ответ (A, B, C или D) был сверху.')}</li>
            <li>{L('Сіз пульт болып тұрған телефонда «Карточкаларды санау» батырмасын басып, камераны сынып бойымен жүргізесіз.', 'Вы нажимаете на телефоне-пульте «Считать карточки» и проводите камерой по классу.')}</li>
          </ol>
          <button type="button" className="link" onClick={() => onPrint(nums)}>{L('Аты жазылмаған 30 карточка басып шығару', 'Распечатать 30 карточек без имён')}</button></div>
        <div className="sch__demo"><PaperCard s={{ n: 7, name: L('Айгүл С.', 'Айгуль С.') }} /></div>
      </div>
    </section>
  );
}
function Editor({ c, onDone }: { c: ClassRow | null; onDone: (changed: boolean) => void }) {
  const [name, setName] = useState(c?.name || ''), [grade, setGrade] = useState<number>(c?.grade || 7);
  const [text, setText] = useState(''), [rows, setRows] = useState<Student[]>(c?.students || []);
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  /** Өрісте тұрған есімдерді тізімге қосу; «Сақтау» бірден басылса да, жазылғаны жоғалмайды */
  const merge = () => {
    const free = (a: Student[]) => { for (let n = 1; n <= MAX_CARDS; n++) if (!a.some((x) => x.n === n)) return n; return 0; };
    const next = [...rows]; let cut = 0;
    text.split('\n').map(shortName).filter(Boolean).forEach((nm) => { const n = free(next); if (n) next.push({ n, name: nm }); else cut++; });
    next.sort((a, b) => a.n - b.n); setRows(next); setText(''); setErr(cut ? L(`Бір сыныпта ең көбі ${MAX_CARDS} оқушы: ${cut} есім қосылмады.`, `В классе не больше ${MAX_CARDS} учеников: не добавлено ${cut}.`) : '');
    return { next, cut };
  };
  const save = async () => {
    const m = text.trim() ? merge() : { next: rows, cut: 0 }; if (m.cut) return; // сыймаған есімдерді алдымен мұғалім көрсін
    const s = m.next.map((r) => ({ n: r.n, name: r.name.trim() })).filter((r) => r.name);
    if (!name.trim()) { setErr(L('Сыныптың атауын жазыңыз, мысалы 8А.', 'Укажите название класса, например 8А.')); return; }
    setBusy(true); try { await saveClass({ id: c?.id, name: name.trim(), grade, students: s }); onDone(true); } catch { setErr(L('Сақталмады. Интернетті тексеріңіз.', 'Не сохранено. Проверьте интернет.')); setBusy(false); }
  };
  const del = async () => { if (!c || !confirm(L(`${c.name} сыныбының тізімі өшірілсін бе? Сабақ қорытындылары бөлек сақталады, оларды «Қорытындылар» бөлімінен өшіресіз.`, `Удалить список класса ${c.name}? Итоги уроков хранятся отдельно, их можно удалить в разделе «Итоги уроков».`))) return; setBusy(true); try { await deleteClass(c.id); onDone(true); } catch { setErr(L('Өшірілмеді.', 'Не удалено.')); setBusy(false); } };
  return (
    <section className="sch__sec sch__edit">
      <div className="sch__two"><label className="field"><span>{L('Сыныптың атауы', 'Название класса')}</span><input className="input" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} placeholder="8А" /></label>
        <label className="field"><span>{L('Параллель', 'Параллель')}</span><select className="input" value={grade} onChange={(e) => setGrade(+e.target.value)}>{GRADES.map((g) => <option key={g} value={g}>{L(`${g}-сынып`, `${g} класс`)}</option>)}</select></label></div>
      <label className="field"><span>{L('Оқушылар: журналдан көшіріп қойыңыз, әр жолда бір оқушы (Тегі Аты)', 'Ученики: вставьте из журнала, по одному в строке (Фамилия Имя)')}</span><textarea className="input" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={L('Серікова Айгүл\nОмаров Дамир', 'Серикова Айгуль\nОмаров Дамир')} /></label>
      <div className="sch__btns"><button type="button" className="btn" disabled={!text.trim()} onClick={merge}>{L('Тізімге қосу', 'Добавить в список')}</button></div>
      <p className="t-small">{L('Тек аты мен тегінің бірінші әрпі сақталады: «Айгүл С.». Нөмір — оқушының карточка нөмірі.', 'Сохраняются только имя и первая буква фамилии: «Айгуль С.». Номер — это номер карточки ученика.')}</p>
      {rows.length > 0 && <ol className="sch__names">{rows.map((r) => <li key={r.n}><i>{r.n}</i><input className="input" maxLength={30} aria-label={`№${r.n}`} value={r.name} onChange={(e) => setRows(rows.map((x) => (x.n === r.n ? { ...x, name: e.target.value } : x)))} /><button type="button" aria-label={L(`${r.name}: өшіру`, `${r.name}: удалить`)} onClick={() => setRows(rows.filter((x) => x.n !== r.n))}>×</button></li>)}</ol>}
      {err && <p className="sch__err" role="alert">{err}</p>}
      <div className="sch__btns"><button type="button" className="btn btn--primary" disabled={busy} onClick={save}>{L('Сақтау', 'Сохранить')}</button><button type="button" className="btn" onClick={() => onDone(false)}>{L('Болдырмау', 'Отмена')}</button>{c && <button type="button" className="btn btn--danger" disabled={busy} onClick={del}>{L('Сыныпты өшіру', 'Удалить класс')}</button>}</div>
    </section>
  );
}
/** Бір карточка: A4 парағына екеуі сыяды. Әр әріп өз жағы жоғары тұрғанда оқылады */
export function PaperCard({ s }: { s: Student }) {
  const g = grid(s.n), N = g.length;
  return (
    <div className="pcard">
      <div className="pcard__in">
        {(['A', 'B', 'C', 'D'] as const).map((l) => <b key={l} className={`pcard__l pcard__l--${l}`}>{l}</b>)}
        <svg viewBox={`0 0 ${N} ${N}`} shapeRendering="crispEdges" aria-hidden>{g.flatMap((r, y) => r.map((b, x) => b && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />))}</svg>
      </div>
      <p><b>№{s.n}</b> {s.name}</p>
    </div>
  );
}

/* ───────── сабақ қорытындылары ───────── */
function Reports({ list, cname, reload }: { list: ReportRow[]; cname: (id: string | null) => string; reload: () => Promise<void> }) {
  const [cls, setCls] = useState('all'), [open, setOpen] = useState<string | null>(null);
  const ids = [...new Set(list.map((r) => r.class_id || ''))];
  const rows = list.filter((r) => cls === 'all' || (r.class_id || '') === cls);
  const del = async (r: ReportRow) => { if (!confirm(L('Бұл қорытынды өшірілсін бе?', 'Удалить эти итоги?'))) return; try { await deleteReport(r.id); await reload(); } catch { alert(L('Өшірілмеді.', 'Не удалено.')); } };
  if (!list.length) return <p className="sch__empty">{L('Әзірге қорытынды жоқ. Тақтада «Сабақты бастау» батырмасын басып, сабақ соңында «Сабақты аяқтау» таңдасаңыз, нәтиже осында шығады.', 'Пока итогов нет. Нажмите на доске «Начать урок», а в конце — «Завершить урок», и результаты появятся здесь.')} <Link to="/app">{L('Сабақ таңдау', 'Выбрать урок')}</Link></p>;
  return (
    <section className="sch__sec">
      {ids.length > 1 && <select className="input sch__sel" aria-label={L('Сынып', 'Класс')} value={cls} onChange={(e) => setCls(e.target.value)}><option value="all">{L('Барлық сынып', 'Все классы')}</option>{ids.map((i) => <option key={i} value={i}>{cname(i || null)}</option>)}</select>}
      {rows.map((r) => {
        const d = r.data, ks = d.questions.map((_, i) => share(d, i)).filter((x): x is number => x !== null), avg = ks.length ? ks.reduce((a, b) => a + b, 0) / ks.length : null, w = weak(d);
        return (
          <article key={r.id} className={`sch__row${open === r.id ? ' is-open' : ''}`}>
            <button type="button" className="sch__head" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}><span><small>{day(r.ended_at)} · {cname(r.class_id)}</small><b>{r.topic}</b></span><em className="tabular">{pct(avg)}</em></button>
            {open === r.id && <div className="sch__body">
              {!d.questions.length ? <p className="t-muted">{L('Бұл сабақта жауап жиналмаған.', 'На этом уроке ответы не собирались.')}</p> : <>
                {w.length > 0 && <><h3>{L('Қайталау керек', 'Стоит повторить')}</h3><ul>{w.map((x) => <li key={x.i}><b>{pct(x.k)}</b> {clean(x.q.text)}</li>)}</ul></>}
                <div className="sch__tbl"><table><thead><tr><th>{L('Оқушы', 'Ученик')}</th>{d.questions.map((q, i) => <th key={i} title={clean(q.text)}>{i + 1}</th>)}<th>{L('Дұрыс', 'Верно')}</th></tr></thead>
                  <tbody>{d.people.map((p, k) => <tr key={k}><th scope="row">{p.name}</th>{p.a.map((a, i) => <td key={i} className={a === 1 ? 'ok' : a === 0 ? 'no' : ''} title={a === 0 ? p.w?.[i] : undefined}>{a === 1 ? '✓' : a === 0 ? '✗' : '·'}</td>)}<td className="tabular">{p.a.some((x) => x !== null) ? `${p.a.filter(Boolean).length} / ${p.a.filter((x) => x !== null).length}` : '—'}</td></tr>)}</tbody>
                  <tfoot><tr><th>{L('Сынып', 'Класс')}</th>{d.questions.map((_, i) => <td key={i}>{pct(share(d, i))}</td>)}<td /></tr></tfoot></table></div>
                <h3>{L('Сұрақтар', 'Вопросы')}</h3><ol>{d.questions.map((q, i) => <li key={i}>{clean(q.text)} <b>{clean(q.correct)}</b></li>)}</ol>
                {d.teams && <p>{d.teams.map((t) => `${t.name}: ${t.score}`).join(' · ')}</p>}
              </>}
              {d.stages && d.stages.length > 0 && <p className="t-small">{L('Уақыт (жоспар → нақты, мин)', 'Время (план → факт, мин)')}: {d.stages.map((s) => `${s.s} ${s.plan} → ${s.real}`).join(' · ')}</p>}
              <div className="sch__btns"><Link className="btn" to={board(r.v, r.n)}>{L('Сабақты ашу', 'Открыть урок')}</Link><button type="button" className="btn btn--danger" onClick={() => del(r)}>{L('Өшіру', 'Удалить')}</button></div>
            </div>}
          </article>
        );
      })}
    </section>
  );
}

/* ───────── үй тапсырмалары ───────── */
function Homeworks({ list, answers, cname, classes, reload }: { list: HwRow[]; answers: HwAnswer[]; cname: (id: string | null) => string; classes: ClassRow[]; reload: () => Promise<void> }) {
  const [open, setOpen] = useState<string | null>(null), [ok, setOk] = useState('');
  if (!list.length) return <p className="sch__empty">{L('Әзірге тапсырма жоқ. Тақтада «Сабақ жолы» бөлімінің соңғы кезеңінен «Үй тапсырмасын сілтемемен беру» батырмасын басыңыз.', 'Пока заданий нет. На доске в последнем этапе «Хода урока» нажмите «Домашнее задание по ссылке».')} <Link to="/app">{L('Сабақ таңдау', 'Выбрать урок')}</Link></p>;
  const copy = async (h: HwRow) => { try { await navigator.clipboard.writeText(hwUrl(h.code)); setOk(h.id); setTimeout(() => setOk(''), 2000); } catch { /* */ } };
  const run = async (q: string, f: () => Promise<void>) => { if (!confirm(q)) return; try { await f(); await reload(); } catch { alert(L('Өшірілмеді.', 'Не удалено.')); } };
  return (
    <section className="sch__sec">
      {list.map((h) => {
        const a = answers.filter((x) => x.homework_id === h.id), n = classes.find((c) => c.id === h.class_id)?.students.length;
        const miss = h.questions.map((q, i) => ({ q, i, k: a.length ? a.filter((x) => x.answers[i] === q.correct).length / a.length : 1 })).filter((x) => x.k < 0.6).sort((x, y) => x.k - y.k);
        return (
          <article key={h.id} className={`sch__row${open === h.id ? ' is-open' : ''}`}>
            <button type="button" className="sch__head" aria-expanded={open === h.id} onClick={() => setOpen(open === h.id ? null : h.id)}><span><small>{L('мерзімі', 'срок')} {h.due.slice(0, 10).split('-').reverse().join('.')} · {cname(h.class_id)}{VARIANT[h.v] ? ` · ${VARIANT[h.v].grade} ${L('сынып', 'класс')}` : ''}</small><b>{h.title}</b></span><em className="tabular">{a.length}{n ? ` / ${n}` : ''} {L('тапсырды', 'сдали')}</em></button>
            {open === h.id && <div className="sch__body">
              {a.length > 0 ? <div className="sch__tbl"><table><thead><tr><th>{L('Оқушы', 'Ученик')}</th>{h.questions.map((q, i) => <th key={i} title={q.text}>{i + 1}</th>)}<th>{L('Дұрыс', 'Верно')}</th><th /></tr></thead><tbody>{a.map((x) => <tr key={x.id}><th scope="row">{x.name}</th>{h.questions.map((q, i) => { const r = x.answers[i] === q.correct; return <td key={i} className={r ? 'ok' : 'no'} title={r ? undefined : x.answers[i]}>{r ? '✓' : '✗'}</td>; })}<td className="tabular">{x.score} / {x.total}</td><td><button type="button" className="link" onClick={() => run(L(`${x.name}: жұмысы өшірілсін бе? Содан кейін қайта тапсыра алады.`, `Удалить работу: ${x.name}? После этого можно сдать заново.`), () => deleteHwAnswer(x.id))}>{L('Өшіру', 'Удалить')}</button></td></tr>)}</tbody></table></div> : <p className="t-muted">{L('Әлі ешкім тапсырған жоқ.', 'Пока никто не сдал.')}</p>}
              {miss.length > 0 && <><h3>{L('Көп қате кеткен сұрақтар', 'Где больше всего ошибок')}</h3><ul>{miss.map((x) => <li key={x.i}><b>{pct(x.k)}</b> {x.q.text}</li>)}</ul></>}
              <div className="sch__btns"><button type="button" className="btn btn--primary" onClick={() => copy(h)}>{ok === h.id ? L('Көшірілді', 'Скопировано') : L('Сілтемені көшіру', 'Скопировать ссылку')}</button><button type="button" className="btn btn--danger" onClick={() => run(L('Тапсырма мен оқушылардың жауаптары өшірілсін бе?', 'Удалить задание вместе с ответами учеников?'), () => deleteHomework(h.id))}>{L('Өшіру', 'Удалить')}</button></div>
            </div>}
          </article>
        );
      })}
    </section>
  );
}
