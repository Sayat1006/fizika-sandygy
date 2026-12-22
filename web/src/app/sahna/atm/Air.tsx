import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildAir, buildGlass, buildHouse, buildMagd, buildPeak, buildTorr } from './worlds';
import { mmHg, pressure } from './physics';

/* 7-сынып, №41: Атмосфералық қысым. Мазмұны — materials/decks/7-41.json */
const SHOTS: Record<string, Shot> = {
  glass: { w: 'g', p: [0.2, 4, 15], at: [1.3, 3, 0], shift: 0.19 },
  arrows: { w: 'g', p: [0.6, 3.1, 11.5], at: [1.3, 3, 0], shift: 0.2, fx: { arr: 1 } },
  air: { w: 'a', p: [0.2, 1.7, 14], at: [1.5, 3.4, 0], shift: 0.2 },
  torr: { w: 't', p: [0.6, 4.2, 15.5], at: [1.5, 3, 0], shift: 0.2, fx: { arr: 1 } },
  house: { w: 'h', p: [-0.6, 3, 20], at: [2.4, 4.4, 0], shift: 0.17 },
  peak: { w: 'p', p: [1.2, 5, 18.5], at: [3, 3.7, -3], shift: 0.17 },
  magd: { w: 'm', p: [0.6, 2.4, 15], at: [1.9, 1.9, 0], shift: 0.23 },
};
type Api = { g: ReturnType<typeof buildGlass>; t: ReturnType<typeof buildTorr>; p: ReturnType<typeof buildPeak>; m: ReturnType<typeof buildMagd> };
const make = (): Stage<Api> => { const g = buildGlass(), a = buildAir(), t = buildTorr(), h = buildHouse(), p = buildPeak(), m = buildMagd(); return { worlds: { g, a, t, h, p, m }, shots: SHOTS, api: { g, t, p, m } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const Q = () => L('Төңкерілген стақаннан су неге төгілмейді?', 'Почему вода не выливается из перевёрнутого стакана?');
const useGlass = (api: Api) => useEffect(() => { api.g.reset(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

function Ask({ api, lesson }: P) {
  const [off, set] = useState(false); useEffect(() => { api.g.start(); return () => api.g.reset(); }, [api]);
  return <><Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /><Btn onClick={() => { set(!off); if (off) api.g.start(); else api.g.take(); }}>{off ? L('Қайта толтыру', 'Наполнить снова') : L('Қағазды алып тастау', 'Убрать бумагу')}</Btn></Say>{!off && <Pin at="card" kind="side">{L('Қағаз', 'Бумага')}</Pin>}</>;
}
const Ocean = () => <><Say><h1>{L('Біз ауа мұхитының түбінде тұрамыз', 'Мы живём на дне воздушного океана')}</h1><p>{L('Жерді ауа қабаты қоршап тұр, бұл – атмосфера. Ауаның да салмағы бар. Ол өзінің астындағының бәрін басады. Төменде ауа тығыз, биікте сирек.', 'Землю окружает слой воздуха — атмосфера. У воздуха есть вес, и он давит на всё, что под ним. Внизу воздух плотный, наверху разрежённый.')}</p><p className="sx-res">{L('1 м² үстінде шамамен 10 т ауа бар', 'Над 1 м² — около 10 т воздуха')}</p></Say><Pin at="one" kind="side">1 м²</Pin><Pin at="top" kind="side">{L('Ауа бағаны', 'Столб воздуха')}</Pin></>;
function Forces({ api }: P) { useGlass(api); return <><Say><h1>{L('Қағазды кім ұстап тұр?', 'Что держит бумагу?')}</h1><p>{L('Биіктігі 10 см су қағазды 1 кПа қысыммен төмен басады. Ауа оны астынан шамамен 100 кПа қысыммен жоғары итереді. Ауа жеңеді.', 'Вода высотой 10 см давит на бумагу вниз с давлением 1 кПа. Воздух снизу толкает её вверх с давлением около 100 кПа. Побеждает воздух.')}</p></Say><Pin at="wat" kind="left">{L('Су: 1 кПа', 'Вода: 1 кПа')}</Pin><Pin at="air" kind="left">{L('Ауа: 100 кПа', 'Воздух: 100 кПа')}</Pin></>; }
function Torr({ api }: P) {
  const [o, set] = useState(false), [a, setA] = useState(0); useEffect(() => { api.t.full(); return () => api.t.set(); }, [api]);
  return <><Say><h1>{L('Торричелли тәжірибесі, 1643 жыл', 'Опыт Торричелли, 1643 год')}</h1>{!o ? <><p>{L('Ұзындығы 1 м түтікке сынап толтырып, ыдысқа төңкерді. Енді аузын ашамыз. Сынап түгел ағып кете ме?', 'Трубку длиной 1 м наполнили ртутью и опрокинули в чашу. Откроем её. Вытечет ли вся ртуть?')}</p><Btn onClick={() => { set(true); api.t.open(); }}>{L('Түтіктің аузын ашу', 'Открыть трубку')}</Btn></> : <><p>{L('Сынап 760 мм-де тоқтады. Ауа ыдыстағы сынапты басып, бағанды ұстап тұр. Түтікті еңкейтсек ше?', 'Ртуть остановилась на 760 мм. Воздух давит на ртуть в чаше и удерживает столб. А если наклонить трубку?')}</p><Slide label={L('Еңкейту', 'Наклон')} min={0} max={36} step={1} value={a} onChange={(x) => { setA(x); api.t.tilt(x); }} out={`${a}°`} /><p className="sx-res">{L('Биіктігі: ', 'Высота: ')}<Num get={() => `${Math.round(api.t.mm())} мм`} /></p></>}</Say>{o && <Pin at="vac" kind="wide">{L('Бос кеңістік', 'Пустота')}</Pin>}<Pin at="hg" kind="soft">{L('Сынап', 'Ртуть')}</Pin></>;
}
function House() {
  const [o, set] = useState(false);
  return <><Say><h1>{L('Сынаптың орнына су құйса ше?', 'А если вместо ртути взять воду?')}</h1><p>{o ? L('Су сынаптан 13,6 есе жеңіл, сондықтан бағаны 13,6 есе биік болады. Мұндай барометр үш қабатты үйдей болар еді.', 'Вода в 13,6 раза легче ртути, поэтому её столб в 13,6 раза выше. Такой барометр был бы с трёхэтажный дом.') : L('Ауа 760 мм сынап бағанын ұстап тұр. Ол қандай су бағанын ұстай алады? Болжаңдар.', 'Воздух удерживает 760 мм ртути. Какой столб воды он сможет удержать? Предположите.')}</p>{o ? <p className="sx-res">h = p / (ρg)<br />h = 101 300 / (1000 · 9,8) ≈ 10,3 м</p> : <Btn onClick={() => set(true)}>{L('Жауабын көрсету', 'Показать ответ')}</Btn>}</Say><Pin at="wat">{o ? L('Су: 10,3 м', 'Вода: 10,3 м') : L('Су: ?', 'Вода: ?')}</Pin><Pin at="hg">{L('Сынап: 0,76 м', 'Ртуть: 0,76 м')}</Pin></>;
}
function Peak({ api }: P) {
  const [h, set] = useState(0); useEffect(() => { api.p.alt(0); return () => api.p.alt(0); }, [api]); const mm = Math.round(mmHg(pressure(h * 1000)) / 5) * 5;
  return <><Say><h1>{L('Тауға көтерілейік', 'Поднимемся в горы')}</h1><p>{L('Биікте үстіңдегі ауа аз, сондықтан қысым да аз. Жабық қалтаның ішіндегі ауа сол күйі қалады да, қалта ісініп кетеді.', 'Чем выше, тем меньше воздуха над тобой и тем меньше давление. Воздух в закрытом пакете прежний, поэтому пакет раздувается.')}</p><Slide label={L('Биіктік', 'Высота')} min={0} max={7} step={0.1} value={h} onChange={(x) => { set(x); api.p.alt(x); }} out={`${Math.round(h * 1000)} м`} /><p className="sx-res">{L('Қысым: ', 'Давление: ')}≈ {mm} {L('мм сын. бағ.', 'мм рт. ст.')}</p></Say><Pin at="top" kind="wide">{L('Хан Тәңірі, 7010 м', 'Хан-Тенгри, 7010 м')}</Pin></>;
}
function Magd({ api }: P) {
  const [m, set] = useState<'1' | '2' | null>(null); useEffect(() => { api.m.mode(0); return () => api.m.mode(0); }, [api]);
  return <><Say><h1>{L('Магдебург жарты шарлары', 'Магдебургские полушария')}</h1><p>{m === '1' ? L('Ішінде ауа жоқ, сырттан ауа басып тұр. Екі топ бар күшімен тартса да, жарты шарлар ажырамайды.', 'Внутри воздуха нет, снаружи он давит. Обе команды тянут изо всех сил, но полушария не расходятся.') : m === '2' ? L('Ішіне ауа кірді. Іші мен сыртындағы қысым теңесті, шарлар оңай ажырады.', 'Внутрь вошёл воздух. Давление внутри и снаружи сравнялось, полушария легко разошлись.') : L('Екі жарты шарды беттестіріп, ішіндегі ауаны сорып алайық. Ажырата аламыз ба?', 'Соединим два полушария и откачаем воздух. Удастся ли их разнять?')}</p><Seg label={L('Ішіндегі ауа', 'Воздух внутри')} items={[['1', L('Ауаны сорып алу', 'Откачать воздух')], ['2', L('Ауа кіргізу', 'Впустить воздух')]]} value={m} onPick={(x) => { set(x); api.m.mode(+x); }} />{m === '1' && <p className="sx-res">{L('Радиусы 25 см болса, күш ≈ 20 кН', 'При радиусе 25 см сила ≈ 20 кН')}</p>}</Say></>;
}
function Task({ api }: P) { const [o, set] = useState(false); useEffect(() => { api.t.set(); }, [api]); return <><Say><h1>{L('Есеп: қалыпты қысым', 'Задача: нормальное давление')}</h1><p>{L('Сынаптың тығыздығы 13 600 кг/м³, бағанының биіктігі 0,76 м. Атмосфералық қысымды тап.', 'Плотность ртути 13 600 кг/м³, высота столба 0,76 м. Найдите атмосферное давление.')}</p>{o ? <p className="sx-res">p = ρgh<br />p = 13 600 · 9,8 · 0,76 ≈ 101 300 Па</p> : <Btn onClick={() => set(true)}>{L('Шешуін көрсету', 'Показать решение')}</Btn>}</Say><Pin at="lvl" kind="soft">0,76 м</Pin></>; }
function End({ api }: P) { useGlass(api); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Атмосфера қағазды астынан жоғары итереді. Оның қысымы стақандағы су қысымынан шамамен 100 есе көп, сондықтан қағаз да, су да түспейді.', 'Атмосфера толкает бумагу снизу вверх. Её давление примерно в 100 раз больше давления воды в стакане, поэтому не падают ни бумага, ни вода.')} />; }
function Hw({ api, lesson }: P) { useGlass(api); return <HomeOf of={lesson} />; }
const STEPS: Step<Api>[] = [{ cam: 'glass', View: Ask }, { cam: 'air', View: Ocean }, { cam: 'arrows', View: Forces }, { cam: 'torr', View: Torr }, { cam: 'house', View: House }, { cam: 'peak', View: Peak }, { cam: 'magd', View: Magd }, { cam: 'torr', View: Task }, { cam: 'glass', View: End }, { cam: 'glass', View: Hw }];
export default function Air(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['7:41'].steps} />; }
