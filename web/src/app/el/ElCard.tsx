import { Link } from 'react-router-dom';
import { L } from '../lib/i18n';
import { hasEl } from './route';
import './elcard.css';

/** «Физика елі» картасына кіретін сурет: кабинетте */
export default function ElCard({ v }: { v?: string }) {
  if (v && !hasEl(v)) return null;
  return (
    <Link className="elc" to={v ? `/el/${v}` : '/el'}>
      <img src="/show/el.webp" width={1600} height={640} alt="" loading="lazy" decoding="async" />
      <span className="elc__t"><b>{L('Физика елі', 'Страна физики')}</b><span>{L('Сабақтарыңыз тірі картада', 'Ваши уроки на живой карте')}</span><em>{L('Картаны ашу', 'Открыть карту')}</em></span>
    </Link>
  );
}
