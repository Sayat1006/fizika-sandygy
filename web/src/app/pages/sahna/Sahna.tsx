import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IcChevronL, IcChevronR, Mark } from '../../ui/icons';
import { Engine, SHOTS } from './engine';
import { tipWord, type Grip } from './heat';
import './sahna.css';

/* «Тірі сахна» — сынақ сабақ: 8-сынып, №4. Мазмұны materials/decks/8-4.json-нан; слайд орнына бір сахна мен камера. */
type Part = 'vac' | 'silver' | 'cork';
const STEPS = ['Сұрақ', 'Үш жол', 'Жылуөткізгіштік', 'Конвекция', 'Сәуле шығару', 'Қара ма, ақ па?', 'Бөлме', 'Термос', 'Жауап', 'Үйге'];
const CAMS = ['wide', 'three', 'rod', 'water', 'sun', 'plates', 'room', 'thermos', 'answer', 'wide'];
const GRIPS: [Grip, string][] = [['wood', 'Ағаш'], ['steel', 'Болат'], ['copper', 'Мыс']];
const TIP = { cold: 'Салқын, ұстауға болады', warm: 'Жылып келеді', hot: 'Ыстық, қолды күйдіреді' };
const PARTS: [Part, string, string][] = [
  ['vac', 'Вакуум', 'Екі қабырғаның арасында зат жоқ. Сондықтан жылуөткізгіштік те, конвекция да жүрмейді.'],
  ['silver', 'Күміс қабат', 'Жылтыр бет жылу сәулесін ішке қайта шағылдырады.'],
  ['cork', 'Тығын', 'Жылы ауа жоғары шығып кетпейді: конвекция тоқтайды. Тығынның өзі жылуды нашар өткізеді.'],
];

