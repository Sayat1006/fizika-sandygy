import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildBike, buildGen, buildLab, buildLenz, buildWind } from './worlds';

/* 8-сынып, №51: Электромагниттік индукция, генераторлар. Мазмұны — materials/decks/8-51.json */
const SHOTS: Record<string, Shot> = {
  bike: { w: 'b', p: [0.4, 2.2, 13.5], at: [1.3, 2.2, 0], shift: 0.19 },
  dyn: { w: 'b', p: [1.4, 2.4, 6.4], at: [1.4, 1.9, 0], shift: 0.2 },
  lab: { w: 'l', p: [1.6, 4.4, 19.5], at: [2.3, 2.1, 0], shift: 0.2 },
  lenz: { w: 'z', p: [-0.4, 4.6, 17.5], at: [1.2, 2.3, 0.4], shift: 0.21 },
  gen: { w: 'g', p: [4.6, 5, 17], at: [2.5, 3, 0], shift: 0.19 },
  wind: { w: 'w', p: [2.4, 3.4, 19], at: [4.6, 5, -6], shift: 0.16 },
};
type Api = { b: ReturnType<typeof buildBike>; l: ReturnType<typeof buildLab>; z: ReturnType<typeof buildLenz>; g: ReturnType<typeof buildGen>; w: ReturnType<typeof buildWind> };
const make = (): Stage<Api> => { const b = buildBike(), l = buildLab(), z = buildLenz(), g = buildGen(), w = buildWind(); return { worlds: { b, l, z, g, w }, shots: SHOTS, api: { b, l, z, g, w } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const Q = () => L('Велосипед фарасы батареясыз қалай жанады?', 'Как фара велосипеда горит без батарейки?');

function Ask({ api, lesson }: P) { const [go, set] = useState(true); useEffect(() => { api.b.ride(true); return () => api.b.ride(true); }, [api]); return <Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /><Btn onClick={() => { set(!go); api.b.ride(!go); }}>{go ? L('Велосипедті тоқтату', 'Остановить велосипед') : L('Қайта жүру', 'Поехали')}</Btn></Say>; }
function Magnet({ api }: P) {
  const [k, set] = useState(0); useEffect(() => { api.l.put(0, true); }, [api]);
  return <><Say><h1>{L('Батарея жоқ, тек магнит пен шарғы', 'Батареи нет, только магнит и катушка')}</h1><p>{L('Магнитті шарғыға кіргізіп-шығарыңдар. Тілше қашан қозғалады? Магнит шарғының ішінде тыныш тұрса ше?', 'Вводите и выводите магнит. Когда движется стрелка? А если магнит неподвижен внутри катушки?')}</p><Slide label={L('Магнит', 'Магнит')} min={0} max={1} value={k} onChange={(x) => { set(x); api.l.put(x); }} /><p className="sx-res">{L('Ток магнит қозғалғанда ғана пайда болады.', 'Ток появляется, только когда магнит движется.')}</p></Say><Pin at="gal">{L('Гальванометр', 'Гальванометр')}</Pin></>;
}
function Speed({ api }: P) {
  const [v, set] = useState<'slow' | 'fast'>('slow'); useEffect(() => { api.l.put(0, true); api.l.auto(0.45); return () => api.l.put(0); }, [api]);
  return <><Say><h1>{L('Жылдам қозғалса ше?', 'А если двигать быстрее?')}</h1><p>{L('Шарғыдан өтетін магнит ағыны өзгергенде ток пайда болады. Ағын неғұрлым тез өзгерсе, ток соғұрлым үлкен.', 'Ток возникает, когда меняется магнитный поток через катушку. Чем быстрее меняется поток, тем больше ток.')}</p><Seg label={L('Қозғалыс', 'Движение')} items={[['slow', L('Баяу', 'Медленно')], ['fast', L('Жылдам', 'Быстро')]]} value={v} onPick={(x) => { set(x); api.l.auto(x === 'slow' ? 0.45 : 1.1); }} /><p className="sx-res">{L('Электромагниттік индукция. Майкл Фарадей, 1831 жыл', 'Электромагнитная индукция. Майкл Фарадей, 1831 год')}</p></Say><Pin at="coil" kind="soft">{L('Күш сызықтары шарғыны қиып өтеді', 'Линии поля проходят через катушку')}</Pin></>;
}
function Lenz({ api }: P) {
  const [c, setC] = useState<'full' | 'cut'>('full'), [k, set] = useState(0); useEffect(() => { api.z.setCut(false); api.z.put(0); }, [api]);
  return <><Say><h1>{L('Сақина магниттен неге қашады?', 'Почему кольцо убегает от магнита?')}</h1><p>{c === 'full' ? L('Тұтас сақинада индукциялық ток жүреді. Ол өзін тудырған өзгеріске кедергі жасайды: магнит жақындаса – тебіледі, алыстаса – соңынан ереді.', 'В сплошном кольце идёт индукционный ток. Он мешает изменению, которое его вызвало: магнит приближается — кольцо отталкивается, удаляется — тянется следом.') : L('Кесілген сақинада тізбек тұйық емес. Ток жүрмейді, сақина қозғалмайды.', 'Кольцо с разрезом — цепь не замкнута. Тока нет, кольцо неподвижно.')}</p><Seg label={L('Сақина', 'Кольцо')} items={[['full', L('Тұтас', 'Сплошное')], ['cut', L('Кесілген', 'С разрезом')]]} value={c} onPick={(x) => { setC(x); set(0); api.z.setCut(x === 'cut'); }} /><Slide label={L('Магнит', 'Магнит')} min={0} max={1} value={k} onChange={(x) => { set(x); api.z.put(x); }} /><p className="sx-res">{L('Ленц ережесі', 'Правило Ленца')}</p></Say><Pin at="ring">{L('Алюминий сақина', 'Алюминиевое кольцо')}</Pin></>;
}
function Gen({ api }: P) { useEffect(() => { api.g.speed(0.35); }, [api]); return <><Say><h1>{L('Генератор', 'Генератор')}</h1><p>{L('Магниттің орнына рамканы айналдырамыз. Рамкадан өтетін ағын үздіксіз өзгереді, сондықтан ток та үздіксіз пайда болады.', 'Вместо магнита вращаем рамку. Поток через неё непрерывно меняется, поэтому ток возникает непрерывно.')}</p><p className="sx-res">{L('Механикалық энергия → электр энергиясы', 'Механическая энергия → электрическая')}</p></Say><Pin at="rings" kind="wide">{L('Сақиналар мен щёткалар', 'Кольца и щётки')}</Pin></>; }
function Sine({ api }: P) {
  const [f, set] = useState(0.35); useEffect(() => { api.g.speed(0.35); return () => api.g.speed(0.35); }, [api]);
  return <Say><h1>{L('Тезірек айналдырайық', 'Закрутим быстрее')}</h1><p>{L('Рамка жарты айналым сайын екінші жағымен бұрылады, ток та бағытын өзгертеді. Бұл – айнымалы ток. Жылдам айналса, шам жарығырақ жанады.', 'Каждые пол-оборота рамка поворачивается другой стороной, и ток меняет направление. Это переменный ток. Чем быстрее вращение, тем ярче лампа.')}</p><Slide label={L('Айналу', 'Вращение')} min={0} max={1} step={0.05} value={f} onChange={(x) => { set(x); api.g.speed(x); }} />{f < 0.03 && <p className="sx-res">{L('Рамка тоқтаса, ток та жоғалады.', 'Рамка остановилась — тока нет.')}</p>}</Say>;
}
function Wind({ api }: P) {
  const [v, set] = useState(6); useEffect(() => { api.w.set(6); }, [api]);
  return <><Say><h1>{L('Ауылды жел жарықтандырады', 'Посёлок освещает ветер')}</h1><p>{L('Ерейментауда генераторды жел, Бұқтырма мен Шардарада су, Екібастұзда бу айналдырады. Принцип біреу.', 'В Ерейментау генератор вращает ветер, на Бухтарме и Шардаре — вода, в Экибастузе — пар. Принцип один.')}</p><Slide label={L('Жел', 'Ветер')} min={0} max={14} step={1} value={v} onChange={(x) => { set(x); api.w.set(x); }} out={`${v} ${L('м/с', 'м/с')}`} /><p className="sx-res">{L('Қуаты: ', 'Мощность: ')}<Num get={() => `${Math.round(api.w.p() * 100)}%`} /></p></Say><Pin at="tur" kind="wide">{L('Жел генераторы', 'Ветрогенератор')}</Pin></>;
}
function End({ api }: P) { useEffect(() => { api.b.ride(true); }, [api]); return <><Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Дөңгелек динамоның ішіндегі магнитті айналдырады. Шарғыдан өтетін магнит ағыны өзгеріп, индукциялық ток пайда болады. Велосипед тоқтаса, шам да сөнеді.', 'Колесо вращает магнит внутри динамо. Магнитный поток через катушку меняется, возникает индукционный ток. Велосипед остановился — фара погасла.')} /><Pin at="dyn">{L('Динамо', 'Динамо')}</Pin></>; }
const Hw = ({ lesson }: P) => <HomeOf of={lesson} />;
const STEPS: Step<Api>[] = [{ cam: 'bike', View: Ask }, { cam: 'lab', View: Magnet }, { cam: 'lab', View: Speed }, { cam: 'lenz', View: Lenz }, { cam: 'gen', View: Gen }, { cam: 'gen', View: Sine }, { cam: 'wind', View: Wind }, { cam: 'dyn', View: End }, { cam: 'bike', View: Hw }];
export default function Induction(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['8:51'].steps} />; }
