import { createContext, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { L } from '../lib/i18n';
import { IcChevronL, IcChevronR, Mark } from '../ui/icons';
import { Engine, type Stage } from './engine';
import type { SceneProps } from './scenes';
import './sahna.css';

/* Сахнаның қабы: 3D кенеп, камера, қадамдар. Мазмұны әр сабақтың өз файлында (heat/, archi/, ohm/).
   Бөлек бет ретінде де (/sahna), тақтаның ішінде де (embedded) жұмыс істейді. */
export interface Step<A> { cam: string; View: ComponentType<{ api: A; next: () => void; lesson?: SceneProps['lesson'] }> }
const Ctx = createContext<Engine<unknown> | null>(null);

export default function Shell<A>({ make, steps, names, i, onI, embedded, lesson }: SceneProps & { make: () => Stage<A>; steps: Step<A>[]; names: [string, string][] }) {
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLDivElement>(null);
  const [e, setE] = useState<Engine<A> | null>(null), [bad, setBad] = useState(false), [poor, setPoor] = useState(false);
  const n = Math.min(steps.length - 1, Math.max(0, i)), S = steps[n], first = useRef(true);
  useEffect(() => {
    let x: Engine<A>; const c = cv.current!;
    try { x = new Engine(make, host.current!, c, veil.current!); } catch { setBad(true); return; }
    const lost = (ev: Event) => { ev.preventDefault(); setBad(true); }; c.addEventListener('webglcontextlost', lost);
    if (location.search.includes('dbg')) (window as unknown as { __s: unknown }).__s = x;
    first.current = true; x.to(steps[n].cam, true); x.onPoor = () => setPoor(true); x.start(); setE(x);
    return () => { c.removeEventListener('webglcontextlost', lost); x.dispose(); setE(null); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!e) return; if (first.current) { first.current = false; return; } e.to(S.cam); }, [e, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const full = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { /* қолдамайды */ } };
  const cur = useRef(n); cur.current = n;
  useEffect(() => {
    if (embedded) return; // тақтада пернелерді тақтаның өзі басқарады
    const k = (ev: KeyboardEvent) => {
      const T = ev.target as HTMLElement; if (T.tagName === 'INPUT' && ev.key.startsWith('Arrow')) return;
      if (['ArrowRight', 'PageDown'].includes(ev.key) || (ev.key === ' ' && T.tagName !== 'BUTTON')) { ev.preventDefault(); onI(Math.min(steps.length - 1, cur.current + 1)); }
      if (['ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); onI(Math.max(0, cur.current - 1)); }
      if (['f', 'F', 'а', 'А'].includes(ev.key)) void full();
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [embedded, onI, steps.length]);
  if (bad) return <div className={`sx sx--no${embedded ? ' sx--in' : ''}`}><h1>{L('Бұл құрылғы 3D көріністі аша алмайды', 'Это устройство не может открыть 3D-сцену')}</h1><p>{L('Кәдімгі слайдтарды қолданыңыз немесе браузерді жаңартып көріңіз.', 'Используйте обычные слайды или обновите браузер.')}</p></div>;
  return (
    <div className={`sx sx--${S.cam}${embedded ? ' sx--in' : ''}`} ref={host}>
      <canvas ref={cv} aria-hidden /><div className="sx-veil" ref={veil} /><div className="sx-shade" />
      {!embedded && <header className="sx-top"><Link to="/" aria-label={L('Сабақтас — басты бет', 'Сабақтас — главная')}><Mark /><span>Сабақтас</span></Link><button type="button" onClick={full}>{L('Толық экран', 'Полный экран')}</button></header>}
      {e && <Ctx.Provider value={e as Engine<unknown>}><S.View key={n} api={e.api} lesson={lesson} next={() => onI(Math.min(steps.length - 1, n + 1))} /></Ctx.Provider>}
      {poor && <p className="sx-poor" role="status">{embedded ? L('Бұл тақтада сахна баяу жүреді. Төменгі панельден «Слайд» таңдауға болады.', 'На этой доске сцена идёт медленно. Внизу можно выбрать «Слайды».') : L('Бұл құрылғыда сахна баяу жүреді.', 'На этом устройстве сцена идёт медленно.')}<button type="button" onClick={() => setPoor(false)}>{L('Жабу', 'Закрыть')}</button></p>}
      {!embedded && <nav className="sx-nav" aria-label={L('Сабақ қадамдары', 'Шаги урока')}>
        <button type="button" onClick={() => onI(n - 1)} disabled={n === 0} aria-label={L('Алдыңғы қадам', 'Предыдущий шаг')}><IcChevronL /></button>
        <ol>{names.map((s, k) => <li key={s[0]}><button type="button" aria-current={k === n ? 'step' : undefined} className={k < n ? 'done' : ''} onClick={() => onI(k)}><i /><span>{L(...s)}</span></button></li>)}</ol>
        <button type="button" className="sx-next" onClick={() => onI(n + 1)} disabled={n === steps.length - 1} aria-label={L('Келесі қадам', 'Следующий шаг')}><IcChevronR /></button>
      </nav>}
    </div>
  );
}

/* ───────── қадамның құрылыс бөліктері ───────── */
export const useEngine = () => useContext(Ctx)!;
/** Әр кадрда DOM-ды тікелей жаңарту (React-ті қайта салмай) */
export function useFrame(f: () => void) { const e = useEngine(), r = useRef(f); r.current = f; useEffect(() => e.each(() => r.current()), [e]); }
export const Say = ({ children }: { children: ReactNode }) => <section className="sx-text" aria-live="polite">{children}</section>;
/** Сахнадағы затқа жабысқан белгі */
export function Pin({ at, kind = '', children }: { at: string; kind?: string; children: ReactNode }) {
  const e = useEngine(), r = useRef<HTMLDivElement>(null); useEffect(() => e.bind(at, r.current!), [e, at]);
  return <div className={`sx-pin${kind ? ' sx-pin--' + kind : ''}`} ref={r}><div>{children}</div></div>;
}
export function Seg<T extends string>({ label, items, value, onPick }: { label: string; items: [T, string][]; value: T | null; onPick: (v: T) => void }) {
  return <div className="sx-seg" role="group" aria-label={label}>{items.map(([v, n]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>{n}</button>)}</div>;
}
export const Btn = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <div className="sx-row"><button type="button" className="sx-btn" onClick={onClick}>{children}</button></div>;
export function Slide({ label, min, max, step = 0.01, value, onChange, out }: { label: string; min: number; max: number; step?: number; value: number; onChange: (v: number) => void; out?: ReactNode }) {
  return <label className="sx-slide"><span>{label}</span><input type="range" min={min} max={max} step={step} value={value} style={{ ['--v' as string]: `${((value - min) / (max - min)) * 100}%` }} onChange={(ev) => onChange(+ev.target.value)} />{out !== undefined && <output>{out}</output>}</label>;
}
export const Home = ({ items }: { items: [string, string, string] }) => <Say><h1>{L('Үй тапсырмасы', 'Домашнее задание')}</h1><ol className="sx-home">{items.map((t, k) => <li key={t}><b>{'ABC'[k]}</b>{t}</li>)}</ol></Say>;
/** Жауабы жасырулы сұрақ: алдымен сынып айтады */
export function Answer({ title, q, a, onOpen }: { title: string; q: ReactNode; a: ReactNode; onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  return <Say><h1>{title}</h1><p>{q}</p>{open ? <p className="sx-res">{a}</p> : <Btn onClick={() => { setOpen(true); onOpen?.(); }}>{L('Жауапты көрсету', 'Показать ответ')}</Btn>}</Say>;
}
/** Әр кадрда жаңаратын сан */
export function Num({ get }: { get: () => string }) { const r = useRef<HTMLElement>(null); useFrame(() => { const s = get(); if (r.current && r.current.textContent !== s) r.current.textContent = s; }); return <b className="sx-num" ref={r}>{get()}</b>; }
export const fx1 = (x: number, n = 1) => x.toFixed(n).replace('.', ',');
/** Сабаққа қарай өзгеретін екі нәрсе: бірінші қадамдағы тақырып жолы мен үй тапсырмасы */
export function Sub({ of }: { of?: SceneProps['lesson'] }) { return of ? <p>{L(...of.sub)}</p> : null; }
export const HomeOf = ({ of }: { of?: SceneProps['lesson'] }) => (of ? <Home items={of.home.map((x) => L(...x)) as [string, string, string]} /> : null);
