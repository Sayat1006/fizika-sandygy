import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, fx1, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildCannon, buildCliff, buildOrbit } from './worlds';
import { circ, period, toss } from './physics';

/* 9-сынып, №29: Жердің жасанды серіктерінің қозғалысы. Мазмұны — materials/decks/9-29.json */
const SHOTS: Record<string, Shot> = {
  cliff: { w: 'c', p: [1.2, 4.6, 20], at: [2.6, 3.6, 0], shift: 0.17 },
  cannon: { w: 'n', p: [0.6, 1.4, 14.5], at: [0, 0, 0], shift: 0.2 },
  why: { w: 'o', p: [0, 6.2, 8.2], at: [0, 0, 0], shift: 0.2, fx: { vec: 1 } },
  alt: { w: 'o', p: [0, 24, 34], at: [0, 0, 0], shift: 0.18, fx: { zoom: 1 } },
  geo: { w: 'o', p: [0, 22, 31], at: [0, 0, 0], shift: 0.19, fx: { geo: 1 } },
  base: { w: 'o', p: [3.8, 4.2, 5.2], at: [0.6, 0.7, 0.2], shift: 0.2, fx: { base: 1 } },
};
type Api = { c: ReturnType<typeof buildCliff>; n: ReturnType<typeof buildCannon>; o: ReturnType<typeof buildOrbit> };
const make = (): Stage<Api> => { const c = buildCliff(), n = buildCannon(), o = buildOrbit(); return { worlds: { c, n, o }, shots: SHOTS, api: { c, n, o } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const Q = () => L('Тасты қандай жылдамдықпен лақтырсақ, ол Жерге түспейді?', 'С какой скоростью бросить камень, чтобы он не упал на Землю?');

function Ask({ api, lesson }: P) { useEffect(() => { api.c.clear(); return () => api.c.clear(); }, [api]); return <Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /><Btn onClick={() => api.c.throw(12)}>{L('Тасты лақтыру', 'Бросить камень')}</Btn></Say>; }
function Throw({ api }: P) {
  const [v, set] = useState(10); useEffect(() => { api.c.clear(); api.c.throw(10); return () => api.c.clear(); }, [api]);
  return <><Say><h1>{L('Қаттырақ лақтырсақ, алысырақ түседі', 'Чем сильнее бросок, тем дальше падение')}</h1><p>{L('Тас алға ұшады, сол кезде ауырлық күші оны төмен тартады. Екі қозғалыс қосылып, парабола шығады.', 'Камень летит вперёд, а сила тяжести тянет его вниз. Два движения складываются, получается парабола.')}</p><Slide label={L('Жылдамдық', 'Скорость')} min={5} max={22} step={1} value={v} onChange={set} out={`${v} м/с`} /><Btn onClick={() => api.c.throw(v)}>{L('Лақтыру', 'Бросить')}</Btn><p className="sx-res">{L('Биіктік 20 м, ұшу уақыты ', 'Высота 20 м, время полёта ')}{fx1(toss(v, 20).t)} с<br />{L('Алыстығы: ', 'Дальность: ')}{Math.round(toss(v, 20).s)} м</p></Say></>;
}
const V = [3, 6, 7.9, 10, 11.2];
function Newton({ api }: P) {
  const [v, set] = useState<string | null>(null); useEffect(() => { api.n.clear(); return () => api.n.clear(); }, [api]);
  const say = () => { const s = api.n.state(); return s === 'fall' ? L('Жерге түсті', 'Упало на Землю') : s === 'orbit' ? (v === '7.9' ? L('Жерді айналып ұшып жүр!', 'Летает вокруг Земли!') : L('Эллипс бойымен айналады', 'Движется по эллипсу')) : s === 'away' ? L('Жерден мүлде кетті', 'Навсегда покинуло Землю') : v ? L('Ұшып барады…', 'Летит…') : L('Жылдамдықты таңдаңдар', 'Выберите скорость'); };
  return <><Say><h1>{L('Ньютон зеңбірегі', 'Пушка Ньютона')}</h1><p>{L('Өте биік тауға зеңбірек қойдық деп елестетейік, онда ауа кедергісі жоқ. Оқ ұшқанша Жердің беті де дөңгеленіп төмендейді.', 'Представим пушку на очень высокой горе, где нет сопротивления воздуха. Пока ядро падает, поверхность Земли тоже уходит вниз.')}</p><Seg label={L('Жылдамдық', 'Скорость')} items={V.map((x) => [String(x), `${String(x).replace('.', ',')} км/с`] as [string, string])} value={v} onPick={(x) => { set(x); api.n.fire(+x); }} /><p className="sx-res"><Num get={say} /></p></Say>{!v && <Pin at="can">{L('Зеңбірек', 'Пушка')}</Pin>}</>;
}
function Why({ api }: P) { useEffect(() => { api.o.alt(2200); }, [api]); return <><Say><h1>{L('Серік неге құламайды?', 'Почему спутник не падает?')}</h1><p>{L('Ол үнемі құлап келе жатыр, бірақ алға да жылдам ұшады. Жерге жеткенше Жердің дөңестігінен асып кетеді. Ауырлық күші оны шеңбер бойымен бұрып тұрады.', 'Он всё время падает, но при этом быстро летит вперёд и каждый раз «промахивается» мимо Земли. Сила тяжести заворачивает его путь в окружность.')}</p><p className="sx-res">υ₁ = √(gR)<br />υ₁ = √(9,8 · 6 400 000) ≈ 7,9 км/с</p></Say><Pin at="v">υ</Pin><Pin at="g">F</Pin></>; }
const alt = (x: number) => Math.round((300 * (36000 / 300) ** x) / 100) * 100;
const hm = (h: number) => (h < 10 ? `${fx1(h)}` : `${Math.round(h)}`);
function Alt({ api }: P) {
  const [x, set] = useState(0); useEffect(() => { api.o.alt(300); }, [api]); const h = alt(x);
  return <><Say><h1>{L('Биік ұшқан серік баяу қозғалады', 'Чем выше спутник, тем он медленнее')}</h1><p>{L('Жерден алыстаған сайын тартылыс әлсірейді, сондықтан айналуға аз жылдамдық жетеді. Ал жолы ұзарады.', 'Дальше от Земли притяжение слабее, поэтому для движения по орбите хватает меньшей скорости. А путь становится длиннее.')}</p><Slide label={L('Биіктік', 'Высота')} min={0} max={1} value={x} onChange={(y) => { set(y); api.o.alt(alt(y)); }} out={`${h.toLocaleString('ru-RU')} км`} /><p className="sx-res">υ = √(GM/(R + h)) ≈ {fx1(circ(h))} км/с<br />{L('Бір айналымы: ', 'Один оборот: ')}{hm(period(h))} {L('сағ', 'ч')}</p></Say><Pin at="sat">{L('Серік', 'Спутник')}</Pin></>;
}
function Geo({ api }: P) { useEffect(() => { api.o.alt(35786); }, [api]); return <><Say><h1>{L('KazSat бір орында тұрғандай көрінеді', 'KazSat будто стоит на месте')}</h1><p>{L('36 000 км биіктікте серік Жерді 24 сағатта айналады. Жер де сол уақытта бір айналады. Сондықтан серік аспанда қозғалмайтындай көрінеді, антеннаны бұрудың қажеті жоқ.', 'На высоте 36 000 км спутник обходит Землю за 24 часа. За это же время делает оборот и сама Земля. Поэтому спутник кажется неподвижным, и антенну не нужно поворачивать.')}</p><p className="sx-res">{L('Байланыс пен теледидар осылай жұмыс істейді', 'Так работают связь и телевидение')}</p></Say><Pin at="sat">KazSat</Pin><Pin at="kz" kind="side">{L('Қазақстан', 'Казахстан')}</Pin></>; }
function Base({ api }: P) {
  const [d, set] = useState<string | null>(null); useEffect(() => { api.o.launch(0); return () => api.o.launch(0); }, [api]);
  return <><Say><h1>{L('Байқоңырдан неге шығысқа ұшырады?', 'Почему с Байконура запускают на восток?')}</h1><p>{L('Жер батыстан шығысқа айналады. Байқоңыр онымен бірге секундына 0,3 км жүріп барады. Қай жаққа ұшырған тиімді?', 'Земля вращается с запада на восток. Байконур движется вместе с ней со скоростью 0,3 км/с. В какую сторону выгоднее запускать?')}</p><Seg label={L('Бағыт', 'Направление')} items={[['1', L('Шығысқа', 'На восток')], ['-1', L('Батысқа', 'На запад')]]} value={d} onPick={(x) => { set(x); api.o.launch(+x); }} />{d && <p className="sx-res">{d === '1' ? L('Жер 0,3 км/с қосып береді, отын үнемделеді', 'Земля добавляет 0,3 км/с, топливо экономится') : L('Жердің айналуын жеңу керек, отын көп кетеді', 'Нужно преодолеть вращение Земли, топлива уйдёт больше')}</p>}</Say><Pin at="kz">{L('Байқоңыр', 'Байконур')}</Pin><Pin at="east" kind="side">{L('Шығыс', 'Восток')}</Pin></>;
}
function Task({ api }: P) { const [o, set] = useState(false); useEffect(() => { api.o.alt(300); }, [api]); return <Say><h1>{L('Есеп: 300 км биіктікте', 'Задача: на высоте 300 км')}</h1><p>{L('Серік 300 км биіктікте ұшып жүр. GM = 4 · 10¹⁴ м³/с², Жердің радиусы 6400 км. Жылдамдығын тап.', 'Спутник летит на высоте 300 км. GM = 4 · 10¹⁴ м³/с², радиус Земли 6400 км. Найдите его скорость.')}</p>{o ? <p className="sx-res">υ = √(GM/(R + h))<br />υ = √(4 · 10¹⁴ / 6,7 · 10⁶) ≈ 7,7 км/с</p> : <Btn onClick={() => set(true)}>{L('Шешуін көрсету', 'Показать решение')}</Btn>}</Say>; }
function End({ api }: P) { useEffect(() => { api.n.clear(); return () => api.n.clear(); }, [api]); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Шамамен 7,9 км/с. Бұл – бірінші ғарыштық жылдамдық. Мұндай жылдамдықта тас құлап келе жатып, Жерді айналып ұша береді.', 'Около 7,9 км/с. Это первая космическая скорость. С такой скоростью камень, падая, всё время огибает Землю.')} onOpen={() => api.n.fire(7.9)} />; }
function Hw({ api, lesson }: P) { useEffect(() => { api.n.clear(); api.n.fire(7.9); return () => api.n.clear(); }, [api]); return <HomeOf of={lesson} />; }
const STEPS: Step<Api>[] = [{ cam: 'cliff', View: Ask }, { cam: 'cliff', View: Throw }, { cam: 'cannon', View: Newton }, { cam: 'why', View: Why }, { cam: 'alt', View: Alt }, { cam: 'geo', View: Geo }, { cam: 'base', View: Base }, { cam: 'why', View: Task }, { cam: 'cannon', View: End }, { cam: 'cannon', View: Hw }];
export default function Satellite(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['9:29'].steps} />; }
