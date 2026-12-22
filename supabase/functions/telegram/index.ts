// Сабақтас: Telegram бот.
// 1) Telegram webhook: /start <код> мұғалімнің аккаунтын чатпен байланыстырады, /stop ажыратады.
// 2) {type:'request', id}: жаңа өтінім туралы әкімшілерге хабар (дерекқор триггерінен).
// 3) {type:'decided', id}: төлем расталғанын мұғалімге хабарлау (дерекқор триггерінен).
// 4) {type:'weekly'}: дүйсенбі сайын осы аптаның сабақтары (pg_cron-нан).
// 5) GET ?setup=1: webhook-ты осы функцияға бағыттау.
// 7) {type:'trial_end'}: тегін сынақтың соңғы күні мұғалімге еске салу (pg_cron, күн сайын).
// 8) {type:'msg', id}: кабинеттегі хат алмасу — мұғалімнің хаты әкімшілерге, әкімшінің жауабы мұғалімге.
// 6) /start p<өтінім>: мұғалім Kaspi чегін ботқа жібереді → әкімшіге «Растау / Бас тарту» батырмаларымен келеді.
// 9) {type:'tomorrow'}: күн сайын 19:00-де ертеңгі сабақтар (сабақ күндерін белгілеген мұғалімге); «ҚМЖ алу» файлды чатқа салады.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { applyDays } from './days.ts';

let TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
const SITE = Deno.env.get('SITE_URL') ?? 'https://sabaqtas-kz.vercel.app';
const KASPI = '+7 776 870 7500'; // аударым нөмірі (сайттағы web/src/app/lib/config.ts → kaspi)
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const esc = (s: unknown) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
const fmt = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' ₸';
const dm = (iso: string) => iso.slice(8, 10) + '.' + iso.slice(5, 7);

async function secret(): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fs-webhook:' + TOKEN));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 48);
}
async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}
const send = (chat_id: number, text: string, button?: { text: string; url: string } | { inline_keyboard: unknown[] }) =>
  tg('sendMessage', { chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true,
    ...(button ? { reply_markup: 'inline_keyboard' in button ? button : { inline_keyboard: [[button]] } } : {}) });
const decideKb = (id: string) => ({ inline_keyboard: [[{ text: '✅ Растау', callback_data: 'ok:' + id }, { text: '❌ Бас тарту', callback_data: 'no:' + id }]] });
const code = (id: string) => id.slice(0, 8).toUpperCase();
const uuidOf = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
const planTxt = (r: any) => `${r.grades.join(', ')}-сынып · ${r.plan === 'month' ? '1 ай' : '1 жыл'} · <b>${fmt(r.amount)}</b>` +
  (r.promo_code ? `\nПромокод: ${esc(r.promo_code)} (−${fmt(r.discount || 0)})` : '');
/** бағалар — әкімші панельдегі prices кестесінен (жеңілдік мерзімін ескеріп) */
async function priceText() {
  const { data } = await db.from('prices').select('plan,grade,price,sale_price,sale_until');
  const today = week().today;
  const now = (p: string, g: number) => { const r = (data ?? []).find((x: any) => x.plan === p && x.grade === g); if (!r) return null;
    return r.sale_price != null && (!r.sale_until || r.sale_until >= today) ? r.sale_price : r.price; };
  const rng = (p: string, gs: number[]) => { const v = gs.map((g) => now(p, g) ?? 0); const a = Math.min(...v), b = Math.max(...v); return a === b ? fmt(a) : `${fmt(a)}–${fmt(b)}`; };
  const all = now('year', 0);
  return `Жазылым: айына әр сыныпқа <b>${rng('month', [7, 8, 9, 10, 11])}</b>; жылына 7–9-сынып <b>${rng('year', [7, 8, 9])}</b>, 10–11-сынып <b>${rng('year', [10, 11])}</b>` +
    (all != null ? `, барлық сынып бірге <b>${fmt(all)}</b>` : '') + '.';
}
async function summary(r: any) {
  const { data: u } = await db.from('profiles').select('full_name,phone,school').eq('id', r.user_id).maybeSingle();
  return `Өтінім №${code(r.id)}\n${esc(u?.full_name)} · ${esc(u?.phone)}\n${esc(u?.school)}\n${planTxt(r)}`;
}
async function adminChats(): Promise<number[]> {
  const { data } = await db.from('profiles').select('tg_chat_id').eq('is_admin', true).not('tg_chat_id', 'is', null);
  return (data ?? []).map((a) => a.tg_chat_id);
}

