import * as THREE from 'three';
import { buildCannon, trail } from '../sahna/sat/worlds';
import { RE, shoot } from '../sahna/sat/physics';
import { STOP, route, type Key } from './routes';
import { COLOR, type Moment } from './types';

/* 9-сынып, №29: Ньютон зеңбірегі. Тоқтаған оқтан үш жол тарайды */
const K = 2.4 / RE, KEYS: Key[] = ['A', 'B', 'C'];
function build() {
  const n = buildCannon(), N = 150, want = [0, 0, 0], now = [0, 0, 0];
  const ways = KEYS.map((k, j) => {
    const P = route(k), t = trail(N, COLOR[j], 0.1, true);
    for (let i = 0; i < N; i++) { const p = P[Math.round((i / (N - 1)) * (P.length - 1))]; t.d.pos.set([p[0] * K, p[1] * K, 0], i * 3); }
    n.group.add(t.d.obj); n.dots.push(t.d); const e = P.at(-1)!; n.anchors[k] = new THREE.Vector3(e[0] * K, e[1] * K, 0); return t;
  });
  for (const v of [3, 6]) { const e = shoot(v).path.at(-1)!; n.anchors['v' + v] = new THREE.Vector3(e[0] * K, e[1] * K + 0.03, 0); }
  const tick = n.update.bind(n);
  n.update = (t: number, dt: number) => { tick(t, dt); ways.forEach((w, j) => { now[j] = want[j]; w.show(1, now[j]); }); };
  return { n, ways(a: number[]) { a.forEach((x, j) => { want[j] = x; }); } };
}
const M: Moment<ReturnType<typeof build>> = {
  make: () => { const a = build(); return { worlds: { n: a.n }, api: a }; },
  cams: { ready: { w: 'n', p: [0.9, 3.1, 6.2], at: [0.45, 2.05, 0], shift: 0.2 }, stop: { w: 'n', p: [1.4, 0.9, 10.4], at: [0.9, 0, 0], shift: 0.2 }, done: { w: 'n', p: [0.4, 0.9, 16.5], at: [0, 0, 0], shift: 0.19 } },
  title: ['Таудан зеңбірек аттық', 'Стреляем из пушки с горы'], act: ['Ату', 'Выстрелить'],
  text: ['Секундына 3 км жылдамдықпен атқанда оқ жақын түсті. 6 км болғанда алысырақ түсті. Енді секундына 7,9 км жылдамдықпен атамыз.', 'При скорости 3 км в секунду ядро упало близко. При 6 км – подальше. Теперь выстрелим со скоростью 7,9 км в секунду.'],
  set: (a) => { a.n.clear(); a.n.fire(3); a.n.fire(6); }, go: (a) => a.n.fire(7.9), rate: [0.42, 0.62],
  stop: (a) => a.n.prog() >= STOP / (2 * Math.PI), done: (a) => a.n.prog() >= 1,
  q: ['Оқ енді қайда барады?', 'Куда теперь полетит ядро?'], opts: [['Жерге құлайды', 'Упадёт на Землю'], ['Жерді айналып келеді', 'Облетит Землю'], ['Ғарышқа ұшып кетеді', 'Улетит в космос']], right: 1,
  res: ['Оқ Жерді айналып келді!', 'Ядро облетело Землю!'],
  why: ['Оқ үнемі құлап келе жатыр. Бірақ Жер дөңгелек, оның беті де оқпен бірге төмендей береді. Сондықтан оқ Жерге жете алмайды. Серіктер де осылай ұшады.', 'Ядро всё время падает. Но Земля круглая, и её поверхность тоже уходит вниз. Поэтому ядро никак не может до неё долететь. Так же летают и спутники.'],
  tags: { ready: [{ at: 'can', t: ['Зеңбірек', 'Пушка'] }, { at: 'v3', t: ['3 км/с', '3 км/с'], kind: 'tq-v' }, { at: 'v6', t: ['6 км/с', '6 км/с'], kind: 'tq-v6' }] }, marks: ['A', 'B', 'C'],
  on: (a, ph, pick) => a.ways([0, 1, 2].map((k) => (ph === 'stop' ? (pick === null || pick === k ? 1 : 0.25) : ph === 'go' && pick === k && k !== 1 ? 0.5 : 0))),
};
export default M;
