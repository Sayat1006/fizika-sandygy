// ЖИ тапсырманы сайттағы материалдардың үлгісімен құрастыруы үшін: сол сабақтың нағыз есептері, тесті, БЖБ-сы.
// Деректер: materials/ai_kk.json, ai_ru.json (tools/ai/make_style.py жинайды).
const fs = require('fs');
const path = require('path');

const cache = {};
function data(ru) {
  const f = ru ? 'ai_ru.json' : 'ai_kk.json';
  if (!cache[f]) { try { cache[f] = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'materials', f), 'utf8')); } catch (_) { return { lessons: {}, sa: {} }; } }
  return cache[f];
}

const SA = /бжб|тжб|жиынтық|дескриптор|бақылау жұмыс|(?<!\p{L})со[рч](?!\p{L})|суммативн|контрольн|критери/iu;
const TASK = /есеп|есебі|тапсырма|сұрақ|тест|викторин|жаттығу|карточк|парақ|задач|задани|вопрос|упражнен|рабоч\S* лист/iu;
const wantsSa = (q) => SA.test(q);
const wantsTask = (q) => TASK.test(q) || SA.test(q);

const words = (s) => (String(s).toLowerCase().match(/[\p{L}]{4,}|(?<!\p{L})(?:ом|күш|сила|ток)\p{L}{0,3}(?!\p{L})/gu) || []);
const STOP = new Set(['есеп', 'есеб', 'тапс', 'құра', 'сұра', 'жаса', 'дайы', 'сыны', 'саба', 'тақы', 'бойы', 'және', 'үшін', 'осы', 'деңг', 'заңы', 'зада', 'сост', 'клас', 'урок', 'тема', 'воп', 'вопр', 'зако', 'перв', 'втор', 'физи', 'приг', 'жауа', 'отве', 'тест']);
const keys = (s) => [...new Set(words(s).filter((w) => !STOP.has(w.slice(0, 4))).map((w) => w.slice(0, 8)))];
/** Қосымшасы бөлек екі сөз қаншалық ұқсас: ортақ басының үлесі (0,7-ден кем — бөлек сөз) */
function near(a, b) { let i = 0; while (i < a.length && a[i] === b[i]) i++; const m = i / Math.min(a.length, b.length); return m >= 0.7 ? m : 0; }

/** Сабақ таңдалмаса: сұрақтағы сөздерге тақырыбы ең жақын сабақ (тек рұқсат етілген сыныптардан) */
function findLesson(q, grades, ru) {
  const k = keys(q); if (!k.length) return null;
  const g = (q.match(/(?<!\d)(7|8|9|10|11)\s*[-–]?\s*(?:сынып|класс|кл)/iu) || [])[1];
  const num = (q.match(/(?<!\d)([123])\s*[-–]?\s*(?:ші|шы|й|ой)?\s*(?:заң|закон)/iu) || [])[1];
  const ORD = { 1: /бірінші|перв|1/iu, 2: /екінші|втор|2/iu, 3: /үшінші|трет|3/iu };
  let best = null, score = 0;
  for (const [id, x] of Object.entries(data(ru).lessons)) {
    const gr = parseInt(id, 10);
    if (!grades.has(gr) || (g && gr !== +g)) continue;
    const t = keys(x.t); let hit = 0;
    for (const w of k) hit += Math.max(0, ...t.map((y) => near(w, y)));
    if (!hit) continue;
    const s = hit + hit / t.length + (num && ORD[num].test(x.t) ? 1 : 0);
    if (s > score) { score = s; best = id; }
  }
  return best;
}

function samples(id, ru, sa) {
  const D = data(ru), x = D.lessons[id]; if (!x) return '';
  const out = [`Topic: ${x.t} (grade ${parseInt(id, 10)})`];
  if (x.g) out.push(x.g);
  if (x.a && x.a.length) out.push('Lesson aims: ' + x.a.join('; '));
  if (x.d && x.d.length) out.push('How the site words the theory:\n' + x.d.join('\n'));
  if (x.f && x.f.length) out.push('Formulas and symbols used in the lesson:\n' + x.f.join('\n'));
  if (x.j.length) out.push('Level tasks of this lesson with their answers:\n' + x.j.map(([l, q, a]) => `${l}: ${q}\n   → ${a}`).join('\n'));
  if (x.z.length) out.push('Test questions of this lesson:\n' + x.z.map(([q, o, ok], i) => `${i + 1}. ${q}\n${o.map((t, j) => `${'ABCD'[j]}) ${t}`).join('  ')}\n   → ${ok}`).join('\n'));
  const s = sa && x.s && D.sa[x.s];
  if (s) out.push(`Summative assessment of this section (variant 1, then the teacher's key; "|" separates columns${ru ? '; the original is in Kazakh, write yours in Russian' : ''}):\n${s}`);
  return out.join('\n\n');
}

