import { Link } from 'react-router-dom';
import { L } from '../lib/i18n';
import { hasEl } from './route';
import './elcard.css';

/** «Физика елі» картасына кіретін сурет: кабинетте және басты бетте (big) */
export default function ElCard({ v, big }: { v?: string; big?: boolean }) {
  if (v && !hasEl(v)) return null;
  return (
    <Link className={`elc${big ? ' elc--big' : ''}`} to={v ? `/el/${v}` : '/el'}>
      <img src="/show/el.webp" width={1600} height={640} alt="" loading="lazy" decoding="async" />
      <span className="elc__t"><b>{L('Физика елі', 'Страна физики')}</b><span>{big ? L('Оқу жылы – тірі карта. Әр бөлім – бір мекен, әр сабақ – жол бойындағы шам. Сабақ өткен сайын дала оянады.', 'Учебный год – живая карта. Каждый раздел – своё место, каждый урок – фонарь у дороги. С каждым уроком степь оживает.') : L('Сабақтарыңыз тірі картада', 'Ваши уроки на живой карте')}</span><em>{L('Картаны ашу', 'Открыть карту')}</em></span>
    </Link>
  );
}
