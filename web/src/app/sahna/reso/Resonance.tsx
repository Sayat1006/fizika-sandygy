import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, fx1, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { DAMP, LEN, buildBridge, buildDrive, buildPend, buildSwing } from './worlds';
import { period } from './physics';

/* 9-сынып, №45: Еркін және еріксіз тербелістер, резонанс. Мазмұны — materials/decks/9-45.json */
const SHOTS: Record<string, Shot> = {
  bridge: { w: 'b', p: [0.2, 3, 15.5], at: [1.6, 0.7, 0], shift: 0.17 },
  swing: { w: 's', p: [0, 2.6, 13.5], at: [1.4, 2.7, 0], shift: 0.2 },
  pend: { w: 'p', p: [-1.6, 4.2, 16.5], at: [1.5, 3, 0], shift: 0.21 },
  drive: { w: 'd', p: [1.6, 4.6, 19], at: [2.8, 4, 0], shift: 0.21 },
};
type Api = { b: ReturnType<typeof buildBridge>; s: ReturnType<typeof buildSwing>; p: ReturnType<typeof buildPend>; d: ReturnType<typeof buildDrive> };
const make = (): Stage<Api> => { const b = buildBridge(), s = buildSwing(), p = buildPend(), d = buildDrive(); return { worlds: { b, s, p, d }, shots: SHOTS, api: { b, s, p, d } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const Q = () => L('Әскерлер көпірден неге сап түзеп өтпейді?', 'Почему солдаты не идут по мосту в ногу?');
function Ask({ api, lesson }: P) { useEffect(() => { api.b.march(false); }, [api]); return <Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /></Say>; }
function Swing({ api }: P) {
  const [m, set] = useState<'1' | '2' | null>(null); useEffect(() => { api.s.mode(0); return () => api.s.mode(0); }, [api]);
  return <><Say><h1>{L('Әткеншекті қалай биік тербелтеміз?', 'Как раскачать качели выше?')}</h1><p>{m === '1' ? L('Әр ретте әткеншек кері қайтқан сәтте итереді. Күш аз, бірақ тербеліс біртіндеп өседі.', 'Толкает каждый раз, когда качели возвращаются. Сила мала, но размах постепенно растёт.') : m === '2' ? L('Кейде әткеншек қарсы келе жатқанда итереді. Итеру оны тежейді, тербеліс өспейді.', 'Иногда толкает навстречу качелям. Толчок тормозит их, размах не растёт.') : L('Екі жағдайда да бірдей күшпен итереді. Қайсысында биік ұшады?', 'Сила толчка одинакова. Когда качели взлетят выше?')}</p><Seg label={L('Итеру', 'Толчки')} items={[['1', L('Ырғаққа сай', 'В ритм')], ['2', L('Ырғақсыз', 'Не в ритм')]]} value={m} onPick={(x) => { set(x); api.s.mode(+x); }} /><p className="sx-res">{L('Ауытқу бұрышы: ', 'Угол отклонения: ')}<Num get={() => `${Math.round(api.s.deg())}°`} /></p></Say></>;
}
const T = (i: number) => `T = ${fx1(period(LEN[i]))} ${L('с', 'с')}`;
function Own({ api }: P) {
  const [go, set] = useState(false); useEffect(() => { api.p.free(); api.p.still(); }, [api]);
  return <><Say><h1>{L('Әр маятниктің өз жиілігі бар', 'У каждого маятника своя частота')}</h1><p>{L('Бәрін бірдей бұрып, бір сәтте жібереміз. Қысқа маятник жиі, ұзыны сирек тербеледі. Сыртқы күш жоқ, сондықтан тербеліс біртіндеп өшеді.', 'Отклоним все одинаково и отпустим. Короткий качается чаще, длинный реже. Внешней силы нет, поэтому колебания затухают.')}</p><Btn onClick={() => { set(true); api.p.free(); }}>{go ? L('Қайта жіберу', 'Отпустить снова') : L('Жіберу', 'Отпустить')}</Btn><p className="sx-res">{L('Меншікті жиілік: f₀ = 1 / T', 'Собственная частота: f₀ = 1 / T')}</p></Say><Pin at="p0" kind="soft">{T(0)}</Pin><Pin at="p1" kind="soft">{T(1)}</Pin><Pin at="p3" kind="soft">{T(3)}</Pin></>;
}
function Forced({ api }: P) {
  const [f, set] = useState(0.5); useEffect(() => { api.d.all(false); api.d.damp('low'); api.d.freq(0.5); }, [api]); const near = Math.abs(f - 1) < 0.03;
  return <><Say><h1>{L('Қозғалтқыш жүкті тербелтеді', 'Мотор раскачивает груз')}</h1><p>{near ? L('Қозғалтқыш жиілігі жүктің меншікті жиілігіне тең. Амплитуда күрт өсті, бұл – резонанс.', 'Частота мотора равна собственной частоте груза. Амплитуда резко выросла — это резонанс.') : L('Жүк қозғалтқыштың жиілігімен тербеледі. Бұл – еріксіз тербеліс. Жиілікті өзгертіп, ең үлкен амплитуданы табыңдар.', 'Груз колеблется с частотой мотора. Это вынужденные колебания. Меняйте частоту и найдите наибольшую амплитуду.')}</p><Slide label={L('Жиілік', 'Частота')} min={0.3} max={1.8} step={0.05} value={f} onChange={(x) => { set(x); api.d.freq(x); }} out={`${fx1(f, 2)} Гц`} /><p className="sx-res">{L('Амплитуда: ', 'Амплитуда: ')}<Num get={() => `${fx1(api.d.cm())} см`} /></p></Say><Pin at="mot">{L('Қозғалтқыш', 'Мотор')}</Pin></>;
}
function Damp({ api }: P) {
  const [z, set] = useState<keyof typeof DAMP>('low'); useEffect(() => { api.d.all(true); api.d.damp('low'); api.d.freq(1); return () => api.d.all(false); }, [api]);
  return <><Say><h1>{L('Үйкеліс резонансты бәсеңдетеді', 'Трение ослабляет резонанс')}</h1><p>{L('Жиілік бірдей, f = f₀. Дискі тұтқыр сұйықта қозғалады. Сұйық неғұрлым тұтқыр болса, резонанс шыңы соғұрлым аласа әрі жалпақ.', 'Частота та же, f = f₀. Диск движется в вязкой жидкости. Чем она гуще, тем ниже и шире резонансный пик.')}</p><Seg label={L('Үйкеліс', 'Трение')} items={[['low', L('Аз', 'Малое')], ['mid', L('Орташа', 'Среднее')], ['high', L('Көп', 'Большое')]]} value={z} onPick={(x) => { set(x); api.d.damp(x); }} /><p className="sx-res">{L('Амплитуда: ', 'Амплитуда: ')}<Num get={() => `${fx1(api.d.cm())} см`} /></p></Say></>;
}
function Guess({ api }: P) {
  const [go, set] = useState(false); useEffect(() => { api.p.free(); api.p.still(); }, [api]);
  return <><Say><h1>{L('Қызыл шар кімді тербелтеді?', 'Кого раскачает красный шар?')}</h1><p>{go ? L('Ұзындығы бірдей сары шар ғана қатты тербелді, өйткені меншікті жиіліктері тең. Радио да толқынды осылай таңдайды.', 'Сильно раскачался только жёлтый шар той же длины: их собственные частоты равны. Так же радио выбирает волну.') : L('Бәрі бір жіпке ілінген. Тек қызыл шарды тербелтеміз. Қайсысы оған ілеседі? Болжаңдар.', 'Все висят на одной нити. Качнём только красный. Какой шар ответит? Предположите.')}</p><Btn onClick={() => { set(true); api.p.drive(); }}>{go ? L('Қайталау', 'Повторить') : L('Қызыл шарды жіберу', 'Отпустить красный')}</Btn></Say><Pin at="p4" kind="soft">{L('Қызыл', 'Красный')}</Pin></>;
}
function Bridge({ api }: P) {
  const [m, set] = useState<'free' | 'step'>('free'); useEffect(() => { api.b.march(false); return () => api.b.march(false); }, [api]);
  return <Say><h1>{L('Көпір үстіндегі тәжірибе', 'Опыт на мосту')}</h1><p>{m === 'free' ? L('Әркім өз адымымен жүреді. Итерулер бірін-бірі өшіреді, көпір тыныш тұр.', 'Каждый идёт своим шагом. Толчки гасят друг друга, мост спокоен.') : L('Адым жиілігі көпірдің меншікті жиілігіне тең келді. Әр қадам тербелісті күшейте береді.', 'Частота шагов совпала с собственной частотой моста. Каждый шаг усиливает колебания.')}</p><Seg label={L('Адым', 'Шаг')} items={[['free', L('Еркін адым', 'Вольный шаг')], ['step', L('Сап түзеп', 'В ногу')]]} value={m} onPick={(x) => { set(x); api.b.march(x === 'step'); }} /><p className="sx-res">{L('Көпір ауытқуы: ', 'Отклонение моста: ')}<Num get={() => `${Math.round(api.b.amp() * 95)} см`} /></p></Say>;
}
function Task({ api }: P) {
  const [o, set] = useState(false); useEffect(() => { api.b.march(false); return () => api.b.march(false); }, [api]);
  return <Say><h1>{L('Есеп: қауіпті ме?', 'Задача: опасно ли это?')}</h1><p>{L('Көпірдің меншікті периоды 0,5 с. Топ секундына 2 қадам жасап, сап түзеп келеді.', 'Собственный период моста 0,5 с. Группа идёт в ногу, делая 2 шага в секунду.')}</p>{o ? <p className="sx-res">f₀ = 1 / 0,5 = 2 Гц<br />{L('f = f₀, резонанс болады. Қауіпті!', 'f = f₀, будет резонанс. Опасно!')}</p> : <Btn onClick={() => { set(true); api.b.march(true); }}>{L('Шешуін көрсету', 'Показать решение')}</Btn>}</Say>;
}
function End({ api }: P) { useEffect(() => { api.b.march(false); }, [api]); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={Q()} a={L('Адым жиілігі көпірдің меншікті жиілігімен сәйкес келсе, резонанс болады. Көпір барған сайын қатты тербеліп, қирауы мүмкін. Сондықтан көпірде еркін адыммен жүреді.', 'Если частота шагов совпадёт с собственной частотой моста, возникнет резонанс. Мост раскачается и может разрушиться. Поэтому по мосту идут вольным шагом.')} />; }
const Hw = ({ lesson }: P) => <HomeOf of={lesson} />;
const STEPS: Step<Api>[] = [{ cam: 'bridge', View: Ask }, { cam: 'swing', View: Swing }, { cam: 'pend', View: Own }, { cam: 'drive', View: Forced }, { cam: 'drive', View: Damp }, { cam: 'pend', View: Guess }, { cam: 'bridge', View: Bridge }, { cam: 'bridge', View: Task }, { cam: 'bridge', View: End }, { cam: 'swing', View: Hw }];
export default function Resonance(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['9:45'].steps} />; }
