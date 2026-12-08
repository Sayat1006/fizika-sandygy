import { useEffect, useRef, useState } from 'react';
import { askAi, type AiMsg, type Lesson } from '../../lib/data';
import { useOnline } from '../../lib/offline';
import { IcAi, IcBusy, IcClose, IcSend } from '../../ui/icons';
import { useToast } from '../../ui/kit';

const STARTERS = [
  'Ертеңгі сабаққа қызықты кіріспе ойлап бер',
  'Ата-аналарға хабарландыру жазып бер',
  'Ньютонның 2-заңына 5 есеп құрастыр',
  'Сабақта қолдануға белсенді әдістер ұсын',
];
const MAX_KEEP = 40;
const clean = (s: string) => s.replace(/\*\*/g, '').replace(/^#+\s*/gm, '');
const load = (k: string): AiMsg[] => { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a.slice(-MAX_KEEP) : []; } catch { return []; } };

/** Сабақтас ЖИ: кабинеттің оң жақ төменгі бұрышындағы батырма → жанынан ашылатын чат.
 *  Жалпы көмекші (сабаққа ғана байланбайды); таңдалған сабақты контекст ретінде қосуға болады.
 *  Әңгіме осы құрылғыда сақталады (localStorage, мұғалім бойынша). */
export default function AiChat({ uid, lesson }: { uid: string; lesson: Lesson | null }) {
  const toast = useToast();
  const online = useOnline();
  const key = `fs-ai-chat:${uid}`;
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<AiMsg[]>(() => load(key));
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [useLesson, setUseLesson] = useState(true);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(msgs.slice(-MAX_KEEP))); } catch { /* */ } }, [msgs, key]);
  useEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs, busy, open]);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 250); }, [open]);
  useEffect(() => { setUseLesson(true); }, [lesson?.v, lesson?.n]);
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [open]);
  useEffect(() => { // телефонда ашық панель артындағы бет жылжымайды
    if (!open || !matchMedia('(max-width: 640px)').matches) return;
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = o; };
  }, [open]);

  const ctx = useLesson ? lesson : null;
  const send = async (text: string) => {
    text = text.trim();
    if (!text || busy) return;
    const history = msgs.slice(-12);
    setMsgs((m) => [...m, { role: 'user', content: text }]);
    setQ(''); setBusy(true);
    try {
      const r = await askAi(ctx, text, history);
      setMsgs((m) => [...m, { role: 'assistant', content: clean(r.text) }]);
      setLeft(r.left);
    } catch (e) {
      setMsgs((m) => m.slice(0, -1)); setQ(text);
      toast((e as Error).message);
    }
    setBusy(false);
  };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); toast('Көшірілді'); } catch { toast('Көшіру мүмкін болмады'); } };
  const reset = () => { setMsgs([]); setQ(''); input.current?.focus(); };

  return (
    <>
      <button type="button" className={`aic-fab${open ? ' is-open' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="aic" aria-label={open ? 'ЖИ-көмекшіні жабу' : 'ЖИ-көмекшіні ашу'} title="Сабақтас ЖИ">
        {open ? <IcClose /> : <IcAi />}
      </button>
      <section id="aic" className={`aic${open ? ' is-open' : ''}`} aria-label="Сабақтас ЖИ" aria-hidden={!open} inert={!open ? true : undefined}>
        <header className="aic__head">
          <span className="aic__logo"><IcAi /></span>
          <div className="aic__ttl"><b>Сабақтас ЖИ</b><small>Мұғалімнің көмекшісі</small></div>
          {!!msgs.length && <button type="button" className="aic__new" onClick={reset} disabled={busy}>Жаңа чат</button>}
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Жабу"><IcClose /></button>
        </header>

        <div className="aic__log" ref={log} aria-live="polite">
          {!msgs.length && (
            <div className="aic__hi">
              <p><b>Сәлеметсіз бе!</b> Сабақ жоспарлау, тапсырма, есеп, бағалау, хабарландыру немесе сайтты қолдану туралы кез келген сұрақ қойыңыз.</p>
              <div className="aic__starters">
                {STARTERS.map((s) => <button key={s} type="button" onClick={() => send(s)} disabled={busy || !online}>{s}</button>)}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`aic__m aic__m--${m.role === 'user' ? 'u' : 'a'}`}>
              <div className="aic__txt">{m.content}</div>
              {m.role === 'assistant' && <button type="button" className="aic__copy" onClick={() => copy(m.content)}>Көшіру</button>}
            </div>
          ))}
          {busy && <div className="aic__m aic__m--a aic__m--wait" role="status"><IcBusy className="spin" />Жазып жатыр…</div>}
        </div>

        <footer className="aic__foot">
          {lesson && (
            <label className={`aic__ctx${useLesson ? ' is-on' : ''}`}>
              <input type="checkbox" checked={useLesson} onChange={(e) => setUseLesson(e.target.checked)} />
              <span>Сабақ: {lesson.topic}</span>
            </label>
          )}
          <form className="aic__ask" onSubmit={(e) => { e.preventDefault(); send(q); }}>
            <textarea ref={input} className="aic__in" rows={1} value={q} maxLength={2000} disabled={!online}
              placeholder={online ? 'Сұрағыңызды жазыңыз…' : 'Интернет жоқ'} aria-label="ЖИ-ге хабарлама"
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(q); } }} />
            <button className="aic__send" type="submit" disabled={busy || !q.trim() || !online} aria-label="Жіберу"><IcSend /></button>
          </form>
          <p className="aic__note">ЖИ қателесуі мүмкін, маңызды деректерді тексеріңіз.{left !== null ? ` Бүгін тағы ${left} сұрау.` : ''}</p>
        </footer>
      </section>
    </>
  );
}