function week(now = Date.now()) {
  const t = new Date(now + 5 * 3600 * 1000);
  const dow = (t.getUTCDay() + 6) % 7;
  const mon = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - dow));
  const sun = new Date(mon.getTime() + 6 * 86400000);
  return { today: t.toISOString().slice(0, 10), from: mon.toISOString().slice(0, 10), to: sun.toISOString().slice(0, 10) };
}
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

async function onCallback(q: any) {
  const [act, id, num] = String(q.data ?? '').split(':');
  const answer = (text: string) => tg('answerCallbackQuery', { callback_query_id: q.id, text });
  if (act === 'k') return onKmzh(q, id, Number(num));
  if (!['ok', 'no'].includes(act) || !id) return answer('Белгісіз әрекет');
  const { data: adm } = await db.from('profiles').select('full_name').eq('tg_chat_id', q.from.id).eq('is_admin', true).maybeSingle();
  if (!adm) return answer('Тек әкімші раста алады');
  const { error } = await db.rpc('decide_request', { p_id: id, p_approve: act === 'ok' });
  const { data: r } = await db.from('payment_requests').select('*').eq('id', id).maybeSingle();
  if (!r) return answer('Өтінім табылмады');
  const done = r.status === 'approved' ? '✅ <b>Расталды</b>, жазылым ашылды' : r.status === 'rejected' ? '❌ <b>Бас тартылды</b>' : '';
  const text = (await summary(r)) + (done ? `\n\n${done}` : '');
  const m = q.message;
  if (m) {
    const base = { chat_id: m.chat.id, message_id: m.message_id, parse_mode: 'HTML', reply_markup: done ? { inline_keyboard: [] } : decideKb(id) };
    if (m.caption !== undefined || m.photo || m.document) await tg('editMessageCaption', { ...base, caption: text });
    else await tg('editMessageText', { ...base, text, disable_web_page_preview: true });
  }
  if (error) return answer(/not pending/.test(error.message) ? 'Бұл өтінім бұрын қаралған' : 'Қате: ' + error.message);
  return answer(act === 'ok' ? 'Расталды. Мұғалімге хабар кетті.' : 'Бас тартылды');
}

