import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from '../../lib/account';
import type { Lesson } from '../../lib/data';
import { gameUrl, logGame, usePicks, type GameSrc } from '../../lib/gameUse';
import { L } from '../../lib/i18n';
import { NAMES, gameOf } from '../../oiyn/games';
import { IcClose, IcDone } from '../../ui/icons';
import { useToast } from '../../ui/kit';

/** Сабақтың ойыны: суреті, аты, екі батырма. src — есепке: қай жерден ашылды */
export function GameBox({ l, src, lead, onPicked }: { l: Lesson; src: GameSrc; lead?: string; onPicked?: () => void }) {
  const { profile } = useAccount(), picks = usePicks(profile?.id), toast = useToast(), id = gameOf(l.v, l.n);
  if (!id) return null;
  const on = picks.has(l.v, l.n);
  const pick = async () => {
    if (!(await picks.toggle(l.v, l.n))) toast(L('Сақталмады. Интернетті тексеріп, қайта басыңыз.', 'Не сохранилось. Проверьте интернет и нажмите ещё раз.'));
    else { onPicked?.(); toast(on ? L('Ойын сабақтан алынды', 'Игра убрана из урока') : L('Қосылды. Сабақта есеп шығару кезеңі келгенде тақта ойынды өзі ұсынады.', 'Добавлено. На этапе решения задач доска сама предложит игру.')); }
  };
  return (
    <div className="gbox">
      <img src={`/show/oiyn-${id}.webp`} alt="" width="960" height="540" loading="lazy" />
      <div className="gbox__t">{lead && <span>{lead}</span>}<b>{L(...NAMES[id])}</b><small>{L('Сыныпқа арналған ойын, 10 минут', 'Игра для класса, 10 минут')}</small></div>
      <div className="gbox__b">
        <Link className="act" to={gameUrl(id, l.v, l.n, src, 'demo')}>{L('Көріп шығу', 'Посмотреть')}</Link>
        <button className={`act${on ? ' act--got' : lead ? ' act--primary' : ''}`} type="button" aria-pressed={on} onClick={() => void pick()}>{on && <IcDone />}{on ? L('Сабаққа қосылды', 'Добавлено в урок') : L('Сабаққа қосу', 'Добавить в урок')}</button>
      </div>
    </div>
  );
}

const KEY = 'fs-game-off';
const offs = (): string[] => { try { const x = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
/** Файл жүктелген соң: «бұл сабақтың ойыны бар». Бетті жаппайды; жабылса, сол сабақта қайта шықпайды */
export default function GameOffer({ quiet }: { /** басқа терезе ашық тұр */ quiet: boolean }) {
  const { profile } = useAccount(), picks = usePicks(profile?.id), [l, setL] = useState<Lesson | null>(null), uid = profile?.id;
  useEffect(() => {
    const f = (e: Event) => {
      const x = (e as CustomEvent<Lesson | undefined>).detail, id = x && gameOf(x.v, x.n), k = x && `${x.v}|${x.n}`;
      if (!x || !id || !k || offs().includes(k) || picks.has(x.v, x.n)) return;
      setL((was) => { if (!was || was.v !== x.v || was.n !== x.n) logGame(uid, 'offer', id, { v: x.v, n: x.n, src: 'offer' }); return x; });
    };
    window.addEventListener('fs-downloaded', f); return () => window.removeEventListener('fs-downloaded', f);
  });
  const off = () => { if (l) try { localStorage.setItem(KEY, JSON.stringify([...offs().filter((k) => k !== `${l.v}|${l.n}`), `${l.v}|${l.n}`].slice(-300))); } catch { /* */ } };
  if (!l || quiet) return null;
  return (
    <aside className="goffer" aria-label={L('Сабақтың ойыны', 'Игра к уроку')} role="status" onClick={(e) => { if ((e.target as HTMLElement).closest('.gbox__b')) off(); }}>
      <button className="icon-btn" type="button" aria-label={L('Жабу', 'Закрыть')} onClick={() => { off(); setL(null); }}><IcClose /></button>
      <GameBox l={l} src="offer" lead={L('Бұл сабақтың ойыны бар', 'К этому уроку есть игра')} onPicked={() => setL(null)} />
    </aside>
  );
}
