import { NAMES, gameOf } from '../../oiyn/games';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from '../../lib/account';
import { labOf } from '../../lib/config';
import { KIND_LABEL, downloadFile, kkOnly, type Kind, type Lesson } from '../../lib/data';
import { gameUrl } from '../../lib/gameUse';
import { useOnline } from '../../lib/offline';
import { canPickFolder, saveToUsb } from '../../lib/usb';
import { openAi } from './AiChat';
import { IcAi, IcBoard, IcBusy, IcDone, IcEye, IcLab, IcLock, IcPlay, KindIcon } from '../../ui/icons';
import { useToast } from '../../ui/kit';
import { L } from '../../lib/i18n';
import { hasWebgl, sceneOf } from '../../sahna/scenes';
import { missionOf } from '../../missiya/missions';

/** Сабақтың әрекеттері: «Тақтада ашу» мен «Жүктеу» (файлдар мен флешка), қалғаны «Тағы» ішінде. Жазылымсыз — құлып. */
export default function LessonActions({ l, grade, onView, onLock, noView }: {
  l: Lesson; grade: number; onView: (l: Lesson) => void; onLock: (grade: number) => void; noView?: boolean;
}) {
  const { subOf } = useAccount();
  const [sub, setSub] = useState<'dl' | 'more' | null>(null);
  useEffect(() => setSub(null), [l.v, l.n]);
  const ok = !!subOf(grade), exp = labOf(l)?.exp, gl = ok && hasWebgl();
  const kinds = (['kmzh', 'pres', 'ws', 'sa'] as Kind[]).filter((k) => l[k]);
  const board = `/board?v=${encodeURIComponent(l.v)}&n=${l.n}`;
  const game = ok && gameOf(l.v, l.n), mission = gl && missionOf(l.v, l.n), scene = gl && sceneOf(l.v, l.n);
  return (
    <div className="la">
      <div className="la__main">
        {ok
          ? <Link className="act act--primary" to={board}><IcBoard />{L('Тақтада ашу', 'Открыть на доске')}</Link>
          : <button className="act act--lock" type="button" onClick={() => onLock(grade)}><IcLock />{L('Тақтада ашу', 'Открыть на доске')}</button>}
        {kinds.length > 0 && <button className="act" type="button" aria-expanded={sub === 'dl'} onClick={() => setSub(sub === 'dl' ? null : 'dl')}><IcDown />{L('Жүктеу', 'Скачать')}</button>}
        {game && <Link className="act" to={gameUrl(game, l.v, l.n, 'cabinet', 'demo')} title={L(...NAMES[game])}><IcPlay />{L('Ойын', 'Игра')}</Link>}
        {(ok || !noView) && <button className="act" type="button" aria-expanded={sub === 'more'} onClick={() => setSub(sub === 'more' ? null : 'more')}>{L('Тағы', 'Ещё')}</button>}
      </div>
      {sub === 'dl' && (
        <div className="la__sub">
          {kinds.map((k) => ok ? <DownloadAct key={k} l={l} kind={k} /> : (
            <button key={k} className="act act--lock" type="button" title={L('Жазылыммен ашылады', 'Доступно по подписке')} onClick={() => onLock(grade)}><IcLock />{KIND_LABEL[k]}{kkOnly(l, k) && <small className="act__kk"> · каз.</small>}</button>
          ))}
          {ok && <UsbAct l={l} />}
        </div>
      )}
      {sub === 'more' && (
        <div className="la__sub">
          {!noView && <button className="act" type="button" onClick={() => onView(l)}><IcEye />{L('Материалды қарау', 'Просмотр материала')}</button>}
          {ok && <button className="act" type="button" onClick={() => openAi(l)}><IcAi />{L('Тапсырма құрастыру', 'Составить задания')}</button>}
          {mission && <Link className="act" to={board + '&mission=1'}><IcFlag />{L('Миссия-сабақ', 'Урок-миссия')}</Link>}
          {scene && <Link className="act" to={board + '&scene=1'}><IcScene />{L('Тірі сахна', 'Живая сцена')}</Link>}
          {exp && <a className="act" href={`/lab/experiments/${exp}`}><IcLab />{L('3D тәжірибе', '3D-опыт')}</a>}
          {exp && <Link className="act" to={`/class?t=lab&exp=${exp}&g=${grade}`}><IcLab />{L('Зертхананы сыныпқа беру', 'Дать лабораторную классу')}</Link>}
        </div>
      )}
    </div>
  );
}

