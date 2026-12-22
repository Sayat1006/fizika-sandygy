// api/download.js: кіру, жазылым, тегін кезең шектері. Іске қосу: node --test tests/
// Supabase жалған fetch-пен алмастырылады, материалдар — уақытша қалтадағы бір файл.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dl-'));
fs.mkdirSync(path.join(tmp, 'materials'));
fs.writeFileSync(path.join(tmp, 'materials/a.pdf'), '%PDF-test');
fs.writeFileSync(path.join(tmp, 'materials/r.pdf'), '%PDF-ru');
fs.writeFileSync(path.join(tmp, 'materials/manifest.json'), JSON.stringify({
  '8:5': { date: '2026-09-15', ws: { path: 'a.pdf', name: 'Парақ.pdf' }, sa: { path: 'a.pdf', name: 'БЖБ.pdf' } },
  'ru:8:5': { date: '2026-09-15', ws: { path: 'r.pdf', name: 'Лист.pdf' } },
}));
fs.writeFileSync(path.join(tmp, 'materials/previews.json'), JSON.stringify({ '8:5:ws': { dir: 'x', files: ['1.webp', '2.webp'], w: 1, h: 1 } }));
const cwd = process.cwd(); process.chdir(tmp);
const handler = require(path.join(cwd, 'api/download.js'));
process.chdir(cwd);

const day = (d) => new Date(Date.now() + 5 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
const PAID = [{ paid_until: day(30), trial: false }], TRIAL = [{ paid_until: day(1), trial: true }];
const OLD = '2026-01-01T00:00:00Z';

/** w: { user, subs, free, blocked, downloads, hour, same } — жалған дерекқор күйі */
async function call(q, w = {}, headers = { authorization: 'Bearer t' }) {
  const posted = [];
  const json = (b, ok = true) => ({ ok, json: async () => b });
  const rows = (n = 0) => Array.from({ length: n }, (_, id) => ({ id }));
  global.fetch = async (url, init = {}) => {
    const u = decodeURIComponent(String(url));
    if (u.includes('/auth/v1/user')) return w.user === null ? json({}, false) : json({ id: 'u1', created_at: OLD, ...w.user });
    if (u.includes('/blocked_users')) return json(w.blocked ? [{ user_id: 'u1' }] : []);
    if (u.includes('/profiles')) return json([{ full_name: 'Сынақ' }]);
    if (u.includes('/subscriptions')) return json(w.subs || []);
    if (u.includes('/free_periods')) return json(w.free ? [w.free] : []);
    if (u.includes('/downloads')) {
      if (init.method === 'POST') { posted.push(JSON.parse(init.body)); return json({}, !w.insertFails); }
      assert.ok(u.includes('user_id=eq.u1'), 'тек өз жүктеулері саналады');
      if (u.includes('kind=eq.')) return json(rows(w.same));
      if (/created_at=gte\.\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d+Z/.test(u)) return json(rows(w.hour));
      return json(rows(w.downloads));
    }
    throw new Error('күтпеген сұрау ' + u);
  };
  const res = { statusCode: 0, h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, end(b) { this.body = b; } };
  await handler({ url: '/api/download?' + q, headers }, res);
  return { code: res.statusCode, h: res.h, text: String(res.body), posted };
}
const WS = 'v=8&n=5&kind=ws';

test('кірмеген адамға берілмейді', async () => {
  const r = await call(WS, {}, {});
  assert.equal(r.code, 401); assert.match(r.text, /Кабинетке кіріңіз/);
  assert.match((await call(WS + '&lang=ru', {}, {})).text, /Войдите в кабинет/);
});
test('сессия жарамсыз', async () => assert.equal((await call(WS, { user: null })).code, 401));
test('қате сұраныс', async () => {
  for (const q of ['v=6&n=5&kind=ws', 'v=8&n=0&kind=ws', 'v=8&n=5&kind=zip', 'v=../8&n=5&kind=ws']) assert.equal((await call(q, { subs: PAID })).code, 400, q);
});
test('бұғатталған аккаунт төлесе де жүктей алмайды', async () => {
  const r = await call(WS, { subs: PAID, blocked: true });
  assert.equal(r.code, 403); assert.equal(r.posted.length, 0);
});
test('жазылымсыз және мерзімі өткен жазылыммен — 402', async () => {
  assert.equal((await call(WS)).code, 402);
  assert.equal((await call(WS, { subs: [{ paid_until: day(-1), trial: false }] })).code, 402);
});
test('төленген жазылым: файл беріледі, жүктеу тіркеледі', async () => {
  const r = await call(WS, { subs: PAID, downloads: 500, hour: 50 });
  assert.equal(r.code, 200); assert.equal(r.text, '%PDF-test'); assert.equal(r.h['content-type'], 'application/pdf');
  assert.deepEqual(r.posted, [{ user_id: 'u1', grade: 8, n: 5, kind: 'ws', variant: '8' }]);
  assert.equal(r.h['x-trial-left'], undefined);
});
test('соңғы күні де жұмыс істейді', async () => assert.equal((await call(WS, { subs: [{ paid_until: day(0), trial: false }] })).code, 200));
test('орысша файл, жоқ болса — қазақшасы', async () => {
  assert.equal((await call(WS + '&lang=ru', { subs: PAID })).text, '%PDF-ru');
  assert.equal((await call('v=8&n=5&kind=sa&lang=ru', { subs: PAID })).text, '%PDF-test');
});
test('жоқ файл — 404', async () => assert.equal((await call('v=8&n=5&kind=pres', { subs: PAID })).code, 404));
test('сынақ: қалған саны және 20 файл шегі', async () => {
  assert.equal((await call(WS, { subs: TRIAL, downloads: 4 })).h['x-trial-left'], '15');
  const r = await call(WS, { subs: TRIAL, downloads: 20 });
  assert.equal(r.code, 403); assert.equal(r.posted.length, 0);
});
test('әкімшінің тегін кезеңі: өз шегі', async () => {
  const free = { starts: day(-3), ends: day(3), max_files: 40 };
  assert.equal((await call(WS, { free, downloads: 30 })).h['x-trial-left'], '9');
  assert.equal((await call(WS, { free, downloads: 40 })).code, 403);
});
test('тегін кезең: сағатына 10, жаңа аккаунтқа 15 файл', async () => {
  assert.equal((await call(WS, { subs: TRIAL, downloads: 12, hour: 10 })).code, 429);
  assert.equal((await call(WS, { subs: TRIAL, downloads: 15, user: { created_at: new Date().toISOString() } })).code, 429);
});
test('бір файл 5 реттен артық жүктелмейді', async () => assert.equal((await call(WS, { subs: PAID, same: 5 })).code, 429));
test('тіркеу сәтсіз болса, файл берілмейді', async () => {
  const r = await call(WS, { subs: PAID, insertFails: true });
  assert.equal(r.code, 500); assert.doesNotMatch(r.text, /%PDF/);
});
test('алдын ала қарау: жазылымсыз тек бірінші бет', async () => {
  const a = JSON.parse((await call(WS + '&view=1')).text), b = JSON.parse((await call(WS + '&view=1', { subs: PAID })).text);
  assert.deepEqual([a.pages.length, a.locked, b.pages.length, b.locked], [1, true, 2, false]);
});
