import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer, Nav } from '../ui/Layout';
import { CONFIG } from '../lib/config';
import { findRow, range, rowNow, separateSum, usePrices, type PriceRow } from '../lib/pricing';
import HeroBoard from '../ui/HeroBoard';
import Showcase from '../ui/Showcase';
import InClass from '../ui/InClass';
import Film from '../ui/Film';
import { publicReviews, type Review } from '../lib/reviews';
import { useAccount } from '../lib/account';
import { useLang } from '../lib/i18n';
import { useFreeOffer } from '../lib/free';

/* Басты бет: алты бөлім, әрқайсысы бір ой айтады (не бар, көріп шығу, сабақта, қалай жүреді, бағасы, сұрақтар).
   Жаңа мүмкіндік қосылса, жаңа бөлім ашпай, осылардың ішіне сыйғызамыз. Мұғалімге бірнеше секундта түсінікті болуы керек — не береді, қанша тұрады, қалай бастау керек.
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
let SAVE = 0; // T мәтіндері үшін (Landing ішінде жаңартылады)

const mkT = (O: ReturnType<typeof useFreeOffer>) => ({
  kk: {
    lab: '3D зертхана', ubt: 'ҰБТ', login: 'Кіру', price: 'Бағасы', samplesNav: 'Үлгілер',
    eyebrow: 'Физика · 7–11-сынып · ЖМБ және ҚГБ',
    h1: ['Физика сабағыңыз', 'дайын.'], sub: 'Бүкіл жылға ҚМЖ, презентация, жұмыс парағы және БЖБ/ТЖБ. Жүктеп аласыз немесе сабақты осы жерден тақтада өткізесіз.',
    signup: O.cta, samples: 'Тіркелмей көру', trust: `${O.till}Тіркелу 1 минут, банк картасы керек емес.`,
    stats: [['646', 'сабақтың ҚМЖ-сы'], ['615', 'презентация'], ['115', 'БЖБ мен ТЖБ'], ['6 900+', 'сұрақ пен тест']],
    whyT: 'Қалай жұмыс істейді',
    why: [
      ['Сабаққа дейін', 'Құжаттарды жүктейсіз', 'ҚМЖ, презентация, жұмыс парағы. Аты‑жөніңіз өзі жазылады.'],
      ['Сабақ үстінде', '«Сабақты бастау» дейсіз', 'Тақта кезең мен уақытты көрсетеді, слайдты телефоннан ауыстырасыз.'],
      ['Сабақтан кейін', 'Кім түсінгенін көресіз', 'Оқушы телефонмен не қағаз карточкамен жауап береді, қорытындысы бірден шығады.'],
    ],
    priceT: 'Бағасы', priceSub: O.text, month: 'айына, бір сыныпқа', year: 'жылына, бір сыныпқа', y9: '7–9-сынып', y11: '10–11-сынып', all: 'жылына, барлық сынып (7–11)', save: `${fmt(SAVE)} ₸ үнем`,
    inc: 'Кез келген жазылымға барлық материал, тақта, телефон-пульт, тест пен сабақ қорытындысы кіреді.',
    faqT: 'Жиі қойылатын сұрақтар',
    faq: [
      ['ҚМЖ-ны өзгертуге бола ма?', 'Иә. ҚМЖ Word (docx) форматында жүктеледі, кез келген жерін өзгерте аласыз. Аты-жөніңіз өзі жазылады, сабақ күнін өз кестеңізге қарай қоясыз.'],
      ['Интерактивті тақта болмаса ше?', 'Компьютер мен проектор жеткілікті. Презентацияны pptx етіп жүктеп, PowerPoint-те де көрсетуге болады.'],
      ['Мектепте телефонға рұқсат жоқ. Не істеймін?', 'Әр оқушыға қағаз карточка басып шығарасыз. Оқушы карточканы жауабы жоғары тұратындай етіп көтереді, сіз телефоныңыздың камерасымен бүкіл сыныпты санап шығасыз. Интернет тек сіздің телефоныңыз бен тақтаға керек.'],
      ['Оқушылар тіркелуі керек пе?', 'Жоқ. Оқушы телефонмен QR-кодты сканерлейді немесе кодты жазады, сол жеткілікті.'],
      ['Оқушылар ҰБТ-ға дайындала ала ма?', 'Иә. «ҰБТ» бөлімінде физикадан 1 200 сұрақ бар, оқушыға тегін және тіркелусіз. Сыныбыңызға сілтеме жіберсеңіз, кім қай тақырыптан қиналатынын көресіз.'],
      ['Төлем қалай жасалады?', 'Kaspi арқылы. Төлем расталған соң жазылым бірден ашылады.'],
    ],
    q: 'Сұрағыңыз бар ма? WhatsApp', wa: 'WhatsApp', tg: 'Telegram', statsL: 'SABAQTAS-тағы материалдар', rvT: 'Мұғалімдер не дейді',
  },
  ru: {
    lab: '3D лаборатория', ubt: 'ЕНТ', login: 'Войти', price: 'Цена', samplesNav: 'Образцы',
    eyebrow: 'Физика · 7–11 классы · ЕМН и ОГН',
    h1: ['Ваш урок физики', 'уже готов.'], sub: 'КСП, презентации, рабочие листы и СОР/СОЧ на весь год. Скачивайте или проводите урок на доске прямо здесь.',
    signup: O.cta, samples: 'Смотреть без регистрации', trust: `${O.till}Регистрация 1 минута, без карты.`,
    stats: [['646', 'уроков с КСП'], ['615', 'презентаций'], ['115', 'СОР и СОЧ (на казахском)'], ['6 900+', 'вопросов и тестов']],
    whyT: 'Как это работает',
    why: [
      ['До урока', 'Скачиваете документы', 'КСП, презентация, рабочий лист. Ваше ФИО вписывается само.'],
      ['На уроке', 'Нажимаете «Начать урок»', 'Доска показывает этап и время, слайды листаете с телефона.'],
      ['После урока', 'Видите, кто понял', 'Ученики отвечают с телефона или бумажной карточкой, итог виден сразу.'],
    ],
    priceT: 'Цена', priceSub: O.text, month: 'в месяц, за класс', year: 'в год, за класс', y9: '7–9 классы', y11: '10–11 классы', all: 'в год, все классы (7–11)', save: `экономия ${fmt(SAVE)} ₸`,
    inc: 'В любую подписку входят все материалы, доска, пульт в телефоне, тесты и итоги урока.',
    faqT: 'Частые вопросы',
    faq: [
      ['Есть ли материалы на русском языке?', 'Да. Для всех классов (7–11, ЕМН и ОГН) на русском языке готовы КСП, презентации, рабочие листы и слайды для интерактивной доски. СОР и СОЧ пока на казахском.'],
      ['Можно ли редактировать КСП?', 'Да. КСП скачивается в формате Word (docx), его можно менять как угодно. ФИО вписывается автоматически, дату урока вы ставите по своему расписанию.'],
      ['А если нет интерактивной доски?', 'Достаточно компьютера и проектора. Презентацию можно скачать в pptx и показывать в PowerPoint.'],
      ['В школе запрещены телефоны. Что делать?', 'Распечатайте каждому ученику бумажную карточку. Ученик поднимает её так, чтобы его ответ был сверху, а вы считываете весь класс камерой своего телефона. Интернет нужен только вашему телефону и доске.'],
      ['Можно ли готовить учеников к ЕНТ?', 'Да. В разделе «ЕНТ» 1 200 вопросов по физике, для учеников бесплатно и без регистрации (вопросы пока на казахском). Отправьте классу ссылку и увидите, кому какая тема даётся трудно.'],
      ['Как оплатить?', 'Через Kaspi. Подписка открывается сразу после подтверждения оплаты.'],
    ],
    q: 'Есть вопрос? WhatsApp', wa: 'WhatsApp', tg: 'Telegram', statsL: 'Материалы в SABAQTAS', rvT: 'Что говорят учителя',
  },
});

export default function Landing() {
  const { session } = useAccount();
  const lang = useLang(); // жоғарғы жолақтағы ҚАЗ/РУС (lib/i18n.ts)
  const P = priceView(usePrices());
  SAVE = P.SAVE;
  const t = mkT(useFreeOffer())[lang];
  // Нақты пікірлер (әкімші бекіткен); жоқ болса бөлім көрінбейді
  const [reviews, setReviews] = useState<Review[]>([]);
  useEffect(() => { publicReviews().then(setReviews).catch(() => {}); }, []);
  return (
    <div className="shell landing" lang={lang}>
      <Nav plain>
        <Link className="nav__link nav__hide-sm" to="/ubt">{t.ubt}</Link>
        <Link className="nav__link nav__hide-sm" to="/oiyn">{lang === 'kk' ? 'Ойындар' : 'Игры'}</Link>
        <Link className="nav__link nav__hide-sm" to="/samples">{t.samplesNav}</Link>
        <a className="nav__link nav__hide-sm" href="#baga">{t.price}</a>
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
              <Film lang={lang} cta={t.signup} to="/app?signup" />
              <Link className="link link--more" to="/samples">{t.samples}</Link>
            </div>
            <p className="lp-trust rise rise-4">{t.trust}</p>
          </div>
          <div className="lp-hero__vis rise rise-3"><HeroBoard lang={lang} /></div>
          <ul className="lp-stats" aria-label={t.statsL}>{t.stats.map(([n, l]) => <li key={l}><b className="tabular">{n}</b> {l}</li>)}</ul>
        </section>

        <Showcase lang={lang} />
        <InClass lang={lang} />

        <section className="lp-why container">
          <h2 className="t-title">{t.whyT}</h2>
          <ol className="lp-steps">{t.why.map(([k, h, d]) => <li key={k}><small>{k}</small><h3>{h}</h3><p>{d}</p></li>)}</ol>
        </section>

        {reviews.length > 0 && (
          <section className="lp-rv container" aria-label={t.rvT}>
            <h2 className="t-title">{t.rvT}</h2>
            <div className="lp-rv__grid">
              {reviews.slice(0, 3).map((r) => (
                <figure key={r.id} className="lp-rv__card">
                  <blockquote>«{r.text}»</blockquote>
                  <figcaption><b>{r.name}</b>{r.school && <span>{r.school}</span>}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className="lp-price container" id="baga" aria-label={t.priceT}>
          <h2 className="t-title">{t.priceT}</h2>
          <p className="t-sub">{t.priceSub}</p>
          <div className="lp-price__cards">
            <div className="lp-price__card">{P.oldM != null && <s className="lp-price__old">{fmt(P.oldM)} ₸</s>}<b className="tabular">{P.M} ₸</b><span>{t.month}</span></div>
            <div className="lp-price__card">{(P.oldY9 != null || P.oldY11 != null) && <s className="lp-price__old">{fmt(P.oldY9 ?? 0)} / {fmt(P.oldY11 ?? 0)} ₸</s>}<b className="tabular lp-price__two">{P.Y9} ₸<small>{t.y9}</small></b><b className="tabular lp-price__two">{P.Y11} ₸<small>{t.y11}</small></b><span>{t.year}</span></div>
            {P.ALL != null && <div className="lp-price__card lp-price__card--y">{P.SAVE > 0 && <em>{t.save}</em>}{P.ALLold != null && <s className="lp-price__old">{fmt(P.ALLold)} ₸</s>}<b className="tabular">{fmt(P.ALL)} ₸</b><span>{t.all}</span></div>}
          </div>
          <p className="lp-inc">{t.inc}</p>
          <Link className="btn btn--lg btn--primary" to="/app?signup">{t.signup}</Link>
        </section>

        <section className="lp-faq container">
          <h2 className="t-title">{t.faqT}</h2>
          <div className="lp-faq__list">
            {t.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
          <a className="link link--more" href={`https://wa.me/${CONFIG.whatsapp}`} target="_blank" rel="noopener">{t.q}</a>
        </section>
      </main>

      <Footer>
        <a href={`https://wa.me/${CONFIG.whatsapp}`} target="_blank" rel="noopener">{t.wa}</a>
        <a href={`https://t.me/${CONFIG.telegram}`} target="_blank" rel="noopener">{t.tg}</a>
      </Footer>
    </div>
  );
}
