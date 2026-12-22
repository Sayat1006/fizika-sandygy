import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, fx1, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildCup, buildFibre, buildPool } from './worlds';
import { N, critical, speed, type Med } from './physics';

/* 8-сынып, №58: Жарықтың сынуы. Мазмұны — materials/decks/8-58.json */
const SHOTS: Record<string, Shot> = {
  cup: { w: 'c', p: [-0.4, 3.7, 11.5], at: [0.3, 2.3, 0], shift: 0.2 },
  ray: { w: 'p', p: [2, 1, 15.5], at: [2.9, -0.2, 0], shift: 0.19, fx: { ray: 1 } },
  front: { w: 'p', p: [2.4, 0.5, 13], at: [2.8, -0.2, 0], shift: 0.2, fx: { front: 1 } },
  coin: { w: 'p', p: [2.6, 0.9, 17], at: [3.4, -0.7, 0], shift: 0.19, fx: { coin: 1 } },
  below: { w: 'p', p: [2.2, 0.3, 16], at: [3, -0.4, 0], shift: 0.19, fx: { ray: 1 } },
  fibre: { w: 'f', p: [-3, 2.6, 15], at: [4, 0.4, 0], shift: 0.14 },
};
type Api = { p: ReturnType<typeof buildPool>; c: ReturnType<typeof buildCup>; f: ReturnType<typeof buildFibre> };
const make = (): Stage<Api> => { const p = buildPool(), c = buildCup(), f = buildFibre(); return { worlds: { c, p, f }, shots: SHOTS, api: { p, c, f } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const usePool = (api: Api, a: number, m: Med = 'water', below = false) => useEffect(() => { api.p.medium(m); api.p.fromBelow(below); api.p.set(a, below); }, []); // eslint-disable-line react-hooks/exhaustive-deps
const deg = (x: number | null) => (x === null ? '–' : `${Math.round(x)}°`);
const Q = () => L('Судағы қасық неге «сынған»?', 'Почему ложка в воде «сломана»?');
const Angles = ({ api }: P) => <><Pin at="a" kind="soft">α = <Num get={() => deg(api.p.a())} /></Pin><Pin at="g" kind="soft">γ = <Num get={() => deg(api.p.g())} /></Pin></>;

function Ask({ api, lesson }: P) { const [w, set] = useState(true); useEffect(() => { api.c.pour(true); }, [api]); return <Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /><Btn onClick={() => { set(!w); api.c.pour(!w); }}>{w ? L('Суды төгіп көру', 'Вылить воду') : L('Суды қайта құю', 'Налить воду')}</Btn></Say>; }
function Ray({ api }: P) {
  usePool(api, 40); const [a, set] = useState(40);
  return <><Say><h1>{L('Сәуле су бетінде бұрылады', 'Луч поворачивает на поверхности воды')}</h1><p>{a < 3 ? L('Тік түскен сәуле бұрылмайды.', 'Луч, падающий отвесно, не поворачивает.') : L('Ауадан суға өткенде сыну бұрышы түсу бұрышынан кіші. Аздаған жарық шағылып та кетеді.', 'При переходе из воздуха в воду угол преломления меньше угла падения. Небольшая часть света отражается.')}</p><Slide label={L('Түсу бұрышы', 'Угол падения')} min={0} max={80} step={1} value={a} onChange={(x) => { set(x); api.p.set(x); }} out={`${a}°`} /></Say><Angles api={api} /></>;
}
function Front({ api }: P) { usePool(api, 45); return <Say><h1>{L('Неге бұрылады?', 'Почему он поворачивает?')}</h1><p>{L('Суда жарық 1,33 есе баяу жүреді, толқын шептері жиілейді.', 'В воде свет идёт в 1,33 раза медленнее, фронты волны сближаются.')}</p><p>{L('Шептің бір шеті суға бұрын кіріп, баяулайды. Екінші шеті ауада жылдам жүре береді, сондықтан шоқ бұрылады.', 'Один край фронта входит в воду раньше и замедляется. Другой ещё быстро идёт в воздухе, поэтому пучок поворачивает.')}</p><p className="sx-f">n = c / υ</p></Say>; }
function Media({ api }: P) {
  usePool(api, 45); const [m, set] = useState<Med>('water');
  return <><Say><h1>{L('Ортаны ауыстырайық', 'Сменим среду')}</h1><p className="sx-f">sin α / sin γ = n₂ / n₁</p><p>{L('Сыну көрсеткіші неғұрлым үлкен болса, сәуле соғұрлым қатты бұрылады.', 'Чем больше показатель преломления, тем сильнее поворачивает луч.')}</p><Seg label={L('Орта', 'Среда')} items={[['water', L('Су', 'Вода')], ['glass', L('Шыны', 'Стекло')], ['diamond', L('Алмаз', 'Алмаз')]]} value={m} onPick={(x) => { set(x); api.p.medium(x); }} /><p className="sx-res">n = {String(N[m]).replace('.', ',')}; υ ≈ {Math.round(speed(N[m]))} 000 {L('км/с', 'км/с')}</p></Say><Angles api={api} /></>;
}
function Coin({ api }: P) { usePool(api, 45); return <><Say><h1>{L('Бассейн неге таяз көрінеді?', 'Почему бассейн кажется мельче?')}</h1><p>{L('Көз сәуле түзу келді деп қабылдайды. Сондықтан тиынды сәуленің жалғасынан, шын орнынан жоғары көреді.', 'Глаз считает, что луч пришёл по прямой. Поэтому видит монету на продолжении луча, выше её настоящего места.')}</p><p className="sx-res">{L('Тік қарағанда 2 м тереңдік шамамен 1,5 м болып көрінеді.', 'Если смотреть отвесно, глубина 2 м кажется примерно 1,5 м.')}</p><p>{L('Сондықтан таныс емес суға секіруге болмайды.', 'Поэтому нельзя нырять в незнакомом месте.')}</p></Say><Pin at="ghost">{L('Көрінетін орны', 'Кажущееся место')}</Pin><Pin at="coin" kind="side">{L('Шын орны', 'Настоящее место')}</Pin></>; }
function Below({ api }: P) {
  usePool(api, 25, 'water', true); const [a, set] = useState(25), tir = a > critical(N.water); useEffect(() => () => api.p.fromBelow(false), [api]);
  return <><Say><h1>{L('Енді судан ауаға', 'Теперь из воды в воздух')}</h1><p>{tir ? L('Сәуле судан шыға алмай қалды! Су беті айна сияқты: бұл – толық іштей шағылу.', 'Луч не может выйти из воды! Поверхность стала зеркалом: это полное внутреннее отражение.') : L('Сыну бұрышы енді түсу бұрышынан үлкен. Бұрышты арттыра беріңдер: сәуле қашан шықпай қалады?', 'Теперь угол преломления больше угла падения. Увеличивайте угол: когда луч не сможет выйти?')}</p><Slide label={L('Түсу бұрышы', 'Угол падения')} min={0} max={70} step={1} value={a} onChange={(x) => { set(x); api.p.set(x); }} out={`${a}°`} />{tir && <p className="sx-res">{L('Су үшін шекті бұрыш ≈ 49°', 'Предельный угол для воды ≈ 49°')}</p>}</Say><Pin at="a" kind="soft">{`${a}°`}</Pin>{!tir && <Pin at="g" kind="soft"><Num get={() => deg(api.p.g())} /></Pin>}</>;
}
const Fibre = () => <><Say><h1>{L('Интернет жарықпен жүреді', 'Интернет передаётся светом')}</h1><p>{L('Оптикалық талшықта жарық қабырғаға үлкен бұрышпен түсіп, толық шағылады. Сол күйі ондаған километр жол жүреді.', 'В оптоволокне свет падает на стенку под большим углом и полностью отражается. Так он проходит десятки километров.')}</p></Say><Pin at="wall">{L('Толық шағылу', 'Полное отражение')}</Pin></>;
function Task({ api }: P) {
  usePool(api, 45, 'glass'); const [o, set] = useState(false);
  return <><Say><h1>{L('Есепті тәжірибемен тексерейік', 'Проверим задачу опытом')}</h1><p>{L('Сәуле ауадан шыныға 45° бұрышпен түседі, n = 1,5. Сыну бұрышы қандай?', 'Луч падает из воздуха на стекло под углом 45°, n = 1,5. Каков угол преломления?')}</p>{o ? <p className="sx-res">sin γ = 0,707 / 1,5 ≈ {fx1(0.707 / 1.5, 2)}<br />γ ≈ 28°</p> : <Btn onClick={() => set(true)}>{L('Бұрышты өлшеу', 'Измерить угол')}</Btn>}</Say><Pin at="a" kind="soft">45°</Pin><Pin at="g" kind="soft">{o ? '28°' : 'γ = ?'}</Pin></>;
}
function End({ api }: P) { useEffect(() => { api.c.pour(true); }, [api]); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Қасықтың судағы бөлігінен шыққан сәуле су мен ауаның шекарасында сынады. Көз оны түзу келді деп қабылдап, қасықты басқа жерден көреді.', 'Лучи от подводной части ложки преломляются на границе воды и воздуха. Глаз считает их прямыми и видит ложку в другом месте.')} />; }
const Hw = ({ lesson }: P) => <HomeOf of={lesson} />;
const STEPS: Step<Api>[] = [{ cam: 'cup', View: Ask }, { cam: 'ray', View: Ray }, { cam: 'front', View: Front }, { cam: 'ray', View: Media }, { cam: 'coin', View: Coin }, { cam: 'below', View: Below }, { cam: 'fibre', View: Fibre }, { cam: 'ray', View: Task }, { cam: 'cup', View: End }, { cam: 'cup', View: Hw }];
export default function Refraction(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['8:58'].steps} />; }
