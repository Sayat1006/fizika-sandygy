import { useEffect, useState } from 'react';
import { L } from '../../lib/i18n';
import type { Shot, Stage } from '../engine';
import Shell, { Answer, Btn, HomeOf, Num, Pin, Say, Seg, Slide, Sub, type Step } from '../Shell';
import { SCENES, type SceneProps } from '../scenes';
import { buildGround, buildRoom, buildSys, buildTree } from './worlds';

/* 8-сынып, №54: Жарықтың түзу сызықты таралу заңы; Күн мен Айдың тұтылуы. Мазмұны — materials/decks/8-54.json */
const SHOTS: Record<string, Shot> = {
  sky: { w: 'g', p: [0.6, 1.1, 8], at: [1.4, 5.2, -30], shift: 0.16 },
  room: { w: 'r', p: [-3.4, 3.7, 16.5], at: [0.1, 1.8, 0], shift: 0.19 },
  solar: { w: 's', p: [-3.6, 4.6, 15.5], at: [-2.6, 0, 0], shift: 0.2, fx: { cone: 1, orbit: 1 } },
  spot: { w: 's', p: [-6.6, 1.3, 4.6], at: [0, 0, 0], shift: 0.17, fx: { cone: 0.5 } },
  lunar: { w: 's', p: [2, 4.6, 16], at: [3, 0, 0], shift: 0.2, fx: { cone: 1, orbit: 1 } },
  tilt: { w: 's', p: [1.5, 2.8, 23], at: [0, 0, 0], shift: 0.2, fx: { cone: 0.7, orbit: 1, tilt: 1 } },
  tree: { w: 't', p: [3, 4.6, 25], at: [4.6, 4, 0], shift: 0.21 },
};
type Api = { g: ReturnType<typeof buildGround>; r: ReturnType<typeof buildRoom>; s: ReturnType<typeof buildSys>; t: ReturnType<typeof buildTree> };
const make = (): Stage<Api> => { const g = buildGround(), r = buildRoom(), s = buildSys(), t = buildTree(); return { worlds: { g, r, s, t }, shots: SHOTS, api: { g, r, s, t } }; };
type P = { api: Api; lesson?: SceneProps['lesson'] };
const on = (f: () => void) => useEffect(f, []); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/rules-of-hooks
const pct = (api: Api) => `${Math.round(api.g.part() * 100)}%`;
const Q = () => L('Күн күндіз неге сөніп қалды?', 'Почему Солнце погасло днём?');

