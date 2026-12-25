import { NAMES } from '../oiyn/games';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAccount } from '../lib/account';
import { CONFIG, week } from '../lib/config';
import { loadLessons, money, sb, type Lesson, type PayRequest, type Profile, type Sub } from '../lib/data';
import { Note, PasswordInput, Segmented, useToast } from '../ui/kit';
import { AccountNav, Footer } from '../ui/Layout';
import { allReviews, type Review } from '../lib/reviews';
import { AdminFree } from './AdminFree';
import { AdminPrices, AdminPromos } from './AdminPricing';
import { AdminInbox, AdminNotices } from './AdminComms';
import { AdminReviews } from './AdminReviews';
import { AdminTeachers, useSuspects, type Filter } from './AdminTeachers';
import { waLink, waited, type Block, type Row } from './adminLib';

/** /admin — бес бөлім: басты (не істеу керек), мұғалімдер, хаттар, бағалар, Telegram бот */
export default function Admin() {
  const { ready, session, profile } = useAccount();
  return (
    <div className="shell">
      <AccountNav />
      <main className="container adm">
        {!ready || (session && !profile) ? <div className="skel" style={{ height: 300, marginTop: 48 }} />
          : !session ? <AdminLogin />
          : !profile?.is_admin ? <div className="empty" style={{ marginTop: 48 }}>Бұл аккаунтта әкімші құқығы жоқ.</div>
          : <Dashboard />}
      </main>
      <Footer />
    </div>
  );
}

function AdminLogin() {
  const [msg, setMsg] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setMsg('');
    const f = new FormData(e.currentTarget), u = String(f.get('u')).trim().toLowerCase();
    const { error } = await sb.auth.signInWithPassword({ email: u.includes('@') ? u : u + CONFIG.loginDomain, password: String(f.get('p')) });
    if (error) setMsg(/Invalid login/i.test(error.message) ? 'Логин немесе құпиясөз қате.' : 'Қате: ' + error.message);
  };
  return (
    <section className="auth page-enter">
      <div className="auth__head"><h1 className="t-title">Әкімші панелі</h1></div>
      <form className="form" onSubmit={submit}>
        <label className="field"><span>Логин</span><input className="input" name="u" autoComplete="username" autoCapitalize="off" spellCheck={false} required /></label>
        <label className="field"><span>Құпиясөз</span><PasswordInput name="p" autoComplete="current-password" required /></label>
        <Note>{msg}</Note>
        <button className="btn btn--lg btn--primary btn--block" type="submit">Кіру</button>
      </form>
    </section>
  );
}

type Tab = 'basty' | 'mugalimder' | 'hattar' | 'bagalar' | 'bot';
const TABS: [Tab, string][] = [['basty', 'Басты'], ['mugalimder', 'Мұғалімдер'], ['hattar', 'Хаттар'], ['bagalar', 'Бағалар'], ['bot', 'Бот']];
const readTab = (): Tab => TABS.find(([k]) => k === location.hash.slice(1))?.[0] || 'basty';

