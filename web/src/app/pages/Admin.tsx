import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAccount } from '../lib/account';
import { CONFIG, VARIANT, week } from '../lib/config';
import { KIND_LABEL, accountFn, dmy, money, sb, type DownloadRow, type Lesson, type PayRequest, type Profile, type Sub, loadLessons } from '../lib/data';
import { Note, PasswordInput, Segmented, Sheet, useToast } from '../ui/kit';
import { AccountNav, Footer } from '../ui/Layout';
import { allReviews, deleteReview, setApproved, type Review } from '../lib/reviews';
import { AdminFree } from './AdminFree';
import { AdminPrices, AdminPromos } from './AdminPricing';
import { AdminInbox, AdminNotices } from './AdminComms';

const GRADES = [7, 8, 9, 10, 11];
/** тіркелген соң алғашқы тәулікте осыдан көп файл жүктеген аккаунт күдікті болып белгіленеді */
const SUS_FIRST_DAY = 20;
const addMonths = (iso: string, m: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
/** оқу жылының соңы: 31 мамыр (маусымнан бастап — келесі жылдың) */
const yearEnd = (iso: string) => { const y = +iso.slice(0, 4), m = +iso.slice(5, 7); return `${m >= 6 ? y + 1 : y}-05-31`; };

/** Әкімші: мұғалімге жазылым беру, ұзарту, алып тастау (өтінімсіз) */
function SubSheet({ user, subs, today, onClose, onDone }: { user: Profile | null; subs: Sub[]; today: string; onClose: () => void; onDone: () => void | Promise<void> }) {
  const toast = useToast();
  const [sel, setSel] = useState<number[]>([]);
  const [until, setUntil] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState<string | null>(null);
  useEffect(() => { setSel([]); setUntil(addMonths(today, 1)); setSure(null); }, [user?.id, today]);
  const by = (g: number) => subs.find((x) => x.grade === g);
  const live = subs.filter((x) => x.paid_until >= today);
  const toggle = (g: number) => setSel((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g].sort((a, b) => a - b)));
  const presets: [string, string][] = [['1 ай', addMonths(today, 1)], ['3 ай', addMonths(today, 3)], ['Оқу жылы соңына дейін', yearEnd(today)], ['1 жыл', addMonths(today, 12)]];
  const grant = async () => {
    if (!user || !sel.length) return toast('Кемінде бір сыныпты таңдаңыз');
    if (!until || until < today) return toast('Мерзімді дұрыс көрсетіңіз');
    setBusy(true);
    const { error } = await sb.rpc('admin_grant_subscription', { p_user: user.id, p_grades: sel, p_until: until });
    setBusy(false);
    if (error) return toast('Қате: ' + error.message);
    toast(`Жазылым берілді: ${sel.join(', ')}-сынып, ${dmy(until)} дейін`); setSel([]); await onDone();
  };
  const revoke = async (grades: number[] | null, key: string) => {
    if (!user) return;
    if (sure !== key) { setSure(key); return; }
    setBusy(true); setSure(null);
    const { error } = await sb.rpc('admin_revoke_subscription', { p_user: user.id, p_grades: grades });
    setBusy(false);
    if (error) return toast('Қате: ' + error.message);
    toast(grades ? `${grades[0]}-сынып жазылымы алынды` : 'Барлық жазылым алынды'); await onDone();
  };
  return (
    <Sheet open={!!user} onClose={onClose} title="Жазылымды басқару" sub={user ? `${user.full_name || user.email}${user.school ? ' · ' + user.school : ''}` : ''}>
      {user && <div className="sheet__body subm">
        <div className="subm__list">
          {GRADES.map((g) => { const x = by(g), on = !!x && x.paid_until >= today; return (
            <div key={g} className="subm__row">
              <b>{g}-сынып</b>
              {x ? <span className={`chip chip--${on ? (x.trial ? 'warn' : 'ok') : 'err'}`}>{x.trial ? 'сынақ' : 'ақылы'} · {on ? `${dmy(x.paid_until)} дейін` : `бітті ${dmy(x.paid_until)}`}</span> : <span className="chip">жоқ</span>}
              {on && <button className="link subm__rm" type="button" disabled={busy} onClick={() => revoke([g], 'g' + g)}>{sure === 'g' + g ? 'Растау: алып тастау' : 'Алып тастау'}</button>}
            </div>); })}
        </div>
        <h3 className="t-sub">Жазылым беру немесе ұзарту</h3>
        <div className="subm__grades" role="group" aria-label="Сыныптар">
          {GRADES.map((g) => <button key={g} type="button" className={`chip subm__g${sel.includes(g) ? ' is-on' : ''}`} aria-pressed={sel.includes(g)} onClick={() => toggle(g)}>{g}-сынып</button>)}
          <button type="button" className="link" onClick={() => setSel(sel.length === 5 ? [] : GRADES)}>{sel.length === 5 ? 'Тазалау' : 'Барлығы'}</button>
        </div>
        <div className="subm__grades">
          {presets.map(([t, d]) => <button key={t} type="button" className={`chip subm__g${until === d ? ' is-on' : ''}`} onClick={() => setUntil(d)}>{t}</button>)}
        </div>
        <label className="field"><span>Қай күнге дейін</span><input className="input" type="date" min={today} value={until} onChange={(e) => setUntil(e.target.value)} /></label>
        <button className="btn btn--primary" type="button" disabled={busy || !sel.length} onClick={grant}>{sel.length ? `Беру: ${sel.join(', ')}-сынып, ${until ? dmy(until) : '…'} дейін` : 'Сыныпты таңдаңыз'}</button>
        <p className="hint">Бар жазылым жаңа мерзімге ауыстырылады, сынақ белгісі алынады. Мұғалімнен өтінім керек емес.</p>
        {live.length > 0 && <button className="btn btn--ghost subm__all" type="button" disabled={busy} onClick={() => revoke(null, 'all')}>{sure === 'all' ? 'Растау: барлық жазылымды алып тастау' : 'Барлық жазылымды алып тастау'}</button>}
      </div>}
    </Sheet>
  );
}

