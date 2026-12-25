import { useEffect, useRef, useState } from 'react';
import { askAi, type AiLesson, type AiMsg } from '../../lib/data';
import { makeDocx, saveBlob } from '../../lib/docx';
import { useOnline } from '../../lib/offline';
import { IcAi, IcBusy, IcClose, IcSend } from '../../ui/icons';
import { useToast } from '../../ui/kit';
import { L } from '../../lib/i18n';

const STARTERS_RU = {
  cabinet: [
    'Придумай интересное начало для завтрашнего урока',
    'Напиши объявление для родителей',
    'Составь 5 задач на второй закон Ньютона',
    'Предложи активные методы для урока',
  ],
  board: [
    'Дай классу 3 быстрых вопроса по этой теме',
    'Объясни эту тему на простом примере',
    'Дай одну задачу по теме для решения у доски',
    'Предложи 2 вопроса для рефлексии в конце урока',
  ],
};
const STARTERS_KK = {
  cabinet: [
    'Ертеңгі сабаққа қызықты кіріспе ойлап бер',
    'Ата-аналарға хабарландыру жазып бер',
    'Ньютонның 2-заңына 5 есеп құрастыр',
    'Сабақта қолдануға белсенді әдістер ұсын',
  ],
  board: [
    'Осы тақырыпқа сыныпқа 3 жылдам сұрақ бер',
    'Осы тақырыпты қарапайым мысалмен түсіндір',
    'Осы тақырыпқа тақтада шешетін бір есеп бер',
    'Сабақ соңында рефлексияға 2 сұрақ ұсын',
  ],
};
/** Сабақ таңдалғанда: сайттағы парақ пен БЖБ үлгісіндегі дайын тапсырма сұраулары [батырма, сұрау] */
const TASKS = (): [string, string][] => L([
  ['5 деңгейлік есеп', 'Осы тақырыпқа 5 деңгейлік есеп құрастыр'],
  ['Тест', 'Осы тақырыпқа 6 сұрақтан тест құрастыр'],
  ['БЖБ үлгісінде', 'Осы тақырыпқа БЖБ үлгісінде дескрипторы бар 3 тапсырма құрастыр'],
], [
  ['5 задач по уровням', 'Составь 5 уровневых задач по этой теме'],
  ['Тест', 'Составь тест из 6 вопросов по этой теме'],
  ['Как в СОР', 'Составь 3 задания с дескрипторами по этой теме, как в СОР'],
]);
const MAX_KEEP = 40;
const clean = (s: string) => s.replace(/\*\*/g, '').replace(/^#+\s*/gm, '');
const load = (k: string): AiMsg[] => { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a.slice(-MAX_KEEP) : []; } catch { return []; } };
const fileName = (q: string) => `${L('ЖИ', 'ИИ')} — ${q.replace(/[\\/:*?"<>|\n\r]+/g, ' ').trim().slice(0, 50) || L('жауап', 'ответ')}.docx`;

/** SABAQTAS ЖИ: жанынан ашылатын чат.
 *  cabinet — оң жақ төменгі бұрыштағы дөңгелек батырма; board — тақтаның құралдар жолағындағы батырма.
 *  Жауап ағынмен (әріп-әріппен) шығады; әр жауапты көшіруге немесе Word файл етіп жүктеуге болады.
 *  Әңгіме осы құрылғыда сақталады (localStorage, мұғалім бойынша). */
/** Сабақ карточкасынан чатты сол сабақпен ашу */
export const openAi = (l: AiLesson) => window.dispatchEvent(new CustomEvent('fs-ai', { detail: l }));

