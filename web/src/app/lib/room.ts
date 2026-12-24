import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { endSession, joinUrl, loadRoom, myOpenSession, setQuestion, startSession, teacherChannel, type Answer, type LiveQuestion, type LiveSession, type Participant } from './live';
import { L } from './i18n';

/** Сабаққа телефоннан қосылған сынып. «Сынып» панелі де, сұрақ көрсету де осы бір бөлмені қолданады */
export interface Room {
  s: LiveSession | null; people: Participant[]; answers: Answer[]; hist: LiveQuestion[]; qr: string; busy: boolean; err: string;
  start: () => Promise<boolean>; stop: () => Promise<void>; put: (q: LiveQuestion | null) => Promise<void>;
}

/** who: 'pair' | 'team' болса, оқушы бетінде аты емес, жұптың не топтың атауы сұралады */
export function useRoom(title: string, who = ''): Room {
  const [s, setS] = useState<LiveSession | null>(null);
  const [people, setPeople] = useState<Participant[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [qr, setQr] = useState('');
  // Жауабы ашылған сұрақтар (үздіктер тізімі үшін), сессия бойынша құрылғыда сақталады
  const [hist, setHist] = useState<LiveQuestion[]>([]);
  const ch = useRef<RealtimeChannel | null>(null), timer = useRef(0), cur = useRef(s), histR = useRef(hist);
  cur.current = s; histR.current = hist;
  useEffect(() => { try { setHist(s ? JSON.parse(localStorage.getItem('fs-live-hist-' + s.id) || '[]') : []); } catch { setHist([]); } }, [s?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { myOpenSession().then((x) => x && setS(x)).catch(() => {}); }, []);

  const refresh = useCallback(() => {
    const id = cur.current?.id; if (!id) return;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => { const r = await loadRoom(id); if (cur.current?.id === id) { setPeople(r.people); setAnswers(r.answers); } }, 150);
  }, []);
  useEffect(() => {
    if (!s) return;
    refresh();
    ch.current = teacherChannel(s, refresh);
    const t = setInterval(() => { if (!document.hidden) refresh(); }, 5000);
    return () => { clearInterval(t); void ch.current?.unsubscribe(); ch.current = null; };
  }, [s?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (s?.code) QRCode.toDataURL(joinUrl(s.code, who), { margin: 1, width: 640, color: { dark: '#0b0b0c', light: '#ffffff' } }).then(setQr).catch(() => {}); }, [s?.code, who]);

  const start = async () => {
    setBusy(true); setErr('');
    try { setS(await startSession(title)); return true; } catch { setErr(L('Сабақты бастау мүмкін болмады. Интернетті тексеріңіз.', 'Не удалось начать урок. Проверьте интернет.')); return false; } finally { setBusy(false); }
  };
  const stop = async () => { const x = cur.current; if (!x) return; await endSession(x.id); setS(null); setPeople([]); setAnswers([]); };
  const put = async (q: LiveQuestion | null) => {
    const prev = cur.current; if (!prev) return;
    setErr(''); setS({ ...prev, question: q });
    if (q?.reveal && q.correct && !histR.current.some((h) => h.id === q.id)) {
      const h = [...histR.current, q]; setHist(h); try { localStorage.setItem('fs-live-hist-' + prev.id, JSON.stringify(h)); } catch { /* */ }
    }
    try { await setQuestion(prev, q, ch.current); } catch { setS(prev); setErr(L('Сұрақты жіберу мүмкін болмады.', 'Не удалось отправить вопрос.')); }
  };
  return { s, people, answers, hist, qr, busy, err, start, stop, put };
}
