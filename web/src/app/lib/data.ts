import { createClient, type Session } from '@supabase/supabase-js';
import { CONFIG } from './config';
import { getLang, L } from './i18n';

export const sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);

/* ───────── дерекқор жолдары ───────── */
export interface Profile {
  id: string; full_name: string; phone: string; school: string; email?: string;
  is_admin?: boolean; classes_set?: boolean; variants?: string[] | null; /** сабақ күндері: нұсқа → 1 (дүйсенбі) … 6 */ days?: Record<string, number[]>; tg_chat_id?: number | null; created_at?: string;
}
export interface Sub { user_id?: string; grade: number; paid_until: string; trial: boolean; /** әкімші ашқан тегін кезең арқылы */ free?: boolean }
/** Әкімші барлық мұғалімге ашатын тегін кезең */
export interface FreePeriod { id: string; starts: string; ends: string; grades: number[]; max_files: number | null; note: string | null; active: boolean; created_at?: string }
export interface PayRequest { id: string; user_id: string; grades: number[]; plan: 'month' | 'year'; amount: number; status: 'pending' | 'approved' | 'rejected'; created_at: string; decided_at?: string | null;
  /** промокодқа дейінгі сома, промокод және жеңілдік (₸) */ base_amount?: number | null; promo_code?: string | null; discount?: number }
export interface DownloadRow { user_id?: string; variant: string | null; grade: number; n: number; kind: Kind; created_at?: string }
export type Kind = 'kmzh' | 'pres' | 'ws' | 'sa';
const KL: Record<Kind, [string, string]> = { kmzh: ['ҚМЖ', 'КСП'], pres: ['Слайд', 'Слайды'], ws: ['Парақ', 'Лист'], sa: ['БЖБ/ТЖБ', 'СОР/СОЧ'] };
/** Файл түрінің атауы (ағымдағы тілде) */
export const KIND_LABEL = new Proxy({} as Record<Kind, string>, { get: (_, k: string) => (KL[k as Kind] ? L(KL[k as Kind][0], KL[k as Kind][1]) : undefined) });

export interface Lesson { grade: number; n: number; disp: string; topic: string; bolim: string; date: string; kmzh: boolean; pres: boolean; ws: boolean; /** бұл сабақта өтетін жиынтық бағалау (БЖБ/ТЖБ) */ sa?: boolean; v: string;
  /** қазақша тақырып (тіл орысша болса да — зертхана т.б. ережелер үшін) */ topic_kk?: string; bolim_kk?: string;
  topic_ru?: string; bolim_ru?: string; /** орысша дайын файл түрлері (қалғаны қазақшасынан беріледі) */ ru?: Kind[] }

let rawP: Promise<Lesson[]> | null = null;
const byLang: Partial<Record<string, Promise<Lesson[]>>> = {};
/** ҚТЖ: барлық нұсқаның сабақтары (бір рет жүктеледі). Орысша тілде тақырып/бөлім орысшасы (бар болса) */
export function loadLessons(): Promise<Lesson[]> {
  const lang = getLang();
  if (!rawP) rawP = fetch('/lessons.json').then((r) => r.json()).catch(() => { rawP = null; delete byLang.kk; delete byLang.ru; return []; });
  return (byLang[lang] ||= rawP.then((a: Lesson[]) => a.map((l) => {
    const kk = l.topic.replace(/[.\s]+$/, '');
    const ru = lang === 'ru';
    return { ...l, topic_kk: kk, bolim_kk: l.bolim, topic: ru && l.topic_ru ? l.topic_ru : kk, bolim: ru && l.bolim_ru ? l.bolim_ru : l.bolim };
  })));
}
/** Файл орысша тілде қазақшасынан берілсе (орысшасы әлі жоқ) — true */
export const kkOnly = (l: Pick<Lesson, 'ru'>, kind: Kind) => getLang() === 'ru' && !(l.ru || []).includes(kind);

/* ───────── формат ───────── */
export const money = (n: number) => n.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₸';
export const dmy = (s: string) => s.slice(0, 10).split('-').reverse().join('.');
export const dm = (s: string) => s.slice(0, 10).split('-').reverse().slice(0, 2).join('.');
/** Құрылғының жергілікті уақыты бойынша: 05–11 таң, 11–18 күн, 18–23 кеш, 23–05 түн */
export function dayPart(h = new Date().getHours()) { return h < 5 ? 'түн' : h < 11 ? 'таң' : h < 18 ? 'күн' : h < 23 ? 'кеш' : 'түн'; }
export function firstName(full = '') { const p = full.split(' ').filter(Boolean); return p[1] || p[0] || ''; }

