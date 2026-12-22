// ҚМЖ, презентация және жұмыс парағы: сол сыныпқа белсенді жазылымы бар мұғалімге
// (тіркелгенде барлық сыныпқа берілетін 3 күндік тегін сынақ та жазылым болып есептеледі).
// ҚМЖ-ға мұғалімнің аты-жөні мен сабақ күні жазылады.
const fs = require('fs');
const path = require('path');
const { personalizeKmzh, personalizeKtzh } = require('./_kmzh');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://rumnyvcgpswdxjheaeif.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_l7Xeu0foTUzNVh_-w258nw_42HAgAaw';
const MAX_PER_FILE = 5; // бір файлды бір мұғалім ең көбі неше рет жүктей алады
// Тегін кезеңді (3 күндік сынақ пен әкімшінің тегін кезеңі) көп аккаунт ашып пайдаланудан қорғау. Төленген жазылымға әсер етпейді.
// Vercel баптауы (міндетті емес; төмендегі әдепкі мәндерді өзгертуге болады, 0 — тексеруді өшіреді):
//   NEW_ACCOUNT_HOURS (24) — «жаңа аккаунт» мерзімі, сағат; NEW_ACCOUNT_FILES (15) — осы мерзімде барлығы неше файл жүктеуге болады;
//   FREE_HOURLY (10) — тегін кезеңде бір сағатта неше файл жүктеуге болады;
//   FREE_REQUIRE_CONFIRMED (0) — 1 болса, тегін кезеңде жүктеу үшін email немесе телефон расталған болуы керек.
// Әкімші бұғаттаған аккаунт (blocked_users кестесі) ештеңе жүктей де, аша да алмайды.
const num = (k, d) => { const x = parseInt(process.env[k] || '', 10); return Number.isFinite(x) && x >= 0 ? x : d; };
const NEW_HOURS = num('NEW_ACCOUNT_HOURS', 24);
const NEW_FILES = num('NEW_ACCOUNT_FILES', 15);
const FREE_HOURLY = num('FREE_HOURLY', 10);
const REQUIRE_CONFIRMED = process.env.FREE_REQUIRE_CONFIRMED === '1';

const ROOT = path.join(process.cwd(), 'materials');
let MANIFEST, PREVIEWS, PLANS;
const DECKS = {};
// Анимациялы презентация (тақтаға): materials/decks/{нұсқа}-{n}.json
// lang=ru: алдымен materials/decks/ru/… (орысшасы жоқ болса — қазақшасы)
function deck(v, n, grade, ru) {
  const base = [`${v}-${n}`, grade < 10 ? `${grade}-${n}` : null].filter(Boolean);
  for (const k of [...(ru ? base.map((b) => 'ru/' + b) : []), ...base]) {
    if (!(k in DECKS)) { try { DECKS[k] = fs.readFileSync(path.join(ROOT, 'decks', k + '.json'), 'utf8'); } catch (_) { DECKS[k] = null; } }
    if (DECKS[k]) return DECKS[k];
  }
  return null;
}
const FREE_PAGES = { kmzh: 1, pres: 3, ws: 1, sa: 1 };
const TRIAL_FILES = 20; // тегін 3 күнде жүктеуге болатын файл саны (web/src/app/lib/config.ts → trialFiles) // жазылымсыз қарауға болатын бет саны
function previews() {
  if (!PREVIEWS) { try { PREVIEWS = JSON.parse(fs.readFileSync(path.join(ROOT, 'previews.json'), 'utf8')); } catch (_) { PREVIEWS = {}; } }
  return PREVIEWS;
}
// «Сабақ жолы»: ҚМЖ кезеңдері (минуттар, слайд аралықтары) — tools/board/make_paths.py
let PATHS = null;
function paths() {
  if (!PATHS) { try { PATHS = JSON.parse(fs.readFileSync(path.join(ROOT, 'paths.json'), 'utf8')); } catch (_) { PATHS = {}; } }
  return PATHS;
}
function plans() {
  if (!PLANS) { try { PLANS = JSON.parse(fs.readFileSync(path.join(ROOT, 'plans.json'), 'utf8')); } catch (_) { PLANS = {}; } }
  return PLANS;
}
/** әкімші ашқан тегін кезең (барлық мұғалімге): бүгін жүріп тұрған, осы сыныпты қамтитын */
async function freeOf(grade, token) {
  const t = week(Date.now()).today;
  const r = await sb(`/rest/v1/free_periods?select=starts,ends,max_files&active=eq.true&starts=lte.${t}&ends=gte.${t}&grades=cs.%7B${grade}%7D&order=ends.desc&limit=1`, token);
  const a = r.ok ? await r.json() : [];
  return a[0] || null;
}
/** сыныптың жазылымы: { active, trial, free } — trial: тегін 3 күндік кезең, free: әкімшінің тегін кезеңі */
async function subOf(uid, grade, token) {
  const s = await sb(`/rest/v1/subscriptions?select=paid_until,trial&user_id=eq.${uid}&grade=eq.${grade}`, token);
  const subs = s.ok ? await s.json() : [];
  const active = !!subs.length && subs[0].paid_until >= week(Date.now()).today;
  if (active && !subs[0].trial) return { active, trial: false, free: null };
  const free = await freeOf(grade, token);
  if (free) return { active: true, trial: false, free };
  return { active, trial: active && !!subs[0].trial, free: null };
}
function manifest() {
  if (!MANIFEST) MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  return MANIFEST;
}

