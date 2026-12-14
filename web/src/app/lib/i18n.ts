import { useSyncExternalStore } from 'react';

/* Сайттың тілі: қазақша (негізгі) және орысша.
   Таңдау localStorage-та сақталады; ?lang=ru|kk сілтемесі (мысалы, КСП-дағы QR) оны ауыстырады.
   Мәтін: L('Қазақша', 'По-русски'). Тіл ауысқанда бүкіл қосымша қайта салынады (App: key={lang}). */
export type Lang = 'kk' | 'ru';
const KEY = 'fs-lang'; // басты беттің бұрынғы таңдауымен ортақ

function initial(): Lang {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'ru' || q === 'kk') { localStorage.setItem(KEY, q); return q; }
    const s = localStorage.getItem(KEY);
    if (s === 'ru' || s === 'kk') return s;
  } catch { /* */ }
  return 'kk';
}

let lang: Lang = initial();
const subs = new Set<() => void>();
function apply() { try { document.documentElement.lang = lang === 'ru' ? 'ru' : 'kk'; } catch { /* */ } }
apply();

export const getLang = () => lang;
export const isRu = () => lang === 'ru';
export function setLang(l: Lang) {
  if (l === lang) return;
  lang = l; apply();
  try { localStorage.setItem(KEY, l); } catch { /* */ }
  subs.forEach((f) => f());
}
/** Ағымдағы тілдегі мәтін */
export const L = <T,>(kk: T, ru: T): T => (lang === 'ru' ? ru : kk);
/** Компонент тіл ауысқанда қайта салынуы үшін */
export function useLang(): Lang {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lang, () => lang);
}
/** Күн/сан форматтары үшін локаль */
export const locale = () => (lang === 'ru' ? 'ru-RU' : 'kk-KZ');
