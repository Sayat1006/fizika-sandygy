import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import * as THREE from 'three';
import { L } from '../lib/i18n';
import type { Shot, Stage } from '../sahna/engine';
import Shell, { Pin, useEngine, useFrame, type Step } from '../sahna/Shell';
import { buildCannon, trail } from '../sahna/sat/worlds';
import { RE, shoot } from '../sahna/sat/physics';
import { hasWebgl } from '../sahna/scenes';
import { STOP, route, type Key } from './routes';
import './toqta.css';

/* «Тоқта! Не болады?» — сабақ басындағы екі минут: оқиға ең қызық сәтте тоқтайды, сынып болжайды, сосын жауабын көреді.
   Үлгі: 9-сынып, №29, Ньютон зеңбірегі. Тірі сайтта әзірге ашылмайды. */
const K = 2.4 / RE, KEYS: Key[] = ['A', 'B', 'C'], COLOR: Record<Key, string> = { A: '#ff9d8a', B: '#8fd0ff', C: '#d9b0ff' }, RIGHT: Key = 'B';
const SHOTS: Record<string, Shot> = { cannon: { w: 'n', p: [0.4, 0.9, 16.5], at: [0, 0, 0], shift: 0.19 }, stop: { w: 'n', p: [1.4, 0.9, 10.4], at: [0.9, 0, 0], shift: 0.2 }, gun: { w: 'n', p: [0.9, 3.1, 6.2], at: [0.45, 2.05, 0], shift: 0.2 } };
function build() {
  const n = buildCannon(), N = 150, want: Record<Key, number> = { A: 0, B: 0, C: 0 }, now = { ...want };
  const ways = KEYS.map((k) => {
    const P = route(k), t = trail(N, COLOR[k], 0.1, true);
    for (let i = 0; i < N; i++) { const p = P[Math.round((i / (N - 1)) * (P.length - 1))]; t.d.pos.set([p[0] * K, p[1] * K, 0], i * 3); }
    n.group.add(t.d.obj); n.dots.push(t.d); const e = P.at(-1)!; n.anchors[k] = new THREE.Vector3(e[0] * K, e[1] * K, 0);
    return { k, t };
  });
  for (const v of [3, 6]) { const e = shoot(v).path.at(-1)!; n.anchors['v' + v] = new THREE.Vector3(e[0] * K, e[1] * K + 0.03, 0); }
  const tick = n.update.bind(n);
  n.update = (t: number, dt: number) => { tick(t, dt); for (const w of ways) { now[w.k] += (want[w.k] - now[w.k]) * Math.min(1, dt * 4); w.t.show(1, now[w.k]); } };
  return { n, ways(on: Partial<Record<Key, number>>) { for (const k of KEYS) want[k] = on[k] || 0; } };
}
type Api = ReturnType<typeof build>;
const make = (): Stage<Api> => { const a = build(); return { worlds: { n: a.n }, shots: SHOTS, api: a }; };

