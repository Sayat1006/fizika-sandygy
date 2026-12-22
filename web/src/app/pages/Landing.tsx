import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer, Nav } from '../ui/Layout';
import { CONFIG } from '../lib/config';
import { findRow, range, rowNow, separateSum, usePrices, type PriceRow } from '../lib/pricing';
import LessonDemo from '../ui/LessonDemo';
import HeroBoard from '../ui/HeroBoard';
import { IcBoard, IcKmzh, IcSend } from '../ui/icons';
import { publicReviews, type Review } from '../lib/reviews';
import { useAccount } from '../lib/account';
import { useLang } from '../lib/i18n';
import { useFreeOffer } from '../lib/free';

const Morph = lazy(() => import('../ui/Morph'));

/* Басты бет: мұғалімге бірнеше секундта түсінікті болуы керек — не береді, қанша тұрады, қалай бастау керек.
   Сандар нақты (materials/, public/lessons.json бойынша), ойдан шығарылған пікір жоқ. */
const fmt = (n: number) => n.toLocaleString('ru-RU');
/** басты беттегі бағалар — әкімші панельдегі бағалар кестесінен */
function priceView(rows: PriceRow[]) {
  const m = range(rows, 'month', [7, 8, 9, 10, 11]), y9 = range(rows, 'year', [7, 8, 9]), y11 = range(rows, 'year', [10, 11]);
  const all = rowNow(findRow(rows, 'year', 0));
  const r = (x: { min: number; max: number }) => x.min === x.max ? fmt(x.min) : `${fmt(x.min)}–${fmt(x.max)}`;
  return { M: r(m), Y9: r(y9), Y11: r(y11), ALL: all.now, ALLold: all.old, SAVE: all.now != null ? separateSum(rows, 'year') - all.now : 0,
    oldM: rowNow(findRow(rows, 'month', 7)).old, oldY9: rowNow(findRow(rows, 'year', 7)).old, oldY11: rowNow(findRow(rows, 'year', 10)).old };
}
let M = '', Y9 = '', Y11 = '', ALL = 0, SAVE = 0; // T мәтіндері үшін (Landing ішінде жаңартылады)