/** Мұғалімнің атынан сайттың өз жүктеу жолы: жазылым, шек, аты-жөні — бәрі сайттағыдай. */
async function kmzhFile(uid: string, v: string, n: number): Promise<{ blob: Blob; name: string } | { error: string }> {
  const { data: u } = await db.auth.admin.getUserById(uid);
  if (!u?.user?.email) return { error: 'Аккаунт табылмады.' };
  const { data: link } = await db.auth.admin.generateLink({ type: 'magiclink', email: u.user.email });
  const own = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: s } = await own.auth.verifyOtp({ type: 'magiclink', token_hash: link?.properties?.hashed_token ?? '' });
  if (!s?.session) return { error: 'Файлды алу мүмкін болмады. Кабинеттен жүктеп көріңіз.' };
  try {
    const r = await fetch(`${SITE}/api/download?v=${encodeURIComponent(v)}&n=${n}&kind=kmzh`, { headers: { Authorization: 'Bearer ' + s.session.access_token } });
    if (!r.ok) return { error: (await r.json().catch(() => null))?.error ?? 'Файлды алу мүмкін болмады.' };
    const m = /filename\*=UTF-8''([^;]+)/.exec(r.headers.get('content-disposition') ?? '');
    const blob = await r.blob();
    // бұл жүктеудің IP-і — сервердікі: көп аккаунтты тексеруге араласпауы керек
    const { data: row } = await db.from('downloads').select('id').eq('user_id', uid).eq('variant', v).eq('n', n).eq('kind', 'kmzh').order('id', { ascending: false }).limit(1).maybeSingle();
    if (row) await db.from('downloads').update({ ip: null }).eq('id', row.id);
    return { blob, name: m ? decodeURIComponent(m[1]) : `ҚМЖ ${v} №${n}.docx` };
  } finally {
    await own.auth.signOut({ scope: 'local' });
  }
}
async function onKmzh(q: any, v: string, n: number) {
  const chat = q.from.id as number;
  const answer = (text: string) => tg('answerCallbackQuery', { callback_query_id: q.id, text });
  if (!/^[0-9a-z-]{1,12}$/.test(v ?? '') || !(n > 0)) return answer('Белгісіз әрекет');
  const { data: p } = await db.from('profiles').select('id').eq('tg_chat_id', chat).maybeSingle();
  if (!p) return answer('Алдымен кабинеттен Telegram-ды қосыңыз.');
  await answer('ҚМЖ дайындалып жатыр…');
  const f = await kmzhFile(p.id, v, n);
  if ('error' in f) return send(chat, esc(f.error), { text: 'Кабинетті ашу', url: SITE + '/app' });
  const form = new FormData();
  form.append('chat_id', String(chat)); form.append('document', f.blob, f.name);
  const r = await (await fetch(`https://api.telegram.org/bot${TOKEN}/sendDocument`, { method: 'POST', body: form })).json();
  if (!r.ok) return send(chat, 'Файлды жіберу мүмкін болмады. Кабинеттен жүктеп көріңіз.', { text: 'Кабинетті ашу', url: SITE + '/app' });
}

async function onPayStart(chat: number, hex: string) {
  const { data: r } = await db.from('payment_requests').select('*').eq('id', uuidOf(hex)).maybeSingle();
  if (!r) return send(chat, 'Өтінім табылмады. Кабинеттен қайта ашып көріңіз.', { text: 'Кабинетті ашу', url: SITE + '/app' });
  if (r.status !== 'pending') return send(chat, `Өтінім №${code(r.id)} бұрын қаралған: ${r.status === 'approved' ? 'расталды ✅' : 'расталмады'}.`, { text: 'Кабинетті ашу', url: SITE + '/app' });
  await db.from('payment_requests').update({ payer_chat: chat }).eq('id', r.id);
  const { data: p } = await db.from('profiles').select('tg_chat_id').eq('id', r.user_id).maybeSingle();
  if (p && !p.tg_chat_id) {
    const { data: taken } = await db.from('profiles').select('id').eq('tg_chat_id', chat).maybeSingle();
    if (!taken) await db.from('profiles').update({ tg_chat_id: chat }).eq('id', r.user_id);
  }
  return send(chat, `🧾 <b>Өтінім №${code(r.id)}</b>\n${planTxt(r)}\n\n1. Сомасын Kaspi, Halyk немесе Forte арқылы мына нөмірге аударыңыз: <b>${KASPI}</b> (Саят А.)\n2. Төлем чегін (PDF немесе скриншот) <b>осы чатқа</b> жіберіңіз.\n\nТөлем расталған соң жазылым өзі ашылады, осы жерге хабар келеді.`);
}

