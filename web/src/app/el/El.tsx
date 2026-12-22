import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Engine } from '../sahna/engine';
import { hasWebgl, sceneOf } from '../sahna/scenes';
import { missionOf } from '../missiya/missions';
import { type Kind, type Lesson, dm, loadLessons } from '../lib/data';
import { VARIANT, VARIANTS, week } from '../lib/config';
import { L } from '../lib/i18n';
import { useAccount } from '../lib/account';
import { DownloadAct } from '../pages/cabinet/LessonActions';
import { Mark } from '../ui/icons';
import { hasEl, passed, placeAt, placesOf } from './route';
import { type ElApi, makeEl } from './world';
import '../sahna/sahna.css';
import './el.css';

const MON = () => L('қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан', 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря').split(' ');
type At = { k: 'home' } | { k: 'p' | 's'; i: number };

const KEY = 'fs-el', keep = { get: () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } }, set: (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* жеке режим */ } } };

/** Қай сыныптың картасы: сілтемеде → соңғы қаралған → мұғалімнің сыныбы → 8-сынып */
export default function El() {
  const { v: want = '' } = useParams(), { ready, profile } = useAccount(), [all, setAll] = useState<Lesson[] | null>(null), [bad, setBad] = useState(() => !hasWebgl());
  useEffect(() => { loadLessons().then(setAll).catch(() => setBad(true)); }, []);
  const mine = (profile?.variants || []).filter(hasEl), last = keep.get(), v = hasEl(want) ? want : hasEl(last) && (!mine.length || mine.includes(last)) ? last : mine[0] || '8';
  const ls = useMemo(() => (all || []).filter((l) => l.v === v), [all, v]), onBad = useCallback(() => setBad(true), []);
  useEffect(() => { if (hasEl(want)) keep.set(want); }, [want]);
  if (bad) return <main className="sx sx--no"><h1>{L('Бұл құрылғы картаны аша алмайды', 'Это устройство не может открыть карту')}</h1><Link className="sx-btn el-a" to="/app">{L('Сабақтар тізімі', 'Список уроков')}</Link></main>;
  return ready && ls.length ? <Land key={v} v={v} ls={ls} onBad={onBad} /> : <main className="sx el" aria-busy />;
}

