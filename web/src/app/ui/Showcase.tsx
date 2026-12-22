import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Segmented } from './kit';
import { IcChevronL, IcChevronR } from './icons';
import './showcase.css';

/* Басты бет: нақты материалды тіркелмей парақтау. Суреттер public/show (tools/site/thumbs.py) — тегін үлгі сабақтардан. */
type K = 'pres' | 'kmzh' | 'ws';
const PRES = [0, 4, 5, 6, 8, 10], DOC = [0, 1];
const TOPIC: Record<number, [string, string]> = {
  7: ['Скаляр және векторлық физикалық шама', 'Скалярные и векторные физические величины'], 8: ['Жылуөткізгіштік, конвекция, сәуле шығару', 'Теплопроводность, конвекция, излучение'],
  9: ['Дененің еркін түсуі, еркін түсу үдеуі', 'Свободное падение тел'], 10: ['Күштер. Күштерді қосу. Ньютон заңдары', 'Силы. Сложение сил. Законы Ньютона'], 11: ['Гармоникалық тербелістердің теңдеулері мен графиктері', 'Уравнения и графики гармонических колебаний'],
};
const T = {
  kk: { h: 'Алдымен парақтап көріңіз', p: 'Әр сыныптан бір нақты сабақ. Тіркелудің қажеті жоқ.', g: (x: number) => `${x}-сынып`, k: { pres: 'Презентация', kmzh: 'ҚМЖ', ws: 'Жұмыс парағы' }, all: 'Толық сабақты ашып, жүктеп алу', prev: 'Алдыңғы слайд', next: 'Келесі слайд', cl: 'Сынып', kl: 'Материал', pg: 'бет', sl: 'слайд' },
  ru: { h: 'Сначала полистайте', p: 'По одному настоящему уроку из каждого класса. Регистрация не нужна.', g: (x: number) => `${x} класс`, k: { pres: 'Презентация', kmzh: 'КСП', ws: 'Рабочий лист' }, all: 'Открыть и скачать урок целиком (образцы на казахском)', prev: 'Предыдущий слайд', next: 'Следующий слайд', cl: 'Класс', kl: 'Материал', pg: 'стр.', sl: 'слайд' },
};

export default function Showcase({ lang }: { lang: 'kk' | 'ru' }) {
  const t = T[lang];
  const [g, setG] = useState(8);
  const [k, setK] = useState<K>('pres');
  const [i, setI] = useState(0);
  const src = (n: number, kind: K = k) => `/show/${lang}_${g}_${kind}_${n}.webp`;
  const to = (d: number) => setI((x) => (x + d + PRES.length) % PRES.length);
  return (
    <section className="show container" aria-label={t.h}>
      <h2 className="t-title">{t.h}</h2>
      <p className="t-sub">{t.p}</p>
      <div className="show__bar">
        <Segmented label={t.cl} value={g} onChange={(x) => { setG(x); setI(0); }} items={[7, 8, 9, 10, 11].map((x) => ({ value: x, label: t.g(x) }))} />
        <Segmented label={t.kl} value={k} onChange={setK} items={(['pres', 'kmzh', 'ws'] as K[]).map((x) => ({ value: x, label: t.k[x] }))} />
      </div>
      <div className="show__stage">
        <p className="show__topic"><b>{TOPIC[g][lang === 'kk' ? 0 : 1]}</b></p>
        {k === 'pres' ? (
          <>
            <div className="show__slide">
              <img key={src(PRES[i])} src={src(PRES[i])} width={1000} height={563} alt={`${t.k.pres}, ${t.sl} ${PRES[i] + 1}`} loading="lazy" decoding="async" />
              <button type="button" className="show__nav" onClick={() => to(-1)} aria-label={t.prev}><IcChevronL /></button>
              <button type="button" className="show__nav show__nav--r" onClick={() => to(1)} aria-label={t.next}><IcChevronR /></button>
            </div>
            <div className="show__film">{PRES.map((n, x) => <button key={n} type="button" aria-current={x === i} aria-label={`${t.sl} ${n + 1}`} onClick={() => setI(x)}><img src={src(n)} width={1000} height={563} alt="" loading="lazy" decoding="async" /></button>)}</div>
          </>
        ) : (
          <div className="show__docs">{DOC.map((n) => <img key={src(n)} src={src(n)} width={620} height={877} alt={`${t.k[k]}, ${n + 1}-${t.pg}`} loading="lazy" decoding="async" />)}</div>
        )}
      </div>
      <Link className="link link--more" to={`/samples#g${g}`}>{t.all}</Link>
    </section>
  );
}
