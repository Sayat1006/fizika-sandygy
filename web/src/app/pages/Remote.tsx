import { useCallback, useEffect, useRef, useState } from 'react';
import { Mark } from '../ui/icons';
import { L } from '../lib/i18n';
import { useRemotePhone, type Cmd, type RemoteState } from '../lib/remote';
import { detect } from '../lib/markers';
import './school.css';

/** /r — мұғалімнің телефоны: слайдты ауыстыру, жазбалар мен жауаптар, қағаз карточкаларды камерамен санау */
export default function Remote() {
  const { status, st, seen, send } = useRemotePhone();
  const [scan, setScan] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { document.title = L('Пульт · Сабақтас', 'Пульт · Сабақтас'); }, []);
  // экран сөнбесін
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null, off = false;
    const get = async () => { try { const w = await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen'); if (off) void w?.release(); else lock = w || null; } catch { /* */ } };
    const v = () => { if (!document.hidden) void get(); };
    void get(); document.addEventListener('visibilitychange', v);
    return () => { off = true; document.removeEventListener('visibilitychange', v); void lock?.release().catch(() => {}); };
  }, []);
  // тақта жауап беріп тұр ма: 10 секунд сайын сұраймыз
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) { send({ c: 'hi' }); tick((x) => x + 1); } }, 10000); return () => clearInterval(t); }, [send]);
  useEffect(() => { if (!st?.show || st.show.reveal) setScan(false); }, [st?.show?.id, st?.show?.reveal]); // eslint-disable-line react-hooks/exhaustive-deps

  if (status !== 'on' || !st) return (
    <div className="join"><header className="join__top"><Mark /><span>Сабақтас</span></header><main className="join__main"><div className="join__card join__wait">
      {status === 'pair' ? <><div className="join__spin" /><p>{L('Тақтаға қосылып жатыр…', 'Подключение к доске…')}</p></> : <>
        <h2>{status === 'taken' ? L('Бұл код жарамсыз', 'Этот код не подходит') : status === 'bye' ? L('Тақта ажыратылды', 'Доска отключена') : L('Мұғалімнің пульті', 'Пульт учителя')}</h2>
        <p className="t-muted">{L('Тақтаның төменгі жолағынан «Тағы» → «Телефонды пульт ету» таңдап, жаңа кодты түсіріңіз.', 'На нижней панели доски выберите «Ещё» → «Телефон как пульт» и отсканируйте новый код.')}</p></>}
    </div></main></div>
  );
  const lost = Date.now() - seen > 25000;
  if (scan && st.show) return <Scanner st={st} send={send} onClose={() => setScan(false)} />;
  return <Pult st={st} send={send} lost={lost} onScan={() => setScan(true)} />;
}

function Pult({ st, send, lost, onScan }: { st: RemoteState; send: (c: Cmd) => void; lost: boolean; onScan: () => void }) {
  const [timer, setTimer] = useState(false);
  const tap = (c: Cmd) => { navigator.vibrate?.(15); send(c); };
  const s = st.show;
  return (
    <div className="rc">
      <header className="rc__top">
        <div><small>{st.grade} {L('сынып', 'класс')} · {L('слайд', 'слайд')} {st.i + 1} / {st.n}</small><b>{st.topic}</b></div>
        {st.stage && st.run && <span className={st.stage.late ? 'late' : ''}><small>{st.stage.name}</small><b>{st.stage.late ? L(`${st.stage.late} мин кеш`, `−${st.stage.late} мин`) : `${Math.max(0, st.stage.left)} мин`}</b></span>}
      </header>
      {lost && <p className="rc__lost">{L('Тақтамен байланыс үзілді. Интернетті тексеріңіз.', 'Связь с доской прервалась. Проверьте интернет.')}</p>}
      <main className="rc__main">
        {s ? (
          <section className="rc__show">
            <small>{L('Сұрақ', 'Вопрос')} {s.at + 1} / {s.of} · {L('жауап берді', 'ответили')} {s.answered}{s.total > 0 && ` / ${s.total}`}</small>
            <h1>{s.text}</h1>
            <ul>{s.options.map((o, k) => <li key={k} className={o === s.correct ? 'ok' : ''}><b>{'ABCDEF'[k]}</b>{o}</li>)}</ul>
            {!s.options.length && s.correct && <p className="rc__ans">{s.correct}</p>}
          </section>
        ) : (<>
          <section><small>{L('Тақтада', 'На доске')}{st.max > 0 && ` · ${st.step} / ${st.max}`}</small><h1>{st.title || st.topic}</h1>
            {st.next && <p className="rc__next">{L('Келесі', 'Далее')}: {st.next}</p>}</section>
          {st.answer && <section className="rc__ans"><small>{L('Дұрыс жауап', 'Правильный ответ')}</small><p>{st.answer}</p></section>}
          {st.notes && <section><small>{L('Жазба', 'Заметка')}</small><p className="rc__notes">{st.notes}</p></section>}
          {st.stage && st.stage.notes.length > 0 && <section><small>{L('ҚМЖ бойынша', 'По плану')}: {st.stage.name}</small>{st.stage.notes.map((x, i) => <p key={i}>{x}</p>)}</section>}
        </>)}
      </main>
      <footer className="rc__foot">
        {s ? (<>
          {!s.reveal && s.options.length > 0 && <button type="button" className="rc__scan" onClick={onScan}>{L('Карточкаларды санау', 'Считать карточки')}{s.got.length > 0 && ` · ${s.got.length}`}</button>}
          <div className="rc__row"><button type="button" onClick={() => tap({ c: 'close' })}>{L('Жабу', 'Закрыть')}</button><button type="button" className="rc__go" onClick={() => tap({ c: 'show' })}>{!s.reveal ? L('Жауапты көрсету', 'Показать ответ') : s.at < s.of - 1 ? L('Келесі сұрақ', 'Следующий вопрос') : L('Аяқтау', 'Завершить')}</button></div>
        </>) : (<>
          {timer ? <div className="rc__tools">{[1, 2, 3, 5].map((m) => <button key={m} type="button" onClick={() => { tap({ c: 'timer', s: m * 60 }); setTimer(false); }}>{m} мин</button>)}<button type="button" onClick={() => { tap({ c: 'timer', s: 0 }); setTimer(false); }}>{L('Тоқтату', 'Стоп')}</button></div>
            : <div className="rc__tools">
              <button type="button" onClick={() => setTimer(true)}>{L('Таймер', 'Таймер')}</button>
              <button type="button" aria-pressed={st.dark} onClick={() => tap({ c: 'dark' })}>{st.dark ? L('Экранды ашу', 'Включить экран') : L('Экранды жабу', 'Погасить экран')}</button>
              {st.canAsk && <button type="button" className="rc__ask" onClick={() => tap({ c: 'ask' })}>{L('Сыныптан сұрау', 'Спросить класс')}</button>}
            </div>}
          <div className="rc__row"><button type="button" onClick={() => tap({ c: 'go', d: -1 })}>{L('Артқа', 'Назад')}</button><button type="button" className="rc__go" onClick={() => tap({ c: 'go', d: 1 })}>{L('Әрі қарай', 'Дальше')}</button></div>
        </>)}
      </footer>
    </div>
  );
}

