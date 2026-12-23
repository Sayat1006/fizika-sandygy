import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { L } from '../lib/i18n';
import type { SceneProps } from '../sahna/scenes';
import Shell, { Pin, useEngine, useFrame, type Step } from '../sahna/Shell';
import { COLOR, type Moment, type Phase, type S2 } from './types';
import './toqta.css';

/* Үш қадам: 0 — оқиға, 1 — тоқтап, болжау, 2 — жауабы. Қадамды тақтаның батырмалары, пульт пен перне де ауыстыра алады. */
interface Run { M: Moment; i: number; onI: (i: number) => void; onExit?: () => void }
const Ctx = createContext<Run | null>(null), l = (s: S2) => L(...s).replace(/ –/g, '\u00a0–').replace(/мм-/g, 'мм\u2011').replace(/(\d) (?=[а-яәіңғүұқөһ%°]{1,4}([ .,!?/]|$))/gi, '$1\u00a0'), KEYS = 'ABC';

function Play({ api }: { api: unknown }) {
  const { M, i, onI, onExit } = useContext(Ctx)!, e = useEngine();
  const [ph, setPh] = useState<Phase>('ready'), [pick, setPick] = useState<number | null>(null), t0 = useRef(0), was = useRef(-1);
  useEffect(() => {
    const from = was.current; was.current = i; const cam = (k: 'ready' | 'stop' | 'done') => e.to(M.cams[k] ? k : 'ready');
    if (i === 0) { e.flow(1, true); M.set(api); setPick(null); setPh('ready'); if (from >= 0) cam('ready'); }
    else if (i === 1) { if (from !== 0) { M.set(api); setPick(null); } e.flow(M.rate?.[0] ?? 1, true); M.go(api); t0.current = e.wt; setPh('fly'); cam('stop'); }
    else { if (from < 1) { M.set(api); M.go(api); t0.current = e.wt; } e.flow(M.rate?.[1] ?? 1, true); M.more?.(api); setPh('go'); cam('done'); }
  }, [api, e, i, M]);
  useEffect(() => { M.on?.(api, ph, pick); }, [api, M, ph, pick]);
  useFrame(() => {
    if (ph !== 'ready') M.tick?.(api, e.wt - t0.current);
    if (ph === 'fly' && M.stop(api, e.wt - t0.current)) { e.flow(0, true); setPh('stop'); }
    else if (ph === 'go' && M.done(api, e.wt - t0.current)) setPh('done');
  });
  const early = ph === 'ready' || ph === 'fly';
  return <>
    {ph === 'stop' && <div className="tq-stop" aria-hidden><b>{L('Тоқта!', 'Стоп!')}</b></div>}
    <section className="sx-text tq-text" aria-live="polite" key={early ? 'ready' : ph}>
      {early && <>
        <h1>{l(M.title)}</h1><p>{l(M.text)}</p>
        <div className="sx-row"><button type="button" className="sx-btn tq-main" disabled={ph === 'fly'} onClick={() => onI(1)}>{ph === 'fly' ? L('Қараңдар…', 'Смотрите…') : l(M.act)}</button></div>
        {M.note && <p className="tq-hint">{l(M.note)}</p>}
      </>}
      {ph === 'stop' && <>
        <h1>{l(M.q)}</h1>
        <div className="tq-opts" role="group" aria-label={L('Сыныптың болжамы', 'Прогноз класса')}>
          {M.opts.map((o, k) => <button key={k} type="button" aria-pressed={pick === k} style={{ ['--c' as string]: COLOR[k] }} onClick={() => setPick(k)}><b>{KEYS[k]}</b><span>{l(o)}</span></button>)}
        </div>
        <p className="tq-hint">{pick !== null ? L('Сыныптың болжамы белгіленді.', 'Прогноз класса отмечен.') : L('Қол көтеріп дауыс беріңдер. Көпшіліктің жауабын басыңыз.', 'Голосуем поднятием рук. Нажмите ответ большинства.')}</p>
        <div className="sx-row"><button type="button" className="sx-btn tq-main" onClick={() => onI(2)}>{L('Жалғастыр', 'Продолжить')}</button></div>
      </>}
      {ph === 'go' && <h1>{L('Қараймыз…', 'Смотрим…')}</h1>}
      {ph === 'done' && <>
        <h1>{l(M.res)}</h1>
        {pick !== null && <p className="tq-res">{pick === M.right ? L('Болжамдарың дұрыс шықты.', 'Ваш прогноз верный.') : L(`Сендер ${KEYS[pick]} дедіңдер, ал дұрысы – ${KEYS[M.right]}.`, `Вы выбрали ${KEYS[pick]}, а верный ответ – ${KEYS[M.right]}.`)}</p>}
        <p>{l(M.why)}</p>
        <div className="sx-row tq-row">{onExit && <button type="button" className="sx-btn" onClick={onExit}>{L('Сабаққа өту', 'Перейти к уроку')}</button>}<button type="button" className="sx-btn tq-again" onClick={() => onI(0)}>{L('Қайта көрсету', 'Показать ещё раз')}</button></div>
      </>}
    </section>
    {(M.tags?.[ph] || []).map((x) => <Pin key={x.at} at={x.at} kind={x.kind}>{l(x.t)}</Pin>)}
    {ph === 'stop' && M.marks?.map((at, k) => <Pin key={at} at={at} kind="soft tq-pin"><b style={{ background: COLOR[k], opacity: pick !== null && pick !== k ? 0.4 : 1 }}>{KEYS[k]}</b></Pin>)}
  </>;
}
const STEPS: Step<unknown>[] = [{ cam: 'ready', View: Play }], NONE = () => {};
export default function Flow({ M, i, onI, onExit, embedded }: SceneProps & { M: Moment }) {
  const make = useCallback(() => ({ ...M.make(), shots: Object.fromEntries(Object.entries(M.cams).filter(([, v]) => v)) as Record<string, NonNullable<Moment['cams']['stop']>> }), [M]);
  return <div className="tq"><Ctx.Provider value={{ M, i, onI, onExit }}><Shell i={0} onI={NONE} make={make} steps={STEPS} names={[]} embedded={embedded} /></Ctx.Provider></div>;
}
