import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useUnread } from '../lib/comms';
import { useAccount } from '../lib/account';
import { sb } from '../lib/data';
import { CONFIG } from '../lib/config';
import { setMode, useMode, type Mode } from '../lib/mode';
import { Mark } from './icons';
import { setLang, useLang } from '../lib/i18n';
import { L } from '../lib/i18n';

export function Brand() {
  return <Link className="brand" to="/"><Mark />Сабақтас</Link>;
}

/** Жоғарғы жолақ: сол жақта белгі, оң жақта беттің өз әрекеттері */
export function Nav({ plain, children }: { plain?: boolean; children?: ReactNode }) {
  return (
    <header className={`nav${plain ? ' nav--plain' : ''}`}>
      <div className="container nav__in">
        <Brand />
        <ModeSwitch />
        <div className="nav__right"><LangSwitch />{children}</div>
      </div>
    </header>
  );
}

/** ҚАЗ | РУС: сайттың тілі (таңдау есте сақталады, lib/i18n.ts) */
export function LangSwitch({ className = '' }: { className?: string }) {
  const lang = useLang();
  return (
    <div className={`lswitch ${className}`} role="radiogroup" aria-label={lang === 'ru' ? 'Язык сайта' : 'Сайт тілі'}>
      <button type="button" role="radio" aria-checked={lang === 'kk'} lang="kk" onClick={() => setLang('kk')}>ҚАЗ</button>
      <button type="button" role="radio" aria-checked={lang === 'ru'} lang="ru" onClick={() => setLang('ru')}>РУС</button>
    </div>
  );
}

/** «Сабақтан тыс | Сабақ барысы»: бүкіл сайттың режимі. «Сабақ барысы» таңдалса — кабинетке (бүгінгі сабақтар) */
export function ModeSwitch() {
  const mode = useMode();
  const { session, ready } = useAccount();
  const nav = useNavigate();
  const { pathname } = useLocation();
  // кірмеген келушіге сайт әрқашан әдеттегі (ақ) түрде
  useEffect(() => { if (ready) document.documentElement.dataset.mode = session ? mode : 'prep'; }, [session, ready, mode]);
  const go = (m: Mode, e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMode(m, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, () => { if (m === 'class' && pathname !== '/app') nav('/app'); });
  };
  if (!session) return null; // жаңа келушіге түсініксіз — тек кірген мұғалімге
  return (
    <div className={`mswitch mswitch--${mode}`} role="radiogroup" aria-label={L('Сайт режимі', 'Режим сайта')}>
      <i className="mswitch__thumb" aria-hidden />
      <button type="button" role="radio" aria-checked={mode === 'prep'} onClick={(e) => go('prep', e)}><span className="mswitch__l">{L('Сабақтан тыс', 'Вне урока')}</span><span className="mswitch__s">{L('Дайындық', 'Подготовка')}</span></button>
      <button type="button" role="radio" aria-checked={mode === 'class'} onClick={(e) => go('class', e)}><span className="mswitch__l">{L('Сабақ барысы', 'На уроке')}</span><span className="mswitch__s">{L('Сабақ', 'Урок')}</span></button>
    </div>
  );
}

/** Кабинеттің парақшаларын кез келген беттен ашу (Cabinet.tsx тыңдайды) */
export type SheetId = 'subscribe' | 'classes' | 'tg' | 'profile' | 'review' | 'chat';
export function openSheet(id: SheetId) {
  try { sessionStorage.setItem('fs-sheet', id); } catch { /* */ }
  window.dispatchEvent(new Event('fs-sheet'));
}

/** Кабинеттің жоғарғы жолағы: режим ауыстырғышы және профиль мәзірі (жазылым, сыныптар, Telegram, профиль, шығу) */
export function AccountNav() {
  const { session, profile } = useAccount();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const unread = useUnread(session?.user.id);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const f = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', k); };
  }, [open]);
  if (!session) return <Nav />;
  const name = profile?.full_name || session.user.email || '';
  const go = (id: SheetId) => { setOpen(false); openSheet(id); if (pathname !== '/app') nav('/app'); };
  return (
    <Nav>
      <div className="umenu" ref={box}>
        <button type="button" className="umenu__btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="umenu__av" aria-hidden>{(name.split(' ')[1] || name)[0]?.toUpperCase()}{unread > 0 && <i className="umenu__dot" />}</span><span className="umenu__name">{name}</span><i className="umenu__chev" aria-hidden />
        </button>
        {open && (
          <div className="umenu__list" role="menu">
            <button role="menuitem" type="button" onClick={() => go('subscribe')}>{L('Жазылым', 'Подписка')}</button>
            <Link role="menuitem" to="/class" onClick={() => setOpen(false)}>{L('Сыныптарым мен қорытындылар', 'Классы и итоги уроков')}</Link>
            <button role="menuitem" type="button" onClick={() => go('classes')}>{L('Қай бағыттарды оқытамын', 'Что я преподаю')}</button>
            {CONFIG.telegramBot && <button role="menuitem" type="button" onClick={() => go('tg')}>Telegram</button>}
            <button role="menuitem" type="button" onClick={() => go('profile')}>{L('Профиль', 'Профиль')}</button>
            <button role="menuitem" type="button" onClick={() => go('chat')}>{L('Әкімшіге жазу', 'Написать администратору')}{unread > 0 && <span className="umenu__badge">{unread}</span>}</button>
            <button role="menuitem" type="button" onClick={() => go('review')}>{L('Пікір қалдыру', 'Оставить отзыв')}</button>
            {profile?.is_admin && <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>{L('Әкімші', 'Админ')}</Link>}
            <hr />
            <button role="menuitem" type="button" className="umenu__out" onClick={async () => { setOpen(false); await sb.auth.signOut(); nav('/app'); }}>{L('Шығу', 'Выйти')}</button>
          </div>
        )}
      </div>
    </Nav>
  );
}

export function Footer({ children }: { children?: ReactNode }) {
  return (
    <footer className="footer">
      <div className="container footer__in">
        <span>© 2026 Сабақтас</span>
        <nav>
          {children}
          <a href="/lab">{L('3D зертхана', '3D-лаборатория')}</a>
          <Link to="/oferta">{L('Оферта', 'Оферта')}</Link>
          <Link to="/privacy">{L('Құпиялылық', 'Конфиденциальность')}</Link>
        </nav>
      </div>
    </footer>
  );
}
