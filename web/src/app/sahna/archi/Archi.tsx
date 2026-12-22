import { useEffect, useRef, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, Home, Pin, Say, Seg, Slide, useFrame, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { BX, buildLake } from './lake';
import type { Liquid, Solid } from './physics';

/* 7-сынып, №44: Архимед күші. Мазмұны — materials/decks/7-44.json (g = 10 м/с²) */
const SHOTS: Record<string, Shot> = {
  wide: { w: 'l', p: [-1.6, 2.4, 25], at: [-2.2, 1.6, 0] },
  low: { w: 'l', p: [BX - 1, 0.8, 18.5], at: [BX, 0.7, 0], shift: 0.2, fx: { forces: 0 } },
  forces: { w: 'l', p: [BX - 1, -0.6, 17.5], at: [BX, -0.2, 0], shift: 0.2, fx: { forces: 1 } },
  press: { w: 'l', p: [BX - 1.4, -3, 14], at: [BX, -3.4, 0], shift: 0.2, fx: { press: 1 } },
  sky: { w: 'l', p: [-6, 9, 22], at: [-3, 28, -26], shift: 0.2 },
  liquid: { w: 'l', p: [BX - 1.6, -0.6, 18.5], at: [BX, -0.7, 0], shift: 0.2, fx: { forces: 1 } },
  iron: { w: 'l', p: [BX - 1, -1.6, 21], at: [BX, -1.4, 0], shift: 0.2, fx: { forces: 1 } },
  answer: { w: 'l', p: [BX - 1.6, 0.4, 16], at: [BX, 0.2, 0], shift: 0.2, fx: { forces: 1 } },
};
type Api = ReturnType<typeof buildLake>;
const make = (): Stage<Api> => { const l = buildLake(); return { worlds: { l }, shots: SHOTS, api: l }; };
type P = { api: Api };
const fmt = (x: number) => (Math.abs(x) >= 99.5 ? x.toFixed(0) : x.toFixed(1).replace(/\.0$/, '')).replace('.', ',');
const N = (x: number) => `${fmt(x)} Н`;
const Q = () => L('Ауыр тас суда неге жеңіл?', 'Почему тяжёлый камень в воде легче?');
/** Қадамға кіргенде денені қалпына келтіру */
const useSet = (api: Api, m: number, s: Solid = 'stone', q: Liquid = 'water', small = false) => useEffect(() => { api.setSolid(s); api.setLiquid(q); api.small(small); api.lower(m); }, []); // eslint-disable-line react-hooks/exhaustive-deps

/** Сахнадағы сан: әр кадрда жаңарады */
function Num({ get }: { get: () => string }) { const r = useRef<HTMLElement>(null); useFrame(() => { const s = get(); if (r.current && r.current.textContent !== s) r.current.textContent = s; }); return <b className="sx-num" ref={r}>{get()}</b>; }
const Reading = ({ api }: P) => <Pin at="dyn" kind="side">{L('Динамометр', 'Динамометр')}<Num get={() => N(api.now().P)} /></Pin>;
const Lower = ({ api, from, max }: P & { from: number; max: number }) => { const [v, set] = useState(from); return <Slide label={L('Түсіру', 'Опустить')} min={-0.34} max={max} value={v} onChange={(x) => { set(x); api.lower(x); }} />; };

const Ask = ({ api }: P) => { useSet(api, -0.34); return <><Say><h1 className="sx-big">{Q()}</h1><p>{L('7-сынып · Архимед күші', '7 класс · Сила Архимеда')}</p></Say></>; };
function Measure({ api }: P) {
  useSet(api, -0.34);
  return <><Say><h1>{L('Өлшеп көрейік', 'Давайте измерим')}</h1><p>{L('Тасты суға баяу түсіріңдер. Динамометрдің көрсетуі қай кезде өзгереді, қай кезде тоқтайды?', 'Медленно опустите камень в воду. Когда показание динамометра меняется, а когда перестаёт?')}</p><Lower api={api} from={-0.34} max={0.6} /></Say><Reading api={api} /></>;
}
function Forces({ api }: P) {
  useSet(api, 0.05);
  return <><Say><h1>{L('Су тасты жоғары итереді', 'Вода толкает камень вверх')}</h1><p>{L('Ауырлық күші өзгерген жоқ. Оған қарсы Архимед күші қосылды. Динамометр екеуінің айырмасын көрсетеді.', 'Сила тяжести не изменилась. Против неё действует сила Архимеда. Динамометр показывает их разность.')}</p><p className="sx-f">P = mg − F<sub>A</sub></p><Lower api={api} from={0.05} max={0.3} /></Say>
    <Reading api={api} /><Pin at="fa" kind="side">F<sub>A</sub><Num get={() => N(api.now().Fa)} /></Pin><Pin at="mg" kind="left">mg<Num get={() => N(api.now().mg)} /></Pin></>;
}
function Press({ api }: P) {
  useSet(api, 0.2); const [v, set] = useState(0.2), kPa = (x: number) => `${fmt(x / 1000)} кПа`;
  return <><Say><h1>{L('Бұл күш қайдан шығады?', 'Откуда берётся эта сила?')}</h1><p>{L('Тереңде қысым артық. Сондықтан судың астынан итеруі үстінен басуынан күштірек.', 'На глубине давление больше. Поэтому снизу вода давит на камень сильнее, чем сверху.')}</p>
    <Slide label={L('Тереңдік', 'Глубина')} min={0.02} max={0.5} value={v} onChange={(x) => { set(x); api.lower(x); }} /><p className="sx-res">{L('Айырмасы', 'Разность')}: <Num get={() => N(api.now().Fbot - api.now().Ftop)} /> {L('Тереңдетсек те өзгермейді.', 'С глубиной не меняется.')}</p></Say>
    <Pin at="ptop" kind="side">{L('Үстінен', 'Сверху')}<Num get={() => `${N(api.now().Ftop)} · ${kPa(api.now().pTop)}`} /></Pin><Pin at="pbot" kind="side">{L('Астынан', 'Снизу')}<Num get={() => `${N(api.now().Fbot)} · ${kPa(api.now().pBot)}`} /></Pin></>;
}
function Liquids({ api }: P) {
  useSet(api, 0.1); const [q, set] = useState<Liquid>('water');
  return <><Say><h1>{L('Сұйықты ауыстырсақ ше?', 'А если сменить жидкость?')}</h1><p className="sx-f">F<sub>A</sub> = ρ<sub>{L('с', 'ж')}</sub> · g · V<sub>{L('д', 'т')}</sub></p><p>{L('Сұйық неғұрлым тығыз болса, соғұрлым қатты итереді. Өлі теңізде адам сондықтан батпайды.', 'Чем плотнее жидкость, тем сильнее она выталкивает. Поэтому в Мёртвом море человек не тонет.')}</p>
    <Seg label={L('Сұйық', 'Жидкость')} items={[['kero', L('Керосин', 'Керосин')], ['water', L('Су', 'Вода')], ['dead', L('Өлі теңіз', 'Мёртвое море')]]} value={q} onPick={(x) => { set(x); api.setLiquid(x); }} />
    <p className="sx-res">ρ = {{ kero: 800, water: 1000, dead: 1240 }[q]} кг/м³, V = 0,002 м³</p></Say>
    <Reading api={api} /><Pin at="fa" kind="side">F<sub>A</sub><Num get={() => N(api.now().Fa)} /></Pin></>;
}
function Iron({ api }: P) {
  useSet(api, 0.1); useEffect(() => { api.coarse(true); return () => api.coarse(false); }, [api]); const [g, set] = useState<'same' | 'more' | null>(null), [b, setB] = useState<Solid>('stone');
  return <><Say><h1>{L('Темірді су қаттырақ итере ме?', 'Железо вода толкает сильнее?')}</h1><p>{g ? L('Темір үш есе ауыр, бірақ көлемі бірдей. Архимед күші дененің тығыздығына тәуелді емес.', 'Железо в три раза тяжелее, но объём тот же. Сила Архимеда не зависит от плотности тела.') : L('Көлемі дәл сондай темір аламыз. Архимед күші өзгере ме? Алдымен болжаңдар.', 'Возьмём железо точно такого же объёма. Изменится ли сила Архимеда? Сначала предположите.')}</p>
    {!g ? <Seg label={L('Болжам', 'Предположение')} items={[['same', L('Өзгермейді', 'Не изменится')], ['more', L('Артады', 'Увеличится')]]} value={g} onPick={(x) => { set(x); setB('iron'); api.setSolid('iron'); }} />
      : <Seg label={L('Дене', 'Тело')} items={[['stone', L('Тас', 'Камень')], ['iron', L('Темір', 'Железо')]]} value={b} onPick={(x) => { setB(x); api.setSolid(x); }} />}</Say>
    <Pin at="fa" kind="side">F<sub>A</sub><Num get={() => N(api.now().Fa)} /></Pin><Pin at="mg" kind="left">mg<Num get={() => N(api.now().mg)} /></Pin></>;
}
function Balloon({ api }: P) {
  useSet(api, 0.1); const [on, set] = useState(false); useEffect(() => () => api.burn(false), [api]);
  return <><Say><h1>{L('Ауа да итереді', 'Воздух тоже выталкивает')}</h1><p>{on ? L('Қызған ауа сиреп, шар жеңілдеді. Архимед күші ауырлық күшінен асып түсті.', 'Нагретый воздух стал реже, шар — легче. Сила Архимеда превысила силу тяжести.') : L('Архимед күші газдарда да бар. Шарды көтеру үшін не істеу керек?', 'Сила Архимеда есть и в газах. Что сделать, чтобы шар поднялся?')}</p>
    <Btn onClick={() => { set(!on); api.burn(!on); }}>{on ? L('Отты өшіру', 'Погасить горелку') : L('Отты жағу', 'Зажечь горелку')}</Btn></Say></>;
}
function Task({ api }: P) {
  useSet(api, -0.3, 'alu', 'water', true); const [o, set] = useState(false);
  return <><Say><h1>{L('Есепті тәжірибемен тексерейік', 'Проверим задачу опытом')}</h1><p>{L('Ауадағы салмағы 5,4 Н алюминий кесегінің судағы салмағын табыңдар. ρ = 2700 кг/м³', 'Кусок алюминия весит в воздухе 5,4 Н. Найдите его вес в воде. ρ = 2700 кг/м³')}</p>
    {o ? <p className="sx-res">V = 0,54 : 2700 = 2·10⁻⁴ м³<br />F<sub>A</sub> = 1000 · 10 · 2·10⁻⁴ = 2 Н<br />P = 5,4 − 2 = 3,4 Н</p> : <Btn onClick={() => { set(true); api.lower(0.12); }}>{L('Суға түсіріп тексеру', 'Опустить в воду и проверить')}</Btn>}</Say><Reading api={api} /></>;
}
const End = ({ api }: P) => { useSet(api, 0.1); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Тастың массасы өзгермейді, оны су астынан жоғары итеріп тұр. Бұл күш ығыстырылған судың салмағына тең.', 'Масса камня не меняется: вода толкает его снизу вверх. Эта сила равна весу вытесненной воды.')} />; };
const Hw = ({ api }: P) => { useSet(api, -0.34); return <Home items={[L('§30; 3 есеп.', '§30; 3 задачи.'), L('Жұмыртқаны таза және тұзды суға батырып бақылау.', 'Опустить яйцо в пресную и солёную воду, понаблюдать.'), L('Архимедтің өмірі мен ашылулары туралы хабарлама.', 'Сообщение о жизни и открытиях Архимеда.')]} />; };

const STEPS: Step<Api>[] = [{ cam: 'wide', View: Ask }, { cam: 'low', View: Measure }, { cam: 'forces', View: Forces }, { cam: 'press', View: Press }, { cam: 'liquid', View: Liquids }, { cam: 'iron', View: Iron }, { cam: 'sky', View: Balloon }, { cam: 'low', View: Task }, { cam: 'answer', View: End }, { cam: 'wide', View: Hw }];
export default function Archi(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['7:44'].steps} />; }
