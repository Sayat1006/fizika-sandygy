import { useEffect, useRef, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, Home, Pin, Say, Seg, Slide, useFrame, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { LX, buildBench, buildWire } from './bench';
import type { Res } from './physics';

/* 8-сынып, №37: Тізбек бөлігі үшін Ом заңы. Мазмұны — materials/decks/8-37.json */
const SHOTS: Record<string, Shot> = {
  lamp: { w: 'd', p: [LX - 0.4, 3.6, 13.5], at: [LX + 1.7, 2.6, -1], shift: 0.2 },
  wire: { w: 'w', p: [0.6, 0.5, 8.6], at: [0, 0, 0], shift: 0.14 },
  desk: { w: 'd', p: [2.8, 7.4, 14.2], at: [3.8, 1.3, 0], shift: 0.2, fx: { el: 1 } },
  coil: { w: 'd', p: [3.4, 7.6, 11.8], at: [4.1, 1, 0.5], shift: 0.22, fx: { el: 1 } },
  graph: { w: 'd', p: [3, 4.6, 16.5], at: [4, 3, 0], shift: 0.2, fx: { el: 1, graph: 1 } },
  bang: { w: 'd', p: [LX - 0.2, 3.4, 12], at: [LX + 1.5, 2.4, -1], shift: 0.2 },
  socket: { w: 'd', p: [LX + 4.6, 3.6, 7.5], at: [LX + 3.3, 3.1, -4], shift: 0.2 },
};
type Api = { d: ReturnType<typeof buildBench>; w: ReturnType<typeof buildWire> };
const make = (): Stage<Api> => { const d = buildBench(), w = buildWire(); return { worlds: { d, w }, shots: SHOTS, api: { d, w } }; };
type P = { api: Api };
const f1 = (x: number, n = 1) => x.toFixed(n).replace('.', ',');
function Num({ get }: { get: () => string }) { const r = useRef<HTMLElement>(null); useFrame(() => { const s = get(); if (r.current && r.current.textContent !== s) r.current.textContent = s; }); return <b className="sx-num" ref={r}>{get()}</b>; }
const useSet = (api: Api, U: number, R: Res) => useEffect(() => { api.d.setU(U); api.d.setR(R); api.d.reset(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
const Amps = ({ api }: P) => <Pin at="am">{L('Амперметр', 'Амперметр')}<Num get={() => `${f1(api.d.i(), 2)} А`} /></Pin>;
function Volt({ api, from }: P & { from: number }) { const [u, set] = useState(from); return <Slide label={L('Кернеу', 'Напряжение')} min={0} max={12} step={0.5} value={u} onChange={(x) => { set(x); api.d.setU(x); }} out={`${f1(u)} В`} />; }
const Q = () => L('12 вольттық шамды 220 вольтқа неге қосуға болмайды?', 'Почему лампу на 12 вольт нельзя включать в 220 вольт?');
const pins = () => <><Pin at="lamp" kind="big">12 В</Pin><Pin at="socket" kind="big">220 В</Pin></>;

const Ask = ({ api }: P) => { useSet(api, 8, '8'); return <><Say><h1 className="sx-big">{Q()}</h1><p>{L('8-сынып · Тізбек бөлігі үшін Ом заңы', '8 класс · Закон Ома для участка цепи')}</p></Say>{pins()}</>; };
function Wire({ api }: P) {
  const [on, set] = useState(false); useEffect(() => () => api.w.flow(false), [api]);
  return <><Say><h1>{L('Сымның ішіне кірдік', 'Мы внутри провода')}</h1><p>{on ? L('Ток – зарядталған бөлшектердің бағытталған қозғалысы. Металда электрондар «+» полюске қарай ығысады.', 'Ток — направленное движение заряженных частиц. В металле электроны смещаются к полюсу «+».') : L('Кернеу жоқ. Электрондар жан-жаққа ретсіз қозғалады, ток жоқ.', 'Напряжения нет. Электроны движутся беспорядочно, тока нет.')}</p><Btn onClick={() => { set(!on); api.w.flow(!on); }}>{on ? L('Тізбекті ажырату', 'Разомкнуть цепь') : L('Тізбекті қосу', 'Замкнуть цепь')}</Btn></Say>
    <Pin at="ion">{L('Мыс ионы', 'Ион меди')}</Pin>{on && <Pin at="drift">{L('Электрондар', 'Электроны')}</Pin>}</>;
}
const Voltage = ({ api }: P) => { useSet(api, 2, '8'); return <><Say><h1>{L('Кернеуді арттырайық', 'Увеличим напряжение')}</h1><p>{L('Кернеу екі есе артса, ток та екі есе артады. Электрондардың қозғалысына қараңдар.', 'Напряжение выросло вдвое — и ток вырос вдвое. Посмотрите на движение электронов.')}</p><p className="sx-res">R = 8 Ом</p><Volt api={api} from={2} /></Say><Amps api={api} /></>; };
function Resist({ api }: P) {
  useSet(api, 8, '8'); const [r, set] = useState<Res>('8');
  return <><Say><h1>{L('Енді кедергіні өзгертейік', 'Теперь изменим сопротивление')}</h1><p>{L('Кернеу сол қалпында. Сым ұзарса, кедергі артып, ток азаяды.', 'Напряжение то же. Провод длиннее — сопротивление больше, ток меньше.')}</p><p className="sx-res">U = 8 В</p>
    <Seg label={L('Кедергі', 'Сопротивление')} items={[['4', '4 Ом'], ['8', '8 Ом'], ['16', '16 Ом']]} value={r} onPick={(x) => { set(x); api.d.setR(x); }} /></Say><Amps api={api} /><Pin at="coil">{r} Ом</Pin></>;
}
function Law({ api }: P) {
  useSet(api, 8, '4'); const [r, set] = useState<Res>('4');
  return <Say><h1>{L('Ом заңы', 'Закон Ома')}</h1><p className="sx-f">I = U / R</p><p>{L('Ток күші кернеуге тура, кедергіге кері пропорционал.', 'Сила тока прямо пропорциональна напряжению и обратно пропорциональна сопротивлению.')}</p>
    <Seg label={L('Кедергі', 'Сопротивление')} items={[['4', '4 Ом'], ['8', '8 Ом'], ['16', '16 Ом']]} value={r} onPick={(x) => { set(x); api.d.setR(x); }} /><Volt api={api} from={8} /><p className="sx-res">I = <Num get={() => `${f1(api.d.i(), 2)} А`} /></p></Say>;
}
function Mains({ api }: P) {
  useSet(api, 8, '8'); const [g, set] = useState<'more' | 'burn' | null>(null), [done, setDone] = useState(false); useFrame(() => { if (!done && api.d.blown()) setDone(true); });
  return <><Say><h1>{L('Қосып көрсек ше?', 'А если включить?')}</h1><p>{done ? L('Қызған қылдың кедергісі шамамен 6 Ом. Кернеу 18 есе артты, ток та 18 еседей артты. Қыл балқып, үзілді.', 'Сопротивление горячей нити около 6 Ом. Напряжение выросло в 18 раз, ток — тоже. Нить расплавилась и оборвалась.') : L('Бұл – виртуал тәжірибе, шын өмірде қайталамаңдар. Шамға не болады?', 'Это виртуальный опыт, не повторяйте его в жизни. Что случится с лампой?')}</p>
    {!g ? <Seg label={L('Болжам', 'Предположение')} items={[['more', L('Жарығырақ жанады', 'Будет гореть ярче')], ['burn', L('Бірден күйеді', 'Сразу сгорит')]]} value={g} onPick={(x) => { set(x); api.d.plugIn(); }} /> : done && <p className="sx-res">12 В: I = 12 / 6 = 2 А<br />220 В: I = 220 / 6 ≈ 37 А</p>}</Say>{!g && pins()}</>;
}
function Task({ api }: P) {
  useSet(api, 0, '20'); const [o, set] = useState(false);
  return <><Say><h1>{L('Есепті тәжірибемен тексерейік', 'Проверим задачу опытом')}</h1><p>{L('Кедергісі 20 Ом шиыршыққа 4 В кернеу береміз. Амперметр нені көрсетеді?', 'На спираль сопротивлением 20 Ом подаём 4 В. Что покажет амперметр?')}</p>{o ? <p className="sx-res">I = U / R = 4 / 20 = 0,2 А</p> : <Btn onClick={() => { set(true); api.d.setU(4); }}>{L('4 В беріп тексеру', 'Подать 4 В и проверить')}</Btn>}</Say><Amps api={api} /><Pin at="coil">20 Ом</Pin></>;
}
const Safety = ({ api }: P) => { useSet(api, 8, '8'); return <><Answer title={L('Адамға қандай кернеу қауіпті?', 'Какое напряжение опасно для человека?')} q={L('Адам денесінің кедергісі шамамен 1000 Ом. 0,05 А ток өмірге қауіпті. Кернеуді табыңдар.', 'Сопротивление тела человека около 1000 Ом. Ток 0,05 А опасен для жизни. Найдите напряжение.')} a={<>U = I · R = 0,05 · 1000 = 50 В<br />{L('Ылғал теріде кедергі күрт азаяды, ток артады. Розеткаға ылғал қолмен тиюге болмайды.', 'У влажной кожи сопротивление резко падает, ток растёт. Мокрыми руками к розетке прикасаться нельзя.')}</>} /><Pin at="socket" kind="big">220 В</Pin></>; };
const End = ({ api }: P) => { useSet(api, 8, '8'); return <><Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Шамның кедергісі өзгермейді деп алсақ, кернеу неше есе артса, ток та сонша есе артады. Қыл мұндай токқа шыдамай, күйіп кетеді.', 'Если считать сопротивление лампы постоянным, ток растёт во столько же раз, во сколько напряжение. Нить такого тока не выдержит и сгорит.')} />{pins()}</>; };
const Hw = ({ api }: P) => { useSet(api, 8, '4'); return <Home items={[L('§24; 4 есеп.', '§24; 4 задачи.'), L('Үйдегі 3 құрылғының кедергісін паспорт деректері бойынша есептеу.', 'Рассчитать сопротивление 3 домашних приборов по паспортным данным.'), L('Электр қауіпсіздігі жадынамасын жасау.', 'Составить памятку по электробезопасности.')]} />; };

const STEPS: Step<Api>[] = [{ cam: 'lamp', View: Ask }, { cam: 'wire', View: Wire }, { cam: 'desk', View: Voltage }, { cam: 'coil', View: Resist }, { cam: 'graph', View: Law }, { cam: 'bang', View: Mains }, { cam: 'desk', View: Task }, { cam: 'socket', View: Safety }, { cam: 'lamp', View: End }, { cam: 'desk', View: Hw }];
export default function Ohm(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['8:37'].steps} />; }
