import { useEffect, useState } from 'react';
import { CONFIG, GRADES, week } from './config';
import { dmy, sb, type FreePeriod } from './data';
import { L } from './i18n';

let cache: Promise<FreePeriod | null> | null = null;
const load = () => (cache ||= (async () => {
  const day = week().today;
  const { data } = await sb.from('free_periods').select('*').eq('active', true).lte('starts', day).gte('ends', day).order('ends', { ascending: false }).limit(1);
  const f = (data as FreePeriod[] | null)?.[0] || null;
  return f && f.grades.length === GRADES.length ? f : null; // жеке сыныптарға берілген кезең басты бетте айтылмайды
})().catch(() => null));

/** Тіркелмеген келушіге айтылатын тегін мерзім: әкімші ашқан тегін кезең жүріп жатса — соның мерзімі, әйтпесе 3 күндік сынақ */
export function useFreeOffer() {
  const [f, setF] = useState<FreePeriod | null>(null);
  useEffect(() => { let off = false; void load().then((x) => { if (!off) setF(x); }); return () => { off = true; }; }, []);
  if (!f) return {
    cta: L('3 күн тегін бастау', 'Начать 3 дня бесплатно'), title: L('3 күн тегін.', '3 дня бесплатно.'), till: '',
    text: L(`Тіркелсеңіз, 3 күн бойы барлық сыныптың материалдары мен тақта тегін. ${CONFIG.trialFiles} файлға дейін жүктеуге болады, қарауға шектеу жоқ.`, `После регистрации 3 дня материалы всех классов и доска бесплатно. Можно скачать до ${CONFIG.trialFiles} файлов, просмотр без ограничений.`),
  };
  const d = dmy(f.ends), n = f.max_files;
  return {
    cta: L('Тегін бастау', 'Начать бесплатно'), title: L(`${d} дейін тегін.`, `Бесплатно до ${d}.`), till: L(`${d} дейін тегін. `, `Бесплатно до ${d}. `),
    text: L(`Қазір тегін кезең: ${d} дейін барлық сыныптың материалдары мен тақта ашық.${n != null ? ` ${n} файлға дейін жүктеуге болады, қарауға шектеу жоқ.` : ''}`, `Сейчас бесплатный период: до ${d} открыты материалы всех классов и доска.${n != null ? ` Можно скачать до ${n} файлов, просмотр без ограничений.` : ''}`),
  };
}
