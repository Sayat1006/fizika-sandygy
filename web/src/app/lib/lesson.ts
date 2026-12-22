import { stepsOf, type DeckData, type Slide } from '../deck/types';
import type { PathStage } from './data';
import type { Answer, Participant } from './live';
import { isCorrect, norm, type LiveQuestion } from './question';
import { L } from './i18n';

/* Сабақ өткізу: кезеңдер мен уақыт, сұрақтардың есебі, командалар, қорытынды. Желіге тәуелсіз таза логика. */

/* ───────── сабақ жолы ───────── */
export type Way = (PathStage & { /** таңдалған ұзақтыққа келтірілген минуттар */ from: number; to: number })[];

/** ҚМЖ-дан алынған жол; жоқ болса — слайд түрлерінен құрылады. dur — сабақтың ұзақтығы (мин) */
export function wayOf(path: PathStage[] | undefined, deck: DeckData | null, dur: number): Way {
  const p = path?.length ? path : guess(deck);
  const all = p[p.length - 1]?.b || 45;
  return p.map((x) => ({ ...x, from: x.a * dur / all, to: x.b * dur / all }));
}
function guess(deck: DeckData | null): PathStage[] {
  const s = deck?.slides || [], n = s.length;
  if (n < 6) return [];
  const find = (t: string, d: number) => { const i = s.findIndex((x) => x.t === t); return i < 0 ? d : i + 1; };
  const aims = Math.min(find('aims', 3), n - 3), job = Math.max(aims + 2, find('job', Math.round(n * 0.6))), sum = Math.max(job + 1, find('sum', n - 3));
  const mk = (k: [string, string], a: number, b: number, f: number, l: number): PathStage => ({ s: L(...k), a, b, f, l, d: [] });
  return [mk(['Сабақ басы', 'Начало урока'], 0, 5, 1, aims), mk(['Жаңа тақырып', 'Новая тема'], 5, 20, aims + 1, job - 1), mk(['Практика', 'Практика'], 20, 37, job, sum - 1), mk(['Қорытынды', 'Итог'], 37, 45, sum, n)];
}
/** Слайд (0-ден) қай кезеңде тұр */
export function stageAt(way: Way, slide: number) {
  let k = 0;
  way.forEach((w, i) => { if (w.f && w.f <= slide + 1) k = i; });
  return k;
}
/** Жоспар бойынша осы минутта қай кезең болуы керек */
export const stageByTime = (way: Way, min: number) => { const k = way.findIndex((w) => min < w.to); return k < 0 ? way.length - 1 : k; };

/** Кешіксе — осы кезеңнің алдағы слайдтарынан қайсысын өткізіп жіберуге болады (маңыздылығы төменінен бастап) */
const RANK: Partial<Record<Slide['t'], number>> = { link: 1, myth: 2, chart: 3, trio: 4 };
export function skippable(deck: DeckData | null, way: Way, slide: number, done?: Set<number>): number | null {
  if (!deck || !way.length) return null;
  const n = deck.slides.length, w = way[stageAt(way, slide)], before = way[way.length - 2];
  // алдымен осы кезеңнен, табылмаса — қорытындыға дейінгі кезеңдерден
  for (const end of [w.l, before?.l || 0]) {
    let best: number | null = null, rank = 99;
    for (let i = slide + 1; i < Math.min(end || n, n); i++) {
      const s = deck.slides[i], r = s.t === 'job' && s.level === 'C' ? 0 : RANK[s.t] ?? 99;
      if (r < rank && !done?.has(i)) { rank = r; best = i; }
    }
    if (best !== null) return best;
  }
  return null;
}
/** Слайдтың қысқа атауы (пульт пен кезеңдер тізіміне) */
export function slideName(s: Slide | undefined): string {
  if (!s) return '';
  const x = s as { title?: string; q?: string; wrong?: string; text?: string; lead?: string; level?: string };
  const t = (x.title || x.q || x.wrong || x.lead || x.text || '').replace(/\*\*/g, '');
  return (s.t === 'job' ? `${x.level}: ` : '') + (t.length > 90 ? t.slice(0, 88) + '…' : t);
}
/** Слайдтың дұрыс жауабы (тек мұғалімнің телефонында көрінеді) */
export function slideAnswer(s: Slide | undefined): string {
  if (!s) return '';
  if (s.t === 'poll') return `${'ABCDEF'[s.ok]}. ${s.opts[s.ok]}`.replace(/\*\*/g, '');
  if (s.t === 'job' || s.t === 'task') return s.answer.replace(/\*\*/g, '');
  if (s.t === 'myth') return s.right.replace(/\*\*/g, '');
  return s.t === 'ask' ? (s.answer || '').replace(/\*\*/g, '') : '';
}
export { stepsOf };

/* ───────── сынып және жауаптар ───────── */
export interface Student { n: number; name: string }
/** Бір адам: телефонмен де, карточкамен де жауап бере алады. id: 'c5' — тізімдегі 5-нөмір, 'p…' — тізімде жоқ телефон */
export interface Person { id: string; name: string; n?: number; phone?: string[] }
export type CardAnswers = Record<string, Record<number, string>>; // сұрақ id → карточка нөмірі → әріп

