import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Pin, Say, Seg, Slide, Sub, fx1, useFrame, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildOrbit, buildPad, buildSquid } from './worlds';
import { ASTRO, recoil } from './physics';

/* 9-сынып, №34: Реактивті қозғалыс. Мазмұны — materials/decks/9-34.json */
const SHOTS: Record<string, Shot> = {
  space: { w: 'o', p: [0.6, 2.2, 17], at: [2.4, 0.3, 0], shift: 0.18, fx: { rocket: 1, burn: 1 } },
  astro: { w: 'o', p: [0.8, 0.8, 11.5], at: [1.2, 0.2, 0], shift: 0.2, fx: { astro: 1 } },
  vec: { w: 'o', p: [1.6, 1.9, 24], at: [3, 0.4, 0], shift: 0.19, fx: { rocket: 1, burn: 1, vec: 1 } },
  pad: { w: 'p', p: [-3.6, 1.6, 21], at: [0.6, 5.2, 0], shift: 0.18 },
  sea: { w: 'q', p: [1, 0.8, 12], at: [2, 0.2, 0], shift: 0.2 },
  stage: { w: 'o', p: [0, 2.2, 21], at: [1.6, 0.4, 0], shift: 0.18, fx: { rocket: 1, burn: 1 } },
  model: { w: 'p', p: [-9.4, 0.7, 14], at: [-6.9, 0.7, 6], shift: 0.16 },
};
type Api = { p: ReturnType<typeof buildPad>; o: ReturnType<typeof buildOrbit>; q: ReturnType<typeof buildSquid> };
const make = (): Stage<Api> => { const p = buildPad(), o = buildOrbit(), q = buildSquid(); return { worlds: { o, p, q }, shots: SHOTS, api: { p, o, q } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const useReset = (api: Api) => useEffect(() => { api.o.back(); api.o.separate(false); api.o.setGas(3); api.p.reset(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
const Q = () => L('Ғарышта итерілетін ештеңе жоқ. Зымыран қалай үдейді?', 'В космосе не от чего оттолкнуться. Как разгоняется ракета?');

function Ask({ api, lesson }: P) { useReset(api); return <Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /></Say>; }
function Throw({ api }: P) {
  useReset(api); const [m, set] = useState(12), [go, setGo] = useState(false), v = recoil(m, 5, ASTRO);
  return <><Say><h1>{L('Астронавт баллонды лақтырса ше?', 'А если космонавт бросит баллон?')}</h1><p>{go ? L('Баллон оңға, астронавт солға кетті. Екеуінің импульсі тең, бағыты қарама-қарсы.', 'Баллон полетел вправо, космонавт — влево. Импульсы равны и противоположны.') : L('Астронавт скафандрымен 120 кг. Баллонды 5 м/с жылдамдықпен лақтырады. Өзі қозғала ма?', 'Масса космонавта со скафандром 120 кг. Он бросает баллон со скоростью 5 м/с. Сдвинется ли он сам?')}</p>
    <Seg label={L('Баллон', 'Баллон')} items={[['6', '6 кг'], ['12', '12 кг'], ['24', '24 кг']]} value={String(m) as '6' | '12' | '24'} onPick={(x) => { set(+x); setGo(false); api.o.mass(+x); }} />{go ? <p className="sx-res">{m} · 5 = 120 · υ<br />υ = {fx1(v, v < 0.5 ? 2 : 1)} {L('м/с', 'м/с')}</p> : <Btn onClick={() => { setGo(true); api.o.throwIt(m); }}>{L('Лақтыру', 'Бросить')}</Btn>}</Say>
    <Pin at="va">{go ? `${fx1(v, v < 0.5 ? 2 : 1)} м/с` : '120 кг'}</Pin><Pin at="vt">{go ? '5 м/с' : `${m} кг`}</Pin></>;
}
function Law({ api }: P) {
  useReset(api); const [u, set] = useState(3);
  return <><Say><h1>{L('Зымыран газды лақтырады', 'Ракета отбрасывает газ')}</h1><p className="sx-f">m<sub>{L('р', 'р')}</sub>υ<sub>{L('р', 'р')}</sub> = m<sub>{L('г', 'г')}</sub>υ<sub>{L('г', 'г')}</sub></p><p>{L('Ол ауадан емес, өзінен шыққан газдан итеріледі. Газ неғұрлым жылдам шықса, зымыран соғұрлым қатты үдейді. Сондықтан вакуум кедергі емес.', 'Она отталкивается не от воздуха, а от своего газа. Чем быстрее вылетает газ, тем сильнее разгон. Поэтому вакуум не помеха.')}</p><Slide label={L('Газ жылдамдығы', 'Скорость газа')} min={1} max={4.5} step={0.5} value={u} onChange={(x) => { set(x); api.o.setGas(x); }} out={`${fx1(u)} ${L('км/с', 'км/с')}`} /></Say><Pin at="vr" kind="soft">{L('Зымыран импульсі', 'Импульс ракеты')}</Pin><Pin at="vg" kind="soft">{L('Газ импульсі', 'Импульс газа')}</Pin></>;
}
function Launch({ api }: P) {
  useReset(api); const [go, set] = useState(false), [far, setFar] = useState(false); useFrame(() => { if (!far && api.p.h() > 24) setFar(true); });
  return <Say><h1>{L('Байқоңыр ғарыш айлағы', 'Космодром Байконур')}</h1><p>{L('1955 жылы қаланған айлақтан алғашқы Жер серігі де, Юрий Гагарин де ұшты. 1991 жылы осы жерден Тоқтар Әубәкіров көтерілді.', 'С космодрома, основанного в 1955 году, стартовали первый спутник и Юрий Гагарин. В 1991 году отсюда полетел Токтар Аубакиров.')}</p>{!go ? <Btn onClick={() => { set(true); api.p.launch(); }}>{L('Ұшыру', 'Пуск')}</Btn> : far ? <Btn onClick={() => { set(false); setFar(false); api.p.reset(); }}>{L('Қайта ұшыру', 'Ещё раз')}</Btn> : <p className="sx-res">{L('Газ төмен, зымыран жоғары.', 'Газ вниз, ракета вверх.')}</p>}</Say>;
}
const Sea = () => <><Say><h1>{L('Кальмар да зымыран сияқты', 'Кальмар движется как ракета')}</h1><p>{L('Ол денесіне су толтырып, оны түтігінен күшпен шашады. Су бір жаққа, кальмар қарсы жаққа кетеді. Медуза мен сегізаяқ та осылай жүзеді.', 'Он набирает воду и с силой выбрасывает её через воронку. Вода — в одну сторону, кальмар — в другую. Так же плавают медуза и осьминог.')}</p></Say><Pin at="jet" kind="soft">{L('Су', 'Вода')}</Pin></>;
function Stages({ api }: P) {
  useReset(api); const [s, set] = useState(false);
  return <><Say><h1>{L('Бос бакты неге тастайды?', 'Зачем сбрасывают пустой бак?')}</h1><p>{s ? L('Массасы азайды. Енді сол газ импульсі зымыранның жылдамдығын көбірек арттырады.', 'Масса уменьшилась. Теперь тот же импульс газа сильнее увеличивает скорость ракеты.') : L('Бірінші сатының отыны бітті. Бос бакты әрі қарай сүйреудің қажеті бар ма?', 'Топливо первой ступени кончилось. Нужно ли тащить пустой бак дальше?')}</p><Btn onClick={() => { set(!s); api.o.separate(!s); }}>{s ? L('Қайта қосу', 'Вернуть') : L('Сатыны ажырату', 'Отделить ступень')}</Btn></Say>{s && <Pin at="st1" kind="wide">{L('Бірінші саты', 'Первая ступень')}</Pin>}</>;
}
function Task({ api }: P) {
  useReset(api); const [o, set] = useState(false);
  return <><Say><h1>{L('Есеп: зымыран моделі', 'Задача: модель ракеты')}</h1><p>{L('Массасы 2 кг модельден 0,1 кг газ 200 м/с жылдамдықпен шықты. Модельдің жылдамдығы қандай?', 'Из модели массой 2 кг вылетело 0,1 кг газа со скоростью 200 м/с. Какова скорость модели?')}</p>{o ? <p className="sx-res">υ = 0,1 · 200 / 1,9<br />υ ≈ 10,5 м/с</p> : <Btn onClick={() => { set(true); api.p.fire(); }}>{L('Ұшырып тексеру', 'Запустить и проверить')}</Btn>}</Say><Pin at="model">{o ? '10,5 м/с' : '2 кг'}</Pin></>;
}
function End({ api }: P) { useReset(api); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Зымыран өз газын артқа лақтырады. Импульс сақталатындықтан, газ артқа қанша импульс алып кетсе, зымыран алға сонша импульс алады. Ауаның қажеті жоқ.', 'Ракета отбрасывает назад свой газ. Импульс сохраняется: сколько импульса уносит газ назад, столько ракета получает вперёд. Воздух не нужен.')} />; }
function Hw({ api, lesson }: P) { useReset(api); return <HomeOf of={lesson} />; }
const STEPS: Step<Api>[] = [{ cam: 'space', View: Ask }, { cam: 'astro', View: Throw }, { cam: 'vec', View: Law }, { cam: 'pad', View: Launch }, { cam: 'sea', View: Sea }, { cam: 'stage', View: Stages }, { cam: 'model', View: Task }, { cam: 'space', View: End }, { cam: 'pad', View: Hw }];
export default function Jet(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['9:34'].steps} />; }
