import { useEffect, useMemo, useState } from 'react';
import { useAccount } from '../../lib/account';
import { week } from '../../lib/config';
import { dayPart, dmy, firstName, loadLessons, type Lesson } from '../../lib/data';
import { useToast } from '../../ui/kit';
import { AccountNav, Footer } from '../../ui/Layout';
import { AuthView, RecoverView } from '../Auth';
import Lessons from './Lessons';
import { useMode } from '../../lib/mode';
import ClassMode from './ClassMode';
import Today, { ClassesRow } from './Today';
import PrepNext from './PrepNext';
import WeekPack from './WeekPack';
import Onboarding, { ReviewAsk, TgAsk } from './Onboarding';
import LessonPane, { morph, useWide } from './LessonPane';
import { ClassesSheet, ProfileSheet, ReviewSheet, SubscribeSheet, TelegramSheet, ViewerSheet } from './Sheets';
import { ChatSheet, NoticePopup } from './Comms';
import AiChat from './AiChat';
import { L } from '../../lib/i18n';


/** /app — мұғалім кабинеті. Кірмеген болса — кіру/тіркелу. */
export default function Cabinet() {
  const { ready, session, recovering } = useAccount();
  return (
    <div className="shell">
      <AccountNav />
      <main className="container">
        {!ready ? <Skeleton /> : recovering ? <RecoverView /> : !session ? <AuthView /> : <Teacher />}
      </main>
      <Footer />
    </div>
  );
}

function Skeleton() {
  return (
    <div className="cab" aria-label={L('Жүктелуде', 'Загрузка')}>
      <div className="skel" style={{ width: 88, height: 88, borderRadius: 24, margin: '28px auto 12px' }} />
      <div className="skel" style={{ height: 44, maxWidth: 420, margin: '0 auto 40px' }} />
      <div className="skel" style={{ height: 44, marginBottom: 12 }} />
      <div className="skel" style={{ height: 140, marginBottom: 12 }} />
      <div className="skel" style={{ height: 140 }} />
    </div>
  );
}

type SheetId = 'subscribe' | 'classes' | 'tg' | 'profile' | 'review' | 'chat' | null;