async function onReceipt(m: any) {
  const chat = m.chat.id as number;
  let { data: r } = await db.from('payment_requests').select('*').eq('payer_chat', chat).eq('status', 'pending').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!r) {
    const { data: p } = await db.from('profiles').select('id').eq('tg_chat_id', chat).maybeSingle();
    if (p) ({ data: r } = await db.from('payment_requests').select('*').eq('user_id', p.id).eq('status', 'pending').order('created_at', { ascending: false }).limit(1).maybeSingle());
  }
  if (!r) return send(chat, 'Төлем күтіп тұрған өтінім табылмады. Алдымен кабинетте «Жазылым» бөлімінен өтінім жіберіңіз.', { text: 'Кабинетті ашу', url: SITE + '/app' });
  const caption = `🧾 <b>Чек келді</b>\n${await summary(r)}\n\nKaspi-де ақша түскенін тексеріп, растаңыз.`;
  const admins = await adminChats();
  for (const a of admins) await tg('copyMessage', { chat_id: a, from_chat_id: chat, message_id: m.message_id, caption, parse_mode: 'HTML', reply_markup: decideKb(r.id) });
  await db.from('payment_requests').update({ receipt_at: new Date().toISOString(), payer_chat: chat }).eq('id', r.id);
  return send(chat, admins.length ? `Чек қабылданды ✅\nТөлем расталған соң жазылым ашылады, осы жерге хабар келеді.` : 'Чек қабылданды. Әкімші жақын арада тексереді.');
}

async function onUpdate(u: any) {
  if (u.callback_query) return onCallback(u.callback_query);
  const m = u.message;
  if (m?.chat?.id && (m.photo || m.document)) return onReceipt(m);
  if (!m?.chat?.id || typeof m.text !== 'string') return;
  const chat = m.chat.id as number;
  const [cmd, arg] = m.text.trim().split(/\s+/, 2);
  if (cmd === '/start' && arg && /^p[0-9a-f]{32}$/.test(arg)) return onPayStart(chat, arg.slice(1));
  if (cmd === '/start' && arg && /^[0-9a-f]{12,40}$/.test(arg)) {
    const { data: p } = await db.from('profiles').select('id,full_name,is_admin,days').eq('tg_code', arg).maybeSingle();
    if (!p) return send(chat, 'Сілтеменің мерзімі өткен. Кабинеттегі «Telegram-ды қосу» батырмасын қайта басыңыз.', { text: 'Кабинетті ашу', url: SITE + '/app' });
    await db.from('profiles').update({ tg_chat_id: null }).eq('tg_chat_id', chat);
    await db.from('profiles').update({ tg_chat_id: chat, tg_code: null }).eq('id', p.id);
    return send(chat, p.is_admin
      ? `Сәлеметсіз бе, ${esc(p.full_name)}! Әкімші хабарламалары қосылды: жаңа өтінім түскенде осы жерге хабар келеді.`
      : `Сәлеметсіз бе, ${esc(p.full_name)}! Telegram қосылды. ` + (Object.keys(p.days ?? {}).length
        ? 'Сабағыңыздың алдындағы кеші, сағат 19:00-де, ертеңгі сабақты осында жіберемін: ҚМЖ файлы мен тақта сілтемесі.'
        : 'Кабинетте сабақ күндеріңізді белгілесеңіз, ертеңгі сабақты алдын ала кешке жіберіп отырамын. Әзірге дүйсенбі сайын аптаның сабақтары келеді.') + ' Ажырату үшін /stop деп жазыңыз.',
      p.is_admin ? undefined : { text: 'Кабинетті ашу', url: SITE + '/app' });
  }
  if (cmd === '/stop') {
    await db.from('profiles').update({ tg_chat_id: null }).eq('tg_chat_id', chat);
    return send(chat, 'Хабарламалар өшірілді. Қайта қосу үшін кабинеттегі «Telegram-ды қосу» батырмасын басыңыз.');
  }
  return send(chat, 'Бұл — Сабақтас боты. Хабарламаларды қосу үшін кабинетке кіріп, «Telegram-ды қосу» батырмасын басыңыз.', { text: 'Кабинетті ашу', url: SITE + '/app' });
}

