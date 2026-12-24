import type { DeckData, Slide } from '../deck/types';
import { L } from './i18n';

/* Сабақтағы сұрақ: түрлері, жауапты тексеру, слайдтан сұрақ жасау. Желісіз таза логика (USB нұсқасы да қолданады) */

export type QKind = 'choice' | 'text' | 'number';
export interface LiveQuestion {
  id: string; kind: QKind; text: string; options?: string[];
  correct?: string;      // дұрыс жауап (оқушыға тек reveal кезінде көрінеді)
  open: boolean;         // жауап қабылданады ма
  reveal: boolean;       // дұрыс жауап көрсетілді ме
  /** командалық жарыс: [атауы, ұпайы, түсі] және телефон (қатысушы id) → команда нөмірі */ race?: { teams: [string, number, string][]; who: Record<string, number> };
  /** «Дәл тигіз» ойыны: бірлігі, дұрыс жауабы (атқаннан кейін) және телефон → [ұпай, барлығы, орны, не болғаны] */ game?: { unit: [string, string]; /** есептің екі тілдегі мәтіні: телефон тақтадан басқа тілде болуы мүмкін */ text: [string, string]; /** жауап жабылғандағы жазу */ look: [string, string]; ans?: [string, string]; res?: Record<string, [number, number, number, [string, string]]>; /** түзетіп ату: күтіп тұратындар және әркімнің алдыңғы нәтижесі */ skip?: string[]; note?: Record<string, [string, string]> };
}
const rid = () => Math.random().toString(36).slice(2, 10);