function Ask({ api, lesson }: P) { on(() => { api.g.setNight(false); api.g.set(2.4, true); const x = setTimeout(() => api.g.set(0), 2500); return () => clearTimeout(x); }); return <Say><h1 className="sx-big">{Q()}</h1><Sub of={lesson} /></Say>; }
function Shadow({ api }: P) {
  const [r, set] = useState(0.05); on(() => api.r.setR(0.05));
  return <><Say><h1>{L('Жарық түзу сызықпен таралады', 'Свет распространяется прямолинейно')}</h1><p>{r < 0.12 ? L('Сондықтан доптың артына жарық жетпейді. Шағын көзде көлеңкенің шеті анық.', 'Поэтому за мяч свет не попадает. У маленького источника край тени чёткий.') : L('Көз үлкейсе, шетінде жартылай көлеңке пайда болады: онда көздің бір бөлігі ғана көрінеді.', 'У большого источника по краю появляется полутень: оттуда видна лишь часть источника.')}</p><Slide label={L('Көздің өлшемі', 'Размер источника')} min={0.05} max={0.55} value={r} onChange={(x) => { set(x); api.r.setR(x); }} /></Say>
    <Pin at="full" kind="soft">{L('Көлеңке', 'Тень')}</Pin>{r > 0.16 && <Pin at="half" kind="soft">{L('Жартылай', 'Полутень')}</Pin>}</>;
}
function Solar({ api }: P) {
  const [x, set] = useState(-0.7); on(() => { api.s.setLunar(false); api.s.setTilt(false); api.s.setPhi(-0.7); });
  return <><Say><h1>{L('Күн тұтылуы', 'Солнечное затмение')}</h1><p>{L('Айды жылжытып, оны Күн мен Жердің арасына қойыңдар. Көлеңкесі Жерге қашан түседі?', 'Передвиньте Луну между Солнцем и Землёй. Когда её тень попадёт на Землю?')}</p><Slide label={L('Ай', 'Луна')} min={-0.7} max={0.7} value={x} onChange={(q) => { set(q); api.s.setPhi(q); }} />{Math.abs(x) < 0.16 && <p className="sx-res">{L('Жаңа ай: Күн – Ай – Жер бір түзуде.', 'Новолуние: Солнце – Луна – Земля на одной прямой.')}</p>}</Say><Pin at="moon">{L('Ай', 'Луна')}</Pin><Pin at="earth">{L('Жер', 'Земля')}</Pin></>;
}
function Spot({ api }: P) { on(() => { api.s.setLunar(false); api.s.setTilt(false); api.s.setPhi(0.03); }); return <><Say><h1>{L('Неге бәрі бірдей көрмейді?', 'Почему видят не все?')}</h1><p>{L('Айдың толық көлеңкесі Жердің кішкене ғана бөлігіне түседі. Сол жерде Күн толық жабылады. Жартылай көлеңкеде Күннің бір бөлігі көрінеді, ал одан тыс жерде тұтылу жоқ.', 'Полная тень Луны покрывает лишь малую часть Земли. Там Солнце закрыто целиком. В полутени видна часть Солнца, а за её пределами затмения нет.')}</p></Say><Pin at="spot" kind="wide">{L('Толық көлеңке', 'Полная тень')}</Pin></>; }
function Watch({ api }: P) {
  const [d, set] = useState(1.6); on(() => { api.g.setNight(false); api.g.set(1.6, true); });
  return <><Say><h1>{L('Жерден қалай көрінеді?', 'Как это видно с Земли?')}</h1><p>{L('Толық тұтылуда аспан қараңғыланып, жұлдыздар мен Күннің тәжі көрінеді.', 'При полном затмении небо темнеет, видны звёзды и солнечная корона.')}</p><Slide label={L('Ай', 'Луна')} min={-1.6} max={1.6} value={-d} onChange={(x) => { set(-x); api.g.set(-x); }} /><p className="sx-res">{L('Күн жабылды: ', 'Солнце закрыто: ')}<Num get={() => pct(api)} /></p><p>{L('Күнге арнайы сүзгісіз қарауға болмайды: көзді күйдіреді.', 'Смотреть на Солнце без специального фильтра нельзя: оно обжигает глаза.')}</p></Say></>;
}
function Lunar({ api }: P) {
  const [x, set] = useState(-0.6); on(() => { api.s.setLunar(true); api.s.setTilt(false); api.s.setPhi(Math.PI - 0.6); return () => api.s.setLunar(false); });
  return <><Say><h1>{L('Ай тұтылуы', 'Лунное затмение')}</h1><p>{L('Енді Жер ортада. Айды Жердің көлеңкесіне кіргізіңдер.', 'Теперь Земля посередине. Проведите Луну через тень Земли.')}</p><Slide label={L('Ай', 'Луна')} min={-0.6} max={0.6} value={x} onChange={(q) => { set(q); api.s.setPhi(Math.PI + q); }} />{Math.abs(x) < 0.13 && <p className="sx-res">{L('Толған ай қызарады: Жер атмосферасы сәулені бұрып, көбіне қызыл жарықты өткізеді. Мұны түн болып тұрған жартышардың бәрі көреді.', 'Полная Луна краснеет: атмосфера Земли преломляет лучи и пропускает в основном красный свет. Это видит всё ночное полушарие.')}</p>}</Say><Pin at="moon">{L('Ай', 'Луна')}</Pin></>;
}
function Tilt({ api }: P) {
  const [g, set] = useState<'flat' | 'tilt'>('flat'); on(() => { api.s.setLunar(false); api.s.setTilt(false); api.s.spin(true); return () => { api.s.spin(false); api.s.setTilt(false); }; });
  return <><Say><h1>{L('Тұтылу неге ай сайын болмайды?', 'Почему затмения не каждый месяц?')}</h1><p>{g === 'flat' ? L('Орбита көлбеу болмаса, көлеңке ай сайын Жерге түсер еді.', 'Если бы орбита не была наклонена, тень падала бы на Землю каждый месяц.') : L('Шындығында Ай орбитасы шамамен 5° көлбеу. Көлеңке көбіне Жердің үстінен не астынан өтіп кетеді.', 'На самом деле орбита Луны наклонена примерно на 5°. Обычно тень проходит выше или ниже Земли.')}</p><Seg label={L('Орбита', 'Орбита')} items={[['flat', L('Көлбеусіз', 'Без наклона')], ['tilt', L('Шын орбита', 'Реальная орбита')]]} value={g} onPick={(x) => { set(x); api.s.setTilt(x === 'tilt'); }} />{g === 'tilt' && <p>{L('Көрінуі үшін көлбеуі мен өлшемдер үлкейтілген.', 'Наклон и размеры увеличены для наглядности.')}</p>}</Say><Pin at="moon">{L('Ай', 'Луна')}</Pin></>;
}
function Task() {
  const [o, set] = useState(false);
  return <><Say><h1>{L('Ағаштың биіктігін көлеңкесінен табайық', 'Найдём высоту дерева по тени')}</h1><p>{L('Адамның бойы 1,6 м, көлеңкесі 2 м. Ағаштың көлеңкесі 12 м.', 'Рост человека 1,6 м, его тень 2 м. Тень дерева 12 м.')}</p>{o ? <p className="sx-res">H / 12 = 1,6 / 2<br />H = 9,6 м</p> : <Btn onClick={() => set(true)}>{L('Шешуін көрсету', 'Показать решение')}</Btn>}</Say><Pin at="tree">{o ? '9,6 м' : 'H = ?'}</Pin><Pin at="man">1,6 м</Pin><Pin at="sh1">12 м</Pin></>;
}
function End({ api }: P) { on(() => { api.g.setNight(true); api.g.set(1.5, true); const x = setTimeout(() => api.g.set(0), 1500); return () => { clearTimeout(x); api.g.setNight(false); }; }); return <Answer title={L('Енді өздерің жауап беріңдер', 'Теперь ответьте сами')} q={L('Неге Ай тұтылуын Күн тұтылуынан жиі көреміз?', 'Почему лунное затмение мы видим чаще, чем солнечное?')} a={L('Ай тұтылуын Жердің түнгі жартышарының бәрі көреді. Ал Айдың толық көлеңкесі Жерге тар жолақ болып қана түседі.', 'Лунное затмение видно со всего ночного полушария. А полная тень Луны ложится на Землю лишь узкой полосой.')} />; }
function Hw({ api, lesson }: P) { on(() => { api.g.setNight(false); api.g.set(0, true); }); return <HomeOf of={lesson} />; }

const STEPS: Step<Api>[] = [{ cam: 'sky', View: Ask }, { cam: 'room', View: Shadow }, { cam: 'solar', View: Solar }, { cam: 'spot', View: Spot }, { cam: 'sky', View: Watch }, { cam: 'lunar', View: Lunar }, { cam: 'tilt', View: Tilt }, { cam: 'tree', View: Task }, { cam: 'sky', View: End }, { cam: 'sky', View: Hw }];
export default function Eclipse(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={SCENES['8:54'].steps} />; }
