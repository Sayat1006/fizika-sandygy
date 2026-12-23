import { useMemo, useRef, useState } from 'react';
import { useAccount } from '../../lib/account';
import { VARIANT, week } from '../../lib/config';
import { dm, fetchFile, saveBlob, type Kind, type Lesson } from '../../lib/data';
import { L } from '../../lib/i18n';
import { zip } from '../../lib/zip';
import { IcBusy, IcDone } from '../../ui/icons';
import { useToast } from '../../ui/kit';

const KINDS: Kind[] = ['kmzh', 'pres', 'ws', 'sa'];
const safe = (s: string) => s.replace(/[\\/:*?"<>|«»\s]+/g, ' ').trim().slice(0, 50).trim();

/** «Осы аптаның файлдары»: алда тұрған сабақтардың әлі жүктелмеген файлдары бір архивпен. Әр файл жүктеу шегіне әдеттегідей кіреді. */
export default function WeekPack({ lessons }: { lessons: Lesson[] }) {
  const { profile, subOf, got, markGot } = useAccount();
  const toast = useToast();
  const [at, setAt] = useState<[number, number] | null>(null);
  const stop = useRef(false);
  const w = week(), g = (l: Lesson) => VARIANT[l.v]?.grade || l.grade;
  const mine = profile?.variants || [];
  const { days, files } = useMemo(() => {
    const list = lessons.filter((l) => mine.includes(l.v) && l.date >= w.today && l.date <= w.to && subOf(g(l))).sort((a, b) => a.date.localeCompare(b.date) || g(a) - g(b) || a.n - b.n);
    return { days: list, files: list.flatMap((l) => KINDS.filter((k) => l[k] && !got.has(`${l.v}|${l.n}|${k}`)).map((k) => ({ l, k }))) };
  }, [lessons, mine.join(), w.today, got, subOf]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!days.length) return null;

  const run = async () => {
    stop.current = false;
    const out: { name: string; data: Uint8Array }[] = [], done: string[] = [];
    let err = '';
    for (let i = 0; i < files.length && !stop.current; i++) {
      const { l, k } = files[i];
      setAt([i + 1, files.length]);
      try {
        const f = await fetchFile(l.v, l.n, k);
        const v = VARIANT[l.v];
        out.push({ name: `${dm(l.date)} ${L(`${g(l)}-сынып`, `${g(l)} класс`)}${v?.short ? ' ' + safe(v.short) : ''} №${l.disp || l.n} ${safe(l.topic)}/${f.name}`, data: new Uint8Array(await f.blob.arrayBuffer()) });
        done.push(`${l.v}|${l.n}|${k}`);
      } catch (e) { err = (e as Error).message; break; }
    }
    if (out.length) saveBlob(zip(out), L(`SABAQTAS_${dm(w.today)}-${dm(w.to)}.zip`, `Sabaqtas_${dm(w.today)}-${dm(w.to)}.zip`));
    done.forEach(markGot); setAt(null);
    if (err) toast(out.length ? L(`${out.length} файл архивте. Қалғаны жүктелмеді: ${err}`, `В архиве файлов: ${out.length}. Остальные не скачаны: ${err}`) : err);
    else if (out.length) toast(L(`Дайын: ${out.length} файл бір архивте`, `Готово: файлов в архиве — ${out.length}`));
  };
  const none = !files.length;
  return (
    <button className="tool" type="button" disabled={none && !at} onClick={() => { if (at) stop.current = true; else void run(); }}>
      {at ? <IcBusy className="spin" /> : none ? <IcDone /> : <IcDown />}
      <span><b>{L('Апта файлдары', 'Файлы недели')}</b><small role="status">{at ? `${at[0]} / ${at[1]} · ${L('тоқтату', 'остановить')}` : none ? L('бәрі жүктелген', 'всё скачано') : L(`${files.length} файл, бір архив`, `файлов: ${files.length}, архивом`)}</small></span>
    </button>
  );
}

const IcDown = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14" /></svg>;