export default function AiChat({ uid, lesson: shown, variant = 'cabinet' }: { uid: string; lesson: AiLesson | null; variant?: 'cabinet' | 'board' }) {
  const toast = useToast();
  const online = useOnline();
  const key = `fs-ai-chat:${uid}`;
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<AiMsg[]>(() => load(key));
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [useLesson, setUseLesson] = useState(true);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const stop = useRef<AbortController | null>(null);

  useEffect(() => { if (!busy) { try { localStorage.setItem(key, JSON.stringify(msgs.slice(-MAX_KEEP))); } catch { /* */ } } }, [msgs, key, busy]);
  useEffect(() => { const el = log.current; if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight; }, [msgs, busy]);
  useEffect(() => { const el = log.current; if (open && el) el.scrollTop = el.scrollHeight; if (open) setTimeout(() => input.current?.focus(), 250); }, [open]);
  const [asked, setAsked] = useState<AiLesson | null>(null); // карточкадан ашылған сабақ
  const lesson = asked ?? shown;
  useEffect(() => setAsked(null), [shown?.v, shown?.n]);
  useEffect(() => {
    const f = (e: Event) => { setAsked((e as CustomEvent<AiLesson>).detail); setUseLesson(true); setOpen(true); };
    window.addEventListener('fs-ai', f); return () => window.removeEventListener('fs-ai', f);
  }, []);
  useEffect(() => { setUseLesson(true); }, [lesson?.v, lesson?.n]);
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true);
  }, [open]);
  useEffect(() => { // телефонда ашық панель артындағы бет жылжымайды
    if (!open || variant === 'board' || !matchMedia('(max-width: 640px)').matches) return;
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = o; };
  }, [open, variant]);
  useEffect(() => () => stop.current?.abort(), []);
  const [away, setAway] = useState(false); // төмен жылжытқанда батырма жасырынады, жоғары жылжытқанда қайта шығады
  useEffect(() => {
    if (variant === 'board') return;
    let y = scrollY;
    const f = () => { if (Math.abs(scrollY - y) < 12) return; setAway(scrollY > y && scrollY > 40); y = scrollY; };
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, [variant]);

  const ctx = useLesson ? lesson : null;
  const send = async (text: string) => {
    text = text.trim();
    if (!text || busy) return;
    const history = msgs.slice(-12);
    setMsgs((m) => [...m, { role: 'user', content: text }]);
    setQ(''); setBusy(true); setStreaming(false);
    const ctl = new AbortController(); stop.current = ctl;
    let got = false;
    try {
      const r = await askAi(ctx, text, history, (t) => {
        const c = clean(t);
        if (!got) { got = true; setStreaming(true); setMsgs((m) => [...m, { role: 'assistant', content: c }]); }
        else setMsgs((m) => [...m.slice(0, -1), { role: 'assistant', content: c }]);
      }, ctl.signal);
      if (r.left !== null) setLeft(r.left);
    } catch (e) {
      if (ctl.signal.aborted) { /* мұғалім тоқтатты — жазылған бөлігі қалады */ }
      else {
        setMsgs((m) => (got ? m.slice(0, -2) : m.slice(0, -1))); setQ(text);
        toast((e as Error).message);
      }
    }
    stop.current = null; setBusy(false); setStreaming(false);
  };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); toast(L('Көшірілді', 'Скопировано')); } catch { toast(L('Көшіру мүмкін болмады', 'Не удалось скопировать')); } };
  const word = async (i: number) => {
    const ask = [...msgs.slice(0, i)].reverse().find((m) => m.role === 'user')?.content || L('SABAQTAS ЖИ', 'SABAQTAS ИИ');
    try { saveBlob(await makeDocx(ask, msgs[i].content), fileName(ask)); toast(L('Word файлы жүктелді', 'Файл Word скачан')); } catch { toast(L('Файл жасалмады', 'Не удалось создать файл')); }
  };
  const reset = () => { stop.current?.abort(); setMsgs([]); setQ(''); input.current?.focus(); };

  const trigger = variant === 'board'
    ? <button type="button" className="bd-tb bd-ai" aria-pressed={open} onClick={() => setOpen(!open)} aria-controls="aic" aria-label={L('SABAQTAS ЖИ', 'SABAQTAS ИИ')} title={L('SABAQTAS ЖИ', 'SABAQTAS ИИ')}><IcAi /><span>{L('ЖИ', 'ИИ')}</span></button>
    : <button type="button" className={`aic-fab${open ? ' is-open' : ''}${away ? ' is-away' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="aic" aria-label={open ? L('ЖИ-көмекшіні жабу', 'Закрыть ИИ-помощника') : L('ЖИ-көмекшіні ашу', 'Открыть ИИ-помощника')} title={L('SABAQTAS ЖИ', 'SABAQTAS ИИ')}><IcAi /></button>;

  return (
    <>
      {trigger}
      <section id="aic" className={`aic aic--${variant}${open ? ' is-open' : ''}`} aria-label={L('SABAQTAS ЖИ', 'SABAQTAS ИИ')} aria-hidden={!open} inert={!open ? true : undefined}>
        <header className="aic__head">
          <span className="aic__logo"><IcAi /></span>
          <div className="aic__ttl"><b>{L('SABAQTAS ЖИ', 'SABAQTAS ИИ')}</b><small>{L('Мұғалімнің көмекшісі', 'Помощник учителя')}</small></div>
          {!!msgs.length && <button type="button" className="aic__new" onClick={reset}>{L('Жаңа чат', 'Новый чат')}</button>}
          <button type="button" className="aic__x" onClick={() => setOpen(false)} aria-label={L('Жабу', 'Закрыть')}><IcClose /></button>
        </header>

        <div className="aic__log" ref={log} aria-live="polite">
          {!msgs.length && (
            <div className="aic__hi">
              <p><b>{L('Сәлеметсіз бе!', 'Здравствуйте!')}</b> {variant === 'board' ? L('Сабақ үстінде керек нәрсені сұраңыз: сұрақ, есеп, түсіндірме, мысал.', 'Спросите то, что нужно на уроке: вопрос, задачу, объяснение, пример.') : L('Сабақ жоспарлау, тапсырма, есеп, бағалау, хабарландыру немесе сайтты қолдану туралы кез келген сұрақ қойыңыз.', 'Задайте любой вопрос: планирование урока, задания, задачи, оценивание, объявления или работа с сайтом.')}</p>
              <div className="aic__starters">
                {L(STARTERS_KK, STARTERS_RU)[variant].map((s) => <button key={s} type="button" onClick={() => send(s)} disabled={busy || !online}>{s}</button>)}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`aic__m aic__m--${m.role === 'user' ? 'u' : 'a'}`}>
              <div className="aic__txt">{m.content}{streaming && i === msgs.length - 1 && <i className="aic__caret" aria-hidden />}</div>
              {m.role === 'assistant' && !(busy && i === msgs.length - 1) && (
                <div className="aic__acts">
                  <button type="button" onClick={() => copy(m.content)}>{L('Көшіру', 'Копировать')}</button>
                  <button type="button" onClick={() => word(i)}>{L('Word файл', 'Файл Word')}</button>
                </div>
              )}
            </div>
          ))}
          {busy && !streaming && <div className="aic__m aic__m--a aic__m--wait" role="status"><IcBusy className="spin" />{L('Ойланып жатыр…', 'Думаю…')}</div>}
        </div>

        <footer className="aic__foot">
          {lesson && (
            <label className={`aic__ctx${useLesson ? ' is-on' : ''}`}>
              <input type="checkbox" checked={useLesson} onChange={(e) => setUseLesson(e.target.checked)} />
              <span>{L('Сабақ', 'Урок')}: {lesson.topic}</span>
            </label>
          )}
          {ctx && (
            <div className="aic__tasks" role="group" aria-label={L('Осы сабаққа тапсырма құрастыру', 'Составить задания к этому уроку')}>
              {TASKS().map(([b, t]) => <button key={b} type="button" onClick={() => send(t)} disabled={busy || !online}>{b}</button>)}
            </div>
          )}
          <form className="aic__ask" onSubmit={(e) => { e.preventDefault(); send(q); }}>
            <textarea ref={input} className="aic__in" rows={1} value={q} maxLength={2000} disabled={!online}
              placeholder={online ? L('Сұрағыңызды жазыңыз…', 'Напишите свой вопрос…') : L('Интернет жоқ', 'Нет интернета')} aria-label={L('ЖИ-ге хабарлама', 'Сообщение ИИ')}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(q); } }} />
            {busy
              ? <button className="aic__send aic__send--stop" type="button" onClick={() => stop.current?.abort()} aria-label={L('Тоқтату', 'Остановить')}><i /></button>
              : <button className="aic__send" type="submit" disabled={!q.trim() || !online} aria-label={L('Жіберу', 'Отправить')}><IcSend /></button>}
          </form>
          <p className="aic__note">{L('ЖИ қателесуі мүмкін, маңызды деректерді тексеріңіз.', 'ИИ может ошибаться, проверяйте важные данные.')}{left !== null ? L(` Бүгін тағы ${left} сұрау.`, ` Сегодня ещё запросов: ${left}.`) : ''}</p>
        </footer>
      </section>
    </>
  );
}