const offlineMsg = () => L('Интернет байланысы жоқ. Тексеріп, қайталап көріңіз.', 'Нет подключения к интернету. Проверьте и попробуйте ещё раз.');
/** account функциясының хабарлары қазақша келеді — орысша нұсқада аударып көрсетеміз */
const ACCOUNT_RU: Record<string, string> = {
  'Email дұрыс емес.': 'Неверный email.', 'Құпиясөз кемінде 6 таңба болуы керек.': 'Пароль должен быть не короче 6 символов.',
  'Аты-жөніңізді жазыңыз.': 'Укажите ФИО.', 'Телефон нөмірін толық жазыңыз.': 'Укажите номер телефона полностью.',
  'Оферта мен құпиялылық саясатына келісім қажет.': 'Нужно согласие с офертой и политикой конфиденциальности.',
  'Қазір тіркелу көп. Бірнеше минуттан соң қайталаңыз.': 'Сейчас много регистраций. Повторите через несколько минут.',
  'Бұл email тіркелген. «Кіру» бөлімін қолданыңыз.': 'Этот email уже зарегистрирован. Используйте раздел «Вход».',
  'Тіркелу мүмкін болмады. Кейінірек қайталаңыз.': 'Не удалось зарегистрироваться. Повторите позже.', 'Қайта кіріңіз.': 'Войдите заново.',
};
export function authError(e: { message?: string } | null) {
  const m = (e && e.message) || '';
  if (/Invalid login/i.test(m)) return L('Логин немесе құпиясөз қате.', 'Неверный логин или пароль.');
  if (/not confirmed/i.test(m)) return L('Email расталмаған. Поштаңыздағы хатты ашып, сілтемені басыңыз.', 'Email не подтверждён. Откройте письмо в почте и перейдите по ссылке.');
  if (/already registered/i.test(m)) return L('Бұл email тіркелген. «Кіру» бөлімін қолданыңыз.', 'Этот email уже зарегистрирован. Используйте раздел «Вход».');
  if (/failed to fetch|networkerror|load failed|network request/i.test(m)) return offlineMsg();
  if (/rate limit/i.test(m)) return L('Тым көп әрекет. Бірнеше минуттан соң қайталаңыз.', 'Слишком много попыток. Повторите через несколько минут.');
  return L('Қате: ', 'Ошибка: ') + m;
}

/* ───────── материалдар API (api/download.js) ───────── */
async function token() { const { data } = await sb.auth.getSession(); return data.session?.access_token || ''; }
function url(v: string, n: number, kind: string, view = false) { return `/api/download?v=${encodeURIComponent(v)}&n=${n}&kind=${kind}${view ? '&view=1' : ''}${getLang() === 'ru' ? '&lang=ru' : ''}`; }

