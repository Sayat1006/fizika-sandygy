import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CONFIG, VARIANT } from '../lib/config';
import { findRow, range, rowNow, usePrices } from '../lib/pricing';
import { money, type Kind } from '../lib/data';
import { IcChevronL, IcChevronR } from '../ui/icons';
import { Segmented } from '../ui/kit';
import { Footer, Nav } from '../ui/Layout';
import { L } from '../lib/i18n';

type Page = [string, number, number];
interface File { file: string; name: string; size: number; pages: Page[] }
interface Sample { grade: number; n: number; disp: string; topic: string; bolim: string; v?: string; kmzh?: File; pres?: File; ws?: File; sa?: File }

const NAMES_KK: Record<Kind, string> = { kmzh: 'ҚМЖ', pres: 'Презентация', ws: 'Жұмыс парағы', sa: 'Жиынтық бағалау' };
const NAMES_RU: Record<Kind, string> = { kmzh: 'КСП', pres: 'Презентация', ws: 'Рабочий лист', sa: 'Суммативное оценивание' };
const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' МБ' : Math.round(n / 1024) + ' КБ');
const fromHash = () => { const m = location.hash.match(/^#g(\d+)$/); return m ? +m[1] : 8; };

/** /samples — тіркелусіз тегін үлгілер: әр сыныптан бір сабақ */
export default function Samples() {
  const prices = usePrices();
  const [all, setAll] = useState<Sample[] | null>(null);
  const [err, setErr] = useState(false);
  const [grade, setGrade] = useState(fromHash);
  const [kind, setKind] = useState<Kind>('kmzh');
  const [slide, setSlide] = useState(0);
  useEffect(() => { fetch('/samples/samples.json').then((r) => r.json()).then(setAll).catch(() => setErr(true)); }, []);
  useEffect(() => { const f = () => { setGrade(fromHash()); setSlide(0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const cur = all?.find((s) => s.grade === grade) || all?.[0];
  const k: Kind = cur && cur[kind] ? kind : 'kmzh';
  const NAMES = L(NAMES_KK, NAMES_RU);
  const pick = (g: number) => { setGrade(g); setSlide(0); history.replaceState(null, '', '#g' + g); };

  return (
    <div className="shell">
      <Nav><Link className="nav__link" to="/">{L('Басты бет', 'Главная')}</Link><Link className="btn btn--sm btn--primary" to="/app">{L('Кабинет', 'Кабинет')}</Link></Nav>
      <main className="container">
        <section className="samples-head">
          <span className="chip rise">{L('Тіркелусіз · Тегін', 'Без регистрации · Бесплатно')}</span>
          <h1 className="t-title rise rise-1">{L('Алдымен көріп алыңыз.', 'Сначала посмотрите.')}</h1>
          <p className="t-sub rise rise-2">{L('Әр сыныптан бір сабақтың толық ҚМЖ-сы, презентациясы мен жұмыс парағы.', 'Полные КСП, презентация и рабочий лист одного урока каждого класса (образцы на казахском языке).')}</p>
          {all && <div className="rise rise-3"><Segmented label={L('Сынып', 'Класс')} value={cur!.grade} onChange={pick} items={all.map((s) => ({ value: s.grade, label: L(`${s.grade}-сынып`, `${s.grade} класс`) }))} /></div>}
        </section>

        {err && <div className="empty">{L('Үлгілерді жүктеу мүмкін болмады. Бетті жаңартыңыз.', 'Не удалось загрузить образцы. Обновите страницу.')}</div>}
        {!all && !err && <div className="skel" style={{ height: 480 }} />}
        {cur && (
          <section aria-live="polite" className="page-enter" key={cur.grade}>
            <div className="lessonbar">
              <div>
                <span className="t-small">{L(`${cur.grade}-сынып`, `${cur.grade} класс`)}{cur.v && VARIANT[cur.v]?.dir ? ' · ' + VARIANT[cur.v].short : ''} · {L(`№${cur.disp} сабақ`, `урок №${cur.disp}`)} · {cur.bolim}</span>
                <h2>{cur.topic}</h2>
              </div>
            </div>
            <div className="viewbar">
              <Segmented label={L('Материал', 'Материал')} value={k} onChange={(x) => { setKind(x); setSlide(0); }} items={(['kmzh', 'pres', 'ws'] as Kind[]).filter((x) => cur[x]).map((x) => ({ value: x, label: NAMES[x] }))} />
              <span className="viewbar__r">
                <span className="t-small">{k === 'pres' ? `${Math.min(slide, cur.pres!.pages.length - 1) + 1} / ${cur.pres!.pages.length} ${L('слайд', 'слайд(ов)')}` : `${cur[k]!.pages.length} ${L('бет', 'стр.')}`}</span>
                <a className="btn btn--sm btn--primary" href={`/samples/${cur.grade}/${cur[k]!.file}`} download={cur[k]!.name}>{L(`${NAMES[k]} жүктеу`, `Скачать: ${NAMES[k]}`)} <small>{kb(cur[k]!.size)}</small></a>
              </span>
            </div>
            {k === 'pres' ? <Deck base={`/samples/${cur.grade}/`} pages={cur.pres!.pages} i={Math.min(slide, cur.pres!.pages.length - 1)} go={setSlide} />
              : <div className="pages">{cur[k]!.pages.map(([n, w, h], i) => <img key={n} src={`/samples/${cur.grade}/${n}`} width={w} height={h} alt={L(`${NAMES[k]}, ${i + 1}-бет`, `${NAMES[k]}, стр. ${i + 1}`)} loading={i ? 'lazy' : 'eager'} decoding="async" />)}</div>}
          </section>
        )}

        <section className="cta-end">
          <h2 className="t-title">{L('Ұнады ма? 3 күн тегін.', 'Понравилось? 3 дня бесплатно.')}</h2>
          {L(<p className="t-sub">Тіркелсеңіз, 3 күн бойы барлық сыныптың материалдары мен интерактивті тақта ашық. Тегін кезеңде {CONFIG.trialFiles} файл жүктеуге болады. Кейін: айына бір сыныпқа {money(range(prices, 'month', [7]).min)}; жылына 7–9-сынып {money(range(prices, 'year', [7]).min)}, 10–11-сынып {money(range(prices, 'year', [10]).min)}{rowNow(findRow(prices, 'year', 0)).now != null && <>, барлық сынып бірге {money(rowNow(findRow(prices, 'year', 0)).now!)}</>}.</p>,
            <p className="t-sub">После регистрации 3 дня открыты материалы всех классов и интерактивная доска. В бесплатный период можно скачать {CONFIG.trialFiles} файлов. Далее: {money(range(prices, 'month', [7]).min)} в месяц за класс; в год 7–9 класс — {money(range(prices, 'year', [7]).min)}, 10–11 класс — {money(range(prices, 'year', [10]).min)}{rowNow(findRow(prices, 'year', 0)).now != null && <>, все классы вместе — {money(rowNow(findRow(prices, 'year', 0)).now!)}</>}.</p>)}
          <Link className="btn btn--lg btn--primary" to="/app?signup">{L('3 күн тегін бастау', 'Начать 3 дня бесплатно')}</Link>
          <p className="t-small">{L('Үлгілерді өз сабағыңызда еркін қолдана беріңіз. Ақылы материалдарды таратуға рұқсат жоқ.', 'Образцы можно свободно использовать на своих уроках. Распространять платные материалы запрещено.')}</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Deck({ base, pages, i, go }: { base: string; pages: Page[]; i: number; go: (n: number) => void }) {
  const to = (n: number) => go(Math.max(0, Math.min(pages.length - 1, n)));
  const thumbs = useRef<HTMLDivElement>(null);
  const sx = useRef<number | null>(null);
  useEffect(() => {
    const t = thumbs.current?.querySelector<HTMLElement>('[aria-current="true"]');
    if (t && thumbs.current) thumbs.current.scrollTo({ left: Math.max(0, t.offsetLeft - thumbs.current.clientWidth / 2 + t.clientWidth / 2), behavior: 'smooth' });
  }, [i]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') to(i + 1); if (e.key === 'ArrowLeft') to(i - 1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const [n, w, h] = pages[i];
  return (
    <div>
      <div className="deck" onTouchStart={(e) => { sx.current = e.touches[0].clientX; }} onTouchEnd={(e) => { if (sx.current === null) return; const dx = e.changedTouches[0].clientX - sx.current; sx.current = null; if (Math.abs(dx) > 40) to(i + (dx < 0 ? 1 : -1)); }}>
        <img src={base + n} width={w} height={h} alt={`${L('Слайд', 'Слайд')} ${i + 1}`} />
        <button className="deck__arrow deck__arrow--l" type="button" aria-label={L('Алдыңғы слайд', 'Предыдущий слайд')} disabled={i === 0} onClick={() => to(i - 1)}><IcChevronL /></button>
        <button className="deck__arrow deck__arrow--r" type="button" aria-label={L('Келесі слайд', 'Следующий слайд')} disabled={i === pages.length - 1} onClick={() => to(i + 1)}><IcChevronR /></button>
      </div>
      <div className="thumbs" ref={thumbs}>
        {pages.map(([p], k) => <button key={p} type="button" aria-current={k === i} aria-label={L(`${k + 1}-слайд`, `Слайд ${k + 1}`)} onClick={() => to(k)}><img src={base + p} alt="" loading="lazy" decoding="async" /></button>)}
      </div>
    </div>
  );
}