const RULES = (ru) => {
  const T = ru
    ? { lv: 'Уровень A · Понимаю / Уровень B · Применяю / Уровень C · Анализирую', key: 'Учителю: ответы', test: 'Тест', ds: 'Дескриптор', b: 'балл', giv: 'Дано / Решение / Ответ', al: 'а), б), в)', aim: 'Цель обучения' }
    : { lv: 'A деңгейі · Түсінемін / B деңгейі · Қолданамын / C деңгейі · Талдаймын', key: 'Мұғалімге: жауаптар', test: 'Тест', ds: 'Дескриптор', b: 'балл', giv: 'Берілгені / Шешуі / Жауабы', al: 'а), ә), б)', aim: 'Оқу мақсаты' };
  return `
TASK STYLE. Whenever you write problems, questions, tests, worksheets or assessments, they must look as if they came from this site's own materials. Never fall back to a generic textbook style of your own.
How the site writes:
- Problems are short: one to three sentences, realistic objects from a pupil's life or Kazakhstan, given values inside the sentence, a direct question at the end. No long stories, no introductions.
- Level problems: every task stands under the heading of its level: ${T.lv}. A is one step with one formula, B is an everyday situation needing a rearranged formula or unit conversion, C is two linked questions: a calculation plus an explanation ("why", "what changes"). If five are asked: 2 A, 2 B, 1 C, in this order, numbered through.
- Tests: heading "${T.test}", four options on lines A) B) C) D), exactly one correct, wrong options are typical pupil mistakes, the correct letter varies.
- Summative assessment (${ru ? 'СОР/СОЧ' : 'БЖБ/ТЖБ'}) or tasks with descriptors: "1. short title in the imperative / N ${T.b}", then the condition, parts ${T.al} if needed, ${T.giv} for calculations, then "${T.ds}:" with one line per action worth 1 ${T.b}; points add up to the total.
- After all tasks, separately, the heading "${T.key}": for calculations the formula, substitution and result with unit; for explanations one short sentence. Do not put answers next to the tasks.
- Learning objective codes (${T.aim}) only if given below; never invent a code.
Output only the finished tasks and the key: no opening phrase, no closing advice. Keep these headings on their own lines, ending without punctuation.
Use the site's symbols, units and terms. Take only the style, difficulty and scope from the samples: change the situation and the numbers, do not copy a sample task. Solve every task yourself before writing it and choose numbers that give a tidy answer; stay within what the lesson teaches. Do not refer to a picture that the teacher does not have; describe the situation in words.`;
};

/** Жүйелік нұсқауға қосылатын бөлік. grades — ашық сыныптар: жабық сыныптың материалы ЖИ арқылы шықпайды. */
function styleFor({ q, v, n, grades, ru, history = [] }) {
  const grade = parseInt(v, 10);
  // «тағы біреуін жаз», «қиындат» сияқты жалғас сұрақтарда алдыңғы тапсырма сұрауы ескеріледі
  const past = history.filter((m) => m.role === 'user').slice(-2).map((m) => m.content).join('\n');
  const ask = wantsTask(q) ? q : `${q}\n${past}`;
  if (!wantsTask(ask)) return '';
  const L = data(ru).lessons;
  let id = null;
  if (v && n && grades.has(grade)) id = L[`${v}:${n}`] ? `${v}:${n}` : grade < 10 && L[`${grade}:${n}`] ? `${grade}:${n}` : null;
  if (!v) id = findLesson(ask, grades, ru);
  const s = id ? samples(id, ru, wantsSa(ask)) : '';
  return RULES(ru) + (s ? `\n\nSAMPLES FROM THE SITE${v ? '' : ' (closest lesson to the request; if the teacher asks about another topic, use them for style only)'}:\n${s}` : '');
}

module.exports = { styleFor, findLesson, wantsTask, wantsSa };
