// Сабақтас ЖИ: кабинеттегі жалпы чат-көмекші (Google Gemini немесе Anthropic Claude).
// Тек кабинетке кірген, кемінде бір сыныпқа жазылымы бар мұғалімге (тегін 3 күн де есептеледі).
// Таңдалған сабақ (v, n, topic) берілсе, ол контекст ретінде қосылады.
// Күнделікті шек: AI_DAILY (әдепкі 30) сұрау — supabase: ai_usage кестесі.
// Vercel баптауы: GEMINI_API_KEY (Google Gemini) немесе ANTHROPIC_API_KEY (Claude) — біреуі міндетті;
// GEMINI_MODEL / AI_MODEL — модельді ауыстыру үшін, AI_DAILY — күнделікті шек.
const fs = require('fs');
const path = require('path');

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
const fail = (res, code, message) => send(res, code, { error: message });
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
    body: JSON.stringify({ model: MODEL, max_tokens: 2000, system, messages }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw httpErr(r.status, j.error && j.error.message);
  return (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n').trim();
}

async function geminiOnce(model, system, messages, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: 4000, temperature: 0.6, thinkingConfig: { thinkingLevel: 'low' } },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw httpErr(r.status, j.error && j.error.message);
    const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    return parts.filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join('').trim();
  } catch (e) {
    if (e.name === 'AbortError') throw httpErr(504, `${model}: timeout`);
    throw e;
  } finally { clearTimeout(t); }
}

async function gemini(system, messages) {
  const end = Date.now() + 50000;
  let last;
  for (const model of GEMINI_MODELS) {
    const left = end - Date.now();
    if (left < 5000) break;
    try { return await geminiOnce(model, system, messages, Math.min(25000, left)); }
    catch (e) {
      last = e;
      console.error('ai', model, e.status, e.message);
      if (![429, 500, 503, 504].includes(e.status)) throw e; // кілт/сұраныс қатесі — басқа модель көмектеспейді
    }
  }
  throw last || httpErr(503, 'no model');
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return fail(res, 405, 'Тек POST.');
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return fail(res, 401, 'Кабинетке кіріңіз.');
    if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) return fail(res, 503, 'ЖИ-көмекші әлі қосылмаған. Әкімші API кілтін орнатуы керек.');

    let b;
    try { b = await readBody(req); } catch (_) { return fail(res, 400, 'Сұраныс қате.'); }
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

    const s = await sb(`/rest/v1/subscriptions?select=grade&user_id=eq.${user.id}&paid_until=gte.${today()}&limit=1`, token);
    const subs = s.ok ? await s.json() : [];
    if (!subs.length) return fail(res, 402, 'Сабақтас ЖИ жазылыммен ашылады. Кабинеттен жазылымды рәсімдеңіз.');

    // күнделікті шек
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    let used = 0, table = true;
    const c = await sb(`/rest/v1/ai_usage?select=id&user_id=eq.${user.id}&created_at=gte.${encodeURIComponent(since)}&limit=${DAILY + 1}`, token);
    if (c.ok) used = (await c.json()).length;
    else { table = false; const m = mem.get(user.id) || []; used = m.filter((t) => t > Date.now() - 864e5).length; }
    if (used >= DAILY) return fail(res, 429, `Бүгінгі шек бітті (${DAILY} сұрау). Ертең қайта жалғастырыңыз.`);

    let lessonCtx = '';
    if (v && topic) {
      const st = plans()[`${v}:${n}`] || (grade < 10 ? plans()[`${grade}:${n}`] : null);
      const plan = Array.isArray(st) ? st.map((x) => `${x.stage} (${x.min} мин): ${(x.teacher || []).join(' ')}`).join('\n').slice(0, 3000) : '';
      lessonCtx = `\n\nThe teacher currently has this lesson open (use it when the question is about "this lesson"; otherwise ignore it):\nGrade ${grade}${v !== String(grade) ? ` (course variant ${v})` : ''}, lesson №${n}. Topic: ${topic}${bolim ? `\nSection (бөлім): ${bolim}` : ''}${plan ? `\nLesson plan stages:\n${plan}` : ''}`;
    }

    const system = `You are «Сабақтас ЖИ», a friendly, practical assistant for teachers inside the Sabaqtas website (sabaqtas-kz.vercel.app), a platform for physics teachers of grades 7–11 at Kazakh-medium schools in Kazakhstan (updated curriculum, criteria-based assessment: ҚМЖ, БЖБ, ТЖБ, дескрипторлар, А/В/С деңгейлі тапсырмалар).
You help with anything a teacher needs: lesson planning, explanations of physics, problems and solutions, tests, assessment and descriptors, active-learning methods, experiments, messages to parents or colleagues, reports, and how to use the Sabaqtas site.
About the site (answer how-to questions from this only, do not invent features): the cabinet has «Осы апта» (this week's lessons by the calendar plan) and «Тақырыптар» (all topics with search); each lesson has ҚМЖ (Word), a presentation, a worksheet (PDF) and sometimes БЖБ/ТЖБ; «Тақтада ашу» opens an interactive board presentation; «Сабақ барысы» mode and the «Сынып» button on the board let students join from phones with a 6-digit code for quizzes; «3D тәжірибе» opens the virtual lab; «Флешкаға жазу» saves a lesson to a USB stick for offline use; subscription is per grade, with a free 3-day trial; payment by Kaspi with the receipt confirmed via the Telegram bot.
Language: reply in the language of the teacher's latest message (Kazakh by default; Russian if they write in Russian). Use correct Kazakh physics terminology.
Format: plain text, no markdown (no #, **, tables). Short paragraphs, numbered lines when listing. Be concise unless asked for detail.
Accuracy: check every number, unit and formula; g = 9,8 Н/кг unless told otherwise; decimal comma. If unsure, say so.${lessonCtx}`;

    const messages = [...history, { role: 'user', content: q }];
    while (messages.length && messages[0].role !== 'user') messages.shift();

    let text;
    try { text = process.env.GEMINI_API_KEY ? await gemini(system, messages) : await claude(system, messages); }
    catch (e) {
      console.error('ai', e.status, e.message);
      if (e.status === 429 || e.status === 503 || e.status === 529) return fail(res, 503, 'ЖИ қазір бос емес. Бір минуттан соң қайталаңыз.');
      return fail(res, 502, 'ЖИ жауап бере алмады. Кейінірек қайталап көріңіз.');
    }
    if (!text) return fail(res, 502, 'ЖИ бос жауап берді. Қайталап көріңіз.');

    if (table) await sb('/rest/v1/ai_usage', token, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: user.id, variant: v || null, n: n || null, mode: 'chat' }) }).catch(() => {});
    else mem.set(user.id, [...(mem.get(user.id) || []), Date.now()].slice(-DAILY - 1));

    return send(res, 200, { text, left: Math.max(0, DAILY - used - 1) });
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Сервер қатесі. Кейінірек қайталап көріңіз.');
  }
};
