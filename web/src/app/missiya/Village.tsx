import { useEffect, useReducer, useState } from 'react';
import { L } from '../lib/i18n';
import Shell, { Answer, Btn, Home, Pin, Say, fx1, useEngine, type Step } from '../sahna/Shell';
import type { SceneProps } from '../sahna/scenes';
import { SQ, STREETS, run } from './ohm';
import { play } from './sound';
import { make, type Api } from './village';
import './missiya.css';

/* Миссия-сабақ, 8-сынып №37 «Ом заңы»: сынып түнгі ауылға жарық береді. Жауаптың дұрысын мұғалім емес, шамның өзі көрсетеді. */
type P = { api: Api; next: () => void };
const num = (x: number, big = 1e5) => (x > big ? L('1000-нан көп', 'больше 1000') : fx1(x, x < 0.1 ? 2 : x < 10 && Math.abs(x * 10 - Math.round(x * 10)) > 0.01 ? 2 : x % 1 ? 1 : 0));
const NAMES = [L('Мектеп көшесі', 'Школьная улица'), L('Емхана көшесі', 'Больничная улица'), L('Киіз үй көшесі', 'Улица юрт'), L('Бау көшесі', 'Садовая улица')];
const grp = (i: number) => L(`${i + 1}-топ`, `Группа ${i + 1}`);
const TASK = [
  L('Станция көшеге 36 В береді. Шамдар 2 А токта қалыпты жанады. Көше тізбегінің кедергісін қандай ету керек?', 'Станция подаёт на улицу 36 В. Лампы нормально горят при токе 2 А. Каким сделать сопротивление цепи улицы?'),
  L('Көше тізбегінің кедергісі 15 Ом. Шамдар 2 А токта қалыпты жанады. Станция қандай кернеу беруі керек?', 'Сопротивление цепи улицы 15 Ом. Лампы нормально горят при токе 2 А. Какое напряжение должна подать станция?'),
  L('Станция көшеге 24 В береді. Шамдар 400 мА токта қалыпты жанады. Көше тізбегінің кедергісін қандай ету керек?', 'Станция подаёт на улицу 24 В. Лампы нормально горят при токе 400 мА. Каким сделать сопротивление цепи улицы?'),
  L('Кеше станция 9 В бергенде, ток 0,5 А болып, шамдар әлсіз жанды. Қалыпты ток – 2 А. Станция қандай кернеу беруі керек?', 'Вчера станция подала 9 В, ток был 0,5 А, и лампы горели слабо. Нормальный ток — 2 А. Какое напряжение нужно подать?'),
].map((t) => t.replace(/(\d) (?=(В|А|мА|Ом)(?![а-яәіңғүұқөһ]))/gi, '$1\u00a0').replace(' – ', '\u00a0– '));
const Meters = ({ U, R, I }: { U?: number; R?: number; I: number | null }) => <div className="ms-m">{U !== undefined && <p><span>{L('Кернеу', 'Напряжение')}</span><b>{num(U)} В</b></p>}{R !== undefined && <p><span>{L('Кедергі', 'Сопротивление')}</span><b>{num(R)} Ом</b></p>}<p><span>{L('Ток', 'Ток')}</span><b className="hot">{I === null ? '?' : `${num(I, 1000)} А`}</b></p></div>;
const useSq = (api: Api, U: number, R: number) => useEffect(() => { api.sq(U, R); }, []); // eslint-disable-line react-hooks/exhaustive-deps

