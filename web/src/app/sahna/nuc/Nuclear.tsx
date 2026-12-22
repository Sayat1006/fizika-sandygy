import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, fx1, useFrame, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildChain, buildNucleus, buildReactor, buildTrain } from './worlds';

/* 9-сынып, №63: Ауыр ядролардың бөлінуі, тізбекті реакция, реактор. Мазмұны — materials/decks/9-63.json */
const SHOTS: Record<string, Shot> = {
  train: { w: 't', p: [0.4, 2.7, 13], at: [2.8, 1.9, 0], shift: 0.17 },
  nuc: { w: 'n', p: [0, 1.6, 20.5], at: [0, 0, 0], shift: 0.21 },
  chain: { w: 'c', p: [0, 2.5, 19], at: [0, 0, 0], shift: 0.21 },
  react: { w: 'r', p: [0.4, 2.2, 21], at: [1.3, 0.7, 0], shift: 0.21 },
  live: { w: 'r', p: [0, 1.8, 18], at: [0.6, 1.1, 0], shift: 0.22, fx: { live: 1 } },
};
type Api = { t: ReturnType<typeof buildTrain>; n: ReturnType<typeof buildNucleus>; c: ReturnType<typeof buildChain>; r: ReturnType<typeof buildReactor> };
const make = (): Stage<Api> => { const t = buildTrain(), n = buildNucleus(), c = buildChain(), r = buildReactor(); return { worlds: { t, n, c, r }, shots: SHOTS, api: { t, n, c, r } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const Q = () => L('1 кг уран 36 вагон көмірді қалай алмастырады?', 'Как 1 кг урана заменяет 36 вагонов угля?');
const Ask = ({ lesson }: P) => <><Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /></Say><Pin at="u">{L('Уран', 'Уран')}</Pin><Pin at="coal">{L('Көмір', 'Уголь')}</Pin></>;
function Split({ api }: P) {
  const [go, set] = useState(false), [d, setD] = useState(false); useEffect(() => { api.n.reset(); return () => api.n.reset(); }, [api]); useFrame(() => { if (go && !d && api.n.done()) setD(true); });
  return <><Say><h1>{L('Уран-235 ядросы', 'Ядро урана-235')}</h1><p>{go ? L('Ядро нейтронды жұтып, созылып, екі сыныққа бөлінеді. Жаңа нейтрондар ұшып шығады.', 'Ядро поглощает нейтрон, вытягивается и делится на два осколка. Вылетают новые нейтроны.') : L('Ядрода 92 протон, 143 нейтрон бар. Оған бір нейтрон жіберейік.', 'В ядре 92 протона и 143 нейтрона. Отправим в него один нейтрон.')}</p>{!go ? <Btn onClick={() => { set(true); api.n.shoot(false); }}>{L('Нейтрон жіберу', 'Отправить нейтрон')}</Btn> : d && <><p className="sx-res">{L('2–3 нейтрон және шамамен 200 МэВ энергия', '2–3 нейтрона и около 200 МэВ энергии')}</p><Btn onClick={() => { set(false); setD(false); api.n.reset(); }}>{L('Қайталау', 'Повторить')}</Btn></>}</Say>{!go && <Pin at="nuc">²³⁵U</Pin>}{d && <><Pin at="a">{L('Сынық', 'Осколок')}</Pin><Pin at="b" kind="wide">{L('Сынық', 'Осколок')}</Pin></>}</>;
}
function Slow({ api }: P) {
  const [v, set] = useState<'fast' | 'slow' | null>(null); useEffect(() => { api.n.reset(); return () => api.n.reset(); }, [api]);
  return <><Say><h1>{L('Қай нейтрон тиімдірек?', 'Какой нейтрон эффективнее?')}</h1><p>{v === 'fast' ? L('Жылдам нейтрон көбіне ядроны бөлмей өтіп кетеді.', 'Быстрый нейтрон чаще всего пролетает, не вызвав деления.') : v === 'slow' ? L('Баяу нейтронды ядро оңай ұстайды да, бөлінеді. Сондықтан реакторда нейтрондарды су немесе графит баяулатады.', 'Медленный нейтрон ядро захватывает легко и делится. Поэтому в реакторе нейтроны замедляют водой или графитом.') : L('Жылдамы ма, баяуы ма? Алдымен болжаңдар.', 'Быстрый или медленный? Сначала предположите.')}</p><Seg label={L('Нейтрон', 'Нейтрон')} items={[['fast', L('Жылдам', 'Быстрый')], ['slow', L('Баяу', 'Медленный')]]} value={v} onPick={(x) => { set(x); api.n.shoot(x === 'fast'); }} /></Say><Pin at="n" kind="soft">{v ? 'n' : ''}</Pin></>;
}
function Count({ api }: P) { return <p className="sx-res">{L('Бөлінген ядро: ', 'Разделилось ядер: ')}<Num get={() => { const [n, a] = api.c.count(); return `${n} / ${a}`; }} /></p>; }
function Chain({ api }: P) {
  const [go, set] = useState(false); useEffect(() => { api.c.piece(true); }, [api]);
  return <Say><h1>{L('Бір нейтрон бәрін бастайды', 'Всё начинает один нейтрон')}</h1><p>{L('Әр бөлінуден 2–3 нейтрон шығады, олар келесі ядроларды бөледі. Бұл – тізбекті реакция.', 'Каждое деление даёт 2–3 нейтрона, они делят следующие ядра. Это цепная реакция.')}</p><Btn onClick={() => { set(true); api.c.go(); }}>{go ? L('Қайта бастау', 'Запустить снова') : L('Нейтрон жіберу', 'Отправить нейтрон')}</Btn><Count api={api} /></Say>;
}
function Mass({ api }: P) {
  const [m, set] = useState<'s' | 'b'>('s'); useEffect(() => { api.c.piece(false); }, [api]);
  return <Say><h1>{L('Кішкене кесек неге жарылмайды?', 'Почему малый кусок не взрывается?')}</h1><p>{m === 's' ? L('Нейтрондардың көбі сыртқа ұшып кетеді, реакция сөнеді: k < 1.', 'Большинство нейтронов вылетает наружу, реакция затухает: k < 1.') : L('Нейтрондар жолында ядро кездестіріп үлгереді, реакция өрістейді: k > 1.', 'Нейтроны успевают встретить ядра, реакция нарастает: k > 1.')}</p><Seg label={L('Кесек', 'Кусок')} items={[['s', L('Кіші', 'Малый')], ['b', L('Үлкен', 'Большой')]]} value={m} onPick={(x) => { set(x); api.c.piece(x === 'b'); }} /><Btn onClick={() => api.c.go()}>{L('Нейтрон жіберу', 'Отправить нейтрон')}</Btn><Count api={api} /><p>{L('Реакция өздігінен жүретін ең аз масса – критикалық масса.', 'Наименьшая масса, при которой реакция поддерживается, — критическая.')}</p></Say>;
}
function Reactor({ api }: P) { useEffect(() => { api.r.init(); }, [api]); return <><Say><h1>{L('Ядролық реактор', 'Ядерный реактор')}</h1><p>{L('Отын – уран. Су нейтрондарды баяулатады әрі жылуды алып шығады. Бор мен кадмий стерженьдері артық нейтронды жұтады. Сыртында – қорғаныс қабырғасы.', 'Топливо — уран. Вода замедляет нейтроны и уносит тепло. Стержни из бора и кадмия поглощают лишние нейтроны. Снаружи — защитная стена.')}</p></Say><Pin at="fuel" kind="wide">{L('Отын', 'Топливо')}</Pin><Pin at="rod" kind="side">{L('Басқарушы стерженьдер', 'Управляющие стержни')}</Pin><Pin at="water" kind="soft">{L('Су', 'Вода')}</Pin><Pin at="out" kind="wide">{L('Жылу', 'Тепло')}</Pin></>; }
function Control({ api }: P) {
  const [x, set] = useState(0.5), [sc, setSc] = useState(false); useEffect(() => { api.r.init(); return () => api.r.init(); }, [api]); useFrame(() => { if (sc !== api.r.scram()) setSc(api.r.scram()); });
  return <Say><h1>{L('Реакторды өзің басқар', 'Управляй реактором')}</h1><p>{sc ? L('Қуат асып кетті! Апаттық қорғаныс стерженьдерді түсірді.', 'Мощность превышена! Аварийная защита опустила стержни.') : L('Стерженьдерді көтерсе, қуат өседі, түсірсе, азаяды. Қуатты бірқалыпты ұстап көріңдер.', 'Поднять стержни — мощность растёт, опустить — падает. Удержите мощность постоянной.')}</p>{sc ? <Btn onClick={() => { set(0.5); api.r.init(); }}>{L('Қайта іске қосу', 'Запустить снова')}</Btn> : <Slide label={L('Стержень', 'Стержни')} min={0} max={1} step={0.05} value={x} onChange={(v) => { set(v); api.r.rods(v); }} />}<p className="sx-res">k = <Num get={() => fx1(api.r.k(), 2)} /><br />{L('Қуаты: ', 'Мощность: ')}<Num get={() => `${Math.round(api.r.power() * 100)}%`} /></p></Say>;
}
function Task() {
  const [o, set] = useState(false);
  return <><Say><h1>{L('Қанша вагон керек?', 'Сколько нужно вагонов?')}</h1><p>{L('1 кг уран 2500 т көмірдің энергиясын береді. Бір вагонға 70 т көмір сияды.', '1 кг урана даёт столько же энергии, сколько 2500 т угля. В вагон входит 70 т.')}</p>{o ? <><p className="sx-res">2500 / 70 ≈ 36 {L('вагон', 'вагонов')}</p><p>{L('Қазақстан уран өндіруден әлемде бірінші орында.', 'Казахстан занимает первое место в мире по добыче урана.')}</p></> : <Btn onClick={() => set(true)}>{L('Шешуін көрсету', 'Показать решение')}</Btn>}</Say><Pin at="u">1 кг</Pin><Pin at="coal">{o ? '36 × 70 т' : '2500 т'}</Pin></>;
}
function End({ api }: P) { useEffect(() => { api.r.init(); }, [api]); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={L('Реактордағы энергия қайдан шығады және оны қалай басқарады?', 'Откуда берётся энергия в реакторе и как ею управляют?')} a={L('Уран ядролары бөлінгенде энергия шығады. Нейтрондар реакцияны жалғастырады. Стерженьдер артық нейтронды жұтып, k = 1 күйінде ұстайды.', 'Энергия выделяется при делении ядер урана. Нейтроны продолжают реакцию. Стержни поглощают лишние нейтроны и удерживают k = 1.')} />; }
const Hw = ({ lesson }: P) => <HomeOf of={lesson} />;
const STEPS: Step<Api>[] = [{ cam: 'train', View: Ask }, { cam: 'nuc', View: Split }, { cam: 'nuc', View: Slow }, { cam: 'chain', View: Chain }, { cam: 'chain', View: Mass }, { cam: 'react', View: Reactor }, { cam: 'live', View: Control }, { cam: 'train', View: Task }, { cam: 'react', View: End }, { cam: 'train', View: Hw }];
export default function Nuclear(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['9:63'].steps} />; }