export interface ViewPages { total: number; locked: boolean; w: number; h: number; pages: string[] }
/** Беттердің суреттері (жазылымсыз — алғашқы беттері ғана) */
export async function viewPages(v: string, n: number, kind: Kind): Promise<ViewPages> {
  const r = await fetch(url(v, n, kind, true), { headers: { Authorization: 'Bearer ' + (await token()) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.pages?.length) throw new Error(j.error || L('Қарау мүмкін болмады. Файлды жүктеп алып көріңіз.', 'Не удалось открыть просмотр. Попробуйте скачать файл.'));
  return j;
}
export interface Stage { stage: string; min: number; sub: string; teacher: string[]; student: string[] }
/** «Сабақ жолы»: ҚМЖ-ның кезеңдері (materials/paths.json) — s атауы, a–b минуттар, f–l слайдтар, d мұғалімнің әрекеті */
export interface PathStage { s: string; a: number; b: number; f: number; l: number; d: string[] }
/** Тақтаға арналған сабақ сценарийі (тек жазылыммен) */
export async function lessonPlan(v: string, n: number): Promise<{ status: number; stages: Stage[]; path: PathStage[] }> {
  const r = await fetch(url(v, n, 'plan'), { headers: { Authorization: 'Bearer ' + (await token()) } });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, stages: (r.ok && j.stages) || [], path: (r.ok && j.path) || [] };
}
/** Файлды жүктеп, браузерде сақтау */
/** kind 'ktzh' — бағыттың жылдық ҚТЖ-сы (n = 0) */
export async function downloadFile(v: string, n: number, kind: Kind | 'ktzh') {
  const f = await fetchFile(v, n, kind);
  saveBlob(f.blob, f.name);
  return f.left;
}
export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
/** left — тегін кезеңде қалған файл саны (шек жоқ болса null) */
export async function fetchFile(v: string, n: number, kind: Kind | 'ktzh'): Promise<{ blob: Blob; name: string; left: number | null }> {
  const r = await fetch(url(v, n, kind), { headers: { Authorization: 'Bearer ' + (await token()) } });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || L('Жүктеу мүмкін болмады.', 'Не удалось скачать.')); }
  const m = (r.headers.get('Content-Disposition') || '').match(/filename\*=UTF-8''([^;]+)/);
  const name = m ? decodeURIComponent(m[1]) : `${kind}_${v}_${n}`;
  const left = r.headers.get('X-Trial-Left');
  return { blob: await r.blob(), name, left: left === null ? null : Number(left) };
}

/* ───────── Edge Function: account (тіркелу, құпиясөзді жаңарту) ───────── */
/** Қате хабарымен бірге HTTP күйі де керек (409 — email тіркелген) */
export class AccountError extends Error { status: number; constructor(m: string, status: number) { super(m); this.status = status; } }
export async function accountFn(body: Record<string, unknown>, session?: Session | null) {
  const r = await fetch(CONFIG.supabaseUrl + '/functions/v1/account', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: 'Bearer ' + session.access_token } : {}) },
    body: JSON.stringify(body),
  }).catch(() => { throw new AccountError(offlineMsg(), 0); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new AccountError((j.error && L(j.error, ACCOUNT_RU[j.error] || j.error)) || L('Сұраныс орындалмады.', 'Запрос не выполнен.'), r.status);
  return j;
}

export const tgPayLink = (id: string) => `https://t.me/${CONFIG.telegramBot}?start=p${String(id).replace(/-/g, '')}`;

/** Анимациялы презентация (бар болса). Жоқ болса — null, тақта слайд суреттерін көрсетеді. */
export async function lessonDeck(v: string, n: number): Promise<import('../deck/types').DeckData | null> {
  try {
    const r = await fetch(url(v, n, 'deck'), { headers: { Authorization: 'Bearer ' + (await token()) } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

/* ───────── SABAQTAS ЖИ (api/ai.js) ───────── */
export interface AiMsg { role: 'user' | 'assistant'; content: string }
/** ЖИ-ге контекст ретінде берілетін сабақ (кабинетте таңдалған немесе тақтада ашық) */
export interface AiLesson { v: string; n: number; topic: string; bolim?: string }
/** ЖИ-чат: жауап ағынмен келеді — onText(әзірге жиналған мәтін). left — бүгін қалған сұрау саны */
export async function askAi(lesson: AiLesson | null, q: string, history: AiMsg[], onText: (t: string) => void, signal?: AbortSignal): Promise<{ text: string; left: number | null }> {
  const r = await fetch('/api/ai', {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (await token()) },
    body: JSON.stringify({ q, history, lang: getLang(), ...(lesson ? { v: lesson.v, n: lesson.n, topic: lesson.topic, bolim: lesson.bolim } : {}) }),
  });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || L('ЖИ жауап бере алмады.', 'ИИ не смог ответить.')); }
  const left = r.headers.get('X-AI-Left'); let text = '';
  if (r.body) {
    const rd = r.body.getReader(), dec = new TextDecoder();
    for (;;) { const { done, value } = await rd.read(); if (done) break; text += dec.decode(value, { stream: true }); onText(text); }
    text += dec.decode(); onText(text);
  } else { text = await r.text(); onText(text); }
  if (!text.trim()) throw new Error(L('ЖИ бос жауап берді. Қайталап көріңіз.', 'ИИ вернул пустой ответ. Попробуйте ещё раз.'));
  return { text, left: left === null ? null : parseInt(left, 10) };
}