function week(now) {
  const t = new Date(now + 5 * 3600 * 1000);
  const dow = (t.getUTCDay() + 6) % 7;
  const mon = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - dow));
  const end = new Date(mon.getTime() + (dow >= 5 ? 13 : 6) * 86400000);
  return { today: t.toISOString().slice(0, 10), from: mon.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

async function sb(pathname, token, init = {}) {
  const res = await fetch(SUPABASE_URL + pathname, {
    ...init,
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  return res;
}

function fail(res, code, message) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ error: message }));
}

/** әкімші бұғаттаған ба (кесте әлі жоқ болса — жоқ деп есептеледі) */
async function blockedOf(uid, token) {
  try { const r = await sb(`/rest/v1/blocked_users?select=user_id&user_id=eq.${uid}`, token); return r.ok && (await r.json()).length > 0; } catch (_) { return false; }
}
async function countDl(uid, token, limit, since) {
  const r = await sb(`/rest/v1/downloads?select=id&user_id=eq.${uid}${since ? `&created_at=gte.${encodeURIComponent(since)}` : ''}&limit=${limit + 1}`, token);
  return r.ok ? (await r.json()).length : limit;
}
/** тегін кезеңдегі қосымша шектер: жаңа аккаунт, сағаттық шек, расталған байланыс. Шек жетсе — хабар мәтіні */
async function freeGuard(user, token, E) {
  if (REQUIRE_CONFIRMED && !user.email_confirmed_at && !user.phone_confirmed_at) {
    return E('Тегін кезеңде жүктеу үшін email-ыңызды растаңыз (поштаңызға келген сілтеме арқылы) немесе жазылымды рәсімдеңіз.', 'Чтобы скачивать в бесплатный период, подтвердите email (по ссылке в письме) или оформите подписку.');
  }
  const ageH = (Date.now() - Date.parse(user.created_at || 0)) / 3600e3;
  if (NEW_HOURS && NEW_FILES && ageH < NEW_HOURS && (await countDl(user.id, token, NEW_FILES)) >= NEW_FILES) {
    const h = Math.max(1, Math.ceil(NEW_HOURS - ageH));
    return E(`Жаңа аккаунт алғашқы ${NEW_HOURS} сағатта ${NEW_FILES} файл жүктей алады. Қалғанын ${h} сағаттан кейін жүктей аласыз немесе жазылымды рәсімдесеңіз, шектеу алынады.`, `Новый аккаунт может скачать ${NEW_FILES} файлов за первые ${NEW_HOURS} ч. Остальное можно будет скачать через ${h} ч. или сразу после оформления подписки.`);
  }
  if (FREE_HOURLY && (await countDl(user.id, token, FREE_HOURLY, new Date(Date.now() - 3600e3).toISOString())) >= FREE_HOURLY) {
    return E(`Тегін кезеңде сағатына ${FREE_HOURLY} файл жүктеуге болады. Сәл кейінірек жалғастырыңыз немесе жазылымды рәсімдеңіз.`, `В бесплатный период можно скачать ${FREE_HOURLY} файлов в час. Продолжите чуть позже или оформите подписку.`);
  }
  return null;
}
const clientIp = (req) => String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || '').trim().slice(0, 64) || null;

const dmy = (iso) => iso.split('-').reverse().join('.');
async function profileName(uid, token) {
  try { const r = await sb(`/rest/v1/profiles?select=full_name&id=eq.${uid}`, token); const j = r.ok ? await r.json() : []; return (j[0] && j[0].full_name || '').trim(); } catch (_) { return ''; }
}

