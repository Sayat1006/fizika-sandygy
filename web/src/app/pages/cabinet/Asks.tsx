import { useState } from 'react';
import { useAccount } from '../../lib/account';
import { IcClose } from '../../ui/icons';
import { L } from '../../lib/i18n';

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

/** Тақтада кемінде бір сабақ өткізген мұғалімнен пікір сұрау — бір ықшам жол */
export function ReviewAsk({ onOpen }: { onOpen: () => void }) {
  const [hide, setHide] = useState(() => !!get('fs-rv-ask-done') || !get('fs-board-opened'));
  if (hide) return null;
  const close = () => { setHide(true); try { localStorage.setItem('fs-rv-ask-done', '1'); } catch { /* */ } };
  return (
    <div className="strip__row" aria-label={L('Пікір', 'Отзыв')}>
      <span className="strip__k">{L('Пікір', 'Отзыв')}</span>
      <span className="strip__t">{L('SABAQTAS көмектесті ме? Әріптестеріңізге айтыңыз', 'SABAQTAS помог? Расскажите коллегам')}</span>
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
      <span className="strip__t">{L('Ертеңгі сабақты кешке жіберіп отырайық', 'Пришлём завтрашний урок накануне вечером')}</span>
      <button type="button" className="link" onClick={onOpen}>{L('Қосу', 'Подключить')}</button>
      <button type="button" className="strip__x" onClick={close} aria-label={L('Жасыру', 'Скрыть')}><IcClose /></button>
    </div>
  );
}
