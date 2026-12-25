// SABAQTAS ЖИ: кабинеттегі жалпы чат-көмекші (Google Gemini немесе Anthropic Claude).
// Тек кабинетке кірген, кемінде бір сыныпқа жазылымы бар мұғалімге (тегін 3 күн де есептеледі).
// Таңдалған сабақ (v, n, topic) берілсе, ол контекст ретінде қосылады.
// Күнделікті шек: AI_DAILY (әдепкі 30) сұрау — supabase: ai_usage кестесі.
// Vercel баптауы: GEMINI_API_KEY (Google Gemini) немесе ANTHROPIC_API_KEY (Claude) — біреуі міндетті;
// GEMINI_MODEL / AI_MODEL — модельді ауыстыру үшін, AI_DAILY — күнделікті шек.
const fs = require('fs');
const path = require('path');
const { styleFor } = require('./_style.js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://rumnyvcgpswdxjheaeif.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_l7Xeu0foTUzNVh_-w258nw_42HAgAaw';
const MODEL = process.env.AI_MODEL || 'claude-haiku-5-5';
// Бірінші модель бос болмаса (503/429) немесе ұзақ жауап берсе, келесісі қолданылады
const GEMINI_MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash,gemini-3.5-flash-lite,gemini-3.7-flash').split(',').map((x) => x.trim()).filter(Boolean);
const DAILY = parseInt(process.env.AI_DAILY || '30', 10);

let PLANS;
function plans() {
  if (!PLANS) { try { PLANS = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'materials', 'plans.json'), 'utf8')); } catch (_) { PLANS = {}; } }
  return PLANS;
}
function today() { return new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10); }
async function sb(pathname, token, init = {}) {
  return fetch(SUPABASE_URL + pathname, {
    ...init,
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
}
function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
// қате хабарламаларының орысшасы (сұраныстағы lang: 'ru')
const RU = {
  'Кабинетке кіріңіз.': 'Войдите в кабинет.',
  'ЖИ-көмекші әлі қосылмаған. Әкімші API кілтін орнатуы керек.': 'ИИ-помощник ещё не подключён. Администратор должен добавить ключ API.',
  'Хабарламаңызды жазыңыз.': 'Напишите сообщение.',
  'Сессия аяқталды. Қайта кіріңіз.': 'Сессия истекла. Войдите снова.',
  'SABAQTAS ЖИ жазылыммен ашылады. Кабинеттен жазылымды рәсімдеңіз.': 'SABAQTAS ИИ доступен по подписке. Оформите её в кабинете.',
  [`Бүгінгі шек бітті (${DAILY} сұрау). Ертең қайта жалғастырыңыз.`]: `Дневной лимит исчерпан (${DAILY} запросов). Продолжите завтра.`,
  'ЖИ қазір бос емес. Бір минуттан соң қайталаңыз.': 'ИИ сейчас занят. Повторите через минуту.',
  'ЖИ жауап бере алмады. Кейінірек қайталап көріңіз.': 'ИИ не смог ответить. Попробуйте позже.',
  'ЖИ бос жауап берді. Қайталап көріңіз.': 'ИИ вернул пустой ответ. Попробуйте ещё раз.',
  'Сервер қатесі. Кейінірек қайталап көріңіз.': 'Ошибка сервера. Попробуйте позже.',
};
const fail = (res, code, message) => send(res, code, { error: res.ru ? RU[message] || message : message });
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  let s = '';
  for await (const ch of req) { s += ch; if (s.length > 20000) throw new Error('too big'); }
  return JSON.parse(s || '{}');
}
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// Дерекқорда кесте әлі жоқ болса: бір сервер данасының жадындағы санау (уақытша)
const mem = new Map();

function httpErr(status, detail) { const e = new Error(String(detail || status)); e.status = status; return e; }

async function claude(system, messages) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 4000, system, messages }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw httpErr(r.status, j.error && j.error.message);
  return (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n').trim();
}

// Gemini ағыны: бос емес/баяу модельде келесісіне ауысады. Бірінші жауап келгенде ағынның reader-ін қайтарады.
async function geminiOpen(system, messages, deadline) {
  let last;
  for (const model of GEMINI_MODELS) {
    const left = deadline - Date.now();
    if (left < 8000) break;
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), Math.min(20000, left - 5000));
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        signal: ctl.signal,
        headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
          generationConfig: { maxOutputTokens: 8000, temperature: 0.6, thinkingConfig: { thinkingLevel: 'low' } },
        }),
      });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw httpErr(r.status, j.error && j.error.message); }
      clearTimeout(t);
      return { reader: r.body.getReader(), ctl, model };
    } catch (e) {
      clearTimeout(t);
      last = e.name === 'AbortError' ? httpErr(504, `${model}: timeout`) : e;
      console.error('ai', model, last.status, last.message);
      if (![429, 500, 503, 504].includes(last.status)) throw last; // кілт/сұраныс қатесі — басқа модель көмектеспейді
    }
  }
  throw last || httpErr(503, 'no model');
}