const mkT = (O: ReturnType<typeof useFreeOffer>) => ({
  kk: {
    lab: '3D зертхана', login: 'Кіру', other: 'Рус',
    eyebrow: 'Физика · 7–11-сынып · ЖМБ және ҚГБ',
    h1: ['Физика сабағы —', 'дайын.'], sub: 'Материалы дайын, сабақтың өзі де осы жерде өтеді: тақта, телефоннан басқару, тест және қорытынды. Бүкіл оқу жылына.',
    signup: O.cta, samples: 'Үлгіні тіркелусіз көру',
    trust: ['Тіркелу — 1 минут', 'Карта керек емес', 'ҚТЖ бойынша, күндері сәйкес'],
    stats: [['646', 'сабақтың ҚМЖ-сы'], ['615', 'анимациялы презентация'], ['115', 'дайын БЖБ мен ТЖБ'], ['6 900+', 'сұрақ пен тест']],
    whyT: 'Сабаққа дейін, сабақ үстінде, сабақтан кейін',
    why: [
      { k: 'Сабаққа дейін', t: 'Барлық құжат дайын', d: 'ҚМЖ (Word), презентация (pptx), жұмыс парағы, БЖБ/ТЖБ және жылдық ҚТЖ. ҚМЖ мен ҚТЖ-ға аты-жөніңіз өзі жазылады.' },
      { k: 'Сабақ үстінде', t: '«Сабақты бастау» батырмасы', d: 'Тақта кезеңдер мен қалған уақытты көрсетеді. Слайдты телефоннан ауыстырасыз, жазбалар мен жауаптар өзіңізде. Командалық жарыс та бар.' },
      { k: 'Сабақтан кейін', t: 'Кім түсінді, кім түсінбеді', d: 'Оқушылар телефонмен немесе қағаз карточкамен жауап береді. Соңында қай сұрақты қайталау керегі көрінеді. Үй тапсырмасы сілтемемен беріледі, өзі тексеріледі.' },
    ],
    beforeT: 'Бұрын және енді',
    before: [['ҚМЖ-ны кеш бойы жазу', 'Дайын ҚМЖ — тек қарап шығасыз'], ['Слайдты интернеттен іздеу', 'Әр сабаққа анимациялы презентация'], ['«Түсіндіңдер ме?» — болжаммен', 'Әр оқушының жауабы тақтада']],
    priceT: 'Бағасы', priceSub: O.text, month: 'айына, бір сыныпқа', year: 'жылына, бір сыныпқа', y9: '7–9-сынып', y11: '10–11-сынып', all: 'жылына, барлық сынып (7–11)', save: `${fmt(SAVE)} ₸ үнем`,
    inc: ['Әр сабаққа ҚМЖ, презентация (pptx), жұмыс парағы; БЖБ/ТЖБ және ҚТЖ', 'Сабақ өткізу режимі: кезеңдер, уақыт, телефон-пульт, модельдер', 'Телефонмен немесе қағаз карточкамен жауап, сабақ қорытындысы', 'Интернет үзілсе де тақта ашылады'],
    faqT: 'Жиі қойылатын сұрақтар',
    faq: [
      ['ҚМЖ-ны өзгертуге бола ма?', 'Иә. ҚМЖ Word (docx) форматында жүктеледі, кез келген жерін өзгерте аласыз. Аты-жөніңіз өзі жазылады, сабақ күнін өз кестеңізге қарай қоясыз.'],
      ['Қай бағдарлама бойынша жасалған?', 'Қолданыстағы оқу бағдарламасы мен ҚТЖ бойынша: 7–9-сынып, 10–11-сынып ЖМБ және ҚГБ (сағат саны бойынша нұсқалар).'],
      ['Интерактивті тақта болмаса ше?', 'Компьютер мен проектор жеткілікті. Презентацияны pptx етіп жүктеп, PowerPoint-те де көрсетуге болады.'],
      ['Мектепте телефонға рұқсат жоқ. Не істеймін?', 'Әр оқушыға қағаз карточка басып шығарасыз. Оқушы карточканы жауабы жоғары тұратындай етіп көтереді, сіз телефоныңыздың камерасымен бүкіл сыныпты санап шығасыз. Интернет тек сіздің телефоныңыз бен тақтаға керек.'],
      ['Оқушылар тіркелуі керек пе?', 'Жоқ. Оқушы телефонмен QR-кодты сканерлейді немесе кодты жазады — сол жеткілікті.'],
      ['Төлем қалай жасалады?', `Kaspi арқылы. Айына әр сыныпқа ${M} ₸. Жылына: 7–9-сынып ${Y9} ₸, 10–11-сынып ${Y11} ₸, ал барлық бес сынып бірге — ${fmt(ALL)} ₸. Төлем расталған соң жазылым бірден ашылады.`],
      ['Тегін кезеңде не ашық?', O.text],
    ],
    endT: 'Ертеңгі сабаққа бүгін дайын болыңыз.', endP: O.text,
    labT: '3D зертхана.', labP: 'Оқушы тәжірибе жасайды, өлшейді, есеп алады.', labGo: 'Зертхананы ашу',
    q: 'Сұрағыңыз бар ма? WhatsApp', wa: 'WhatsApp', tg: 'Telegram', statsL: 'Сабақтастағы материалдар',
    demo: 'Бұл — тегін үлгі сабақ (7-сынып). Толық ашу', rvT: 'Мұғалімдер не дейді',
  },
  ru: {
    lab: '3D лаборатория', login: 'Войти', other: 'Қаз',
    eyebrow: 'Физика · 7–11 классы · ЕМН и ОГН',
    h1: ['Урок физики —', 'готов.'], sub: 'Материалы готовы, и сам урок проходит здесь же: доска, пульт в телефоне, тест и итоги. На весь учебный год.',
    signup: O.cta, samples: 'Образец без регистрации',
    trust: ['Регистрация — 1 минута', 'Без банковской карты', 'По КТП, даты совпадают'],
    stats: [['646', 'уроков с КСП на казахском и русском'], ['615', 'анимированных презентаций'], ['115', 'готовых СОР и СОЧ (на казахском)'], ['6 900+', 'вопросов и тестов']],
    whyT: 'До урока, на уроке и после',
    why: [
      { k: 'До урока', t: 'Все документы готовы', d: 'КСП (Word), презентация (pptx), рабочий лист, СОР/СОЧ и годовой КТП. В КСП и КТП автоматически вписывается ваше ФИО.' },
      { k: 'На уроке', t: 'Кнопка «Начать урок»', d: 'Доска показывает этапы и оставшееся время. Слайды листаете с телефона, заметки и ответы видны только вам. Есть и командное соревнование.' },
      { k: 'После урока', t: 'Кто понял, а кто нет', d: 'Ученики отвечают с телефона или бумажными карточками. В конце видно, что повторить. Домашнее задание — по ссылке, проверяется само.' },
    ],
    beforeT: 'Было и стало',
    before: [['Писать КСП весь вечер', 'Готовый КСП — только просмотреть'], ['Искать слайды в интернете', 'Анимированная презентация к каждому уроку'], ['«Все поняли?» — наугад', 'Ответ каждого ученика на доске']],
    priceT: 'Цена', priceSub: O.text, month: 'в месяц, за класс', year: 'в год, за класс', y9: '7–9 классы', y11: '10–11 классы', all: 'в год, все классы (7–11)', save: `экономия ${fmt(SAVE)} ₸`,
    inc: ['К каждому уроку КСП, презентация (pptx), рабочий лист; СОР/СОЧ и КТП', 'Режим урока: этапы, время, пульт в телефоне, модели', 'Ответы с телефона или бумажными карточками, итоги урока', 'Доска открывается даже без интернета'],
    faqT: 'Частые вопросы',
    faq: [
      ['Есть ли материалы на русском языке?', 'Да. Для всех классов (7–11, ЕМН и ОГН) на русском языке готовы КСП, презентации, рабочие листы и слайды для интерактивной доски.'],
      ['Можно ли редактировать КСП?', 'Да. КСП скачивается в формате Word (docx), его можно менять как угодно. ФИО вписывается автоматически, дату урока вы ставите по своему расписанию.'],
      ['По какой программе?', 'По действующей учебной программе и КТП: 7–9 классы, 10–11 классы ЕМН и ОГН (варианты по количеству часов).'],
      ['А если нет интерактивной доски?', 'Достаточно компьютера и проектора. Презентацию можно скачать в pptx и показывать в PowerPoint.'],
      ['В школе запрещены телефоны. Что делать?', 'Распечатайте каждому ученику бумажную карточку. Ученик поднимает её так, чтобы его ответ был сверху, а вы считываете весь класс камерой своего телефона. Интернет нужен только вашему телефону и доске.'],
      ['Нужна ли регистрация ученикам?', 'Нет. Ученик сканирует QR-код телефоном или вводит код — этого достаточно.'],
      ['Как оплатить?', `Через Kaspi. В месяц ${M} ₸ за класс. В год: 7–9 классы ${Y9} ₸, 10–11 классы ${Y11} ₸, все пять классов вместе — ${fmt(ALL)} ₸. Подписка открывается сразу после подтверждения оплаты.`],
      ['Что доступно бесплатно?', O.text],
    ],
    endT: 'Будьте готовы к завтрашнему уроку уже сегодня.', endP: O.text,
    labT: '3D лаборатория.', labP: 'Ученик ставит опыт, измеряет и получает отчёт.', labGo: 'Открыть лабораторию',
    q: 'Есть вопрос? WhatsApp', wa: 'WhatsApp', tg: 'Telegram', statsL: 'Материалы в Сабақтас',
    demo: 'Это бесплатный образец урока (7 класс). Открыть полностью', rvT: 'Что говорят учителя',
  },
});