type Phase = 'ready' | 'fly' | 'stop' | 'go' | 'done';
const SAY: Record<Key, () => string> = {
  A: () => L('Жерге құлайды', 'Упадёт на Землю'),
  B: () => L('Жерді айналып келеді', 'Облетит Землю'),
  C: () => L('Ғарышқа ұшып кетеді', 'Улетит в космос'),
};
function Play({ api }: { api: Api }) {
  const cam = useEngine();
  const [ph, setPh] = useState<Phase>('ready'), [pick, setPick] = useState<Key | null>(null), stopAt = useRef(0);
  const reset = useCallback(() => { api.n.clear(); api.ways({}); api.n.fire(3); api.n.fire(6); api.n.fire(7.9); api.n.pace(0); setPick(null); setPh('ready'); }, [api]);
  useEffect(() => { reset(); return () => api.n.clear(); }, [api, reset]);
  const next = useCallback(() => {
    if (ph === 'ready') { api.n.pace(0.42); cam.to('stop'); stopAt.current = STOP / (2 * Math.PI); setPh('fly'); }
    else if (ph === 'stop') { api.ways(pick && pick !== RIGHT ? { [pick]: 0.5 } : {}); api.n.pace(0.62); cam.to('cannon'); setPh('go'); }
    else if (ph === 'done') { reset(); cam.to('gun'); }
  }, [api, cam, ph, pick, reset]);
  useFrame(() => {
    if (ph === 'fly') {
      const left = stopAt.current - api.n.prog();
      if (left <= 0) { api.n.pace(0); api.ways({ A: 1, B: 1, C: 1 }); setPh('stop'); }
    } else if (ph === 'go' && api.n.prog() >= 1) setPh('done');
  });
  const choose = useCallback((k: Key) => { if (ph !== 'stop') return; setPick(k); api.ways({ A: 0.25, B: 0.25, C: 0.25, [k]: 1 }); }, [api, ph]);
  useEffect(() => {
    // презентация пульті де жүргізе алады: алға — келесі сәт
    const f = (e: KeyboardEvent) => {
      const k = KEYS['123'.indexOf(e.key)]; if (e.key.length === 1 && k) return choose(k);
      const onBtn = (e.target as HTMLElement).tagName === 'BUTTON';
      if (['ArrowRight', 'PageDown'].includes(e.key) || ([' ', 'Enter'].includes(e.key) && !onBtn)) { e.preventDefault(); if (ph !== 'done') next(); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [choose, next, ph]);

  return <>
    {ph === 'stop' && <div className="tq-stop" aria-hidden><b>{L('Тоқта!', 'Стоп!')}</b></div>}
    <section className="sx-text tq-text" aria-live="polite" key={ph === 'fly' ? 'ready' : ph}>
      {(ph === 'ready' || ph === 'fly') && <>
        <h1>{L('Таудан зеңбірек аттық', 'Стреляем из пушки с горы')}</h1>
        <p>{L('Секундына 3 км жылдамдықпен атқанда оқ жақын түсті. 6 км болғанда алысырақ түсті. Енді секундына 7,9 км жылдамдықпен атамыз.', 'При скорости 3 км в секунду ядро упало близко. При 6 км – подальше. Теперь выстрелим со скоростью 7,9 км в секунду.')}</p>
        <div className="sx-row"><button type="button" className="sx-btn tq-main" disabled={ph === 'fly'} onClick={next}>{ph === 'fly' ? L('Ұшып барады…', 'Летит…') : L('Ату', 'Выстрелить')}</button></div>
      </>}
      {ph === 'stop' && <>
        <h1>{L('Оқ енді қайда барады?', 'Куда теперь полетит ядро?')}</h1>
        <div className="tq-opts" role="group" aria-label={L('Сыныптың болжамы', 'Прогноз класса')}>
          {KEYS.map((k) => <button key={k} type="button" aria-pressed={pick === k} style={{ ['--c' as string]: COLOR[k] }} onClick={() => choose(k)}><b>{k}</b><span>{SAY[k]()}</span></button>)}
        </div>
        <p className="tq-hint">{pick ? L('Сыныптың болжамы белгіленді.', 'Прогноз класса отмечен.') : L('Қол көтеріп дауыс беріңдер. Көпшіліктің жауабын басыңыз.', 'Голосуем поднятием рук. Нажмите ответ большинства.')}</p>
        <div className="sx-row"><button type="button" className="sx-btn tq-main" onClick={next}>{L('Жалғастыр', 'Продолжить')}</button></div>
      </>}
      {ph === 'go' && <h1>{L('Қараймыз…', 'Смотрим…')}</h1>}
      {ph === 'done' && <>
        <h1>{L('Оқ Жерді айналып келді!', 'Ядро облетело Землю!')}</h1>
        {pick && <p className="tq-res">{pick === RIGHT ? L('Болжамдарың дұрыс шықты.', 'Ваш прогноз верный.') : L(`Сендер ${pick} дедіңдер, ал дұрысы – ${RIGHT}.`, `Вы выбрали ${pick}, а верный ответ – ${RIGHT}.`)}</p>}
        <p>{L('Оқ үнемі құлап келе жатыр. Бірақ Жер дөңгелек, оның беті де оқпен бірге төмендей береді. Сондықтан оқ Жерге жете алмайды. Серіктер де осылай ұшады.', 'Ядро всё время падает. Но Земля круглая, и её поверхность тоже уходит вниз. Поэтому ядро никак не может до неё долететь. Так же летают и спутники.')}</p>
        <div className="sx-row"><button type="button" className="sx-btn tq-again" onClick={next}>{L('Қайта көрсету', 'Показать ещё раз')}</button></div>
      </>}
    </section>
    {ph === 'ready' && <><Pin at="can">{L('Зеңбірек', 'Пушка')}</Pin><Pin at="v3" kind="tq-v">3 км/с</Pin><Pin at="v6" kind="tq-v6">6 км/с</Pin></>}
    {ph === 'stop' && KEYS.map((k) => <Pin key={k} at={k} kind="soft tq-pin"><b style={{ background: COLOR[k], opacity: pick && pick !== k ? 0.4 : 1 }}>{k}</b></Pin>)}
  </>;
}
const STEPS: Step<Api>[] = [{ cam: 'gun', View: Play }], NONE = () => {};
export default function Toqta() {
  if (location.hostname === 'sabaqtas-kz.vercel.app') return <Navigate to="/" replace />;
  return <main className={`tq${hasWebgl() ? '' : ' tq--no'}`}><Shell i={0} onI={NONE} make={make} steps={STEPS} names={[]} /></main>;
}