// SSE жолдарынан мәтін бөліктерін алу
async function* geminiChunks(reader) {
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      let j; try { j = JSON.parse(line.slice(5)); } catch (_) { continue; }
      const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
      const t = parts.filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join('');
      if (t) yield t;
    }
  }
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return fail(res, 405, 'Тек POST.');
    let b;
    try { b = await readBody(req); } catch (_) { return fail(res, 400, 'Сұраныс қате. / Неверный запрос.'); }
    res.ru = !!b && b.lang === 'ru';
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return fail(res, 401, 'Кабинетке кіріңіз.');
    if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) return fail(res, 503, 'ЖИ-көмекші әлі қосылмаған. Әкімші API кілтін орнатуы керек.');

    const q = String(b.q || '').trim().slice(0, 2000);
    if (!q) return fail(res, 400, 'Хабарламаңызды жазыңыз.');
    // таңдалған сабақ (міндетті емес)
    let v = String(b.v || ''), n = parseInt(b.n, 10);
    if (!(/^(7|8|9|10|11)(-(zhmb|kgb)-[123])?$/.test(v) && n > 0 && n < 400)) { v = ''; n = 0; }
    const grade = v ? parseInt(v, 10) : 0;
    const topic = v ? clip(b.topic, 200) : '', bolim = v ? clip(b.bolim, 200) : '';
    const history = Array.isArray(b.history) ? b.history.slice(-12)
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })) : [];

    const u = await sb('/auth/v1/user', token);
    if (!u.ok) return fail(res, 401, 'Сессия аяқталды. Қайта кіріңіз.');
    const user = await u.json();

    const s = await sb(`/rest/v1/subscriptions?select=grade&user_id=eq.${user.id}&paid_until=gte.${today()}`, token);
    let subs = s.ok ? await s.json() : [];
    // әкімші ашқан тегін кезең де ЖИ-ді ашады
    const t = today();
    const f = await sb(`/rest/v1/free_periods?select=grades&active=eq.true&starts=lte.${t}&ends=gte.${t}`, token);
    const free = f.ok ? await f.json() : [];
    // үлгі материал тек ашық сыныптардан беріледі
    const grades = new Set([...subs.map((x) => x.grade), ...free.flatMap((x) => x.grades || [])].map(Number));
    subs = [...subs, ...free];
    if (!subs.length) return fail(res, 402, 'SABAQTAS ЖИ жазылыммен ашылады. Кабинеттен жазылымды рәсімдеңіз.');

    // күнделікті шек
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    let used = 0, table = true;
    const c = await sb(`/rest/v1/ai_usage?select=id&user_id=eq.${user.id}&created_at=gte.${encodeURIComponent(since)}&limit=${DAILY + 1}`, token);
    if (c.ok) used = (await c.json()).length;
    else { table = false; const m = mem.get(user.id) || []; used = m.filter((t) => t > Date.now() - 864e5).length; }
    if (used >= DAILY) return fail(res, 429, `Бүгінгі шек бітті (${DAILY} сұрау). Ертең қайта жалғастырыңыз.`);

    let lessonCtx = '';
    if (v && topic) {
      const st = !grades.has(grade) ? null : plans()[`${v}:${n}`] || (grade < 10 ? plans()[`${grade}:${n}`] : null);
      const plan = Array.isArray(st) ? st.map((x) => `${x.stage} (${x.min} мин): ${(x.teacher || []).join(' ')}`).join('\n').slice(0, 3000) : '';
      lessonCtx = `\n\nThe teacher currently has this lesson open (use it when the question is about "this lesson"; otherwise ignore it):\nGrade ${grade}${v !== String(grade) ? ` (course variant ${v})` : ''}, lesson №${n}. Topic: ${topic}${bolim ? `\nSection (бөлім): ${bolim}` : ''}${plan ? `\nLesson plan stages:\n${plan}` : ''}`;
    }

    const ru = b && b.lang === 'ru';
    const system = `You are «SABAQTAS ЖИ», a friendly, practical assistant for teachers inside the Sabaqtas website (sabaqtas-kz.vercel.app), a platform for physics teachers of grades 7–11 at Kazakh-medium schools in Kazakhstan (updated curriculum, criteria-based assessment: ҚМЖ, БЖБ, ТЖБ, дескрипторлар, А/В/С деңгейлі тапсырмалар).
You help with anything a teacher needs: lesson planning, explanations of physics, problems and solutions, tests, assessment and descriptors, active-learning methods, experiments, messages to parents or colleagues, reports, and how to use the Sabaqtas site.
About the site (answer how-to questions from this only, do not invent features): the cabinet has «Осы апта» (this week's lessons by the calendar plan) and «Тақырыптар» (all topics with search); each lesson has ҚМЖ (Word), a presentation, a worksheet (PDF) and sometimes БЖБ/ТЖБ (PDF with answers); «Тақтада ашу» opens an interactive board presentation; the board has one bar at the bottom: «Көрсету» (slides, mission, live scene, worksheet, white board, video, 3D), «Қалам», «Таймер», «Оқушы» (random student) and «Тағы» (notes, full screen, black screen, button size); «Тағы» → «Телефонмен жауап» lets students join from phones with a 6-digit code for quizzes; «Сабақты бастау» on the board starts the lesson path: stages with minutes from the ҚМЖ, a warm-up, a team contest and an exit test; answers come from student phones or from printed paper cards that the teacher scans with a phone camera; a QR on the board turns the teacher's phone into a remote (slides, private notes and answers); «Оқушыларым мен қорытындылар» holds class lists, printable cards, lesson reports and homework given by link; «Сабақ кестем» in the profile menu sets the grades and weekdays the teacher teaches, and with Telegram connected the next day's lesson arrives at 19:00; under a topic «Жүктеу» shows its files and «Тағы» the extra materials; the cabinet can download all files of the coming week in one archive, and the yearly plan (ҚТЖ) as Word; «3D тәжірибе» opens the virtual lab; «Флешкаға жазу» saves a lesson to a USB stick for offline use; subscription is per grade, with a free 3-day trial (longer free periods are shown in the cabinet when active); payment by Kaspi with the receipt confirmed via the Telegram bot.
Language: reply in the language of the teacher's latest message (${ru ? 'Russian by default — the teacher uses the Russian version of the site (Russian-medium school: КСП, СОР, СОЧ)' : 'Kazakh by default'}; Russian if they write in Russian, Kazakh if they write in Kazakh). Use correct physics terminology of that language.
Format: plain text, no markdown (no #, **, tables). Short paragraphs, numbered lines when listing. Be concise unless asked for detail.
Accuracy: check every number, unit and formula; g = 9,8 Н/кг unless told otherwise; decimal comma. If unsure, say so.${lessonCtx}
${styleFor({ q, v, n, grades, ru, history })}`;

    const messages = [...history, { role: 'user', content: q }];
    while (messages.length && messages[0].role !== 'user') messages.shift();

    const deadline = Date.now() + 56000;
    const record = () => (table
      ? sb('/rest/v1/ai_usage', token, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: user.id, variant: v || null, n: n || null, mode: 'chat' }) }).catch(() => {})
      : (mem.set(user.id, [...(mem.get(user.id) || []), Date.now()].slice(-DAILY - 1)), null));
    const start = () => {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.setHeader('X-AI-Left', String(Math.max(0, DAILY - used - 1)));
      if (res.flushHeaders) res.flushHeaders();
    };
    const busyErr = (e) => {
      console.error('ai', e.status, e.message);
      if (e.status === 429 || e.status === 503 || e.status === 504 || e.status === 529) return fail(res, 503, 'ЖИ қазір бос емес. Бір минуттан соң қайталаңыз.');
      return fail(res, 502, 'ЖИ жауап бере алмады. Кейінірек қайталап көріңіз.');
    };

    if (!process.env.GEMINI_API_KEY) { // Claude: бір жауаппен
      let text;
      try { text = await claude(system, messages); } catch (e) { return busyErr(e); }
      if (!text) return fail(res, 502, 'ЖИ бос жауап берді. Қайталап көріңіз.');
      await record(); start(); return res.end(text);
    }

    let st;
    try { st = await geminiOpen(system, messages, deadline); } catch (e) { return busyErr(e); }
    const kill = setTimeout(() => st.ctl.abort(), Math.max(1000, deadline - Date.now()));
    let wrote = 0, started = false;
    try {
      for await (const t of geminiChunks(st.reader)) {
        if (!started) { started = true; await record(); start(); }
        res.write(t); wrote += t.length;
      }
    } catch (e) {
      console.error('ai stream', st.model, e.name, e.message);
      if (!started) { clearTimeout(kill); return busyErr(e.name === 'AbortError' ? httpErr(504, 'timeout') : e); }
      res.write(res.ru ? '\n\n[Ответ прервался. Спросите ещё раз.]' : '\n\n[Жауап үзіліп қалды. Қайталап сұраңыз.]');
    }
    clearTimeout(kill);
    if (!started) return fail(res, 502, 'ЖИ бос жауап берді. Қайталап көріңіз.');
    return res.end();
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Сервер қатесі. Кейінірек қайталап көріңіз.');
  }
};
