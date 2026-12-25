import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Footer, Nav } from '../ui/Layout';
import { Segmented } from '../ui/kit';
import { L } from '../lib/i18n';
import { LIST, NAMES } from '../oiyn/games';
import { bestOf } from '../oiyn/best';
import './oiyndar.css';

/** /oiyn — барлық үстел ойыны: сыныппен ойнау не үйде жалғыз ойнау. Екеуі де тіркелусіз ашылады */
export default function Oiyndar() {
  useEffect(() => { document.title = `${L('Физика ойындары', 'Игры по физике')} · SABAQTAS`; }, []);
  const [q, setQ] = useSearchParams(), g0 = LIST.some((x) => String(x.g) === q.get('g')) ? q.get('g')! : '0';
  const pick = (v: string) => setQ((p) => { if (v === '0') p.delete('g'); else p.set('g', v); return p; }, { replace: true });
  const phone = matchMedia('(max-width: 600px)').matches; // телефонда көбіне оқушы өзі ойнайды
  return (
    <div className="shell">
      <Nav plain><Link className="nav__link" to="/">{L('Басты бет', 'Главная')}</Link><Link className="btn btn--sm btn--primary" to="/app">{L('Кабинет', 'Кабинет')}</Link></Nav>
      <main className="container">
        <header className="gm-head">
          <h1 className="t-title">{L('Физика ойындары', 'Игры по физике')}</h1>
          <p className="t-sub">{L('Оқушы есеп шығарады, жауабы үстелде сол күйінде іске асады. Тіркелусіз ойнауға болады.', 'Ученик решает задачу, и его ответ сбывается на столе. Играть можно без регистрации.')}</p>
          <Segmented label={L('Сынып', 'Класс')} value={g0} onChange={pick} items={[{ value: '0', label: L('Барлығы', 'Все') }, ...[...new Set(LIST.map((x) => x.g))].map((g) => ({ value: String(g), label: phone ? String(g) : L(`${g}-сынып`, `${g} класс`) }))]} />
        </header>
        <ul className="gm-list">{LIST.filter((x) => g0 === '0' || String(x.g) === g0).map(({ id, g, t }) => { const best = bestOf(id), cls = (c: string) => <Link className={c} to={`/oiyn/${id}`}>{L('Сыныппен', 'С классом')}</Link>, home = (c: string) => <Link className={c} to={`/oiyn/${id}?home`}>{L('Үйде жалғыз', 'Дома одному')}</Link>; return (
          <li key={id}>
            <Link to={`/oiyn/${id}${phone ? '?home' : ''}`} className="gm-pic" tabIndex={-1} aria-hidden><img src={`/show/oiyn-${id}.webp`} width={960} height={540} alt="" loading="lazy" decoding="async" /></Link>
            <h2>{L(...NAMES[id])}</h2>
            <p>{L(`${g}-сынып`, `${g} класс`)} · {L(...t)}</p>
            <div className="gm-go">{phone ? <>{home('btn btn--primary')}{cls('btn')}</> : <>{cls('btn btn--primary')}{home('btn')}</>}{best !== null && <span className="tabular">{L('Үздік', 'Рекорд')}: {best}</span>}</div>
          </li>); })}</ul>
      </main>
      <Footer />
    </div>
  );
}
