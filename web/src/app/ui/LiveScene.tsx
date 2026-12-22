import { Link } from 'react-router-dom';
import './livescene.css';

/* Басты бет: «Тірі сахна». Суреттер — сахналардың өз кадрлары (public/show/scene_*.webp). Ашық үлгі — /sahna. */
const T = {
  kk: { h: 'Слайд емес, тірі сахна', p: 'Камера шәйнектің ішіне кіреді, судың қалай айналатынын көрсетеді. Мұғалім отты күшейтеді, сынып болжайды, жауабы сол жерде көрінеді.', b: 'Сахнаны ашып көру', n: ['8-сынып · Жылу берілу', '7-сынып · Архимед күші', '8-сынып · Ом заңы'], note: 'Тіркелмей ашылады. Қалған екеуі – тақтада, жазылыммен.' },
  ru: { h: 'Не слайд, а живая сцена', p: 'Камера входит внутрь чайника и показывает, как движется вода. Учитель усиливает огонь, класс делает предположение, ответ виден сразу.', b: 'Открыть сцену', n: ['8 класс · Теплопередача', '7 класс · Сила Архимеда', '8 класс · Закон Ома'], note: 'Открывается без регистрации. Две другие — на доске, по подписке.' },
};
export default function LiveScene({ lang }: { lang: 'kk' | 'ru' }) {
  const t = T[lang], img = (k: string, n: number) => <img src={`/show/scene_${k}.webp`} width={1600} height={900} alt={t.n[n]} loading="lazy" decoding="async" />;
  return (
    <section className="lsc container" aria-label={t.h}>
      <Link className="lsc__main" to="/sahna">{img('heat', 0)}<span className="lsc__txt"><b>{t.h}</b><span>{t.p}</span><em>{t.b}</em></span></Link>
      <div className="lsc__two">{(['archi', 'ohm'] as const).map((k, i) => <figure key={k}>{img(k, i + 1)}<figcaption>{t.n[i + 1]}</figcaption></figure>)}</div>
      <p className="lsc__note">{t.note}</p>
    </section>
  );
}
