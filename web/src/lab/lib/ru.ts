/* 3D зертхананың орысшасы: беттегі жазулар data/ru.ts сөздігімен ауыстырылады.
   Тек тіл «РУС» болғанда жүктеледі (main.tsx); тіл ауысқанда бет қайта ашылады. */
import { PATTERNS, RU } from '../data/ru';
import { setTr } from './tr';

const CYR = /[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/;
/** формула мен қысқа белгілердегі сөздер: F_үйк, ρ_с, A_т … */
const WORDS: [RegExp, string][] = [
  [/F([ _])серп(?!\p{L})/gu, 'F$1упр'], [/F([ _])үйк(?!\p{L})/gu, 'F$1тр'],
  [/ρ_с(?!\p{L})/gu, 'ρ_ж'], [/ρ_д(?!\p{L})/gu, 'ρ_т'], [/A_т(?!\p{L})/gu, 'A_з'],
];
const MONTHS = /(?<= )(қаңтар|ақпан|наурыз|сәуір|мамыр|маусым|шілде|тамыз|қыркүйек|қазан|қараша|желтоқсан)(?= \d{4})/u;

export function toRu(s: string): string {
  if (!CYR.test(s)) return s;
  const t = s.replace(/\s+/g, ' ').trim();
  const hit = RU[t];
  if (hit !== undefined) return s.replace(s.trim(), () => hit);
  for (const [re, to] of PATTERNS) {
    const m = re.exec(t);
    if (m) return s.replace(s.trim(), () => to.replace(/\$(\d)/g, (_, i) => toRu(m[+i])));
  }
  let r = s.replace(MONTHS, (w) => RU[w] ?? w);
  for (const [re, to] of WORDS) r = r.replace(re, to);
  return r;
}

const ATTRS = ['aria-label', 'title', 'placeholder'];
const text = (n: Node) => { const v = n.nodeValue || '', r = toRu(v); if (r !== v) n.nodeValue = r; };
const attrs = (el: Element) => { for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const r = toRu(v); if (r !== v) el.setAttribute(a, r); } } };
function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return text(root);
  if (!(root instanceof Element) || root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
  attrs(root);
  root.childNodes.forEach(walk);
}

export function installRu() {
  setTr(toRu);
  walk(document.documentElement);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') text(m.target);
      else if (m.type === 'attributes') attrs(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