/** 3D көрініс (three.js, ~740 КБ) бет жүктеліп болған соң ғана; баяу интернетте/үнемдеу режимінде мүлде жүктелмейді */
function useIdle() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (c?.saveData || /2g/.test(c?.effectiveType || '')) return;
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => setOk(true), { timeout: 3000 }) : window.setTimeout(() => setOk(true), 1500);
    return () => { if (!w.requestIdleCallback) clearTimeout(id); };
  }, []);
  return ok;
}

const ICONS = [IcKmzh, IcBoard, IcSend];

export default function Landing() {
  const idle = useIdle();
  const { session } = useAccount();
  const lang = useLang(); // жоғарғы жолақтағы ҚАЗ/РУС (lib/i18n.ts)
  const P = priceView(usePrices());
  M = P.M; Y9 = P.Y9; Y11 = P.Y11; ALL = P.ALL ?? 0; SAVE = P.SAVE;
  const t = mkT(useFreeOffer())[lang];
  // Нақты пікірлер (әкімші бекіткен); жоқ болса бөлім көрінбейді
  const [reviews, setReviews] = useState<Review[]>([]);
  useEffect(() => { publicReviews().then(setReviews).catch(() => {}); }, []);
  return (
    <div className="shell landing" lang={lang}>
      <Nav plain>
        <a className="nav__link nav__hide-sm" href="/lab">{t.lab}</a>
        <Link className="btn btn--sm btn--primary" to="/app">{session ? (lang === 'kk' ? 'Кабинет' : 'Кабинет') : t.login}</Link>
      </Nav>

      <main>
        <section className="lp-hero container">
          <div className="lp-hero__text">
            <p className="lp-eyebrow rise">{t.eyebrow}</p>
            <h1 className="t-display rise rise-1">{t.h1[0]}<br />{t.h1[1]}</h1>
            <p className="t-sub lp-hero__sub rise rise-2">{t.sub}</p>
            <div className="lp-hero__cta rise rise-3">
              <Link className="btn btn--lg btn--primary" to="/app?signup">{t.signup}</Link>
              <Link className="link link--more" to="/samples">{t.samples}</Link>
            </div>
            <ul className="lp-trust rise rise-4">{t.trust.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div className="lp-hero__vis rise rise-3"><HeroBoard lang={lang} /><Link className="lp-hero__demo link link--more" to="/samples">{t.demo}</Link></div>
        </section>

        <section className="lp-stats container" aria-label={t.statsL}>
          {t.stats.map(([n, l]) => <div key={l}><b className="tabular">{n}</b><span>{l}</span></div>)}
        </section>

        {reviews.length > 0 && (
          <section className="lp-rv container" aria-label={t.rvT}>
            <h2 className="t-title">{t.rvT}</h2>
            <div className="lp-rv__grid">
              {reviews.map((r) => (
                <figure key={r.id} className="lp-rv__card">
                  <blockquote>«{r.text}»</blockquote>
                  <figcaption><b>{r.name}</b>{r.school && <span>{r.school}</span>}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className="lp-why container">
          <h2 className="t-title">{t.whyT}</h2>
          <div className="lp-why__grid">
            {t.why.map((x, k) => {
              const Ic = ICONS[k];
              return (
                <article key={x.t} className="lp-card">
                  <span className="lp-card__ic"><Ic /></span>
                  <small>{x.k}</small>
                  <h3>{x.t}</h3>
                  <p>{x.d}</p>
                </article>
              );
            })}
          </div>
        </section>

        <div className="container"><LessonDemo lang={lang} /></div>

        <section className="lp-before container">
          <h2 className="t-title">{t.beforeT}</h2>
          <div className="lp-before__rows">
            {t.before.map(([a, b]) => <div key={a} className="lp-before__row"><s>{a}</s><i aria-hidden>→</i><b>{b}</b></div>)}
          </div>
        </section>

        <section className="lp-price container" aria-label={t.priceT}>
          <h2 className="t-title">{t.priceT}</h2>
          <p className="t-sub">{t.priceSub}</p>
          <div className="lp-price__cards">
            <div className="lp-price__card">{P.oldM != null && <s className="lp-price__old">{fmt(P.oldM)} ₸</s>}<b className="tabular">{P.M} ₸</b><span>{t.month}</span></div>
            <div className="lp-price__card">{(P.oldY9 != null || P.oldY11 != null) && <s className="lp-price__old">{fmt(P.oldY9 ?? 0)} / {fmt(P.oldY11 ?? 0)} ₸</s>}<b className="tabular lp-price__two">{P.Y9} ₸<small>{t.y9}</small></b><b className="tabular lp-price__two">{P.Y11} ₸<small>{t.y11}</small></b><span>{t.year}</span></div>
            {P.ALL != null && <div className="lp-price__card lp-price__card--y">{P.SAVE > 0 && <em>{t.save}</em>}{P.ALLold != null && <s className="lp-price__old">{fmt(P.ALLold)} ₸</s>}<b className="tabular">{fmt(P.ALL)} ₸</b><span>{t.all}</span></div>}
          </div>
          <ul className="lp-check">{t.inc.map((x) => <li key={x}>{x}</li>)}</ul>
          <Link className="btn btn--lg btn--primary" to="/app?signup">{t.signup}</Link>
        </section>

        <section className="lp-faq container">
          <h2 className="t-title">{t.faqT}</h2>
          <div className="lp-faq__list">
            {t.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>

        <section className="container">
          <a className="labband" href="/lab">
            <div className="labband__vis" aria-hidden>{idle && <Suspense fallback={null}><Morph className="hero__canvas" /></Suspense>}</div>
            <h2 className="t-title">{t.labT}</h2>
            <p className="t-sub">{t.labP}</p>
            <span className="link link--more">{t.labGo}</span>
          </a>
        </section>

        <section className="lp-end container">
          <h2 className="t-title">{t.endT}</h2>
          <p className="t-sub">{t.endP}</p>
          <div className="lp-hero__cta">
            <Link className="btn btn--lg btn--primary" to="/app?signup">{t.signup}</Link>
            <a className="link link--more" href={`https://wa.me/${CONFIG.whatsapp}`} target="_blank" rel="noopener">{t.q}</a>
          </div>
        </section>
      </main>

      <Footer>
        <a href={`https://wa.me/${CONFIG.whatsapp}`} target="_blank" rel="noopener">{t.wa}</a>
        <a href={`https://t.me/${CONFIG.telegram}`} target="_blank" rel="noopener">{t.tg}</a>
      </Footer>
    </div>
  );
}