/** Жауапты салыстыру үшін қалыпқа келтіру: кіші әріп, бос орын, үтір/нүкте, бірлік алдындағы бос орын */
export const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/,/g, '.').replace(/[«»"'()]/g, '').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
/** Мәтіндік жауап дұрыс па: толық сәйкестік немесе дұрыс жауаптың негізгі бөлігі (сан/сөз) бар */
export function isCorrect(q: LiveQuestion, a: string) {
  if (!q.correct) return null;
  const x = norm(a), c = norm(q.correct);
  if (q.kind === 'choice') return x === c;
  if (x === c) return true;
  const num = (s: string) => (s.match(/-?\d+(\.\d+)?/) || [null])[0];
  if (q.kind === 'number' || (num(c) && c.replace(/[^a-zа-яәғқңөұүһі]/g, '').length < 6)) return num(x) !== null && num(x) === num(c);
  return c.length >= 3 && (x.includes(c) || (x.length >= 3 && c.includes(x)));
}

/* ───────── жылдам сұрақтар және слайдтан сұрақ ───────── */
export const QUICK: { label: string; make: () => Omit<LiveQuestion, 'open' | 'reveal'> }[] = [
  { label: 'A / B / C / D', make: () => ({ id: rid(), kind: 'choice', text: L('Тақтадағы сұрақтың дұрыс жауабын таңда', 'Выбери правильный ответ на вопрос с доски'), options: ['A', 'B', 'C', 'D'] }) },
  { get label() { return L('Иә / Жоқ', 'Да / Нет'); }, make: () => ({ id: rid(), kind: 'choice', text: L('Тұжырым дұрыс па?', 'Утверждение верно?'), options: L(['Иә', 'Жоқ'], ['Да', 'Нет']) }) },
  { get label() { return L('Түсіндің бе?', 'Понятно?'); }, make: () => ({ id: rid(), kind: 'choice', text: L('Тақырып саған түсінікті ме?', 'Тема тебе понятна?'), options: L(['Түсіндім', 'Жартылай', 'Түсінбедім'], ['Понял(а)', 'Частично', 'Не понял(а)']) }) },
  { get label() { return L('Сан', 'Число'); }, make: () => ({ id: rid(), kind: 'number', text: L('Жауабыңды сан түрінде жаз', 'Напиши ответ числом') }) },
  { get label() { return L('Мәтін', 'Текст'); }, make: () => ({ id: rid(), kind: 'text', text: L('Жауабыңды жаз', 'Напиши свой ответ') }) },
];

export type SlideQ = Omit<LiveQuestion, 'open' | 'reveal'> & { tag?: string };
const strip = (t: string) => t.replace(/\*\*/g, '').replace(/^Тапсырма:\s*/i, '').trim();
const nums = (s: string) => s.match(/-?\d[\d\s]*([.,]\d+)?/g) || [];
/** «Ең тығыз: ауа, су, темір?» → таңдау нұсқалары (жауап солардың бірі болса) */
function optionsOf(q: string, a: string): string[] | null {
  const yn = norm(a);
  if (/^(иә|ия|жоқ)$/.test(yn)) return ['Иә', 'Жоқ'];
  const m = q.match(/[:—–-]\s*([^:?]+?)\??$/);
  if (!m) return null;
  const opts = m[1].split(/,\s*|\s+әлде\s+|\s+немесе\s+/).map((x) => x.trim()).filter(Boolean);
  if (opts.length < 2 || opts.length > 5 || opts.some((o) => o.length > 30)) return null;
  return opts.some((o) => norm(o) === yn) ? opts : null;
}
function qaQ(q: string, a: string, tag?: string): SlideQ {
  const text = strip(q), opts = optionsOf(text, a);
  if (opts) return { id: rid(), kind: 'choice', text, options: opts, correct: opts.find((o) => norm(o) === norm(a)) || (norm(a) === 'ия' ? 'Иә' : a), tag };
  return { id: rid(), kind: nums(a).length === 1 && a.length < 40 ? 'number' : 'text', text, correct: a, tag };
}

/** Слайдтан жіберуге болатын сұрақтар: деңгейлік тапсырма, жылдам сұрақтар, иә–жоқ, болжам, тапсырма */
export function fromSlide(s: Slide | null): SlideQ[] {
  if (!s) return [];
  switch (s.t) {
    case 'qa': return s.items.map(([q, a]) => qaQ(q, a));
    case 'yesno': return s.items.map(([q, ok]) => ({ id: rid(), kind: 'choice' as const, text: strip(q), options: ['Иә', 'Жоқ'], correct: ok ? 'Иә' : 'Жоқ' }));
    case 'sort': return s.items.map(([w, k]) => ({ id: rid(), kind: 'choice' as const, text: `«${w}» — қандай шама?`, options: ['Скаляр', 'Векторлық'], correct: k === 's' ? 'Скаляр' : 'Векторлық' }));
    case 'task': return [{ ...qaQ(s.q, s.answer, s.level), kind: nums(s.answer).length === 1 && s.answer.length < 40 ? 'number' : 'text' }];
    case 'poll': return [{ id: rid(), kind: 'choice', text: strip(s.q), options: s.opts.map(strip), correct: strip(s.opts[s.ok]) }];
    case 'job': return [{ id: rid(), kind: nums(s.answer).length === 1 && s.answer.length < 40 ? 'number' : 'text', text: strip(s.q), correct: strip(s.answer), tag: s.level }];
    case 'ask': return [{ id: rid(), kind: 'text', text: strip(s.q), tag: '?' }];
    case 'hook': return s.ask ? [{ id: rid(), kind: 'text', text: strip(s.ask), tag: '?' }] : [];
    case 'problem': return s.ask ? [{ id: rid(), kind: 'text', text: strip(s.ask), tag: '?' }] : [];
    case 'text': return s.task && !/^\W*(\*\*)?Үлгі/.test(s.task) ? [{ id: rid(), kind: 'text', text: strip(s.task), tag: '✎' }] : [];
    default: return [];
  }
}
/** Сабақтың тесті (A/B/C/D, дұрыс жауабы белгілі) */
export function quizOf(d: DeckData | null): SlideQ[] {
  return (d?.quiz || []).map(([text, options, correct]) => ({ id: rid(), kind: 'choice' as const, text, options, correct, tag: 'T' }));
}
/** Бүкіл сабақтың сұрақтары (слайд нөмірімен) */
export function fromDeck(slides: Slide[]): { at: number; q: SlideQ }[] {
  return slides.flatMap((s, at) => fromSlide(s).map((q) => ({ at, q })));
}
