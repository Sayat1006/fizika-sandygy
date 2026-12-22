import { useEffect, useRef, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Stage, Shot, V3 } from '../engine';
import Shell, { Answer, Btn, Home, Pin, Say, Seg, Slide, useFrame, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { K, THERMOS, buildKitchen } from './kitchen';
import { buildSpace } from './space';
import { tipWord, type Grip } from './physics';

/* 8-сынып, №4: Жылуөткізгіштік, конвекция, сәуле шығару. Мазмұны — materials/decks/8-4.json */
const at = (dx: number, dy: number, dz = 0): V3 => [K.x + dx, K.y + dy, K.z + dz];
const SHOTS: Record<string, Shot> = {
  wide: { w: 'k', p: [0.4, 2.5, 14.6], at: [-0.1, 1.55, -1] },
  three: { w: 'k', p: [1.6, 2.7, 9.4], at: [2.3, 1.75, 0], shift: 0.2 },
  rod: { w: 'k', p: at(-0.5, 3.0, 2.7), at: at(-0.44, 2.72), shift: 0.19, fx: { micro: 1 } },
  water: { w: 'k', p: at(0, 1.2, 5.9), at: at(0, 0.95), shift: 0.16, fx: { flow: 1 } },
  sun: { w: 's', p: [0.2, 1.4, 17.5], at: [-2.1, 0.2, 0], down: 0.15, fx: { rays: 1 } },
  plates: { w: 's', p: [2.8, 1, 14], at: [1.6, 0.25, 3], shift: 0.17, fx: { plates: 1 } },
  room: { w: 'k', p: [-0.6, 1.4, 17.8], at: [-0.9, 1.0, -1], shift: 0.1, fx: { air: 1 } },
  thermos: { w: 'k', p: [THERMOS.x - 0.1, 2.3, 7.4], at: [THERMOS.x, 1.55, 0.5], shift: 0.2, fx: { part: 1 } },
  answer: { w: 'k', p: at(-0.5, 3.1, 6.6), at: at(0.1, 1.9), shift: 0.2 },
};
type Api = { k: ReturnType<typeof buildKitchen>; s: ReturnType<typeof buildSpace> };
const make = (): Stage<Api> => { const k = buildKitchen(), s = buildSpace(); return { worlds: { k, s }, shots: SHOTS, api: { k, s } }; };
type P = { api: Api };
const Q = () => L('Шәйнек қайнап тұр. Тұтқасы неге күйдірмейді?', 'Чайник кипит. Почему его ручка не обжигает?');

function Fire({ api }: P) { const [v, set] = useState(api.k.flame()); return <Slide label={L('От', 'Огонь')} min={0.1} max={1} value={v} onChange={(x) => { set(x); api.k.setFlame(x); }} />; }
const Ask = () => <Say><h1 className="sx-big">{Q()}</h1><p>{L('8-сынып · Жылуөткізгіштік, конвекция, сәуле шығару', '8 класс · Теплопроводность, конвекция, излучение')}</p></Say>;
function Three() {
  const [w, set] = useState<number[]>([]);
  const ways: [string, string, string][] = [['handle', L('Металл', 'Металл'), L('Жылуөткізгіштік', 'Теплопроводность')], ['waterTop', L('Су', 'Вода'), L('Конвекция', 'Конвекция')], ['flame', L('От жарығы', 'Свет огня'), L('Сәуле шығару', 'Излучение')]];
  return <><Say><h1>{L('Жылу үш жолмен беріледі', 'Тепло передаётся тремя способами')}</h1><p>{L('Әр белгіні басып, қай жерде қандай жолмен берілетінін табыңдар.', 'Определите, где какой способ, и проверьте, нажав на метку.')}</p>{w.length === 3 && <p className="sx-res">{L('Бүгін үшеуінің де ішіне кіреміз.', 'Сегодня заглянем внутрь каждого.')}</p>}</Say>
    {ways.map(([a, n, r], k) => <Pin key={a} at={a} kind="btn"><button type="button" className={w.includes(k) ? 'on' : ''} onClick={() => set((x) => (x.includes(k) ? x : [...x, k]))}>{w.includes(k) ? <b>{r}</b> : n}</button></Pin>)}</>;
}
function Rod({ api }: P) {
  const [g, set] = useState<Grip>(api.k.grip()), tip = useRef<HTMLElement>(null);
  useEffect(() => { api.k.resetRod(); }, [api]);
  const T = { cold: L('Салқын, ұстауға болады', 'Холодная, можно держать'), warm: L('Жылып келеді', 'Нагревается'), hot: L('Ыстық, қолды күйдіреді', 'Горячая, обжигает') };
  useFrame(() => { const w = tipWord(api.k.tip()), el = tip.current; if (el && el.dataset.w !== w) { el.dataset.w = w; el.textContent = T[w]; } });
  return <><Say><h1>{L('Жылуөткізгіштік', 'Теплопроводность')}</h1><p>{L('Бөлшектер орнынан кетпейді. Ыстық бөлшек көбірек тербеліп, көршісін түрткілейді: жылу осылай беріледі.', 'Частицы остаются на местах. Горячая частица колеблется сильнее и толкает соседнюю: так передаётся тепло.')}</p>
    <Seg label={L('Тұтқаның материалы', 'Материал ручки')} items={[['wood', L('Ағаш', 'Дерево')], ['steel', L('Болат', 'Сталь')], ['copper', L('Мыс', 'Медь')]]} value={g} onPick={(v) => { set(v); api.k.setGrip(v); }} /><Fire api={api} /></Say>
    <Pin at="metal" kind="wide">{L('Болат: шәйнектен келеді', 'Сталь: идёт от чайника')}</Pin><Pin at="palm" kind="tip">{L('Қол ұстайтын жер', 'Здесь держит рука')}<b ref={tip} /></Pin></>;
}
function Water({ api }: P) {
  const [d, set] = useState(false); useEffect(() => () => api.k.clearDye(), [api]);
  return <><Say><h1>{L('Конвекция', 'Конвекция')}</h1><p>{L('Ыстық су ұлғайып, жеңілдейді де жоғары көтеріледі. Орнына салқын су түседі. Жылуды заттың өзі тасиды.', 'Горячая вода расширяется, становится легче и поднимается. На её место опускается холодная. Тепло переносит само вещество.')}</p>
    <Btn onClick={() => { set(true); api.k.dropDye(); }}>{d ? L('Бояуды қайта тамызу', 'Капнуть краску ещё раз') : L('Түбіне бояу тамызу', 'Капнуть краску на дно')}</Btn><Fire api={api} /></Say>
    <Pin at="up" kind="soft">{L('Ыстық су көтеріледі', 'Горячая вода поднимается')}</Pin><Pin at="down" kind="side">{L('Салқын су түседі', 'Холодная опускается')}</Pin></>;
}
const Sun = () => <><Say><h1>{L('Сәуле шығару', 'Излучение')}</h1><p>{L('Күн мен Жердің арасы бос. Түрткілейтін бөлшек те, ағатын зат та жоқ. Жылу электромагниттік толқынмен жетеді.', 'Между Солнцем и Землёй пустота. Нет ни частиц, которые толкаются, ни вещества, которое течёт. Тепло приносят электромагнитные волны.')}</p></Say>
  <Pin at="sun" kind="soft">{L('Күн', 'Солнце')}</Pin><Pin at="vacuum">{L('Вакуум', 'Вакуум')}<small>{L('150 млн км, жарық шамамен 8 минутта жетеді', '150 млн км, свет идёт около 8 минут')}</small></Pin><Pin at="earth">{L('Жер', 'Земля')}</Pin></>;
function Plates({ api }: P) {
  const [g, set] = useState<'b' | 'w' | null>(null), bars = useRef<(HTMLElement | null)[]>([]); useEffect(() => () => api.s.heatPlates(false), [api]);
  useFrame(() => api.s.temps().forEach((t, k) => { const b = bars.current[k]; if (b) b.style.transform = `scaleY(${Math.max(0.03, t)})`; }));
  return <><Say><h1>{L('Қайсысы тез қызады?', 'Что нагреется быстрее?')}</h1><p>{g ? L('Қара бет сәуленің көбін жұтады, ақ бет көбін шағылдырады.', 'Чёрная поверхность поглощает большую часть излучения, белая — отражает.') : L('Екі бірдей тақтайша, екі бірдей жарық. Алдымен болжаңдар.', 'Две одинаковые пластины, одинаковый свет. Сначала сделайте предположение.')}</p>
    {!g ? <Seg label={L('Болжам', 'Предположение')} items={[['b', L('Қара', 'Чёрная')], ['w', L('Ақ', 'Белая')]]} value={g} onPick={(v) => { set(v); api.s.heatPlates(true); }} /> : <p className="sx-res">{g === 'b' ? L('Болжам дұрыс: қара бет тезірек қызды.', 'Верно: чёрная нагрелась быстрее.') : L('Болжам расталмады: қара бет тезірек қызды.', 'Не подтвердилось: быстрее нагрелась чёрная.')}</p>}</Say>
    {['black', 'white'].map((n, k) => <Pin key={n} at={n} kind="side"><span className="sx-bar"><i><em ref={(el) => { bars.current[k] = el; }} /></i>{k ? L('Ақ', 'Белая') : L('Қара', 'Чёрная')}</span></Pin>)}</>;
}
function Room({ api }: P) {
  const [u, set] = useState<'lo' | 'hi'>('lo'); useEffect(() => () => api.k.setRadiator(false), [api]);
  return <Say><h1>{L('Радиатор неге терезенің астында?', 'Почему радиатор стоит под окном?')}</h1><p>{u === 'hi' ? L('Жылы ауа төбеде қалып қойды. Еденде суық, айналым жоқ.', 'Тёплый воздух остался у потолка. На полу холодно, движения нет.') : L('Жылы ауа көтеріледі, салқыны еденмен радиаторға қайтады. Бүкіл бөлме жылиды.', 'Тёплый воздух поднимается, холодный по полу возвращается к радиатору. Прогревается вся комната.')}</p>
    <Seg label={L('Радиатордың орны', 'Место радиатора')} items={[['lo', L('Төменде', 'Внизу')], ['hi', L('Төбеде', 'Под потолком')]]} value={u} onPick={(v) => { set(v); api.k.setRadiator(v === 'hi'); }} /></Say>;
}
type Part = 'vac' | 'silver' | 'cork';
function Flask({ api }: P) {
  const [ps, set] = useState<Part[]>([]), last = ps[ps.length - 1] || null; useEffect(() => () => api.k.setPart(''), [api]);
  const A: [Part, string, string][] = [
    ['vac', L('Вакуум', 'Вакуум'), L('Екі қабырғаның арасында зат жоқ. Сондықтан жылуөткізгіштік те, конвекция да жүрмейді.', 'Между стенками нет вещества. Поэтому нет ни теплопроводности, ни конвекции.')],
    ['silver', L('Күміс қабат', 'Серебристый слой'), L('Жылтыр бет жылу сәулесін ішке қайта шағылдырады.', 'Блестящая поверхность отражает тепловое излучение обратно внутрь.')],
    ['cork', L('Тығын', 'Пробка'), L('Жылы ауа жоғары шығып кетпейді: конвекция тоқтайды. Тығынның өзі жылуды нашар өткізеді.', 'Тёплый воздух не уходит вверх: конвекции нет. Сама пробка плохо проводит тепло.')],
  ];
  return <><Say><h1>{L('Термос үш жолды да жабады', 'Термос перекрывает все три пути')}</h1><p>{last ? A.find((x) => x[0] === last)![2] : L('Әр бөлігі не істейді? Алдымен өздерің түсіндіріп көріңдер.', 'Что делает каждая часть? Сначала объясните сами.')}</p>
    <Seg label={L('Термостың бөліктері', 'Части термоса')} items={A.map(([p, n]) => [p, n])} value={last} onPick={(p) => { set((x) => [...x.filter((y) => y !== p), p]); api.k.setPart(p); }} /></Say>
    {A.filter(([p]) => ps.includes(p)).map(([p, n]) => <Pin key={p} at={p} kind="side">{n}</Pin>)}</>;
}
const End = () => <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Тұтқа ағаштан жасалған. Ағаш жылуды нашар өткізеді, сондықтан ыстық металдың жылуы қолға жетпейді.', 'Ручка деревянная. Дерево плохо проводит тепло, поэтому тепло горячего металла не доходит до руки.')} />;
const Hw = () => <Home items={[L('§4. Т-кестені аяқтау.', '§4. Закончить Т-таблицу.'), L('Үйдегі 3 жылу берілу мысалын суретпен түсіндіру.', 'Объяснить с рисунком 3 примера теплопередачи дома.'), L('Термос моделін жасап, тиімділігін тексеру.', 'Сделать модель термоса и проверить её эффективность.')]} />;

const STEPS: Step<Api>[] = [{ cam: 'wide', View: Ask }, { cam: 'three', View: Three }, { cam: 'rod', View: Rod }, { cam: 'water', View: Water }, { cam: 'sun', View: Sun }, { cam: 'plates', View: Plates }, { cam: 'room', View: Room }, { cam: 'thermos', View: Flask }, { cam: 'answer', View: End }, { cam: 'wide', View: Hw }];
export default function Heat(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['8:4'].steps} />; }