module.exports = async (req, res) => {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return fail(res, 401, /[?&]lang=ru/.test(req.url || '') ? 'Войдите в кабинет.' : 'Кабинетке кіріңіз.');

    const url = new URL(req.url, 'http://x');
    const v = String(url.searchParams.get('v') || url.searchParams.get('grade') || '');
    const n = parseInt(url.searchParams.get('n'), 10);
    const kind = url.searchParams.get('kind');
    if (!/^(7|8|9|10|11)(-(zhmb|kgb)-[123])?$/.test(v) || !(n > 0 || kind === 'ktzh') || !['kmzh', 'pres', 'ws', 'sa', 'plan', 'deck', 'ktzh'].includes(kind)) return fail(res, 400, 'Сұраныс қате. / Неверный запрос.');
    const grade = parseInt(v, 10);
    // lang=ru: орысша нұсқа (materials manifest/plans/previews кілттері 'ru:' бастауымен); жоқ болса — қазақшасы
    const ru = url.searchParams.get('lang') === 'ru';
    const E = (kk, rus) => (ru ? rus : kk);
    const find = (obj, suffix = '') => (ru && (obj[`ru:${v}:${n}${suffix}`] || (grade < 10 && obj[`ru:${grade}:${n}${suffix}`])))
      || obj[`${v}:${n}${suffix}`] || (grade < 10 ? obj[`${grade}:${n}${suffix}`] : null);

    const u = await sb('/auth/v1/user', token);
    if (!u.ok) return fail(res, 401, E('Сессия аяқталды. Қайта кіріңіз.', 'Сессия истекла. Войдите снова.'));
    const user = await u.json();
    if (await blockedOf(user.id, token)) return fail(res, 403, E('Бұл аккаунттан материалдарға қол жеткізу тоқтатылды. Қате деп ойласаңыз, бізге жазыңыз.', 'Доступ к материалам для этого аккаунта приостановлен. Если это ошибка, напишите нам.'));

    // Тақтаға арналған сабақ сценарийі (кезеңдер, минуттар, мұғалім жазбасы) — тек жазылыммен
    if (kind === 'plan') {
      const st = find(plans()), way = find(paths());
      if (!st && !way) return fail(res, 404, E('Бұл сабақтың сценарийі әзірге жоқ.', 'Сценарий этого урока пока не готов.'));
      if (!(await subOf(user.id, grade, token)).active) return fail(res, 402, E(`Тақта жазылыммен ашылады: ${grade}-сынып.`, `Доска доступна по подписке: ${grade} класс.`));
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.end(JSON.stringify({ stages: st || [], path: way || [] }));
    }

    if (kind === 'deck') {
      const d = deck(v, n, grade, ru);
      if (!d) return fail(res, 404, E('Бұл сабақтың анимациялы презентациясы әзірге жоқ.', 'Анимированной презентации к этому уроку пока нет.'));
      if (!(await subOf(user.id, grade, token)).active) return fail(res, 402, E(`Тақта жазылыммен ашылады: ${grade}-сынып.`, `Доска доступна по подписке: ${grade} класс.`));
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.end(d);
    }

    const me = await profileName(user.id, token);

    // ҚТЖ (бүкіл жылдық жоспар): жазылыммен (тегін сынақ та), жүктеу шегіне кірмейді; «Мұғалімі» жолы толтырылады
    if (kind === 'ktzh') {
      let idx = {};
      try { idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'ktzh', 'index.json'), 'utf8')); } catch (_) { /* жоқ */ }
      const name = (idx[ru ? 'ru' : 'kk'] || {})[v];
      if (!name) return fail(res, 404, E('Бұл бағыттың ҚТЖ-сы әзірге жоқ.', 'КТП этого направления пока нет.'));
      if (!(await subOf(user.id, grade, token)).active) return fail(res, 402, E(`ҚТЖ жазылыммен ашылады: ${grade}-сынып.`, `КТП доступно по подписке: ${grade} класс.`));
      const data = personalizeKtzh(fs.readFileSync(path.join(ROOT, 'ktzh', ru ? 'ru' : '', v + '.docx')), me);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="ktzh_${v}.docx"; filename*=UTF-8''${encodeURIComponent(name)}`);
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Length', data.length);
      return res.end(data);
    }

    // орысша нұсқада жоқ файл түрі (слайд, парақ…) қазақшасынан беріледі
    const ruLesson = ru ? (manifest()[`ru:${v}:${n}`] || (grade < 10 ? manifest()[`ru:${grade}:${n}`] : null)) : null;
    const lesson = (ruLesson && ruLesson[kind]) ? ruLesson : (manifest()[`${v}:${n}`] || (grade < 10 ? manifest()[`${grade}:${n}`] : null));
    const file = lesson && lesson[kind];
    if (!file) return fail(res, 404, E('Бұл сабаққа мұндай файл жоқ.', 'У этого урока нет такого файла.'));

    if (url.searchParams.get('view') === '1') {
      const pv = ((ruLesson && ruLesson[kind]) ? find(previews(), ':' + kind) : (previews()[`${v}:${n}:${kind}`] || (grade < 10 ? previews()[`${grade}:${n}:${kind}`] : null)));
      if (!pv) return fail(res, 404, E('Бұл файлдың алдын ала көрінісі әзірге жоқ.', 'Предпросмотр этого файла пока не готов.'));
      const total = pv.files.length;
      let open = total;
      if (!(await subOf(user.id, grade, token)).active) open = Math.min(total, FREE_PAGES[kind]);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.end(JSON.stringify({ total, locked: open < total, w: pv.w, h: pv.h,
        pages: pv.files.slice(0, open).map((f) => `/pv/${pv.dir}/${f}`) }));
    }

    const sub = await subOf(user.id, grade, token);
    if (!sub.active) return fail(res, 402, E(`Материалдар жазылыммен ашылады: ${grade}-сынып.`, `Материалы доступны по подписке: ${grade} класс.`));
    let trialLeft = null;
    if (sub.trial) {
      // тегін кезең: барлық сынып бойынша TRIAL_FILES файлға дейін (қарау шектелмейді)
      const all = await sb(`/rest/v1/downloads?select=id&user_id=eq.${user.id}&limit=${TRIAL_FILES + 1}`, token);
      const used = all.ok ? (await all.json()).length : TRIAL_FILES;
      if (used >= TRIAL_FILES) return fail(res, 403, E(`Тегін кезеңде ${TRIAL_FILES} файл жүктеуге болады — шек бітті. Жазылымды рәсімдесеңіз, шектеу алынады.`, `В бесплатный период можно скачать ${TRIAL_FILES} файлов — лимит исчерпан. Оформите подписку, чтобы снять ограничение.`));
      trialLeft = TRIAL_FILES - used - 1;
    } else if (sub.free && sub.free.max_files != null) {
      // әкімшінің тегін кезеңі: кезең басталғаннан бері барлық сынып бойынша max_files файлға дейін
      const lim = sub.free.max_files;
      const since = encodeURIComponent(`${sub.free.starts}T00:00:00+05:00`);
      const all = await sb(`/rest/v1/downloads?select=id&user_id=eq.${user.id}&created_at=gte.${since}&limit=${lim + 1}`, token);
      const used = all.ok ? (await all.json()).length : lim;
      if (used >= lim) return fail(res, 403, E(`Тегін кезеңде ${lim} файл жүктеуге болады — шек бітті. Жазылымды рәсімдесеңіз, шектеу алынады.`, `В бесплатный период можно скачать ${lim} файлов — лимит исчерпан. Оформите подписку, чтобы снять ограничение.`));
      trialLeft = lim - used - 1;
    }
    if (sub.trial || sub.free) {
      const stop = await freeGuard(user, token, E);
      if (stop) return fail(res, 429, stop);
    }

    const c = await sb(`/rest/v1/downloads?select=id&user_id=eq.${user.id}&grade=eq.${grade}&n=eq.${n}&kind=eq.${kind}&variant=eq.${encodeURIComponent(v)}`, token);
    const prev = c.ok ? await c.json() : [];
    if (prev.length >= MAX_PER_FILE) return fail(res, 429, E('Бұл файлды жүктеу шегі бітті. Қажет болса, бізге жазыңыз.', 'Лимит скачиваний этого файла исчерпан. При необходимости напишите нам.'));

    const row = { user_id: user.id, grade, n, kind, variant: v };
    const ip = clientIp(req);
    let ins = await sb('/rest/v1/downloads', token, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(ip ? { ...row, ip } : row) });
    // downloads.ip бағаны әлі қосылмаған болса (көшіру іске қосылмаған), IP-сіз жазамыз
    if (!ins.ok && ip) ins = await sb('/rest/v1/downloads', token, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) });
    if (!ins.ok) return fail(res, 500, E('Жүктеуді тіркеу мүмкін болмады. Кейінірек қайталап көріңіз.', 'Не удалось зарегистрировать скачивание. Попробуйте позже.'));

    let data = fs.readFileSync(path.join(ROOT, file.path));
    if (kind === 'kmzh') data = personalizeKmzh(data, { teacher: me, date: dmy(lesson.date) });
    res.statusCode = 200;
    if (trialLeft !== null) { res.setHeader('X-Trial-Left', String(trialLeft)); res.setHeader('Access-Control-Expose-Headers', 'X-Trial-Left'); }
    // түрі файлдың кеңейтуінен (БЖБ/ТЖБ — PDF: оқушы парақтары + мұғалімге жауаптар)
    res.setHeader('Content-Type', {
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      '.pdf': 'application/pdf',
    }[path.extname(file.path)] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${kind}_${v}_${n}${path.extname(file.path)}"; filename*=UTF-8''${encodeURIComponent(file.name)}`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Length', data.length);
    res.end(data);
  } catch (e) {
    console.error(e);
    fail(res, 500, /[?&]lang=ru/.test(req.url || '') ? 'Ошибка сервера. Попробуйте позже.' : 'Сервер қатесі. Кейінірек қайталап көріңіз.');
  }
};
