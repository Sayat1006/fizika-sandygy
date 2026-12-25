import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from '../../lib/account';
import { VARIANT, week } from '../../lib/config';
import { KIND_LABEL, dm, type Kind, type Lesson } from '../../lib/data';
import { L } from '../../lib/i18n';
import { gradeOf, keyOf } from '../../lib/next';
import { swReady } from '../../lib/offline';
import { Thumb } from '../../ui/Fam';
import { IcBoard, IcDone, IcLock } from '../../ui/icons';
import { gameOf } from '../../oiyn/games';
import { GameBox } from './GameBox';
import { DownloadAct } from './LessonActions';

const DOW = ['дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі', 'жексенбі'];
const DOW_RU = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
const dowOf = (d: string) => L(DOW, DOW_RU)[((Date.parse(d) / 864e5 + 3) % 7 + 7) % 7];

/** Кабинеттің басы: бүгінгі (не келесі) сабақ. Бір негізгі батырма және сол сабақтың файлдары. */
export default function NextLesson({ day, onLock, onPick, onDays, kept }: { /** интернетсіз де ашылатындар */ kept?: ReadonlySet<string>; day: Lesson[]; onLock: (g: number) => void; /** сабақ күндері әлі белгіленбеген */ onDays?: () => void; onPick?: (l: Lesson) => void }) {
  const { subOf } = useAccount();
  const [at, setAt] = useState('');
  if (!day.length) return null;
  const l = day.find((x) => keyOf(x) === at) || day[0], g = gradeOf(l), ok = !!subOf(g);
  const kinds = (['kmzh', 'pres', 'ws', 'sa'] as Kind[]).filter((k) => l[k]);
  const when = l.date === week().today ? L('Бүгін', 'Сегодня') : `${L('Келесі сабақ', 'Следующий урок')} · ${dm(l.date)}, ${dowOf(l.date)}`;
  return (
    <section className="nx" aria-label={L('Жақын сабақ', 'Ближайший урок')}>
      {day.length > 1 && (
        <div className="nx__chips" role="group" aria-label={L('Осы күнгі сабақтар', 'Уроки этого дня')}>
          {day.map((x) => <button key={keyOf(x)} type="button" aria-pressed={x === l} onClick={() => { setAt(keyOf(x)); onPick?.(x); }}>{L(`${gradeOf(x)}-сынып`, `${gradeOf(x)} класс`)} №{x.disp}</button>)}
        </div>
      )}
      <div className="nx__head">
        <div><small>{when}{day.length > 1 ? '' : <> · <span>{L(`${g}-сынып`, `${g} класс`)}</span></>}{g >= 10 && VARIANT[l.v] ? ` · ${VARIANT[l.v].short}` : ''}</small><h2>{l.topic}</h2></div>
        <Thumb l={l} />
      </div>
      {l.pres && (ok
        ? <Link className="btn btn--lg btn--primary" to={`/board?v=${encodeURIComponent(l.v)}&n=${l.n}&start=1`}><IcBoard />{L('Сабақты бастау', 'Начать урок')}</Link>
        : <button className="btn btn--lg btn--primary" type="button" onClick={() => onLock(g)}><IcLock />{L('Сабақты бастау', 'Начать урок')}</button>)}
      {kept?.has(keyOf(l)) && swReady() && <p className="nx__kept"><IcDone />{L('Интернет үзілсе де тақтада ашылады', 'Откроется на доске и без интернета')}</p>}
      <div className="nx__files">
        <span>{L('Жүктеу:', 'Скачать:')}</span>
        {kinds.map((k) => ok ? <DownloadAct key={keyOf(l) + k} l={l} kind={k} /> : <button key={k} className="act act--lock" type="button" onClick={() => onLock(g)}><IcLock />{KIND_LABEL[k]}</button>)}
      </div>
      {ok && gameOf(l.v, l.n) && <GameBox key={keyOf(l)} l={l} src="cabinet" />}
      {onDays && <p className="nx__days">{L('Күні ҚТЖ бойынша тұр.', 'Дата указана по КТП.')} <button className="link" type="button" onClick={onDays}>{L('Өз күндерімді белгілеу', 'Отметить свои дни')}</button></p>}
    </section>
  );
}
