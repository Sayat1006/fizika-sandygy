/* ===== Сайттың баптаулары: байланыс деректері мен бағаларды осы жерде өзгертіңіз ===== */
import { L } from './i18n';
export const CONFIG = {
  supabaseUrl: 'https://rumnyvcgpswdxjheaeif.supabase.co',
  supabaseKey: 'sb_publishable_l7Xeu0foTUzNVh_-w258nw_42HAgAaw',
  kaspi: '+7 776 870 7500', // аударым нөмірі (Kaspi Gold)
  payName: 'Саят А.', // алушының аты (аударымда көрінеді)
  whatsapp: '77768707500', // WhatsApp: тек цифрлар
  whatsappShow: '+7 776 870 75 00',
  telegram: 'ca9m_cc', // Telegram логині, @ белгісіз
  telegramBot: 'impulse_edu_bot', // хабарлама боты (@ белгісіз)
  /** ₸ — бастапқы мәндер ғана: нақты бағаларды әкімші панельден қояды (дерекқордағы prices кестесі, lib/pricing.ts) */
  prices: {
    month: 1500, // айына, әр сыныпқа
    year: { 7: 5000, 8: 5000, 9: 5000, 10: 4000, 11: 4000 } as Record<number, number>, // жылына, әр сыныпқа
    all: 19990, // жылына, бес сынып бірге (жеңілдікпен)
  },
  /** тегін 3 күнде жүктеуге болатын файл саны (api/download.js-пен бірдей) */
  trialFiles: 20,
  googleLogin: false, // Supabase-те Google провайдері қосылған соң true етіңіз
  siteUrl: 'https://sabaqtas-kz.vercel.app',
  /** «admin» логині admin@fizika-sandygy.kz аккаунтына сәйкес келеді */
  loginDomain: '@fizika-sandygy.kz',
};

export const GRADES = [7, 8, 9, 10, 11] as const;


/* Сабақтың ашылу ережесі: ҚТЖ бойынша осы аптаның сабақтары (дүйсенбі–жексенбі).
   Сенбі мен жексенбіде келесі аптаның сабақтары да ашылады (алдын ала дайындалу үшін).
   api/download.js ішіндегі ережемен бірдей. */
export function week(now = Date.now()) {
  const t = new Date(now + 5 * 3600 * 1000); // Қазақстан уақыты, UTC+5
  const today = t.toISOString().slice(0, 10);
  const dow = (t.getUTCDay() + 6) % 7; // 0 = дүйсенбі
  const mon = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - dow));
  const end = new Date(mon.getTime() + (dow >= 5 ? 13 : 6) * 86400000);
  return { today, from: mon.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

/* Курс нұсқалары. 7–9: бір нұсқа (аптасына 2 сағат). 10–11: бағыт (ЖМБ/ҚГБ) × аптасына 1/2/3 сағат. */
export interface Variant { id: string; grade: number; dir: '' | 'zhmb' | 'kgb'; hours: number; dirName: string; short: string; label: string }
const DIR = { zhmb: ['ЖМБ', 'ЕМН'], kgb: ['ҚГБ', 'ОГН'] } as const;
/** «7-сынып» / «7 класс» */
export const gradeName = (g: number | string) => L(`${g}-сынып`, `${g} класс`);
// жазулар тілге қарай есептеледі (getter), сондықтан тіл ауысқанда да дұрыс
export const VARIANTS: Variant[] = (() => {
  const list: Variant[] = [];
  for (const g of [7, 8, 9]) list.push({ id: String(g), grade: g, dir: '', hours: 2, dirName: '', short: '', get label() { return gradeName(g); } });
  for (const g of [10, 11]) for (const d of ['zhmb', 'kgb'] as const) for (const h of [1, 2, 3]) {
    list.push({ id: `${g}-${d}-${h}`, grade: g, dir: d, hours: h,
      get dirName() { return L(DIR[d][0], DIR[d][1]); },
      get short() { return `${L(DIR[d][0], DIR[d][1])} · ${h} ${L('сағ.', 'ч.')}`; },
      get label() { return `${gradeName(g)} · ${this.short}`; } });
  }
  return list;
})();
export const VARIANT = Object.fromEntries(VARIANTS.map((v) => [v.id, v])) as Record<string, Variant>;

/* 3D зертханада (/lab) дайын тұрған тәжірибелер: сынып → ҚТЖ-дағы зертханалық жұмыс нөмірі → тәжірибе id. */
export const LAB3D: Record<string, Record<number, string>> = {
  7: { 1: 'g7-1', 2: 'g7-2', 3: 'g7-3', 4: 'g7-4', 5: 'g7-5', 6: 'g7-6', 7: 'g7-7', 8: 'g7-8', 9: 'g7-9', 10: 'g7-10' },
  8: { 1: 'g8-1', 2: 'g8-2', 3: 'g8-3', 4: 'g8-4', 5: 'g8-5', 6: 'g8-6', 7: 'g8-7', 8: 'g8-8', 9: 'g8-9', 10: 'g8-10', 11: 'g8-11' },
  9: { 1: 'g9-1', 2: 'g9-2', 3: 'g9-3', 4: 'g9-4' },
  '10-zhmb-2': { 1: 'g10-stokes', 2: 'g10-mix', 3: 'g10-emf', 4: 'g10-ion' },
  '10-zhmb-3': { 1: 'g9-1', 2: 'g10-force', 3: 'g10-stokes', 4: 'g10-mix', 5: 'g10-emf', 6: 'g10-vac' },
  '10-kgb-2': { 1: 'g10-stokes', 2: 'g10-ion' },
  '11-zhmb-3': { 1: 'g11-sound', 2: 'g11-grating', 3: 'g8-10', 4: 'g11-spectra', 5: 'g11-tracks' },
  '11-kgb-2': { 1: 'g11-trafo', 2: 'g11-grating', 3: 'g11-polar', 4: 'g11-decay' },
  '11-kgb-1': { 1: 'g11-trafo', 2: 'g11-grating', 3: 'g8-10', 4: 'g11-decay' },
};
/** Зертханалық жұмыс ҚТЖ тақырыбындағы «№ N зертханалық жұмыс» жазуынан анықталады. */
export function labOf(l: { topic: string; v: string; topic_kk?: string }) {
  const m = /№\s*(\d+)[\s.\-–]*зертханалық\s+жұмыс/i.exec(l.topic_kk || l.topic || '');
  if (!m) return null;
  const no = +m[1];
  return { no, exp: (LAB3D[l.v] || {})[no] || null };
}