export function DownloadAct({ l, kind, big }: { l: Lesson; kind: Kind; big?: boolean }) {
  const { got, markGot } = useAccount();
  const toast = useToast();
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const key = `${l.v}|${l.n}|${kind}`, Ic = KindIcon[kind];
  const run = async () => {
    setState('busy');
    try {
      const left = await downloadFile(l.v, l.n, kind); markGot(key); window.dispatchEvent(new CustomEvent('fs-downloaded', { detail: l })); setState('done'); setTimeout(() => setState('idle'), 2200);
      if (left !== null) toast(left > 0 ? L(`Тегін кезең: тағы ${left} файл жүктеуге болады`, `Бесплатный период: можно скачать ещё ${left} файл(ов)`) : L('Тегін кезеңдегі соңғы файл жүктелді', 'Скачан последний файл бесплатного периода'));
    }
    catch (e) { toast((e as Error).message); setState('idle'); }
  };
  const cls = big ? 'btn btn--lg btn--primary' : `act${got.has(key) ? ' act--got' : ''}${state === 'done' ? ' act--done' : ''}`;
  return (
    <button className={cls} type="button" onClick={run} disabled={state === 'busy'} title={(got.has(key) ? L('Бұрын жүктелген', 'Уже скачано') : L('Жүктеу', 'Скачать')) + (kkOnly(l, kind) ? L('', ' (пока на казахском)') : '')}>
      {state === 'busy' ? <IcBusy className="spin" /> : state === 'done' ? <IcDone /> : <Ic />}
      {big ? L(`${KIND_LABEL[kind]} жүктеу`, `Скачать: ${KIND_LABEL[kind]}`) : KIND_LABEL[kind]}{kkOnly(l, kind) && <small className="act__kk"> · каз.</small>}
    </button>
  );
}

/** «Флешкаға жазу»: сабақтың бәрін (презентация, сценарий, парақ, видео, 3D тәжірибе) флешкаға папка етіп жазу —
    мектептегі тақтада интернетсіз, кабинетке кірусіз «Сабақты ашу.html» арқылы ашылады */
export function UsbAct({ l }: { l: Lesson }) {
  const online = useOnline();
  const toast = useToast();
  const [k, setK] = useState<number | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const run = async () => {
    setK(0); setDone(null);
    const r = await saveToUsb(l, setK);
    setK(null);
    if (r.ok) { setDone(r.where); toast(r.zip ? L('ZIP жүктелді: флешкаға көшіріп, «Барлығын шығару» (Extract) жасаңыз', 'ZIP скачан: скопируйте на флешку и выполните «Извлечь всё» (Extract)') : L('Флешкаға жазылды: тақтада «Сабақты ашу.html» файлын ашыңыз', 'Записано на флешку: на доске откройте файл «Открыть урок.html»')); }
    else if (!r.cancelled) toast(r.error);
  };
  if (k !== null) return (
    <span className="act act--off is-busy" role="status"><IcBusy className="spin" />{L('Жазылуда…', 'Запись…')} {Math.round(k * 100)}%<i className="act__bar"><b style={{ width: `${k * 100}%` }} /></i></span>
  );
  return (
    <button className={`act act--off${done ? ' is-ready' : ''}`} type="button" onClick={run} disabled={!online}
      title={done ? L(`Жазылды: ${done}`, `Записано: ${done}`) : canPickFolder() ? L('Флешканы (немесе ондағы папканы) таңдаңыз — сабақ жеке папка болып жазылады', 'Выберите флешку (или папку на ней) — урок запишется отдельной папкой') : L('Сабақ ZIP болып жүктеледі — оны флешкаға көшіріңіз', 'Урок скачается ZIP-архивом — скопируйте его на флешку')}>
      {done ? <IcDone /> : <IcUsb />}{done ? L('Флешкада бар · қайта жазу', 'Есть на флешке · перезаписать') : L('Флешкаға жазу', 'Записать на флешку')}
    </button>
  );
}

const IcDown = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>;
const IcFlag = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 21V4M5 4h12l-2.5 4L17 12H5" /></svg>;
const IcScene = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5" /></svg>;
const IcUsb = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 2h8v6H8zM6 8h12v9a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM10 4.5h.01M14 4.5h.01" /></svg>;