/** Сыныпты камерамен жүргізіп шыққанда карточкалар танылады. Екі кадр қатарынан бірдей көрінсе ғана қабылданады */
function Scanner({ st, send, onClose }: { st: RemoteState; send: (c: Cmd) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null), over = useRef<HTMLCanvasElement>(null);
  const [got, setGot] = useState<Record<number, string>>({});
  const gotR = useRef(got);
  const [err, setErr] = useState('');
  const qid = st.show!.id, list = st.students;
  const add = useCallback((a: [number, string][]) => { gotR.current = { ...gotR.current, ...Object.fromEntries(a) }; setGot(gotR.current); navigator.vibrate?.(25); send({ c: 'cards', q: qid, a }); }, [qid, send]);
  useEffect(() => {
    let off = false, stream: MediaStream | null = null, timer = 0, prev = new Map<number, string>();
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true })!;
    const known = new Set(list.map((s) => s.n));
    const loop = () => {
      if (off) return;
      const v = video.current;
      if (v && v.videoWidth) {
        const W = (cv.width = v.videoWidth), H = (cv.height = v.videoHeight);
        cx.drawImage(v, 0, 0);
        const hits = detect(cx.getImageData(0, 0, W, H).data, W, H).filter((h) => !known.size || known.has(h.num));
        const fresh = hits.filter((h) => prev.get(h.num) === h.letter && gotR.current[h.num] !== h.letter).map((h) => [h.num, h.letter] as [number, string]);
        prev = new Map(hits.map((h) => [h.num, h.letter]));
        if (fresh.length) add(fresh);
        const o = over.current, g = o?.getContext('2d');
        if (o && g) {
          o.width = W; o.height = H; g.lineWidth = Math.max(4, W / 320); g.font = `700 ${Math.round(W / 40)}px system-ui`;
          hits.forEach((h) => { g.strokeStyle = g.fillStyle = '#30d158'; g.beginPath(); h.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.fillText(`${h.num} ${h.letter}`, Math.min(...h.pts.map((p) => p[0])), Math.min(...h.pts.map((p) => p[1])) - 8); });
        }
      }
      timer = window.setTimeout(loop, 60);
    };
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => { if (off) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; const v = video.current!; v.srcObject = s; void v.play(); loop(); })
      .catch(() => setErr(L('Камера ашылмады. Браузерге камераны қолдануға рұқсат беріңіз.', 'Камера не открылась. Разрешите браузеру использовать камеру.')));
    if (!navigator.mediaDevices) setErr(L('Бұл браузерде камера жұмыс істемейді.', 'В этом браузере камера не работает.'));
    return () => { off = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [add]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = Object.keys(got).length, miss = list.filter((s) => !(s.n in got));
  return (
    <div className="scan">
      <video ref={video} playsInline muted /><canvas ref={over} />
      {err && <p className="scan__err">{err}</p>}
      <div className="scan__foot">
        <p><b>{n}</b>{list.length > 0 && ` / ${list.length}`} {L('карточка саналды', 'карточек считано')}</p>
        {n > 0 && miss.length > 0 && miss.length <= 12 && <small>{L('Қалғаны', 'Остались')}: {miss.map((s) => s.name).join(', ')}</small>}
        {n === 0 && !err && <small>{L('Камераны сынып бойымен баяу жүргізіңіз.', 'Медленно проведите камерой по классу.')}</small>}
        <div className="rc__row"><button type="button" onClick={onClose}>{L('Дайын', 'Готово')}</button><button type="button" className="rc__go" onClick={() => send({ c: 'show' })}>{L('Жауапты көрсету', 'Показать ответ')}</button></div>
      </div>
    </div>
  );
}
