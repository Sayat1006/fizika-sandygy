import { useEffect, useState } from 'react';
import { useAccount } from '../../lib/account';
import { IcClose } from '../../ui/icons';
import { L } from '../../lib/i18n';

/* Жаңа мұғалімге 3 қадам — бір ықшам жол: «Бастау · 1/3 · келесі қадам [әрекет] ×». Бәрі орындалса не жабылса — жоқ. */
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
export default function Onboarding({ onClasses, onLook }: { onClasses: () => void; onLook: () => void }) {
  const { profile } = useAccount();
  const [hide, setHide] = useState(() => !!get('fs-onb-done'));
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((x) => x + 1); addEventListener('fs-seen', f); return () => removeEventListener('fs-seen', f); }, []);
  const steps = [
    { ok: !!profile?.classes_set, t: L('Сыныптарыңызды таңдаңыз', 'Выберите свои классы'), go: onClasses, b: L('Таңдау', 'Выбрать') },
    { ok: (get('fs-seen') || '[]').length > 2, t: L('Бір сабақтың ҚМЖ-сын қараңыз', 'Посмотрите КСП одного урока'), go: onLook, b: L('Сабақтар', 'Уроки') },
    { ok: !!get('fs-board-opened'), t: L('Сабақты тақтада ашыңыз', 'Откройте урок на доске'), go: onLook, b: L('Сабақтар', 'Уроки') },
  ];
  const cur = steps.findIndex((x) => !x.ok);
  if (hide || cur < 0) return null;
  const close = () => { setHide(true); try { localStorage.setItem('fs-onb-done', '1'); } catch { /* */ } };
  return (
    <div className="strip__row" aria-label={L('Бастау', 'Начало')}>
      <span className="strip__k">{L('Бастау', 'Начало')}</span>
      <span className="strip__dots" aria-label={L(`${cur} / 3 қадам орындалды`, `Выполнено шагов: ${cur} / 3`)}>{steps.map((x, k) => <i key={k} className={x.ok ? 'ok' : k === cur ? 'on' : ''} />)}</span>
      <span className="strip__t">{steps[cur].t}</span>
      <button type="button" className="link" onClick={steps[cur].go}>{steps[cur].b}</button>
      <button type="button" className="strip__x" onClick={close} aria-label={L('Жасыру', 'Скрыть')}><IcClose /></button>
    </div>
  );
}

/** Тақтада кемінде бір сабақ өткізген мұғалімнен пікір сұрау — бір ықшам жол */
export function ReviewAsk({ onOpen }: { onOpen: () => void }) {
  const [hide, setHide] = useState(() => !!get('fs-rv-ask-done') || !get('fs-board-opened'));
  if (hide) return null;
  const close = () => { setHide(true); try { localStorage.setItem('fs-rv-ask-done', '1'); } catch { /* */ } };
  return (
    <div className="strip__row" aria-label={L('Пікір', 'Отзыв')}>
      <span className="strip__k">{L('Пікір', 'Отзыв')}</span>
      <span className="strip__t">{L('Сабақтас көмектесті ме? Әріптестеріңізге айтыңыз', 'Сабақтас помог? Расскажите коллегам')}</span>
      <button type="button" className="link" onClick={() => { close(); onOpen(); }}>{L('Пікір қалдыру', 'Оставить отзыв')}</button>
      <button type="button" className="strip__x" onClick={close} aria-label={L('Жасыру', 'Скрыть')}><IcClose /></button>
    </div>
  );
}

/** Telegram қосылмаған мұғалімге: апталық еске салуды ұсыну — бір ықшам жол */
export function TgAsk({ onOpen }: { onOpen: () => void }) {
  const { profile } = useAccount();
  const [hide, setHide] = useState(() => !!get('fs-tg-ask-done'));
  if (hide || !profile?.classes_set || profile.tg_chat_id) return null;
  const close = () => { setHide(true); try { localStorage.setItem('fs-tg-ask-done', '1'); } catch { /* */ } };
  return (
    <div className="strip__row" aria-label="Telegram">
      <span className="strip__k">Telegram</span>
      <span className="strip__t">{L('Дүйсенбі сайын аптаның сабақтары өзіңізге келеді', 'Каждый понедельник — уроки недели в Telegram')}</span>
      <button type="button" className="link" onClick={onOpen}>{L('Қосу', 'Подключить')}</button>
      <button type="button" className="strip__x" onClick={close} aria-label={L('Жасыру', 'Скрыть')}><IcClose /></button>
    </div>
  );
}