async function onRequest(id: string) {
  const { data: r } = await db.from('payment_requests').select('*').eq('id', id).maybeSingle();
  if (!r || r.notified || r.status !== 'pending') return { skipped: true };
  await db.from('payment_requests').update({ notified: true }).eq('id', id);
  const admins = await adminChats();
  const text = `🆕 <b>Жаңа өтінім</b>\n${await summary(r)}\n\nЧек ботқа келгенде бөлек хабар түседі. Ақша түскенін көрсеңіз, осы жерден де растай аласыз.`;
  for (const a of admins) await send(a, text, decideKb(r.id));
  return { sent: admins.length };
}

async function onDecided(id: string) {
  const { data: r } = await db.from('payment_requests').select('*').eq('id', id).maybeSingle();
  if (!r || r.notified_decision || r.status === 'pending') return { skipped: true };
  await db.from('payment_requests').update({ notified_decision: true }).eq('id', id);
  const { data: u } = await db.from('profiles').select('tg_chat_id').eq('id', r.user_id).maybeSingle();
  const to = u?.tg_chat_id ?? r.payer_chat;
  if (!to) return { sent: 0 };
  if (r.status === 'approved') {
    const { data: subs } = await db.from('subscriptions').select('grade,paid_until').eq('user_id', r.user_id).in('grade', r.grades);
    const lines = (subs ?? []).map((s) => `${s.grade}-сынып: ${s.paid_until.split('-').reverse().join('.')} дейін`).join('\n');
    await send(to, `✅ Төлем расталды. Жазылым ашылды:\n${lines}`, { text: 'Сабақтарды ашу', url: SITE + '/app' });
  } else {
    await send(to, `Өтінім №${id.slice(0, 8).toUpperCase()} расталмады. Сұрағыңыз болса, WhatsApp арқылы жазыңыз.`);
  }
  return { sent: 1 };
}

async function onWeekly() {
  const w = week();
  const { error: dup } = await db.from('tg_weekly_log').insert({ week: w.from });
  if (dup) return { skipped: 'already sent this week' };
  const lessons: any[] = await (await fetch(SITE + '/lessons.json')).json();
  const { data: subs } = await db.from('subscriptions').select('user_id,grade,paid_until,trial').gte('paid_until', w.today);
  const byUser = new Map<string, any[]>();
  for (const s of subs ?? []) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);
  if (!byUser.size) return { sent: 0 };
  const { data: people } = await db.from('profiles').select('id,full_name,tg_chat_id,variants,days').in('id', [...byUser.keys()]).not('tg_chat_id', 'is', null);
  const DIR: Record<string, string> = { zhmb: 'ЖМБ', kgb: 'ҚГБ' };
  let sent = 0;
  for (const p of people ?? []) {
    if (Object.keys(p.days ?? {}).length) continue; // бұларға әр сабақтың алдында кешке келеді
    const ss = byUser.get(p.id)!.sort((a, b) => a.grade - b.grade);
    const paid = ss.filter((s) => !s.trial);
    const use = paid.length ? paid : ss;
    const blocks = use.flatMap((s) => {
      const mine: string[] = p.variants ?? [];
      const vs: string[] = mine.filter((v: string) => (v === String(s.grade) || v.startsWith(s.grade + '-')) && lessons.some((l) => l.v === v));
      return vs.map((v) => {
        const [, d, h] = v.split('-');
        const title = `<b>${s.grade}-сынып${d ? ` · ${DIR[d]} · ${h} сағ.` : ''}</b>`;
        const ls = lessons.filter((l) => l.v === v && l.date >= w.from && l.date <= w.to);
        if (!ls.length) return `${title}\nБұл аптада сабақ жоқ.`;
        return `${title}\n` + ls.map((l) => `• ${dm(l.date)} — ${esc(l.topic)}`).join('\n');
      });
    }).join('\n\n');
    if (!blocks) continue;
    const head = `📚 <b>Осы аптаның сабақтары</b> (${dm(w.from)}–${dm(w.to)})\nҚМЖ, презентация, жұмыс парағы және тақта кабинетте ашық.\n\n`;
    const tail = paid.length ? '' : '\n\nТегін сынақ аяқталған соң материалдар мен тақта жазылыммен ашылады.';
    await send(p.tg_chat_id, head + blocks + tail, { text: 'Кабинетті ашу', url: SITE + '/app' });
    sent++;
    await new Promise((r) => setTimeout(r, 60));
  }
  await db.from('tg_weekly_log').update({ sent }).eq('week', w.from);
  return { sent };
}

