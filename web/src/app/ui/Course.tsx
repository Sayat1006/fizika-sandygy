import { FamIcon } from './Fam';
import type { Fam } from '../lib/topic';
import './showcase.css';

/* Басты бет: курстың алты бөлімі. Сандар public/lessons.json бойынша (lib/topic.ts ережесімен) */
const N: [Fam, number, string][] = [['mech', 140, '7, 9, 10'], ['heat', 80, '8, 10'], ['elec', 191, '8, 10, 11'], ['wave', 93, '8, 9, 11'], ['atom', 68, '9, 11'], ['space', 45, '7, 9, 11']];
const T = {
  kk: { h: 'Физиканың әр бөлімі', p: 'Механикадан космологияға дейін: әр тақырыпқа дайын сабақ.', n: (x: number) => `${x} сабақ`, g: (x: string) => `${x}-сынып`, f: { mech: 'Механика', heat: 'Жылу және молекула', elec: 'Электр және магнетизм', wave: 'Толқындар және оптика', atom: 'Атом және квант', space: 'Ғарыш', base: '' } },
  ru: { h: 'Каждый раздел физики', p: 'От механики до космологии: готовый урок к каждой теме.', n: (x: number) => `уроков: ${x}`, g: (x: string) => `${x} классы`, f: { mech: 'Механика', heat: 'Тепло и молекулы', elec: 'Электричество и магнетизм', wave: 'Волны и оптика', atom: 'Атом и кванты', space: 'Космос', base: '' } },
};
export default function Course({ lang }: { lang: 'kk' | 'ru' }) {
  const t = T[lang];
  return (
    <section className="course container" aria-label={t.h}>
      <h2 className="t-title">{t.h}</h2>
      <p className="t-sub">{t.p}</p>
      <div className="course__grid">
        {N.map(([f, n, g]) => (
          <article key={f} className={`course__tile fam--${f}`}>
            <img src={`/show/fam_${f}.webp`} width={500} height={434} alt="" loading="lazy" decoding="async" />
            <div><FamIcon f={f} /><h3>{t.f[f]}</h3><p>{t.n(n)} · <span>{t.g(g)}</span></p></div>
          </article>
        ))}
      </div>
    </section>
  );
}
