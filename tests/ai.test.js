// ЖИ тапсырманы сайт материалының үлгісімен жасауы: сұраныспен бірге дұрыс сабақтың үлгісі кетеді, жабық сыныптікі кетпейді.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
process.env.GEMINI_API_KEY = 'test';
const { styleFor, findLesson, wantsTask } = require('../api/_style.js');
const handler = require(path.join(__dirname, '../api/ai.js'));
const ALL = new Set([7, 8, 9, 10, 11]);

/** API-ді жалған дерекқор және жалған модельмен шақырып, модельге кеткен нұсқауды қайтарады */
async function ask(body, { subs = [], free = [] } = {}) {
  let system = null;
  global.fetch = async (url, init = {}) => {
    const u = String(url), json = (b) => ({ ok: true, json: async () => b });
    if (u.includes('/auth/v1/user')) return json({ id: 'u1' });
    if (u.includes('/subscriptions')) return json(subs.map((grade) => ({ grade })));
    if (u.includes('/free_periods')) return json(free.map((grades) => ({ grades })));
    if (u.includes('/ai_usage')) return json([]);
    system = JSON.parse(init.body).systemInstruction.parts[0].text;
    return new Response('data: {"candidates":[{"content":{"parts":[{"text":"жауап"}]}}]}\n\n');
  };
  const res = { statusCode: 0, body: '', setHeader() {}, write(t) { this.body += t; }, end(t) { if (t) this.body += t; } };
  await handler({ method: 'POST', headers: { authorization: 'Bearer t' }, body }, res);
  return { code: res.statusCode, text: res.body, system };
}
const OHM = { q: 'Осы тақырыпқа 5 деңгейлік есеп құрастыр', v: '8', n: 37, topic: 'Тізбек бөлігі үшін Ом заңы', bolim: 'Тұрақты электр тогы' };

test('ашық сабақтың өз есептері үлгі болып кетеді', async () => {
  const r = await ask(OHM, { subs: [8] });
  assert.equal(r.code, 200); assert.equal(r.text, 'жауап');
  assert.match(r.system, /Үтіктің кедергісі 44 Ом/);
  assert.match(r.system, /A деңгейі · Түсінемін/);
  assert.doesNotMatch(r.system, /БЖБ №5/);
});
test('БЖБ сұралса, бөлімнің БЖБ-сы дескрипторымен кетеді', async () => {
  const r = await ask({ ...OHM, q: 'Осы тақырыпқа БЖБ үлгісінде 3 тапсырма' }, { subs: [8] });
  assert.match(r.system, /БЖБ №5/); assert.match(r.system, /Формуланы жазады – 1 балл/);
});
test('орысша сұраныста орысша үлгі', async () => {
  const r = await ask({ ...OHM, q: 'Составь 5 уровневых задач по этой теме', lang: 'ru' }, { free: [[7, 8]] });
  assert.match(r.system, /Уровень A · Понимаю/); assert.match(r.system, /Закон Ома/i);
  assert.doesNotMatch(r.system.split('SAMPLES')[1], /Үтіктің кедергісі/);
});
test('жабық сыныптың материалы кетпейді, стилі ғана', async () => {
  const r = await ask(OHM, { subs: [7] });
  assert.match(r.system, /TASK STYLE/); assert.doesNotMatch(r.system, /Үтіктің кедергісі|SAMPLES/);
  assert.equal((await ask(OHM)).code, 402);
});
test('тапсырма сұралмаса, үлгі қосылмайды; жалғас сұрақта қосылады', () => {
  const p = { v: '8', n: 37, grades: ALL };
  assert.equal(styleFor({ ...p, q: 'Ата-аналарға хабарландыру жазып бер' }), '');
  assert.match(styleFor({ ...p, q: 'Енді қиындатып бер', history: [{ role: 'user', content: OHM.q }] }), /SAMPLES/);
});
test('сабақ таңдалмаса, тақырып сұрақтан табылады', () => {
  const D = require('../materials/ai_kk.json').lessons, R = require('../materials/ai_ru.json').lessons;
  const kk = (q) => D[findLesson(q, ALL, false)]?.t, ru = (q) => R[findLesson(q, ALL, true)]?.t;
  assert.match(kk('Ньютонның 2-заңына 5 есеп құрастыр'), /Ньютонның екінші заңы/);
  assert.match(kk('8-сынып Ом заңына тест'), /Ом заңы/);
  assert.match(kk('Архимед күшіне есеп'), /Архимед/);
  assert.match(kk('Қысымға 3 тапсырма'), /қысым/i);
  assert.match(ru('Составь 5 задач на второй закон Ньютона'), /Второй закон Ньютона/);
  assert.match(ru('задачи на теплоёмкость'), /теплоёмкость/i);
  assert.equal(findLesson('Маған көмектес', ALL, false), null);
  assert.ok(!wantsTask('Сәлем'));
});
test('әр сабақтың үлгісі екі тілде де бар', () => {
  const all = Object.keys(require('../materials/manifest.json')).filter((k) => /^\d[\w-]*:\d+$/.test(k));
  assert.ok(all.length > 600);
  for (const k of all) for (const l of ['kk', 'ru']) {
    const e = require(`../materials/ai_${l}.json`).lessons[k];
    assert.ok(e && e.j.length && e.j.every((j) => j[1] && j[2]), `${l} ${k}`);
  }
});
