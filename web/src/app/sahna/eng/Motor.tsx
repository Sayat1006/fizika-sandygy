import { useEffect, useRef, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, useFrame, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildCar, buildEngine, buildFlow, buildFour, buildTurbine } from './worlds';

/* 8-сынып, №21: Жылу қозғалтқыштары. Мазмұны — materials/decks/8-21.json */
const SHOTS: Record<string, Shot> = {
  car: { w: 'c', p: [-0.6, 2.3, 13.5], at: [1.4, 1.7, 0], shift: 0.19 },
  xray: { w: 'c', p: [1.6, 2.1, 11.5], at: [1.8, 1.5, 0], shift: 0.19, fx: { xray: 1 } },
  smog: { w: 'c', p: [-1.4, 3, 17], at: [0.6, 2.2, 0], shift: 0.2, fx: { smog: 1 } },
  parts: { w: 'e', p: [0.6, 4, 15], at: [1.8, 3.6, 0], shift: 0.2 },
  strokes: { w: 'e', p: [1.3, 3.9, 14], at: [1.8, 3.6, 0], shift: 0.2, fx: { force: 1 } },
  four: { w: 'f', p: [0.2, 4.6, 20], at: [2.6, 3, 0], shift: 0.2 },
  flow: { w: 'q', p: [1, 3.6, 16.5], at: [2.9, 3.1, 0], shift: 0.2 },
  turb: { w: 't', p: [0.4, 3.6, 15.5], at: [2.2, 2.9, 0], shift: 0.2 },
};
type Api = { e: ReturnType<typeof buildEngine>; f: ReturnType<typeof buildFour>; q: ReturnType<typeof buildFlow>; t: ReturnType<typeof buildTurbine> };
const make = (): Stage<Api> => { const c = buildCar(), e = buildEngine(), f = buildFour(), q = buildFlow(), t = buildTurbine(); return { worlds: { c, e, f, q, t }, shots: SHOTS, api: { e, f, q, t } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const NAMES: [string, string][] = [['Сору', 'Впуск'], ['Сығу', 'Сжатие'], ['Жұмыс жүрісі', 'Рабочий ход'], ['Шығару', 'Выпуск']];
const Q = () => L('Жанармай көлікті қалай қозғалтады?', 'Как топливо приводит машину в движение?');

const Ask = ({ lesson }: P) => <Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /></Say>;
function Parts({ api }: P) {
  useEffect(() => { api.e.one(-1); api.e.speed(2.2); }, [api]);
  return <><Say><h1>{L('Қозғалтқыштың ішіне кірдік', 'Мы внутри двигателя')}</h1><p>{L('Жанармай цилиндрдің ішінде жанады. Ыстық газ поршеньді итереді, шатун иінді білікті айналдырады. Отынның ішкі энергиясы қозғалысқа айналды.', 'Топливо сгорает внутри цилиндра. Горячий газ толкает поршень, шатун вращает коленчатый вал. Внутренняя энергия топлива превратилась в движение.')}</p><p className="sx-res">{L('Бұл – жылу қозғалтқышы', 'Это тепловой двигатель')}</p></Say><Pin at="pis" kind="side">{L('Поршень', 'Поршень')}</Pin><Pin at="crank" kind="side">{L('Иінді білік', 'Коленчатый вал')}</Pin><Pin at="plug">{L('Тұтандырғыш білте', 'Свеча зажигания')}</Pin></>;
}
const TEXT: [string, string][] = [
  ['Поршень төмен түседі, сол жақ клапан ашық. Ауа мен бензин қоспасы ішке кіреді.', 'Поршень идёт вниз, левый клапан открыт. Внутрь входит смесь воздуха и бензина.'],
  ['Екі клапан да жабық. Поршень қоспаны сығады, ол қызады.', 'Оба клапана закрыты. Поршень сжимает смесь, она нагревается.'],
  ['Ұшқын қоспаны тұтатады. Ыстық газ ұлғайып, поршеньді күшпен төмен итереді.', 'Искра поджигает смесь. Горячий газ расширяется и с силой толкает поршень вниз.'],
  ['Оң жақ клапан ашылады. Поршень жанған газды сыртқа шығарады.', 'Правый клапан открывается. Поршень выталкивает сгоревший газ наружу.'],
];
function Strokes({ api }: P) {
  const [k, set] = useState(0); useEffect(() => { api.e.one(0); return () => api.e.one(-1); }, [api]);
  return <><Say><h1>{L('Төрт такт', 'Четыре такта')}</h1><Seg label={L('Такт', 'Такт')} items={NAMES.map((n, i) => [String(i), `${i + 1}. ${L(...n)}`] as [string, string])} value={String(k)} onPick={(x) => { set(+x); api.e.one(+x); }} /><p>{L(...TEXT[k])}</p></Say>{k === 0 && <Pin at="vin">{L('Кіргізетін клапан', 'Впускной клапан')}</Pin>}{k === 3 && <Pin at="vex">{L('Шығаратын клапан', 'Выпускной клапан')}</Pin>}{k === 2 && <Pin at="pis" kind="side">{L('Газ жұмыс істейді', 'Газ совершает работу')}</Pin>}</>;
}
function StrokeTag({ api, i }: { api: Api; i: number }) { const r = useRef<HTMLSpanElement>(null); useFrame(() => { const k = api.f.stroke(i), s = L(...NAMES[k]); if (r.current && r.current.textContent !== s) { r.current.textContent = s; r.current.style.color = k === 2 ? '#ffb25c' : ''; } }); return <span ref={r} />; }
function Four({ api }: P) {
  const [w, set] = useState(1.6); useEffect(() => { api.f.speed(1.6); }, [api]);
  return <><Say><h1>{L('Төрт цилиндр не үшін?', 'Зачем четыре цилиндра?')}</h1><p>{L('Төрт тактінің біреуінде ғана газ жұмыс істейді. Цилиндр төртеу болса, қай сәтте де біреуі білікті итеріп тұрады. Сондықтан көлік жұлқынбай жүреді.', 'Газ работает только в одном такте из четырёх. Если цилиндров четыре, в любой момент один из них толкает вал. Поэтому машина едет без рывков.')}</p><Slide label={L('Айналым', 'Обороты')} min={0.4} max={6} step={0.1} value={w} onChange={(x) => { set(x); api.f.speed(x); }} /></Say>{[0, 1, 2, 3].map((i) => <Pin key={i} at={`c${i}`}><StrokeTag api={api} i={i} /></Pin>)}</>;
}
const KIND = [['s', 10, 'Бу машинасы', 'Паровая машина'], ['b', 25, 'Бензин', 'Бензиновый'], ['d', 40, 'Дизель', 'Дизельный']] as const;
function Flow({ api }: P) {
  const [k, set] = useState<string>('b'); useEffect(() => { api.q.eff(0.25); }, [api]); const e = KIND.find((x) => x[0] === k)![1];
  return <><Say><h1>{L('Жылудың бәрі жұмысқа айнала ма?', 'Вся ли теплота становится работой?')}</h1><p>{L('Жоқ. Жылудың көбі түтін мен радиатор арқылы ауаға кетеді. Пайдалы бөлігін пайдалы әрекет коэффициенті, ПӘК, көрсетеді.', 'Нет. Большая часть теплоты уходит в воздух с выхлопом и через радиатор. Полезную долю показывает КПД.')}</p><Seg label={L('Қозғалтқыш', 'Двигатель')} items={KIND.map((x) => [x[0], L(x[2], x[3])] as [string, string])} value={k} onPick={(x) => { set(x); api.q.eff(KIND.find((y) => y[0] === x)![1] / 100); }} /><p className="sx-res">η = A / Q₁ ≈ {e}%</p></Say><Pin at="q1" kind="side">{L('Отын: 100 Дж', 'Топливо: 100 Дж')}</Pin><Pin at="a">{L('Жұмыс: ', 'Работа: ')}{e} Дж</Pin><Pin at="q2" kind="side">{L('Ауаға: ', 'В воздух: ')}{100 - e} Дж</Pin></>;
}
function Turbine({ api }: P) {
  const [k, set] = useState(0.5); useEffect(() => { api.t.steam(0.5); }, [api]);
  return <><Say><h1>{L('Поршеньсіз де болады', 'Можно и без поршня')}</h1><p>{L('Жылу электр станциясында отын суды буға айналдырады. Бу қысыммен шығып, турбинаның қалақтарын айналдырады, турбина генераторды қозғайды.', 'На тепловой электростанции топливо превращает воду в пар. Пар вырывается под давлением и вращает лопатки турбины, а турбина — генератор.')}</p><Slide label={L('Бу', 'Пар')} min={0} max={1} value={k} onChange={(x) => { set(x); api.t.steam(x); }} /><p className="sx-res">{L('Турбина: ', 'Турбина: ')}<Num get={() => { const s = api.t.now(); return s < 0.05 ? L('тоқтады', 'стоит') : s < 0.45 ? L('баяу', 'медленно') : s < 0.8 ? L('жылдам', 'быстро') : L('толық қуатта', 'на полной мощности'); }} /></p></Say><Pin at="steam">{L('Бу', 'Пар')}</Pin><Pin at="wheel">{L('Турбина', 'Турбина')}</Pin></>;
}
function Smog() {
  const [o, set] = useState(false);
  return <><Say><h1>{L('Түтін қайда кетеді?', 'Куда уходит дым?')}</h1><p>{L('Жанған газда көмірқышқыл газы, улы газдар және күйе бар. Қыста қалада олар тұманға айналып, тыныс алуды қиындатады. Не істеуге болады?', 'В выхлопе есть углекислый газ, ядовитые газы и сажа. Зимой в городе они превращаются в смог, дышать трудно. Что можно сделать?')}</p>{o ? <p className="sx-res">{L('Сүзгі мен катализатор, газға көшу, электрокөлік, күн мен жел энергиясы', 'Фильтры и катализаторы, переход на газ, электромобили, энергия солнца и ветра')}</p> : <Btn onClick={() => set(true)}>{L('Шешімдерін көрсету', 'Показать решения')}</Btn>}</Say><Pin at="ex">CO₂, CO, NOₓ</Pin></>;
}
function Task({ api }: P) { const [o, set] = useState(false); useEffect(() => { api.q.eff(0.4); }, [api]); return <><Say><h1>{L('Есеп: ПӘК', 'Задача: КПД')}</h1><p>{L('Қозғалтқыш 200 кДж жылу алып, 50 кДж жұмыс атқарды. ПӘК-ін және ауаға кеткен жылуды тап.', 'Двигатель получил 200 кДж теплоты и совершил работу 50 кДж. Найдите КПД и теплоту, ушедшую в воздух.')}</p>{o ? <p className="sx-res">η = A / Q₁ = 50 / 200 = 25%<br />Q₂ = 200 − 50 = 150 кДж</p> : <Btn onClick={() => { set(true); api.q.eff(0.25); }}>{L('Шешуін көрсету', 'Показать решение')}</Btn>}</Say>{o && <><Pin at="q1" kind="side">200 кДж</Pin><Pin at="a">50 кДж</Pin><Pin at="q2" kind="side">150 кДж</Pin></>}</>; }
const End = () => <><Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Жанармай цилиндрде жанып, газды қыздырады. Газ ұлғайып, поршеньді итереді, поршень иінді білікті, білік доңғалақты айналдырады.', 'Топливо сгорает в цилиндре и нагревает газ. Газ расширяется и толкает поршень, поршень вращает коленчатый вал, а вал — колёса.')} /><Pin at="eng">{L('Қозғалтқыш', 'Двигатель')}</Pin></>;
const Hw = ({ lesson }: P) => <HomeOf of={lesson} />;
const STEPS: Step<Api>[] = [{ cam: 'car', View: Ask }, { cam: 'parts', View: Parts }, { cam: 'strokes', View: Strokes }, { cam: 'four', View: Four }, { cam: 'flow', View: Flow }, { cam: 'turb', View: Turbine }, { cam: 'smog', View: Smog }, { cam: 'flow', View: Task }, { cam: 'xray', View: End }, { cam: 'car', View: Hw }];
export default function Motor(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['8:21'].steps} />; }
