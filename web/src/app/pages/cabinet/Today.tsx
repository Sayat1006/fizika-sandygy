import { Link } from 'react-router-dom';
import { useAccount } from '../../lib/account';
import { VARIANT, week } from '../../lib/config';
import type { Lesson } from '../../lib/data';
import { L } from '../../lib/i18n';
import '../school.css';

/** Кабинеттің басы: бүгінгі сабақтар және «Сабақты бастау» */
export default function Today({ lessons }: { lessons: Lesson[] }) {
  const { profile, subOf } = useAccount();
  const t = week().today, g = (l: Lesson) => VARIANT[l.v]?.grade || l.grade;
  const list = lessons.filter((l) => l.date === t && profile?.variants?.includes(l.v) && subOf(g(l))).sort((a, b) => g(a) - g(b) || a.n - b.n);
  return (
    <div className="tdy">
      {list.map((l) => (
        <div key={l.v + l.n} className="tdy__row">
          <span><small>{L('Бүгін', 'Сегодня')} · {g(l)} {L('сынып', 'класс')}{g(l) >= 10 && VARIANT[l.v] ? ` · ${VARIANT[l.v].short}` : ''}</small><b>{l.topic}</b></span>
          <Link className="btn btn--primary" to={`/board?v=${encodeURIComponent(l.v)}&n=${l.n}&start=1`}>{L('Сабақты бастау', 'Начать урок')}</Link>
        </div>
      ))}
      <Link className="link tdy__more" to="/class">{L('Сыныптарым: тізім, карточкалар, қорытындылар', 'Мои классы: списки, карточки, итоги')}</Link>
    </div>
  );
}