/** Ертеңгі сабақтар: сабақ күндерін белгілеген, рұқсаты (жазылым, сынақ не тегін кезең) бар мұғалімге */
async function onTomorrow() {
  const now = new Date(Date.now() + 5 * 3600 * 1000), h = now.getUTCHours();
  if (h < 18 || h > 21) return { skipped: 'evening only' }; // басқа уақытта шақырылса, мұғалімді мазаламайды
  const day = new Date(now.getTime() + 864e5).toISOString().slice(0, 10);
  const lessons: any[] = await (await fetch(SITE + '/lessons.json')).json();
  const { error: dup } = await db.from('tg_daily_log').insert({ day });
  if (dup) return { skipped: 'already sent' };
  const [{ data: people }, { data: subs }, { data: free }, { data: blocked }] = await Promise.all([
    db.from('profiles').select('id,tg_chat_id,variants,days').not('tg_chat_id', 'is', null).neq('days', '{}'),
    db.from('subscriptions').select('user_id,grade').gte('paid_until', day),
    db.from('free_periods').select('grades').eq('active', true).lte('starts', day).gte('ends', day),
    db.from('blocked_users').select('user_id'),
  ]);
  const open = new Set((subs ?? []).map((s) => `${s.user_id}|${s.grade}`)), all = new Set((free ?? []).flatMap((f) => f.grades as number[]));
  const stop = new Set((blocked ?? []).map((b) => b.user_id));
  let sent = 0;
  for (const p of people ?? []) {
    if (stop.has(p.id)) continue;
    const mine = lessons.filter((l) => (p.variants ?? []).includes(l.v) && p.days?.[l.v]?.length);
    const ls = applyDays(mine, p.days).filter((l) => l.date === day && (all.has(parseInt(l.v)) || open.has(`${p.id}|${parseInt(l.v)}`))).sort((a, b) => parseInt(a.v) - parseInt(b.v) || a.n - b.n);
    if (!ls.length) continue;
    const text = `📚 <b>Ертеңгі ${ls.length > 1 ? 'сабақтар' : 'сабақ'}</b> · ${dm(day)}\n\n` + ls.map((l) => `<b>${parseInt(l.v)}-сынып, №${esc(l.disp)}</b>\n${esc(l.topic)}`).join('\n\n');
    const tag = (l: any) => (ls.length > 1 ? ` ${parseInt(l.v)}-сынып №${l.disp}` : '');
    const rows = ls.map((l) => [
      ...(l.kmzh ? [{ text: ls.length > 1 ? `📄 ҚМЖ${tag(l)}` : '📄 ҚМЖ алу', callback_data: `k:${l.v}:${l.n}` }] : []),
      { text: ls.length > 1 ? '▶ Тақта' : '▶ Тақтада ашу', url: `${SITE}/board?v=${encodeURIComponent(l.v)}&n=${l.n}` },
    ]);
    const r = await send(p.tg_chat_id, text, { inline_keyboard: rows });
    if (r?.ok) sent++;
    await new Promise((x) => setTimeout(x, 60));
  }
  await db.from('tg_daily_log').update({ sent }).eq('day', day);
  return { sent };
}