const words = (s: string) => norm(s).replace(/\./g, '').split(' ').filter(Boolean);
/** Телефонда жазылған есім тізімдегі кім: «Айгүл», «Айгүл С.», «Серікова Айгүл» → «Айгүл С.» (бірмәнді болса ғана) */
export function matchName(name: string, list: Student[]): Student | null {
  const a = words(name); if (!a.length) return null;
  const hit = (s: Student, strict: boolean) => {
    const b = words(s.name); if (!b.length) return false;
    const first = b.find((w) => w.length > 1) || b[0];
    if (!a.includes(first)) return false;
    const ra = a.filter((w) => w !== first), rb = b.filter((w) => w !== first);
    if (!ra.length || !rb.length) return !strict;
    return ra.some((x) => rb.some((y) => x.startsWith(y) || y.startsWith(x)));
  };
  for (const strict of [true, false]) { const r = list.filter((s) => hit(s, strict)); if (r.length === 1) return r[0]; if (r.length > 1) return null; }
  return null;
}

export function peopleOf(list: Student[], phones: Participant[], cards: CardAnswers): Person[] {
  const out = new Map<string, Person>();
  list.forEach((s) => out.set('c' + s.n, { id: 'c' + s.n, name: s.name, n: s.n }));
  Object.values(cards).forEach((m) => Object.keys(m).forEach((k) => { if (!out.has('c' + k)) out.set('c' + k, { id: 'c' + k, name: '№' + k, n: +k }); }));
  phones.forEach((p) => {
    const s = matchName(p.name, list), id = s ? 'c' + s.n : 'p' + p.id;
    const x = out.get(id) || { id, name: p.name };
    x.phone = [...(x.phone || []), p.id]; out.set(id, x);
  });
  return [...out.values()];
}
/** Адамның сұраққа жауабы. Карточка — әріп, телефон — нұсқаның мәтіні; екеуі де болса, телефондікі алынады */
export function answerOf(p: Person, q: LiveQuestion, phones: Answer[], cards: CardAnswers): string | null {
  const a = p.phone && phones.find((x) => x.qid === q.id && p.phone!.includes(x.participant_id));
  if (a) return a.answer;
  const l = p.n ? cards[q.id]?.[p.n] : undefined;
  return l && q.options ? q.options['ABCD'.indexOf(l)] ?? null : null;
}
/** Дұрыс жауап бергендердің ең жылдам үшеуі (тек телефон: карточканың уақыты болмайды) */
export function fastest(q: LiveQuestion, people: Person[], phones: Answer[]) {
  return phones.filter((a) => a.qid === q.id && a.created_at && isCorrect(q, a.answer))
    .sort((a, b) => a.created_at!.localeCompare(b.created_at!)).slice(0, 3)
    .map((a) => people.find((p) => p.phone?.includes(a.participant_id))?.name || '').filter(Boolean);
}

/* ───────── командалар ───────── */
export interface Team { name: string; ids: string[]; bonus: number }
export const TEAM_COLORS = ['#0a84ff', '#f5b800', '#30d158', '#bf5af2'];
export function makeTeams(n: number, people: Person[], rnd = Math.random): Team[] {
  const names = L(['Көк', 'Сары', 'Жасыл', 'Күлгін'], ['Синие', 'Жёлтые', 'Зелёные', 'Фиолетовые']);
  const p = [...people]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return Array.from({ length: n }, (_, k) => ({ name: names[k], ids: p.filter((_x, i) => i % n === k).map((x) => x.id), bonus: 0 }));
}
/** Команданың ұпайы: әр сұрақта дұрыс жауап бергендердің үлесі × 10 (команда саны тең болмаса да әділ) + мұғалім қосқаны */
export function teamScore(t: Team, asked: LiveQuestion[], people: Person[], phones: Answer[], cards: CardAnswers) {
  const mine = people.filter((p) => t.ids.includes(p.id));
  let s = 0;
  for (const q of asked) {
    if (!mine.length || !q.correct) continue;
    s += Math.round(10 * mine.filter((p) => { const a = answerOf(p, q, phones, cards); return a !== null && isCorrect(q, a) === true; }).length / mine.length);
  }
  return s + t.bonus;
}

/* ───────── қорытынды ───────── */
export interface RepQ { text: string; correct: string; /** сабақтың қай бөлігінде қойылды */ src: string }
export interface RepP { name: string; n?: number; /** әр сұраққа: 1 — дұрыс, 0 — қате, null — жауап жоқ */ a: (0 | 1 | null)[]; /** қате жауабы */ w?: Record<number, string> }
export interface ReportData { questions: RepQ[]; people: RepP[]; stages?: { s: string; plan: number; real: number }[]; teams?: { name: string; score: number }[] }

export function buildReport(asked: (LiveQuestion & { src?: string })[], people: Person[], phones: Answer[], cards: CardAnswers): Pick<ReportData, 'questions' | 'people'> {
  const qs = asked.filter((q) => q.correct);
  const rows = people.map((p) => {
    const w: Record<number, string> = {};
    const a = qs.map((q, i) => { const x = answerOf(p, q, phones, cards); if (x === null) return null; const ok = isCorrect(q, x) === true; if (!ok) w[i] = x; return ok ? 1 : 0; }) as RepP['a'];
    return { name: p.name, n: p.n, a, ...(Object.keys(w).length ? { w } : {}) };
  });
  const any = rows.some((r) => r.a.some((x) => x !== null));
  return { questions: any ? qs.map((q) => ({ text: q.text, correct: q.correct!, src: q.src || '' })) : [], people: any ? rows : [] };
}
export const share = (d: Pick<ReportData, 'people'>, i: number) => { const a = d.people.map((p) => p.a[i]).filter((x) => x !== null && x !== undefined); return a.length ? a.filter(Boolean).length / a.length : null; };
/** Жауап бергендердің жартысынан азы дұрыс шығарған сұрақтар — қайталау керек */
export const weak = (d: ReportData) => d.questions.map((q, i) => ({ q, i, k: share(d, i) })).filter((x) => x.k !== null && x.k < 0.6).sort((a, b) => a.k! - b.k!);