function Teacher() {
  const { profile, subs, free } = useAccount();
  const toast = useToast();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [sheet, setSheet] = useState<SheetId>(null);
  const [preset, setPreset] = useState<number | null>(null);
  const [viewing, setViewing] = useState<Lesson | null>(null);
  const wide = useWide();
  const mode = useMode(); // «Сабақтан тыс» / «Сабақ барысы» — жоғарғы жолақтағы ауыстырғыш
  const [sel, setSel] = useState<Lesson | null>(null);
  const [tab, setTab] = useState<'pres' | 'kmzh'>('pres');
  const select = (l: Lesson | null, auto?: boolean) => { if (auto || !sel) setSel(l); else if (l && (l.v !== sel.v || l.n !== sel.n)) morph(() => setSel(l)); };
  const view = (l: Lesson) => { if (!wide) return setViewing(l); morph(() => { setSel(l); setTab('kmzh'); }); };
  useEffect(() => { loadLessons().then(setLessons); }, []);
  // Жоғарғы жолақтағы профиль мәзірінен парақша ашу
  useEffect(() => {
    const f = () => { let id: string | null = null; try { id = sessionStorage.getItem('fs-sheet'); sessionStorage.removeItem('fs-sheet'); } catch { /* */ } if (id) { setPreset(null); setSheet(id as SheetId); } };
    f(); window.addEventListener('fs-sheet', f); return () => window.removeEventListener('fs-sheet', f);
  }, []);
  const ready = useMemo(() => new Set(lessons.map((l) => l.v)), [lessons]);

  // Сыныптар бекітілмеген болса, бір рет ұсынамыз
  useEffect(() => {
    if (!profile || profile.classes_set) return;
    let asked = false; try { asked = !!sessionStorage.getItem('fs-cls-asked'); sessionStorage.setItem('fs-cls-asked', '1'); } catch { /* */ }
    if (!asked) { const t = setTimeout(() => setSheet('classes'), 900); return () => clearTimeout(t); }
  }, [profile?.classes_set]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!profile) return <Skeleton />;
  const today = week().today;
  const paid = subs.filter((x) => !x.trial && x.paid_until >= today);
  const trial = subs.filter((x) => x.trial && x.paid_until >= today);
  const freeOn = !!free && !paid.length;
  const left = !freeOn && trial.length && !paid.length ? Math.max(0, Math.round((Date.parse(trial[0].paid_until) - Date.parse(today)) / 864e5)) : null;
  const name = firstName(profile.full_name);
  const lock = (g: number) => { setViewing(null); setPreset(g); setSheet('subscribe'); toast(L('Материалдар жазылыммен ашылады', 'Материалы доступны по подписке')); };
  const open = (id: SheetId) => { setPreset(null); setSheet(id); };

  if (mode === 'class') return (
    <div className="cab cab--class">
      <ClassMode lessons={lessons} onLock={lock} />
      <SubscribeSheet open={sheet === 'subscribe'} onClose={() => setSheet(null)} preset={preset} />
      <ClassesSheet open={sheet === 'classes'} onClose={() => setSheet(null)} ready={ready} />
      <TelegramSheet open={sheet === 'tg'} onClose={() => setSheet(null)} />
      <ProfileSheet open={sheet === 'profile'} onClose={() => setSheet(null)} />
      <ReviewSheet open={sheet === 'review'} onClose={() => setSheet(null)} />
      <ChatSheet open={sheet === 'chat'} onClose={() => setSheet(null)} />
      <AiChat uid={profile.id} lesson={null} />
    </div>
  );
  return (
    <div className={`cab${wide ? ' cab--split' : ''}`}>
      <div className="cab__main">
      <header className="hello">
        <h1 className="t-title rise rise-1">{L(`Қайырлы ${dayPart()}`, ({ 'таң': 'Доброе утро', 'күн': 'Добрый день', 'кеш': 'Добрый вечер', 'түн': 'Доброй ночи' } as Record<string, string>)[dayPart()])}{name ? `, ${name}` : ''}!</h1>
        {(left !== null || freeOn || !(profile.phone || '').trim()) && (
          <p className="hello__sub rise rise-2">
            {freeOn && free && <span className="hello__free">🎁 {L(`Тегін кезең: ${dmy(free.ends)} дейін ${free.grades.length === 5 ? 'барлық сыныптың' : free.grades.join(', ') + '-сыныптың'} материалдары мен тақтасы ашық${free.max_files != null ? ` (${free.max_files} файл жүктеуге болады)` : ''}`, `Бесплатный период: до ${dmy(free.ends)} открыты материалы и доска ${free.grades.length === 5 ? 'всех классов' : free.grades.join(', ') + ' кл.'}${free.max_files != null ? ` (можно скачать ${free.max_files} файлов)` : ''}`)}</span>}
            {left !== null && <span>{left > 0 ? L(`Тегін сынақ: тағы ${left} күн`, `Пробный период: ещё ${left} дн.`) : L('Тегін сынақ бүгін аяқталады', 'Пробный период заканчивается сегодня')}</span>}
            {!(profile.phone || '').trim() && <button className="link" type="button" onClick={() => open('profile')}>{L('Телефон нөмірін жазу', 'Указать номер телефона')}</button>}
          </p>
        )}
      </header>

      <Today lessons={lessons} />

      <div className="strip strip--top">
        <Onboarding onClasses={() => open('classes')} onLook={() => document.querySelector('.lessons')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
      </div>

      <Lessons lessons={lessons} onView={view} onLock={lock} onClasses={() => open('classes')} sel={wide && sel ? `${sel.v}|${sel.n}` : null} onSelect={wide ? select : undefined} />

      <div className="strip strip--more">
        <PrepNext lessons={lessons} onOpen={view} />
        <WeekPack lessons={lessons} />
        <ClassesRow />
        <TgAsk onOpen={() => open('tg')} />
        <ReviewAsk onOpen={() => open('review')} />
      </div>

      </div>
      {wide && <LessonPane lesson={sel} onLock={lock} tab={tab} setTab={setTab} />}

      <ViewerSheet lesson={viewing} onClose={() => setViewing(null)} onLock={lock} />
      <SubscribeSheet open={sheet === 'subscribe'} onClose={() => setSheet(null)} preset={preset} />
      <ClassesSheet open={sheet === 'classes'} onClose={() => setSheet(null)} ready={ready} />
      <TelegramSheet open={sheet === 'tg'} onClose={() => setSheet(null)} />
      <ProfileSheet open={sheet === 'profile'} onClose={() => setSheet(null)} />
      <ReviewSheet open={sheet === 'review'} onClose={() => setSheet(null)} />
      <ChatSheet open={sheet === 'chat'} onClose={() => setSheet(null)} />
      <NoticePopup onSubscribe={() => open('subscribe')} />
      <AiChat uid={profile.id} lesson={wide ? sel : null} />
    </div>
  );
}
