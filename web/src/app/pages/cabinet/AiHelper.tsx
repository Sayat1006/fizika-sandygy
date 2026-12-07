import { useEffect, useRef, useState } from 'react';
import { askAi, type AiMode, type AiMsg, type Lesson } from '../../lib/data';
import { useOnline } from '../../lib/offline';
import { IcBusy, IcSend } from '../../ui/icons';
import { useToast } from '../../ui/kit';

const QUICK: { mode: Exclude<AiMode, 'ask'>; label: string; sub: string }[] = [
  { mode: 'tasks', label: 'А, В, С тапсырмалар', sub: 'қосымша деңгейлік тапсырмалар мен жауаптары' },
  { mode: 'idea', label: 'Әдіс пен тәжірибе', sub: 'белсенді әдіс және қарапайым демонстрация' },
  { mode: 'explain', label: 'Оқушыға түсіндіру', sub: 'қарапайым түсіндірме, мысал, жиі қате' },
];
type Item = AiMsg & { label?: string };
const clean = (s: string) => s.replace(/\*\*/g, '').replace(/^#+\s*/gm, '');

/** ЖИ-көмекші: таңдалған сабақтың тақырыбы бойынша тапсырма, әдіс, түсіндірме немесе еркін сұрақ.
 *  Сабақ ауысса — әңгіме жаңадан басталады. */
export default function AiHelper({ lesson }: { lesson: Lesson }) {
  const toast = useToast();
  const online = useOnline();
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [left, setLeft] = useState<number | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const key = `${lesson.v}|${lesson.n}`;
  useEffect(() => { setItems([]); setQ(''); }, [key]);
  useEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [items, busy]);

  const run = async (mode: AiMode, text: string, label?: string) => {
    if (busy) return;
    const history = items.filter((m) => !m.label).map(({ role, content }) => ({ role, content }));
    setItems((x) => [...x, { role: 'user', content: text, label }]);
    setBusy(true);
    try {
      const r = await askAi(lesson, mode, mode === 'ask' ? text : '', mode === 'ask' ? history : []);
      setItems((x) => [...x, { role: 'assistant', content: clean(r.text), label }]);
      setLeft(r.left);
    } catch (e) {
      setItems((x) => x.slice(0, -1));
      toast((e as Error).message);
    }
    setBusy(false);
  };
  const copy = async (t: string) => {
    try { await navigator.clipboard.writeText(t); toast('Көшірілді'); } catch { toast('Көшіру мүмкін болмады'); }
  };
  const submit = (e: React.FormEvent) => { e.preventDefault(); const t = q.trim(); if (!t) return; setQ(''); run('ask', t); };

  return (
    <div className="ai">
      <div className="ai__log" ref={log} aria-live="polite">
        {!items.length && (
          <div className="ai__intro">
            <p>Осы сабаққа ЖИ не дайындасын?</p>
            <div className="ai__quick">
              {QUICK.map((x) => (
                <button key={x.mode} type="button" className="ai__q" disabled={busy || !online} onClick={() => run(x.mode, x.label, x.label)}>
                  <b>{x.label}</b><span>{x.sub}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {items.map((m, i) => (
          <div key={i} className={`ai__m ai__m--${m.role === 'user' ? 'u' : 'a'}`}>
            <div className="ai__txt">{m.content}</div>
            {m.role === 'assistant' && <button type="button" className="link ai__copy" onClick={() => copy(m.content)}>Көшіру</button>}
          </div>
        ))}
        {busy && <div className="ai__m ai__m--a ai__m--wait" role="status"><IcBusy className="spin" />ЖИ жазып жатыр…</div>}
      </div>
      {!!items.length && (
        <div className="ai__chips">
          {QUICK.map((x) => <button key={x.mode} type="button" className="chip ai__chip" disabled={busy || !online} onClick={() => run(x.mode, x.label, x.label)}>{x.label}</button>)}
        </div>
      )}
      <form className="ai__ask" onSubmit={submit}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={800} placeholder="Сабақ туралы сұрағыңызды жазыңыз" aria-label="ЖИ-ге сұрақ" disabled={!online} />
        <button className="btn btn--primary ai__send" type="submit" disabled={busy || !q.trim() || !online} aria-label="Жіберу"><IcSend /></button>
      </form>
      <p className="ai__note">ЖИ қателесуі мүмкін: сандар мен формулаларды сабаққа дейін тексеріңіз.{left !== null ? ` Бүгін тағы ${left} сұрау.` : ''}</p>
    </div>
  );
}
