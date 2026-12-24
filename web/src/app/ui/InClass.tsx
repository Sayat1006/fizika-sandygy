import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Segmented } from './kit';
import './inclass.css';

/* Басты бет: сабақ үстінде тақтада не болады. Бір терезе, төрт қойынды. Суреттер — беттердің өз кадрлары (public/show). */
type K = 'scene' | 'game' | 'mission' | 'map';
const IMG: Record<K, [string, number, number, string]> = {
  scene: ['/show/scene_heat.webp', 1600, 900, '/sahna'], game: ['/show/oiyn-inc.webp', 1600, 740, '/oiyn'], mission: ['/show/missiya.webp', 1600, 760, '/missiya'], map: ['/show/el.webp', 1600, 640, '/el'],
};
const T = {
  kk: { h: 'Сабақта тақта тіріледі', l: 'Тақтадағы режим', x: {
    scene: ['Тірі сахна', 'Құбылыстың ішіне кіресіз. Мұғалім отты күшейтеді, сынып болжайды, жауабын сол жерде көреді.', 'Сахнаны ашып көру', '7–11-сыныптың 29 сабағында'],
    game: ['Ойын', 'Оқушылар есеп шығарады, жауаптары үстелде іске асады: шам жанады не күйеді, машина белгіге жетеді не жетпейді.', 'Ойындарды ашу', '7–10-сыныпқа 10 ойын, тіркелусіз'],
    mission: ['Миссия', 'Топ есеп шығарады, жауабы тақтада іске асады: дұрыс болса, ауылға жарық келеді, қате болса, шам күйеді.', 'Миссияны ашып көру', '7–9-сыныптың 9 сабағында'],
    map: ['Физика елі', 'Оқу жылы – бір карта, әр сабақ – жол бойындағы шам. Сабақ өткен сайын дала жарықтана береді.', 'Картаны ашып көру', '7–11-сыныптың бәрінде'],
  } },
  ru: { h: 'На уроке доска оживает', l: 'Режим доски', x: {
    scene: ['Живая сцена', 'Вы входите внутрь явления. Учитель усиливает огонь, класс предполагает и тут же видит ответ.', 'Открыть сцену', 'В 29 уроках 7–11 классов'],
    game: ['Игра', 'Ученики решают задачу, и ответы сбываются на столе: лампа горит или сгорает, машина доезжает до метки или нет.', 'Открыть игры', '10 игр для 7–10 классов, без регистрации'],
    mission: ['Миссия', 'Группа решает задачу, и ответ сбывается на доске: верно — в селе загорается свет, ошибка — лампа сгорает.', 'Открыть миссию', 'В 9 уроках 7–9 классов'],
    map: ['Страна физики', 'Учебный год — одна карта, каждый урок — фонарь у дороги. С каждым уроком степь светлеет.', 'Открыть карту', 'Для всех классов, 7–11'],
  } },
};
export default function InClass({ lang }: { lang: 'kk' | 'ru' }) {
  const t = T[lang];
  const [k, setK] = useState<K>('scene');
  const [src, w, h, to] = IMG[k], [name, text, go, where] = t.x[k];
  return (
    <section className="inc container" aria-label={t.h}>
      <h2 className="t-title">{t.h}</h2>
      <Segmented label={t.l} value={k} onChange={setK} items={(['scene', 'game', 'mission', 'map'] as K[]).map((x) => ({ value: x, label: t.x[x][0] }))} />
      <div className={`inc__stage inc__stage--${k}`}>
        <img key={k} src={src} width={w} height={h} alt={name} loading="lazy" decoding="async" />
        <div className="inc__txt">
          <p>{text}</p>
          <Link className="btn btn--lg btn--primary" to={to}>{go}</Link>
          <small>{where}</small>
        </div>
      </div>
    </section>
  );
}