export default function Sahna() {
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLDivElement>(null), eng = useRef<Engine | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [i, setI] = useState(() => Math.min(STEPS.length, Math.max(1, +location.hash.slice(1) || 1)) - 1);
  const [flame, setFlame] = useState(0.6);
  const [grip, setGrip] = useState<Grip>('wood');
  const [dye, setDye] = useState(false);
  const [guess, setGuess] = useState<'b' | 'w' | null>(null);
  const [radUp, setRadUp] = useState(false);
  const [parts, setParts] = useState<Part[]>([]);
  const [ways, setWays] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const tip = useRef<HTMLElement>(null), bars = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    let e: Engine;
    try { e = new Engine(host.current!, cv.current!, veil.current!); } catch { setOk(false); return; }
    eng.current = e; if (import.meta.env.DEV || location.search.includes('dbg')) (window as unknown as { __s: Engine }).__s = e;
    e.onFrame = () => {
      if (tip.current) { const w = tipWord(e.k.tip()); if (tip.current.dataset.w !== w) { tip.current.dataset.w = w; tip.current.textContent = TIP[w]; } }
      e.s.temps().forEach((t, k) => { const b = bars.current[k]; if (b) b.style.transform = `scaleY(${Math.max(0.03, t)})`; });
    };
    e.go(SHOTS[CAMS[i]], true); e.start(); setOk(true);
    return () => { e.dispose(); eng.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const to = (n: number) => setI((x) => Math.min(STEPS.length - 1, Math.max(0, n === 1 || n === -1 ? x + n : n)));
  useEffect(() => {
    const e = eng.current; if (!e || !ok) return;
    e.go(SHOTS[CAMS[i]]); history.replaceState(null, '', `#${i + 1}`);
    if (i === 2) e.k.resetRod();
    setDye(false); e.k.clearDye(); setGuess(null); e.s.heatPlates(false); setRadUp(false); e.k.setRadiator(false); setParts([]); e.k.setPart(''); setWays([]); setOpen(false);
  }, [i, ok]);
  useEffect(() => { eng.current?.k.setFlame(flame); }, [flame, ok]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement).tagName === 'INPUT' && ev.key.startsWith('Arrow')) return;
      if (['ArrowRight', 'PageDown'].includes(ev.key) || (ev.key === ' ' && (ev.target as HTMLElement).tagName !== 'BUTTON')) { ev.preventDefault(); setI((x) => Math.min(STEPS.length - 1, x + 1)); }
      if (['ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); setI((x) => Math.max(0, x - 1)); }
      if (ev.key === 'f' || ev.key === 'F') void full();
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const full = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await host.current!.requestFullscreen(); } catch { /* қолдамайды */ } };
  const pin = (n: string, c: ReactNode, cls = '') => <div key={n} className={`sx-pin ${cls}`} ref={(el) => eng.current?.bind(n, el)}><div>{c}</div></div>;
  const way = (k: number, n: string, a: string, w: string) => pin(n, <button type="button" className={ways.includes(k) ? 'on' : ''} onClick={() => setWays((x) => (x.includes(k) ? x : [...x, k]))}>{ways.includes(k) ? <b>{w}</b> : a}</button>, 'sx-pin--btn');
  const Flame = <label className="sx-flame"><span>От</span><input type="range" min={0.1} max={1} step={0.01} value={flame} style={{ ['--v' as string]: `${((flame - 0.1) / 0.9) * 100}%` }} onChange={(e) => setFlame(+e.target.value)} aria-label="Оттың күші" /></label>;

  if (ok === false) return <main className="sx sx--no"><h1>Бұл құрылғы 3D көріністі аша алмайды</h1><p>Браузерді жаңартып көріңіз немесе кәдімгі слайдтарды қолданыңыз.</p><Link className="btn btn--primary" to="/">Басты бет</Link></main>;
  const body = [
    <><h1 className="sx-big">Шәйнек қайнап тұр. Тұтқасы неге күйдірмейді?</h1><p>8-сынып · Жылуөткізгіштік, конвекция, сәуле шығару</p></>,
    <><h1>Жылу үш жолмен беріледі</h1><p>Әр белгіні басып, қай жерде қандай жолмен берілетінін табыңдар.</p>{ways.length === 3 && <p className="sx-res">Бүгін үшеуінің де ішіне кіреміз.</p>}</>,
    <><h1>Жылуөткізгіштік</h1><p>Бөлшектер орнынан кетпейді. Ыстық бөлшек көбірек тербеліп, көршісін түрткілейді: жылу осылай беріледі.</p><div className="sx-seg" role="group" aria-label="Тұтқаның материалы">{GRIPS.map(([g, n]) => <button key={g} type="button" aria-pressed={grip === g} onClick={() => { setGrip(g); eng.current?.k.setGrip(g); }}>{n}</button>)}</div>{Flame}</>,
    <><h1>Конвекция</h1><p>Ыстық су ұлғайып, жеңілдейді де жоғары көтеріледі. Орнына салқын су түседі. Жылуды заттың өзі тасиды.</p><div className="sx-row"><button type="button" className="sx-btn" onClick={() => { setDye(true); eng.current?.k.dropDye(); }}>{dye ? 'Бояуды қайта тамызу' : 'Түбіне бояу тамызу'}</button></div>{Flame}</>,
    <><h1>Сәуле шығару</h1><p>Күн мен Жердің арасы бос. Түрткілейтін бөлшек те, ағатын зат та жоқ. Жылу электромагниттік толқынмен жетеді.</p></>,
    <><h1>Қайсысы тез қызады?</h1><p>{guess ? 'Қара бет сәуленің көбін жұтады, ақ бет көбін шағылдырады.' : 'Екі бірдей тақтайша, екі бірдей жарық. Алдымен болжаңдар.'}</p>{!guess ? <div className="sx-seg">{([['b', 'Қара'], ['w', 'Ақ']] as const).map(([v, n]) => <button key={v} type="button" onClick={() => { setGuess(v); eng.current?.s.heatPlates(true); }}>{n}</button>)}</div> : <p className="sx-res">{guess === 'b' ? 'Болжам дұрыс: қара бет тезірек қызды.' : 'Болжам расталмады: қара бет тезірек қызды.'}</p>}</>,
    <><h1>Радиатор неге терезенің астында?</h1><p>{radUp ? 'Жылы ауа төбеде қалып қойды. Еденде суық, айналым жоқ.' : 'Жылы ауа көтеріледі, салқыны еденмен радиаторға қайтады. Бүкіл бөлме жылиды.'}</p><div className="sx-seg" role="group" aria-label="Радиатордың орны">{([[false, 'Төменде'], [true, 'Төбеде']] as const).map(([v, n]) => <button key={n} type="button" aria-pressed={radUp === v} onClick={() => { setRadUp(v); eng.current?.k.setRadiator(v); }}>{n}</button>)}</div></>,
    <><h1>Термос үш жолды да жабады</h1><p>{parts.length ? PARTS.find((p) => p[0] === parts[parts.length - 1])![2] : 'Әр бөлігі не істейді? Алдымен өздерің түсіндіріп көріңдер.'}</p><div className="sx-seg" role="group" aria-label="Термостың бөліктері">{PARTS.map(([p, n]) => <button key={p} type="button" aria-pressed={parts[parts.length - 1] === p} onClick={() => { setParts((x) => [...x.filter((y) => y !== p), p]); eng.current?.k.setPart(p); }}>{n}</button>)}</div></>,
    <><h1>Енді өздерің жауап беріңдер</h1><p>Шәйнек қайнап тұр. Тұтқасы неге күйдірмейді?</p>{open ? <p className="sx-res">Тұтқа ағаштан жасалған. Ағаш жылуды нашар өткізеді, сондықтан ыстық металдың жылуы қолға жетпейді.</p> : <div className="sx-row"><button type="button" className="sx-btn" onClick={() => setOpen(true)}>Жауапты көрсету</button></div>}</>,
    <><h1>Үй тапсырмасы</h1><ol className="sx-home"><li><b>A</b>§4. Т-кестені аяқтау.</li><li><b>B</b>Үйдегі 3 жылу берілу мысалын суретпен түсіндіру.</li><li><b>C</b>Термос моделін жасап, тиімділігін тексеру.</li></ol></>,
  ][i];
  return (
    <main className={`sx sx--${CAMS[i]}`} ref={host}>
      <canvas ref={cv} aria-hidden /><div className="sx-veil" ref={veil} />
      <div className="sx-shade" />
      <div className="sx-pins">
        {ok && i === 1 && <>{way(0, 'handle', 'Металл', 'Жылуөткізгіштік')}{way(1, 'waterTop', 'Су', 'Конвекция')}{way(2, 'flame', 'От жарығы', 'Сәуле шығару')}</>}
        {ok && i === 2 && <>{pin('metal', 'Болат: шәйнектен келеді', 'sx-pin--wide')}{pin('palm', <>Қол ұстайтын жер<b ref={tip} /></>, 'sx-pin--tip')}</>}
        {ok && i === 3 && <>{pin('up', 'Ыстық су көтеріледі', 'sx-pin--soft')}{pin('down', 'Салқын су түседі', 'sx-pin--side')}</>}
        {ok && i === 4 && <>{pin('sun', 'Күн', 'sx-pin--soft')}{pin('vacuum', <>Вакуум<small>150 млн км, жарық шамамен 8 минутта жетеді</small></>)}{pin('earth', 'Жер')}</>}
        {ok && i === 5 && ['black', 'white'].map((n, k) => pin(n, <span className="sx-bar"><i><em ref={(el) => { bars.current[k] = el; }} /></i>{k ? 'Ақ' : 'Қара'}</span>, 'sx-pin--side'))}
        {ok && i === 7 && PARTS.map(([p, n]) => (parts.includes(p) ? pin(p, n, 'sx-pin--side') : null))}
      </div>
      <header className="sx-top"><Link to="/" aria-label="Сабақтас — басты бет"><Mark /><span>Сабақтас</span></Link><button type="button" onClick={full}>Толық экран</button></header>
      <section className="sx-text" key={i} aria-live="polite">{body}</section>
      <nav className="sx-nav" aria-label="Сабақ қадамдары">
        <button type="button" onClick={() => to(-1)} disabled={i === 0} aria-label="Алдыңғы қадам"><IcChevronL /></button>
        <ol>{STEPS.map((s, n) => <li key={s}><button type="button" aria-current={n === i ? 'step' : undefined} className={n < i ? 'done' : ''} onClick={() => setI(n)}><i /><span>{s}</span></button></li>)}</ol>
        <button type="button" className="sx-next" onClick={() => to(1)} disabled={i === STEPS.length - 1} aria-label="Келесі қадам"><IcChevronR /></button>
      </nav>
    </main>
  );
}