const Q = '(min-aspect-ratio: 19/20)';
function useWide() { const [w, set] = useState(() => matchMedia(Q).matches); useEffect(() => { const m = matchMedia(Q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return w; }

function Land({ v, ls, onBad }: { v: string; ls: Lesson[]; onBad: () => void }) {
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLDivElement>(null), head = useRef<HTMLElement>(null), eng = useRef<Engine<ElApi> | null>(null), els = useRef(new Map<string, HTMLElement>());
  const { subOf } = useAccount(), ok = !!subOf(VARIANT[v].grade), nav = useNavigate();
  const places = useMemo(() => placesOf(v, ls), [v, ls]), today = useMemo(() => passed(ls, week().today), [ls]), [n, setN] = useState(today), [at, setAt] = useState<At>({ k: 'home' }), [list, setList] = useState(false);
  useEffect(() => {
    let x: Engine<ElApi>; try { x = new Engine(() => makeEl(places, ls.length), host.current!, cv.current!, veil.current!); } catch { onBad(); return; }
    eng.current = x; x.api.set(today); els.current.forEach((el, k) => x.bind(k, el)); x.to('home', true); x.start(); if (location.search.includes('dbg')) (window as unknown as { __s: unknown }).__s = x;
    return () => { eng.current = null; x.dispose(); };
  }, [ls, places, today, onBad]);
  const go = useCallback((a: At) => { setAt(a); setList(false); if (a.k !== 'home') eng.current?.to(a.k + a.i); }, []);
  const year = (v: number) => { setN(v); eng.current?.api.set(v); if (at.k !== 'home') go({ k: 'home' }); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') go(at.k === 's' ? { k: 'p', i: placeAt(places, at.i) } : { k: 'home' }); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [at, go, places]);
  const wide = useWide(), hk = wide ? 'home' : 'h' + placeAt(places, Math.min(ls.length - 1, n));
  useEffect(() => { if (at.k === 'home') eng.current?.to(hk); }, [hk, at.k]);
  // Мекен атаулары бірін-бірі жаппасын: алдыңғысы орнында, артқысы жоғары көтеріледі, шеткісі экран ішіне жылжиды
  useEffect(() => {
    if (at.k !== 'home' || list) return;
    const fit = () => {
      const W = innerWidth, hd = head.current?.getBoundingClientRect(), done: { l: number; r: number; t: number; b: number }[] = [], xs = places.map((_, i) => els.current.get('p' + i)).filter((e): e is HTMLElement => !!e).map((e) => { const o = e.getBoundingClientRect(), b = e.firstElementChild as HTMLElement; return { e, x: o.left, y: o.top, w: b.offsetWidth, h: b.offsetHeight }; }).filter((q) => q.x > -40 && q.x < W + 40).sort((a, b) => b.y - a.y);
      for (const q of xs) {
        const dx = q.w + 16 > W ? 0 : Math.max(8 - (q.x - q.w / 2), Math.min(0, W - 8 - (q.x + q.w / 2))), l = q.x + dx - q.w / 2 - 6, r = l + q.w + 12; let up = 0;
        for (let k = 0; k < 9; k++) { const c = done.find((d) => d.l < r && d.r > l && d.t < q.y - up && d.b > q.y - up - q.h - 6); if (!c) break; up = q.y - c.t + 1; }
        q.e.classList.toggle('is-off', !!hd && l < hd.right && r > hd.left && q.y - up - q.h < hd.bottom); done.push({ l, r, t: q.y - up - q.h - 6, b: q.y - up }); q.e.style.setProperty('--up', up + 'px'); q.e.style.setProperty('--dx', dx + 'px');
      }
    };
    const id = setInterval(fit, 350); return () => clearInterval(id);
  }, [at.k, list, places]);
  const pin = (k: string) => (el: HTMLElement | null) => { if (el) els.current.set(k, el); else els.current.delete(k); };
  const cur = Math.min(ls.length - 1, n), here = at.k === 'home' ? -1 : at.k === 'p' ? at.i : placeAt(places, at.i), si = at.k === 's' ? at.i : -1, l = si < 0 ? null : ls[si];
  const date = `${+ls[cur].date.slice(8)} ${MON()[+ls[cur].date.slice(5, 7) - 1]}`, url = l ? `/board?v=${l.v}&n=${l.n}` : '';
  return (
    <main className={`sx el el--${at.k}${places.length > 7 ? ' el--many' : ''}`} ref={host}>
      <canvas ref={cv} aria-hidden /><div className="sx-veil" ref={veil} /><div className="el-shade" />
      {places.map((p, i) => <div key={p.name} className="el-pin" ref={pin('p' + i)} hidden={at.k !== 'home' || list}><button type="button" className={n > p.to ? 'is-done' : n >= p.from ? 'is-now' : ''} onClick={() => go({ k: 'p', i })}><b>{p.name}</b><span>{n > p.to ? L('өттік', 'пройдено') : n >= p.from ? `${n - p.from} / ${p.to - p.from + 1}` : L(`${p.to - p.from + 1} сабақ`, `уроков: ${p.to - p.from + 1}`)}</span></button></div>)}
      {ls.map((x, i) => <div key={x.n} className="el-pin el-pin--s" ref={pin('s' + i)} hidden={list || here < 0 || i < places[here].from || i > places[here].to}><button type="button" aria-label={`№${x.disp} ${x.topic}`} aria-pressed={at.k === 's' && at.i === i} className={i < n ? 'is-done' : i === n ? 'is-now' : ''} onClick={() => go({ k: 's', i })}>{x.disp}</button></div>)}
      <header className="sx-top"><Link to="/" aria-label={L('Сабақтас — басты бет', 'Сабақтас — главная')}><Mark /><span>Сабақтас</span></Link><button type="button" aria-expanded={list} onClick={() => setList(!list)}>{list ? L('Карта', 'Карта') : L('Тізім', 'Список')}</button></header>
      {at.k === 'home' && !list && <section className="el-head" ref={head}><h1>{L('Физика елі', 'Страна физики')}</h1><select value={v} aria-label={L('Сынып', 'Класс')} onChange={(e) => nav('/el/' + e.target.value)}>{VARIANTS.filter((x) => hasEl(x.id)).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select><p>{n >= ls.length ? L('Бүкіл ел оянды: оқу жылы аяқталды.', 'Вся страна проснулась: учебный год завершён.') : <button type="button" onClick={() => go({ k: 's', i: cur })}>№{ls[cur].disp}. {ls[cur].topic}</button>}</p></section>}
      {at.k !== 'home' && !list && <section className="el-head el-head--in"><button type="button" className="el-back" onClick={() => go(at.k === 's' ? { k: 'p', i: here } : { k: 'home' })}>← {at.k === 's' ? places[here].name : L('Бүкіл ел', 'Вся страна')}</button>{at.k === 'p' && <h1>{places[here].name}</h1>}</section>}
      {l && !list && <aside className="el-card" key={l.n}><div><small>№{l.disp} · {dm(l.date)}</small><h2>{l.topic}</h2><div className="el-acts">{missionOf(l.v, l.n) && <Link className="el-a el-a--hot" to={`${url}&mission=1`}>{L('Миссия-сабақ', 'Урок-миссия')}</Link>}{sceneOf(l.v, l.n) && <Link className={`el-a${missionOf(l.v, l.n) ? '' : ' el-a--hot'}`} to={`${url}&scene=1`}>{L('Тірі сахна', 'Живая сцена')}</Link>}<Link className="el-a" to={url}>{L('Тақтада ашу', 'Открыть на доске')}</Link></div>
        {ok ? <div className="el-files">{(['kmzh', 'pres', 'ws', 'sa'] as Kind[]).filter((k) => l[k]).map((k) => <DownloadAct key={k} l={l} kind={k} />)}</div> : <p className="el-files">{L('ҚМЖ мен презентацияны жүктеу үшін ', 'Чтобы скачать КСП и презентацию, ')}<Link to="/app">{L('кабинетке кіріңіз', 'войдите в кабинет')}</Link></p>}
        <nav><button type="button" disabled={!si} onClick={() => go({ k: 's', i: si - 1 })}>← {L('Алдыңғы', 'Назад')}</button><button type="button" disabled={si === ls.length - 1} onClick={() => go({ k: 's', i: si + 1 })}>{L('Келесі', 'Далее')} →</button></nav></div></aside>}
      {at.k === 'home' && !list && <div className="el-year"><label><span>{n >= ls.length ? L('Мамыр', 'Май') : date}</span><input type="range" min={0} max={ls.length} value={n} aria-label={L('Оқу жылының барысы', 'Ход учебного года')} style={{ ['--v' as string]: `${(n / ls.length) * 100}%` }} onChange={(e) => year(+e.target.value)} /><span>{n} / {ls.length}</span></label>{n !== today && <button type="button" onClick={() => year(today)}>{L('Бүгінге қайту', 'К сегодняшнему дню')}</button>}</div>}
      {list && <div className="el-list"><div>{places.map((p) => <section key={p.name}><h2>{p.name}</h2><ol>{ls.slice(p.from, p.to + 1).map((x, k) => <li key={x.n}><button type="button" className={p.from + k < n ? 'is-done' : p.from + k === n ? 'is-now' : ''} onClick={() => go({ k: 's', i: p.from + k })}><b>{x.disp}</b><span>{x.topic}</span><small>{dm(x.date)}</small></button></li>)}</ol></section>)}</div></div>}
    </main>
  );
}