async function onTrialEnd() {
  const today = week().today;
  const { data: subs } = await db.from('subscriptions').select('user_id,trial,paid_until').gte('paid_until', today);
  const byUser = new Map<string, any[]>();
  for (const s of subs ?? []) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);
  // trial ends today and nothing is paid
  const ids = [...byUser].filter(([, ss]) => ss.every((s) => s.trial) && ss.some((s) => s.paid_until === today)).map(([id]) => id);
  if (!ids.length) return { sent: 0 };
  const { data: people } = await db.from('profiles').select('id,full_name,tg_chat_id').in('id', ids).not('tg_chat_id', 'is', null).is('trial_reminded_at', null);
  let sent = 0;
  const prices = await priceText();
  for (const p of people ?? []) {
    await send(p.tg_chat_id, `⏰ <b>Тегін сынақ бүгін аяқталады</b>\n\nЕртеңнен бастап ҚМЖ, презентация, жұмыс парағы және тақта жазылыммен ашылады.\n\n${prices}`, { text: 'Жазылымды рәсімдеу', url: SITE + '/app' });
    await db.from('profiles').update({ trial_reminded_at: new Date().toISOString() }).eq('id', p.id);
    sent++;
    await new Promise((r) => setTimeout(r, 60));
  }
  return { sent };
}

async function onMsg(id: string) {
  const { data: m } = await db.from('messages').select('*').eq('id', id).maybeSingle();
  // тек жаңа хат (қайта шақырып спам жасауға болмайды)
  if (!m || Date.now() - Date.parse(m.created_at) > 120000) return { skipped: true };
  const body = esc(String(m.body).slice(0, 1500));
  if (!m.from_admin) {
    const { data: u } = await db.from('profiles').select('full_name,phone,school').eq('id', m.user_id).maybeSingle();
    const admins = await adminChats();
    for (const a of admins) await send(a, `💬 <b>Жаңа хат</b>\n${esc(u?.full_name)}${u?.phone ? ' · ' + esc(u.phone) : ''}\n\n${body}`, { text: 'Жауап беру', url: SITE + '/admin' });
    return { sent: admins.length };
  }
  const { data: u } = await db.from('profiles').select('tg_chat_id').eq('id', m.user_id).maybeSingle();
  if (!u?.tg_chat_id) return { sent: 0 };
  await send(u.tg_chat_id, `💬 <b>Әкімшіден жауап</b>\n\n${body}`, { text: 'Хатты ашу', url: SITE + '/app' });
  return { sent: 1 };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (!Deno.env.get('TELEGRAM_BOT_TOKEN')) {
    const { data } = await db.from('app_secrets').select('value').eq('name', 'TELEGRAM_BOT_TOKEN').maybeSingle();
    TOKEN = data?.value ?? '';
  }
  if (!TOKEN) return json({ error: 'TELEGRAM_BOT_TOKEN орнатылмаған' }, 503);
  const url = new URL(req.url);
  if (req.method === 'GET' && url.searchParams.get('setup') === '1') {
    const hook = `${Deno.env.get('SUPABASE_URL')}/functions/v1/telegram`;
    const r = await tg('setWebhook', { url: hook, secret_token: await secret(), allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
    const me = await tg('getMe', {});
    return json({ webhook: r, bot: me?.result?.username });
  }
  if (req.method !== 'POST') return json({ ok: true });
  try {
    if (req.headers.get('x-telegram-bot-api-secret-token')) {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== await secret()) return json({ error: 'forbidden' }, 403);
      await onUpdate(await req.json());
      return json({ ok: true });
    }
    const b = await req.json();
    if (b?.type === 'request' && typeof b.id === 'string') return json(await onRequest(b.id));
    if (b?.type === 'decided' && typeof b.id === 'string') return json(await onDecided(b.id));
    if (b?.type === 'weekly') return json(await onWeekly());
    if (b?.type === 'tomorrow') return json(await onTomorrow());
    if (b?.type === 'trial_end') return json(await onTrialEnd());
    if (b?.type === 'msg' && typeof b.id === 'string') return json(await onMsg(b.id));
    return json({ error: 'unknown' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: 'server' }, 500);
  }
});