function Alarm({ api }: P) {
  useSq(api, SQ.U, SQ.stuck); const [g, set] = useState(-1);
  const o = [L('Кернеу жетпейді', 'Не хватает напряжения'), L('Кедергі тым үлкен', 'Слишком большое сопротивление'), L('Шамдар күйіп кеткен', 'Лампы сгорели')];
  return <><Say><h1 className="sx-big">{L('Ауыл қараңғыда қалды', 'Село осталось без света')}</h1><p>{L('Диспетчер: «Станция кернеу беріп тұр, сымдар бүтін. Бірақ бірде-бір шам жанбайды. Көмектесіңдерші!»', 'Диспетчер: «Станция подаёт напряжение, провода целы. Но не горит ни одна лампа. Помогите!»')}</p>
    {g < 0 ? <><p className="sx-res">{L('Себебі неде деп ойлайсыңдар?', 'Как думаете, в чём причина?')}</p><div className="ms-col">{o.map((x, i) => <button type="button" key={x} onClick={() => set(i)}>{x}</button>)}</div></>
      : <><Meters U={SQ.U} R={SQ.stuck} I={SQ.U / SQ.stuck} /><p>{g === 1 ? L('Дәл таптыңдар. ', 'Верно. ') : L('Аспаптарға қарайық. ', 'Посмотрим на приборы. ')}{L('Алаңдағы реттегіш тотығып, кедергісі 1200 Ом болып кеткен. Ток өте аз. Ал кедергі қандай болуы керек? Соны анықтайық.', 'Регулятор на площади окислился, его сопротивление выросло до 1200 Ом. Ток слишком мал. А каким должно быть сопротивление? Выясним.')}</p></>}</Say>
    <Pin at="plant">{L('Күн станциясы', 'Солнечная станция')}</Pin></>;
}
/** Тәжірибе: алдымен болжайды, сосын қосады; өлшегені кестеге жиналады */
function Try({ api, kind }: P & { kind: 'up' | 'dn' }) {
  const up = kind === 'up', all = up ? [6, 12, 18, 24] : [48, 24, 12], rows = api.mem[kind], [, re] = useReducer((x: number) => x + 1, 0);
  const put = (x: number) => { if (up) api.sq(x, 12); else api.sq(SQ.U, x); if (!rows.includes(x)) rows.push(x); re(); };
  useEffect(() => { const x = rows[rows.length - 1]; if (x === undefined) api.sq(0, 12); else if (up) api.sq(x, 12); else api.sq(SQ.U, x); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = rows.length > 0, end = rows.length === all.length;
  return <><Say><h1>{up ? L('Кернеуді өзгертіп көрейік', 'Меняем напряжение') : L('Енді кедергіні өзгертейік', 'Теперь меняем сопротивление')}</h1>
    <p>{up ? L('Жаңа реттегіш қойдық, кедергі 12 Ом. Мәнін таңдап, шамдарға қараңдар. Келесі токты алдын ала айтып көріңдер.', 'Поставили новый регулятор, сопротивление 12 Ом. Выбирайте значение и смотрите на лампы. Следующий ток попробуйте назвать заранее.') : L('Кернеу 24 В, өзгермейді. Кедергі екі есе азайса, ток қалай өзгереді? Алдымен болжаңдар.', 'Напряжение 24 В, не меняется. Если сопротивление уменьшить вдвое, как изменится ток? Сначала предположите.')}</p>
    <table className="ms-t"><tbody><tr><th>{up ? 'U, В' : 'R, Ом'}</th>{all.map((x) => <td key={x}><button type="button" aria-pressed={rows.includes(x)} onClick={() => put(x)}>{x}</button></td>)}</tr><tr><th>I, А</th>{all.map((x) => <td key={x}>{rows.includes(x) ? <b>{num(up ? x / 12 : SQ.U / x)}</b> : '?'}</td>)}</tr></tbody></table>
    {end && <p className="sx-res">{up ? L('Кернеу неше есе артса, ток та сонша есе артады.', 'Во сколько раз растёт напряжение, во столько же растёт ток.') : L('Кедергі неше есе азайса, ток сонша есе артады.', 'Во сколько раз уменьшается сопротивление, во столько же растёт ток.')}</p>}</Say>
    {cur && <Pin at="sq">{L('Орталық алаң', 'Центральная площадь')}</Pin>}<Pin at="box">{L('Реттегіш', 'Регулятор')}</Pin></>;
}
function Law({ api }: P) {
  useSq(api, 24, 12); const [o, set] = useState(false);
  return <><Say><h1>{L('Заңды өздерің таптыңдар', 'Вы сами открыли закон')}</h1><p>{L('Ток кернеумен бірге артады, кедергі артса, азаяды. Осыны формуламен қалай жазамыз?', 'Ток растёт вместе с напряжением и падает с ростом сопротивления. Как записать это формулой?')}</p>
    {o ? <><p className="sx-f">I = U / R</p><p className="ms-f2"><span>U = I · R</span><span>R = U / I</span></p><p>{L('Бұл – тізбек бөлігі үшін Ом заңы. Тексерейік: 24 / 12 = 2 А. Алаң толық жарық!', 'Это закон Ома для участка цепи. Проверим: 24 / 12 = 2 А. Площадь полностью освещена!')}</p></> : <Btn onClick={() => { set(true); play('ok'); }}>{L('Формуланы ашу', 'Открыть формулу')}</Btn>}</Say></>;
}
function Timer({ api }: { api: Api }) {
  const [, re] = useReducer((x: number) => x + 1, 0), end = api.mem.end, left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  useEffect(() => { const t = setInterval(re, 500); return () => clearInterval(t); }, []);
  if (!end) return <Btn onClick={() => { api.mem.end = Date.now() + 600e3; re(); }}>{L('10 минутты бастау', 'Начать 10 минут')}</Btn>;
  return <div className="ms-time"><b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b><button type="button" onClick={() => { api.mem.end = Math.max(Date.now(), end) + 60e3; re(); }}>{L('+1 минут', '+1 минута')}</button></div>;
}
const Cards = ({ api }: P) => { useSq(api, 24, 12); return <><Say><h1>{L('Әр топқа бір көше', 'Каждой группе — улица')}</h1><p>{L('Есепті дәптерге шығарыңдар. Жауаптарыңды тізбекке шынымен қосамыз: ток аз болса, шам әлсіз жанады, көп болса, күйіп кетеді.', 'Решите задачу в тетради. Ваш ответ мы действительно включим в цепь: мало тока — лампы горят слабо, много — сгорают.')}</p><Timer api={api} /></Say>
  <ol className="ms-cards">{TASK.map((t, i) => <li key={t}><h2>{grp(i)}<small>{STREETS[i].level}</small></h2><p>{t}</p></li>)}</ol></>; };

function Power({ api, next }: P) {
  useSq(api, 24, 12);
  const e = useEngine(), M = api.mem.st, [i, pick] = useState(-1), [v, setV] = useState(''), [, re] = useReducer((x: number) => x + 1, 0);
  const go = (n: number) => { pick(n); setV(''); e.to(n < 0 ? 'all' : 's' + n); }, okN = M.filter((x) => x.state === 'ok').length;
  const s = STREETS[i], m = M[i], unit = s?.find === 'R' ? L('Ом', 'Ом') : 'В', fresh = !m?.tries || m.state === 'off' && !m.v;
  const type = (k: string) => setV((x) => (k === '<' ? x.slice(0, -1) : k === ',' ? (x.includes(',') ? x : (x || '0') + ',') : x.length > 5 ? x : x === '0' ? k : x + k));
  const fire = () => { const a = parseFloat(v.replace(',', '.')); if (!Number.isFinite(a)) return; const r = run(s, a); M[i] = { v: a, I: r.I, state: r.state, tries: M[i].tries + 1 }; api.feed(i, r.I); play(r.state === 'ok' ? 'ok' : r.state === 'burn' ? 'burn' : 'dim'); setV(''); re(); };
  const again = () => { M[i] = { ...M[i], v: 0, I: 0, state: 'off' }; api.feed(i, null); re(); };
  useEffect(() => { if (i < 0 || !fresh) return; const k = (ev: KeyboardEvent) => { if (/^[0-9]$/.test(ev.key)) type(ev.key); else if (ev.key === ',' || ev.key === '.') type(','); else if (ev.key === 'Backspace') type('<'); else if (ev.key === 'Enter' && (ev.target as HTMLElement).tagName !== 'BUTTON') fire(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const ST = { off: L('қараңғы', 'темно'), dim: L('әлсіз', 'слабо'), hot: L('тым жарық', 'слишком ярко'), burn: L('күйді', 'сгорело'), ok: L('жарық', 'светло') };
  if (i < 0) return <><Say><h1>{okN === 4 ? L('Төрт көше де жарық!', 'Все четыре улицы освещены!') : L('Жауаптарыңды тізбекке қосамыз', 'Включаем ваши ответы в цепь')}</h1><div className="ms-col">{NAMES.map((n, k) => <button type="button" key={n} data-s={M[k].state} onClick={() => go(k)}><span>{grp(k)}. {n}</span><em>{ST[M[k].state]}</em></button>)}</div>{okN === 4 && <Btn onClick={next}>{L('Ауылды көру', 'Посмотреть на село')}</Btn>}</Say>
    {NAMES.map((n, k) => <Pin key={n} at={`s${k}`}>{k + 1}</Pin>)}</>;
  return <Say><h1>{grp(i)}. {NAMES[i]}</h1>
    {fresh ? <><p>{TASK[i]}</p><p className="ms-in"><span>{s.find} =</span><b>{v || ' '}</b><span>{unit}</span></p>
      <div className="ms-keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', ',', '<'].map((k) => <button type="button" key={k} onClick={() => type(k)} aria-label={k === '<' ? L('Өшіру', 'Стереть') : undefined}>{k === '<' ? '⌫' : k}</button>)}</div>
      <div className="ms-act"><button type="button" className="sx-btn" disabled={!v} onClick={fire}>{L('Тізбекке қосу', 'Включить в цепь')}</button><button type="button" className="ms-ln" onClick={() => go(-1)}>{L('Көшелер', 'Улицы')}</button></div></>
      : <><Meters U={s.find === 'U' ? m.v : s.U} R={s.find === 'R' ? m.v : s.R} I={m.I} /><p className="sx-res">{{ ok: L(`Керегі ${num(s.norm)} А еді, дәл шықты. Көше жарық!`, `Нужно ${num(s.norm)} А — точно. Улица освещена!`), burn: L(`Керегі ${num(s.norm)} А еді. Ток тым көп, шамдар күйіп кетті.`, `Нужно было ${num(s.norm)} А. Ток слишком большой, лампы сгорели.`), hot: L(`Керегі ${num(s.norm)} А еді. Шамдар тым жарық жанып тұр, ұзаққа шыдамайды.`, `Нужно было ${num(s.norm)} А. Лампы горят слишком ярко и долго не выдержат.`), dim: L(`Керегі ${num(s.norm)} А еді. Ток жетпейді, шамдар әлсіз.`, `Нужно было ${num(s.norm)} А. Тока не хватает, лампы горят слабо.`), off: L(`Керегі ${num(s.norm)} А еді. Ток өте аз, шамдар жанбайды.`, `Нужно было ${num(s.norm)} А. Ток слишком мал, лампы не горят.`) }[m.state]}</p>
        {m.state === 'ok' ? <Btn onClick={() => { const n = [1, 2, 3].map((k) => (i + k) % 4).find((k) => M[k].state !== 'ok'); go(n ?? -1); }}>{okN === 4 ? L('Бүкіл ауыл', 'Всё село') : L('Келесі көше', 'Следующая улица')}</Btn>
          : <><p>{s.find === 'R' ? L('Кедергіні арттыру керек пе, азайту керек пе? Бүкіл сынып болып қатесін табайық.', 'Сопротивление нужно увеличить или уменьшить? Найдём ошибку всем классом.') : L('Кернеуді арттыру керек пе, азайту керек пе? Бүкіл сынып болып қатесін табайық.', 'Напряжение нужно увеличить или уменьшить? Найдём ошибку всем классом.')}</p><div className="ms-act"><button type="button" className="sx-btn" onClick={again}>{m.state === 'burn' ? L('Шамдарды ауыстырып, қайта қосу', 'Заменить лампы и повторить') : L('Қайта есептеу', 'Пересчитать')}</button><button type="button" className="ms-ln" onClick={() => go(-1)}>{L('Көшелер', 'Улицы')}</button></div></>}</>}</Say>;
}
function End({ api }: P) {
  useSq(api, 24, 12); const n = api.mem.st.filter((x) => x.state !== 'ok').length;
  return <><Answer title={n ? L(`Әлі ${n} көше қараңғы`, `Ещё не освещено улиц: ${n}`) : L('Миссия орындалды!', 'Миссия выполнена!')} q={L('Диспетчерге жауап беріңдер: кернеу бар еді, шамдар неге жанбады?', 'Ответьте диспетчеру: напряжение было, почему лампы не горели?')} a={L('Кедергі тым үлкен болған соң, ток өте аз болды: I = U / R = 24 / 1200 = 0,02 А. Кедергіні 12 Ом-ға дейін азайтқанда, ток 2 А болып, шамдар жанды.', 'Из-за слишком большого сопротивления ток был очень мал: I = U / R = 24 / 1200 = 0,02 А. Когда сопротивление уменьшили до 12 Ом, ток стал 2 А и лампы загорелись.')} /></>;
}
const Hw = () => <Home items={[L('§24; 4 есеп.', '§24; 4 задачи.'), L('Үйдегі 3 құрылғының кедергісін паспорт деректері бойынша есептеу.', 'Рассчитать сопротивление 3 домашних приборов по паспортным данным.'), L('Электр қауіпсіздігі жадынамасын жасау.', 'Составить памятку по электробезопасности.')]} />;

const STEPS: Step<Api>[] = [{ cam: 'all', View: Alarm }, { cam: 'sq', View: (p) => <Try {...p} kind="up" /> }, { cam: 'sq', View: (p) => <Try {...p} kind="dn" /> }, { cam: 'sq', View: Law }, { cam: 'all', View: Cards }, { cam: 'all', View: Power }, { cam: 'wide', View: End }, { cam: 'wide', View: Hw }];
const STEP_NAMES: [string, string][] = [['Дабыл', 'Тревога'], ['Кернеу', 'Напряжение'], ['Кедергі', 'Сопротивление'], ['Заң', 'Закон'], ['Топқа есеп', 'Задачи групп'], ['Жарық беру', 'Даём свет'], ['Ауыл', 'Село'], ['Үйге', 'На дом']];
export default function Village(p: SceneProps) { return <Shell {...p} make={make} steps={STEPS} names={STEP_NAMES} />; }