function Dashboard() {
  const { session } = useAccount();
  const toast = useToast();
  // бөлім мекенжайда тұрады: бет жаңарса да, «Артқа» басылса да сол жерде қалады
  const [tab, setTab] = useState<Tab>(readTab);
  useEffect(() => { const f = () => setTab(readTab()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  // телефонда таңдалған қойынды экранға сыйып тұрсын
  useEffect(() => { document.querySelector('.adm__tabs [aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [tab]);
  const go = (t: Tab) => { location.hash = t; scrollTo(0, 0); };
  const [P, setP] = useState<Profile[]>([]);
  const [S, setS] = useState<(Sub & { user_id: string })[]>([]);
  const [R, setR] = useState<PayRequest[]>([]);
  const [D30, setD30] = useState<Row[]>([]);
  const [L, setL] = useState<Record<string, Lesson>>({});
  const [B, setB] = useState<Record<string, Block>>({});
  const [bot, setBot] = useState<boolean | null>(null);
  const [mail, setMail] = useState(0);
  const [rev, setRev] = useState<Review[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [msgView, setMsgView] = useState<'inbox' | 'notice' | 'review'>('inbox');
  const [priceView, setPriceView] = useState<'price' | 'promo' | 'free'>('price');

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [p, s, r, d, b, bl] = await Promise.all([
        sb.from('profiles').select('*').order('created_at', { ascending: false }),
        sb.from('subscriptions').select('*'),
        sb.from('payment_requests').select('*').order('created_at', { ascending: true }),
        sb.from('downloads').select('*').gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString()).order('created_at', { ascending: false }).limit(5000),
        sb.rpc('bot_token_set'),
        sb.from('blocked_users').select('user_id,reason,created_at'),
      ]);
      if (p.error) throw p.error;
      setB(Object.fromEntries(((bl.data as Block[]) || []).map((x) => [x.user_id, x])));
      setP(p.data as Profile[]); setS((s.data as never) || []); setR((r.data as PayRequest[]) || []); setD30((d.data as Row[]) || []); setBot(!!b.data);
      setLoaded(true);
    } catch (e) { toast('Жүктеу қатесі: ' + (e as Error).message); }
    setBusy(false);
  }, [toast]);
  const loadMail = useCallback(async () => {
    const [m, r] = await Promise.all([sb.from('messages').select('id', { count: 'exact', head: true }).eq('from_admin', false).is('read_at', null), allReviews().catch(() => [])]);
    setMail(m.count || 0); setRev(r);
  }, []);
  useEffect(() => { void load(); loadLessons().then((ls) => setL(Object.fromEntries(ls.map((x) => [x.v + ':' + x.n, x])))); }, [load]);
  useEffect(() => { void loadMail(); const t = setInterval(() => void loadMail(), 60000); return () => clearInterval(t); }, [loadMail, tab]);

  const today = week().today, sus = useSuspects(P, D30);
  const pend = R.filter((x) => x.status === 'pending');
  const nSus = P.filter((u) => sus.why[u.id] && !B[u.id]).length;
  // жасырылған ескі пікірлер еске салына бермейді: тек соңғы 14 күнде келгені
  const nRev = rev.filter((x) => !x.approved && Date.parse(x.created_at) > Date.now() - 14 * 864e5).length;
  const teachers = P.filter((x) => !x.is_admin).length;
  const badge: Partial<Record<Tab, number>> = { basty: pend.length, hattar: mail };

  return (
    <div className="page-enter">
      <div className="adm__head"><h1 className="t-title">Әкімші</h1><button className="btn btn--sm" type="button" disabled={busy} onClick={() => { void load(); void loadMail(); }}>{busy ? 'Жаңартылуда…' : 'Жаңарту'}</button></div>
      <div className="adm__tabs"><div className="tabs" role="tablist" aria-label="Әкімші бөлімдері">
        {TABS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => go(k)}>{t}{badge[k] ? <span className="umenu__badge">{badge[k]}</span> : null}</button>)}
      </div></div>

      {!loaded ? <div className="skel" style={{ height: 260, marginTop: 24 }} /> : <div className="adm__body" key={tab}>
        {tab === 'basty' && <Home P={P} S={S} R={R} D30={D30} pend={pend} today={today} reload={load} todo={[
          { n: mail, t: 'жаңа хат', go: () => { setMsgView('inbox'); go('hattar'); } },
          { n: nRev, t: 'жаңа пікір', go: () => { setMsgView('review'); go('hattar'); } },
          { n: nSus, t: 'күдікті аккаунт', go: () => { setFilter('sus'); go('mugalimder'); } },
        ]} />}
        {tab === 'mugalimder' && <AdminTeachers P={P} S={S} D30={D30} L={L} B={B} sus={sus} today={today} session={session} filter={filter} setFilter={setFilter} reload={load} />}
        {tab === 'hattar' && <>
          <Segmented label="Хаттар бөлімі" value={msgView} onChange={setMsgView} items={[{ value: 'inbox', label: 'Хаттар' }, { value: 'notice', label: 'Хабарландыру' }, { value: 'review', label: 'Пікірлер' }]} />
          {msgView === 'inbox' ? <AdminInbox profiles={P} /> : msgView === 'notice' ? <AdminNotices users={teachers} /> : <AdminReviews />}
        </>}
        {tab === 'bagalar' && <>
          <Segmented label="Бағалар бөлімі" value={priceView} onChange={setPriceView} items={[{ value: 'price', label: 'Бағалар' }, { value: 'promo', label: 'Промокод' }, { value: 'free', label: 'Тегін кезең' }]} />
          {priceView === 'price' ? <AdminPrices /> : priceView === 'promo' ? <AdminPromos /> : <AdminFree users={teachers} />}
        </>}
        {tab === 'bot' && <Bot bot={bot} me={P.find((x) => x.id === session?.user.id)} reload={load} />}
      </div>}
    </div>
  );
}

/** Басты: алдымен шешім күтіп тұрғаны, сосын есеп */
function Home({ P, S, R, D30, pend, today, todo, reload }: { P: Profile[]; S: (Sub & { user_id: string })[]; R: PayRequest[]; D30: Row[]; pend: PayRequest[]; today: string; todo: { n: number; t: string; go: () => void }[]; reload: () => Promise<void> }) {
  const toast = useToast();
  const [days, setDays] = useState<7 | 30>(7);
  const [busy, setBusy] = useState<string | null>(null);
  const [no, setNo] = useState<string | null>(null);
  const [use, setUse] = useState<{ active: number; returned: number; board: number; days_set: number; telegram: number } | null>(null);
  useEffect(() => { let off = false; void sb.rpc('admin_usage', { p_days: days }).then(({ data }) => { if (!off) setUse(data); }); return () => { off = true; }; }, [days]);
  const [gm, setGm] = useState<{ offer: number; demo: number; picked: number; start: number; finish: number; phones: number; top: { game: string; n: number }[] } | null>(null);
  useEffect(() => { let off = false; void sb.rpc('admin_games', { p_days: days }).then(({ data }) => { if (!off) setGm(data); }); return () => { off = true; }; }, [days]);
  const byId = useMemo(() => new Map(P.map((x) => [x.id, x])), [P]);
  const decide = async (id: string, ok: boolean) => {
    if (!ok && no !== id) { setNo(id); return; }
    setNo(null);
    setBusy(id);
    const { error } = await sb.rpc('decide_request', { p_id: id, p_approve: ok });
    setBusy(null);
    if (error) return toast('Қате: ' + error.message);
    toast(ok ? 'Жазылым ашылды' : 'Өтінім жабылды'); void reload();
  };
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const dl = D30.filter((x) => x.created_at >= since && !byId.get(x.user_id)?.is_admin), kmzh = dl.filter((x) => x.kind === 'kmzh').length;
  const appr = R.filter((x) => x.status === 'approved' && x.decided_at && x.decided_at >= since);
  const paid = new Set(S.filter((x) => !x.trial && x.paid_until >= today && !byId.get(x.user_id)?.is_admin).map((x) => x.user_id)).size;
  const stats: [string | number, string][] = [
    [P.filter((x) => !x.is_admin && (x.created_at || '') >= since).length, 'жаңа тіркелген'],
    [use?.active ?? '…', 'сайтты қолданған'], [use?.returned ?? '…', 'қайта келген'], [use?.board ?? '…', 'тақтаны ашқан'],
    [new Set(dl.map((x) => x.user_id)).size, 'файл жүктеген'], [new Set(appr.map((x) => x.user_id)).size, 'төлеген'], [money(appr.reduce((a, x) => a + x.amount, 0)), 'түскен ақша'],
  ];
  const left = todo.filter((x) => x.n > 0);
  return <>
    <section className="adm__sec">
      <h2 className="t-headline">Шешім күтіп тұр</h2>
      {!pend.length && !left.length && <div className="empty">Бәрі реттелген, күтіп тұрған ештеңе жоқ.</div>}
      {left.length > 0 && <div className="adm__todo">{left.map((x) => <button key={x.t} type="button" onClick={x.go}><b className="tabular">{x.n}</b><span>{x.t}</span></button>)}</div>}
      {pend.length > 0 && <>
        <p className="hint">Төлем өтінімдері: ақша түскенін банктен тексеріп, «Растау» басыңыз. Жазылым бірден ашылады.</p>
        <div className="adm__pays">{pend.map((r) => { const u = byId.get(r.user_id), wa = waLink(u?.phone); return (
          <article key={r.id} className="adm__pay">
            <div className="adm__pay-t"><b>{u?.full_name || '—'}</b><b className="tabular">{money(r.amount)}</b></div>
            <p>{r.grades.join(', ')}-сынып · {r.plan === 'month' ? '1 ай' : '1 жыл'}{r.promo_code ? ` · ${r.promo_code}, −${money(r.discount || 0)}` : ''}</p>
            <p className="hint">{waited(r.created_at)} · №{r.id.slice(0, 8).toUpperCase()}{u?.school ? ` · ${u.school}` : ''}<br />{[u?.phone, u?.email].filter(Boolean).join(' · ')}</p>
            <div className="adm__acts">
              <button className="btn btn--sm btn--primary" type="button" disabled={busy === r.id} onClick={() => void decide(r.id, true)}>Растау</button>
              {wa && <a className="btn btn--sm" href={wa} target="_blank" rel="noopener">WhatsApp</a>}
              <button className="btn btn--sm btn--danger" type="button" disabled={busy === r.id} onClick={() => void decide(r.id, false)}>{no === r.id ? 'Иә, бас тарту' : 'Бас тарту'}</button>
            </div>
          </article>); })}</div>
      </>}
    </section>
    <section className="adm__sec">
      <div className="adm__row"><h2 className="t-headline">Есеп</h2><Segmented label="Кезең" value={days} onChange={setDays} items={[{ value: 7, label: '7 күн' }, { value: 30, label: '30 күн' }]} /></div>
      <div className="adm__stats">{stats.map(([n, t]) => <div key={t}><b className="tabular">{n}</b><span>{t}</span></div>)}</div>
      <p className="hint">Барлығы {P.filter((x) => !x.is_admin).length} мұғалім тіркелген, {paid} мұғалімнің ақылы жазылымы бар.{use ? ` Сабақ күндерін белгілегені – ${use.days_set}, Telegram қосқаны – ${use.telegram}.` : ''} Жүктелген файл: ҚМЖ – {kmzh}, қалғаны – {dl.length - kmzh}.</p>
      {gm && <>
        <h3 className="adm__sub">Ойындар, мұғалім саны</h3>
        <div className="adm__stats">{([[gm.offer, 'терезені көрген'], [gm.demo, 'ойынды көріп шыққан'], [gm.picked, 'сабағына қосқан'], [gm.start, 'сыныппен бастаған'], [gm.finish, 'соңына жеткен']] as [number, string][]).map(([n, t]) => <div key={t}><b className="tabular">{n}</b><span>{t}</span></div>)}</div>
        <p className="hint">Соңына жеткен ойындарға {gm.phones} телефон қосылды.{gm.top.length ? ` Ең көп басталғаны: ${gm.top.map((x) => `«${NAMES[x.game]?.[0] || x.game}» – ${x.n}`).join(', ')}.` : ''}</p>
      </>}
    </section>
  </>;
}

function Bot({ bot, me, reload }: { bot: boolean | null; me?: Profile; reload: () => Promise<void> }) {
  const toast = useToast();
  const tgLink = async () => {
    const w = window.open('', '_blank');
    const { data: code, error } = await sb.rpc('tg_link_code');
    if (error) { w?.close(); return toast('Қате: ' + error.message); }
    const url = `https://t.me/${CONFIG.telegramBot}?start=${code}`;
    if (w) w.location.href = url; else location.href = url;
    toast('Telegram-да «Start» басыңыз, сосын «Жаңарту» батырмасын басыңыз.');
  };
  const saveBot = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, tok = String(new FormData(form).get('tok')).trim(); if (!tok) return toast('Токенді енгізіңіз');
    const { error } = await sb.rpc('set_bot_token', { p_token: tok });
    if (error) return toast('Қате: ' + error.message);
    form.reset();
    try {
      const j = await fetch(CONFIG.supabaseUrl + '/functions/v1/telegram?setup=1').then((r) => r.json());
      toast(j.webhook?.ok ? `Бот қосылды: @${j.bot}` : 'Токен сақталды, бірақ бот жауап бермеді. Токенді тексеріңіз.');
    } catch { toast('Токен сақталды. Ботты тексеру мүмкін болмады.'); }
    void reload();
  };
  return (
    <section className="adm__sec">
        <div className="group adm__bot">
          <p className="hint">{bot === null ? '…' : bot ? 'Бот қосылған. Токенді ауыстыру үшін ғана жаңасын енгізіңіз.' : 'Бот әлі қосылмаған.'}</p>
          {bot && <div className="adm__acts"><button className="btn btn--sm" type="button" onClick={tgLink}>{me?.tg_chat_id ? 'Қайта байланыстыру' : 'Telegram-ымды байланыстыру'}</button><span className="hint">{me?.tg_chat_id ? 'Байланыстырылған: жаңа өтінім түскенде хабар келеді.' : 'Байланыстырылмаған.'}</span></div>}
          <form className="form" onSubmit={saveBot}>
            <label className="field"><span>BotFather берген токен</span><input className="input" name="tok" type="password" autoComplete="off" placeholder="123456789:AA..." /></label>
            <button className="btn btn--sm btn--primary" type="submit" style={{ justifySelf: 'start' }}>Сақтап, ботты қосу</button>
          </form>
          <p className="hint">Токен жабық сақталады, оны сайт пен бот қана оқиды.</p>
        </div>
    </section>
  );
}
