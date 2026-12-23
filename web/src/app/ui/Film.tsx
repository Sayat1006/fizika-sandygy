import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IcClose, IcPlay } from './icons';
import './film.css';

/* Сайт туралы фильм (1:40). Батырма басылғанша ештеңе жүктелмейді; терезе жабылса, видео тоқтап, жүктелуі де үзіледі.
   Сілтеме: /?film — бет ашылғанда фильм терезесі бірден шығады (WhatsApp-қа жіберуге).
   Файлдар: public/show/film.mp4 (1080p), film-m.mp4 (720p, телефон мен баяу интернетке). /vid/ ішіне салмаңыз: sw.js ондағы видеоны толық жүктеп барып ойнатады. */
const T = {
  kk: { btn: 'Фильмді көру', len: '1:40', dlg: 'SABAQTAS туралы фильм', close: 'Жабу', again: 'Қайта көру', end: 'Ертеңгі сабағыңыз да дайын', err: 'Видео ашылмады. Интернетті тексеріп, қайта басыңыз.', retry: 'Қайта ашу' },
  ru: { btn: 'Смотреть фильм', len: '1:40', dlg: 'Фильм о SABAQTAS (на казахском)', close: 'Закрыть', again: 'Смотреть ещё раз', end: 'Ваш завтрашний урок тоже готов', err: 'Видео не открылось. Проверьте интернет и попробуйте ещё раз.', retry: 'Открыть снова' },
};
/** телефонға, трафик үнемдеу режиміне және баяу желіге — жеңіл нұсқа */
function source() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const slow = c?.saveData || (c?.effectiveType && c.effectiveType !== '4g');
  return slow || window.innerWidth < 1000 ? '/show/film-m.mp4' : '/show/film.mp4';
}

export default function Film({ lang, cta, to }: { lang: 'kk' | 'ru'; cta: string; to: string }) {
  const t = T[lang];
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).has('film'));
  const [state, setState] = useState<'play' | 'end' | 'err'>('play');
  const dlg = useRef<HTMLDialogElement>(null), vid = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const d = dlg.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    vid.current?.play()?.catch(() => {}); // сілтемемен кіргенде браузер дыбысты өзі қоспайды — ойнату батырмасы тұрады
    const o = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = o; };
  }, [open]);
  const close = () => { const v = vid.current; if (v) { v.pause(); v.removeAttribute('src'); v.load(); } setOpen(false); setState('play'); };
  const again = () => { setState('play'); const v = vid.current; if (v) { if (v.error) v.load(); else v.currentTime = 0; v.play()?.catch(() => {}); } };
  return (
    <>
      <button className="btn btn--lg film-btn" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <IcPlay aria-hidden /> {t.btn} <span className="tabular">{t.len}</span>
      </button>
      <dialog ref={dlg} className="film" aria-label={t.dlg} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === dlg.current) close(); }}>
        {open && (
          <div className="film__box">
            <button className="film__x" type="button" onClick={close} aria-label={t.close}><IcClose /></button>
            <video ref={vid} src={source()} poster="/show/film.webp" controls playsInline controlsList="nodownload" onEnded={() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); setState('end'); }}
              onPlay={() => setState('play')} onError={() => { if (vid.current?.getAttribute('src')) setState('err'); }} />
            {state !== 'play' && (
              <div className="film__end" role="status">
                <p>{state === 'end' ? t.end : t.err}</p>
                <div>
                  {state === 'end' && <Link className="btn btn--lg btn--primary" to={to}>{cta}</Link>}
                  <button className="btn btn--lg film__again" type="button" onClick={again}>{state === 'end' ? t.again : t.retry}</button>
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