const tm = (s: string) => new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
type Row = DownloadRow & { user_id: string; created_at: string; ip?: string | null };
interface Block { user_id: string; reason: string | null; created_at: string }

/** /admin — төлемдерді растау, мұғалімдер, есеп, Telegram бот, жүктеулер */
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

function Dashboard() {
  const { session } = useAccount();
  const toast = useToast();
  const [P, setP] = useState<Profile[]>([]);
  const [S, setS] = useState<(Sub & { user_id: string })[]>([]);
  const [R, setR] = useState<PayRequest[]>([]);
  const [D30, setD30] = useState<Row[]>([]);
  const [L, setL] = useState<Record<string, Lesson>>({});
  const [days, setDays] = useState<7 | 30>(7);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [pw, setPw] = useState<Record<string, string>>({});
  const [bot, setBot] = useState<boolean | null>(null);
  const [subFor, setSubFor] = useState<Profile | null>(null);
  const [B, setB] = useState<Record<string, Block>>({});
  const [onlySus, setOnlySus] = useState(false);
  const [use, setUse] = useState<{ active: number; returned: number; board: number; days_set: number; telegram: number } | null>(null);
  useEffect(() => { let off = false; void sb.rpc('admin_usage', { p_days: days }).then(({ data }) => { if (!off) setUse(data); }); return () => { off = true; }; }, [days]);

  const load = useCallback(async () => {
    try {
      const [p, s, r, d, b] = await Promise.all([
        sb.from('profiles').select('*').order('created_at', { ascending: false }),
        sb.from('subscriptions').select('*'),
        sb.from('payment_requests').select('*').order('created_at', { ascending: true }),
        sb.from('downloads').select('*').gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString()).order('created_at', { ascending: false }).limit(5000),
        sb.rpc('bot_token_set'),
      ]);
      // бұғатталғандар (blocked_users кестесі көшірумен қосылады; жоқ болса — бос)
      const bl = await sb.from('blocked_users').select('user_id,reason,created_at');
      setB(Object.fromEntries(((bl.data as Block[]) || []).map((x) => [x.user_id, x])));
      if (p.error) throw p.error;
      setP(p.data as Profile[]); setS((s.data as never) || []); setR((r.data as PayRequest[]) || []); setD30((d.data as Row[]) || []); setBot(!!b.data);
    } catch (e) { toast('Жүктеу қатесі: ' + (e as Error).message); }
  }, [toast]);
  useEffect(() => { void load(); loadLessons().then((ls) => setL(Object.fromEntries(ls.map((x) => [x.v + ':' + x.n, x])))); }, [load]);

  const prof = useMemo(() => { const m = new Map(P.map((x) => [x.id, x])); return (id: string) => m.get(id) || ({} as Profile); }, [P]);
  const today = week().today;
  const since7 = new Date(Date.now() - 7 * 864e5).toISOString();
  const D = D30.filter((x) => x.created_at >= since7);
  const pend = R.filter((x) => x.status === 'pending');
  const active = new Set(S.filter((x) => !x.trial && x.paid_until >= today).map((x) => x.user_id));
  const me = P.find((x) => x.id === session?.user.id);

  // есеп
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const dl = D30.filter((x) => x.created_at >= since && !prof(x.user_id).is_admin);
  const appr = R.filter((x) => x.status === 'approved' && x.decided_at && x.decided_at >= since);
  const funnel: [string, number][] = [
    ['Жаңа тіркелген', P.filter((x) => !x.is_admin && (x.created_at || '') >= since).length],
    ['ҚМЖ жүктегендер', new Set(dl.filter((x) => x.kind === 'kmzh').map((x) => x.user_id)).size],
    ['Слайд / парақ жүктегендер', new Set(dl.filter((x) => x.kind !== 'kmzh').map((x) => x.user_id)).size],
    ['Төлеп жазылғандар', new Set(appr.map((x) => x.user_id)).size],
  ];
  const max = Math.max(1, ...funnel.map((x) => x[1]));

  const decide = async (id: string, ok: boolean) => {
    setBusy(id);
    const { error } = await sb.rpc('decide_request', { p_id: id, p_approve: ok });
    setBusy(null);
    if (error) return toast('Қате: ' + error.message);
    toast(ok ? 'Жазылым ашылды' : 'Өтінім жабылды'); void load();
  };
  const resetPw = async (u: Profile) => {
    setBusy(u.id);
    try { const j = await accountFn({ action: 'reset_password', user_id: u.id }, session); setPw((x) => ({ ...x, [u.id]: j.password })); }
    catch (e) { toast((e as Error).message); }
    setBusy(null);
  };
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
    void load();
  };

  // күдікті аккаунттар: тіркелген соң алғашқы тәулікте көп жүктеу немесе бір IP-ден бірнеше аккаунт (соңғы 30 күн)
  const dl30: Record<string, number> = {}, first24: Record<string, number> = {}, ipsOf: Record<string, Set<string>> = {}, usersOfIp: Record<string, Set<string>> = {};
  D30.forEach((x) => {
    dl30[x.user_id] = (dl30[x.user_id] || 0) + 1;
    const c = prof(x.user_id).created_at;
    if (c && Date.parse(x.created_at) - Date.parse(c) < 864e5) first24[x.user_id] = (first24[x.user_id] || 0) + 1;
    if (x.ip) { (ipsOf[x.user_id] ||= new Set()).add(x.ip); (usersOfIp[x.ip] ||= new Set()).add(x.user_id); }
  });
  const sameIp = (id: string) => { const o = new Set<string>(); ipsOf[id]?.forEach((ip) => usersOfIp[ip].forEach((u) => u !== id && o.add(u))); return [...o]; };
  const susOf = (u: Profile) => {
    if (u.is_admin) return '';
    const why = [];
    if ((first24[u.id] || 0) >= SUS_FIRST_DAY) why.push(`алғашқы тәулікте ${first24[u.id]} файл`);
    const o = sameIp(u.id);
    if (o.length) why.push(`бір IP-ден тағы ${o.length} аккаунт: ${o.slice(0, 3).map((id) => prof(id).full_name || prof(id).email || '—').join(', ')}`);
    return why.join('; ');
  };
  const toggleBlock = async (u: Profile) => {
    if (B[u.id]) {
      if (!confirm(`${u.full_name || u.email}: бұғатты алу керек пе?`)) return;
      setBusy(u.id);
      const { error } = await sb.from('blocked_users').delete().eq('user_id', u.id);
      setBusy(null);
      if (error) return toast('Қате: ' + error.message);
      toast('Бұғат алынды');
    } else {
      const reason = prompt(`${u.full_name || u.email} бұғатталады: материалды жүктей де, аша да алмайды. Себебі (міндетті емес):`, susOf(u) || '');
      if (reason === null) return;
      setBusy(u.id);
      const { error } = await sb.from('blocked_users').insert({ user_id: u.id, reason: reason.trim().slice(0, 200) || null });
      setBusy(null);
      if (error) return toast('Қате: ' + error.message + (/blocked_users/.test(error.message) ? ' (Supabase-те көшіру әлі іске қосылмаған)' : ''));
      toast('Бұғатталды');
    }
    void load();
  };

  const ql = q.trim().toLowerCase();
  const users = P.filter((u) => (!ql || [u.full_name, u.phone, u.email, u.school].join(' ').toLowerCase().includes(ql)) && (!onlySus || !!susOf(u) || !!B[u.id]));
  const per: Record<string, number> = {}; D.forEach((x) => { per[x.user_id] = (per[x.user_id] || 0) + 1; });

  return (
    <div className="page-enter">
      <div className="adm__head"><h1 className="t-title">Әкімші</h1><button className="btn btn--sm" type="button" onClick={() => void load()}>Жаңарту</button></div>
      <div className="kpis">
        <div className="kpi"><b>{pend.length}</b><span>төлем күтілуде</span></div>
        <div className="kpi"><b>{active.size}</b><span>төлеген мұғалім</span></div>
        <div className="kpi"><b>{P.length}</b><span>тіркелген</span></div>
        <div className="kpi"><b>{D.length}</b><span>жүктеу, 7 күн</span></div>
      </div>

      <section className="adm__sec">
        <div className="adm__row"><h2 className="t-headline">Есеп</h2><Segmented label="Кезең" value={days} onChange={setDays} items={[{ value: 7, label: '7 күн' }, { value: 30, label: '30 күн' }]} /></div>
        <div className="funnel">
          {funnel.map(([t, n]) => <div key={t} className="fr"><span>{t}</span><div className="fr__bar"><i style={{ width: `${Math.round(n / max * 100)}%` }} /></div><b className="tabular">{n}</b></div>)}
          <div className="fr fr--money"><span>Түскен ақша</span><b className="tabular">{money(appr.reduce((a, x) => a + x.amount, 0))}</b></div>
          {use && <div className="usage">
            {([['сайтты қолданған', use.active], ['қайта келген', use.returned], ['тақтаны ашқан', use.board], ['күндерін белгілеген', use.days_set], ['Telegram қосқан', use.telegram]] as const).map(([t, n]) => <div key={t}><b className="tabular">{n}</b><span>{t}</span></div>)}
          </div>}
          <p className="hint">ҚМЖ жүктеу саны: {dl.filter((x) => x.kind === 'kmzh').length}, слайд мен парақ: {dl.filter((x) => x.kind !== 'kmzh').length}.</p>
        </div>
      </section>

      <section className="adm__sec">
        <h2 className="t-headline">Төлем күтіп тұрған өтінімдер</h2>
        <p className="hint">Kaspi-де ақша түскенін тексеріп, «Растау» басыңыз. Жазылым бірден ашылады (бар жазылымға мерзім қосылады).</p>
        {pend.length ? (
          <div className="tbl"><table>
            <thead><tr><th>Күні</th><th>Мұғалім</th><th>Сынып</th><th>Мерзім</th><th>Сома</th><th>Код</th><th /></tr></thead>
            <tbody>{pend.map((r) => { const u = prof(r.user_id); return (
              <tr key={r.id}>
                <td className="tabular">{tm(r.created_at)}</td>
                <td>{u.full_name || '—'}<small>{u.phone} · {u.email}</small><small>{u.school}</small></td>
                <td>{r.grades.join(', ')}</td><td>{r.plan === 'month' ? '1 ай' : '1 жыл'}</td><td className="tabular"><b>{money(r.amount)}</b>{r.promo_code && <small>{r.promo_code} · −{money(r.discount || 0)}</small>}</td>
                <td className="tabular">{r.id.slice(0, 8).toUpperCase()}</td>
                <td><div className="adm__acts"><button className="btn btn--sm btn--primary" type="button" disabled={busy === r.id} onClick={() => decide(r.id, true)}>Растау</button><button className="btn btn--sm btn--danger" type="button" disabled={busy === r.id} onClick={() => decide(r.id, false)}>Бас тарту</button></div></td>
              </tr>); })}</tbody>
          </table></div>
        ) : <div className="empty">Күтіп тұрған өтінім жоқ.</div>}
      </section>

      <AdminPrices />
      <AdminPromos />
      <AdminFree users={P.filter((x) => !x.is_admin).length} />

      <AdminReviews />

      <AdminInbox profiles={P} />
      <AdminNotices users={P.filter((x) => !x.is_admin).length} />

      <section className="adm__sec">
        <h2 className="t-headline">Мұғалімдер</h2>
        <p className="hint">Мұғалім құпиясөзін ұмытса, «Жаңа құпиясөз» басыңыз: жаңа құпиясөз шығады және оны WhatsApp арқылы жіберу сілтемесі пайда болады.</p>
        <p className="hint">Сары жол: күдікті аккаунт (тіркелген соң алғашқы тәулікте {SUS_FIRST_DAY}-тен көп файл жүктеген немесе бір IP-ден бірнеше аккаунт). «Бұғаттау» басылса, аккаунт материалды жүктей де, аша да алмайды; «Бұғатты алу» қайтарады.</p>
        <label className="check" style={{ marginBottom: 8 }}><input type="checkbox" checked={onlySus} onChange={(e) => setOnlySus(e.target.checked)} /> Тек күдікті және бұғатталған аккаунттар</label>
        <label className="search"><input type="search" placeholder="Аты, телефон, email бойынша іздеу" aria-label="Іздеу" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {users.length ? (
          <div className="tbl"><table>
            <thead><tr><th>Мұғалім</th><th>Мектеп</th><th>Жазылым</th><th>Тіркелген</th><th>Жүктеу, 30 күн</th><th /></tr></thead>
            <tbody>{users.map((u) => {
              const ss = S.filter((x) => x.user_id === u.id).sort((a, b) => a.grade - b.grade), paid = ss.filter((x) => !x.trial), trial = ss.filter((x) => x.trial);
              const phone = (u.phone || '').replace(/\D/g, '').replace(/^8/, '7');
              const text = pw[u.id] && `Сәлеметсіз бе! Сабақтас кабинетіне кіру: ${CONFIG.siteUrl}/app\nEmail: ${u.email}\nЖаңа құпиясөз: ${pw[u.id]}\nКіргеннен кейін құпиясөзді сақтап қойыңыз.`;
              const sus = susOf(u), ips = [...(ipsOf[u.id] || [])];
              return (
                <tr key={u.id} className={sus && !B[u.id] ? 'flag' : ''}>
                  <td>{u.full_name || '—'}{u.is_admin && <> <span className="chip">әкімші</span></>}{B[u.id] && <> <span className="chip chip--err">бұғатталған</span></>}{u.tg_chat_id ? <> <span className="chip">Telegram</span></> : null}<small>{u.phone} · {u.email}</small></td>
                  <td>{u.school}</td>
                  <td><div className="adm__chips">
                    {paid.map((x) => <span key={x.grade} className={`chip chip--${x.paid_until >= today ? 'ok' : 'err'}`}>{x.grade}: {dmy(x.paid_until)}</span>)}
                    {trial.length > 0 && <span className={`chip${trial[0].paid_until >= today ? ' chip--warn' : ''}`}>сынақ {trial.map((x) => x.grade).join(',')}: {dmy(trial[0].paid_until)}</span>}
                    {!ss.length && <span className="chip">жоқ</span>}
                  </div>{!u.is_admin && <button className="link" type="button" style={{ marginTop: 6 }} onClick={() => setSubFor(u)}>Басқару</button>}</td>
                  <td className="tabular">{u.created_at ? tm(u.created_at) : ''}</td>
                  <td className="tabular">{dl30[u.id] || 0}{first24[u.id] ? <small>алғашқы тәулікте: {first24[u.id]}</small> : null}{ips.length > 0 && <small>IP: {ips.slice(0, 2).join(', ')}{ips.length > 2 ? ' …' : ''}</small>}{sus && <small>{sus}</small>}{B[u.id]?.reason && <small>себебі: {B[u.id].reason}</small>}</td>
                  <td>{!u.is_admin && <button className="link" type="button" style={{ display: 'block', marginBottom: 6, color: B[u.id] ? undefined : 'var(--err)' }} disabled={busy === u.id} onClick={() => toggleBlock(u)}>{B[u.id] ? 'Бұғатты алу' : 'Бұғаттау'}</button>}{!u.is_admin && (pw[u.id]
                    ? <div className="adm__acts"><span className="chip chip--warn" style={{ userSelect: 'all' }}>{pw[u.id]}</span>{phone && <a className="link" target="_blank" rel="noopener" href={`https://wa.me/${phone}?text=${encodeURIComponent(text || '')}`}>WhatsApp-қа жіберу</a>}</div>
                    : <button className="link" type="button" disabled={busy === u.id} onClick={() => resetPw(u)}>Жаңа құпиясөз</button>)}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : <div className="empty">Мұғалім табылмады.</div>}
        <SubSheet user={subFor} subs={subFor ? S.filter((x) => x.user_id === subFor.id) : []} today={today} onClose={() => setSubFor(null)} onDone={load} />
      </section>

      <section className="adm__sec">
        <h2 className="t-headline">Telegram бот</h2>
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

      <section className="adm__sec">
        <h2 className="t-headline">Соңғы жүктеулер</h2>
        <p className="hint">Сары жол: бір мұғалім 7 күнде 40-тан көп файл жүктеген. Бұл материалды таратып жүргенін білдіруі мүмкін.</p>
        {D.length ? (
          <div className="tbl"><table>
            <thead><tr><th>Уақыт</th><th>Мұғалім</th><th>Сабақ</th><th>Файл</th><th>7 күнде</th></tr></thead>
            <tbody>{D.slice(0, 200).map((x, k) => { const u = prof(x.user_id), vk = x.variant || String(x.grade), l = L[vk + ':' + x.n], vv = VARIANT[vk]; return (
              <tr key={k} className={per[x.user_id] > 40 ? 'flag' : ''}>
                <td className="tabular">{tm(x.created_at)}</td><td>{u.full_name || '—'}<small>{u.phone}</small></td>
                <td>{x.grade}-сынып{vv?.dir ? ' · ' + vv.short : ''}, №{l?.disp || x.n}<small>{l?.topic}</small></td>
                <td>{KIND_LABEL[x.kind]}</td><td className="tabular">{per[x.user_id]}</td>
              </tr>); })}</tbody>
          </table></div>
        ) : <div className="empty">Соңғы 7 күнде жүктеу болмады.</div>}
      </section>
    </div>
  );
}

/** Мұғалімдердің пікірлері: бекітілгені басты бетте шығады (ең көбі 6, ең жаңалары) */
function AdminReviews() {
  const [list, setList] = useState<Review[] | null>(null);
  const toast = useToast();
  const load = () => allReviews().then(setList);
  useEffect(() => { void load(); }, []);
  const act = async (f: () => Promise<unknown>) => { try { await f(); await load(); } catch { toast('Орындалмады'); } };
  return (
    <section className="adm__sec">
      <h2 className="t-headline">Пікірлер</h2>
      <p className="hint">Мұғалімдер кабинеттен жазады. «Жариялау» басылған пікір басты бетте шығады (ең жаңа 6-уы).</p>
      {!list ? <div className="skel" style={{ height: 80 }} /> : list.length ? (
        <div className="adm__rv">
          {list.map((r) => (
            <article key={r.id} className={`adm__rvi${r.approved ? ' on' : ''}`}>
              <p>«{r.text}»</p>
              <small>{r.name}{r.school ? ` · ${r.school}` : ''} · {new Date(r.created_at).toLocaleDateString('kk-KZ')}</small>
              <div className="adm__acts">
                {r.approved ? <button className="btn btn--sm" type="button" onClick={() => act(() => setApproved(r.id, false))}>Жасыру</button>
                  : <button className="btn btn--sm btn--primary" type="button" onClick={() => act(() => setApproved(r.id, true))}>Жариялау</button>}
                <button className="btn btn--sm btn--danger" type="button" onClick={() => act(() => deleteReview(r.id))}>Өшіру</button>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="empty">Әзірге пікір жоқ.</div>}
    </section>
  );
}
