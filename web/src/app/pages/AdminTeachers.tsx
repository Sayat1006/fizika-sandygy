import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CONFIG, VARIANT } from '../lib/config';
import { KIND_LABEL, accountFn, dmy, sb, type Lesson, type Profile, type Sub } from '../lib/data';
import { Segmented, Sheet, useToast } from '../ui/kit';
import { tm, waLink, type Block, type Row } from './adminLib';

const GRADES = [7, 8, 9, 10, 11];
/** тіркелген соң алғашқы тәулікте осыдан көп файл жүктеген аккаунт күдікті болып белгіленеді */
const SUS_FIRST_DAY = 20;
/** 7 күнде осыдан көп файл — материалды таратып жүргенін білдіруі мүмкін */
const MANY_WEEK = 40;
const PAGE = 25;
const addMonths = (iso: string, m: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
/** оқу жылының соңы: 31 мамыр (маусымнан бастап — келесі жылдың) */
const yearEnd = (iso: string) => { const y = +iso.slice(0, 4), m = +iso.slice(5, 7); return `${m >= 6 ? y + 1 : y}-05-31`; };

/** Мұғалімге жазылым беру, ұзарту, алып тастау (өтінімсіз) */
function SubEditor({ user, subs, today, onDone }: { user: Profile; subs: Sub[]; today: string; onDone: () => void | Promise<void> }) {
  const toast = useToast();
  const [sel, setSel] = useState<number[]>([]);
  const [until, setUntil] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState<string | null>(null);
  useEffect(() => { setSel([]); setUntil(addMonths(today, 1)); setSure(null); }, [user.id, today]);
  const by = (g: number) => subs.find((x) => x.grade === g);
  const live = subs.filter((x) => x.paid_until >= today);
  const toggle = (g: number) => setSel((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g].sort((a, b) => a - b)));
  const presets: [string, string][] = [['1 ай', addMonths(today, 1)], ['3 ай', addMonths(today, 3)], ['Оқу жылы соңына дейін', yearEnd(today)], ['1 жыл', addMonths(today, 12)]];
  const grant = async () => {
    if (!sel.length) return toast('Кемінде бір сыныпты таңдаңыз');
    if (!until || until < today) return toast('Мерзімді дұрыс көрсетіңіз');
    setBusy(true);
    const { error } = await sb.rpc('admin_grant_subscription', { p_user: user.id, p_grades: sel, p_until: until });
    setBusy(false);
    if (error) return toast('Қате: ' + error.message);
    toast(`Жазылым берілді: ${sel.join(', ')}-сынып, ${dmy(until)} дейін`); setSel([]); await onDone();
  };
  const revoke = async (grades: number[] | null, key: string) => {
    if (sure !== key) { setSure(key); return; }
    setBusy(true); setSure(null);
    const { error } = await sb.rpc('admin_revoke_subscription', { p_user: user.id, p_grades: grades });
    setBusy(false);
    if (error) return toast('Қате: ' + error.message);
    toast(grades ? `${grades[0]}-сынып жазылымы алынды` : 'Барлық жазылым алынды'); await onDone();
  };
  return (
    <>
        <div className="subm__list">
          {!subs.length && <div className="subm__row">Жазылымы жоқ</div>}
          {GRADES.filter(by).map((g) => { const x = by(g), on = !!x && x.paid_until >= today; return (
            <div key={g} className="subm__row">
              <b>{g}-сынып</b>
              {x ? <span className={`chip chip--${on ? (x.trial ? 'warn' : 'ok') : 'err'}`}>{x.trial ? 'сынақ' : 'ақылы'} · {on ? `${dmy(x.paid_until)} дейін` : `бітті ${dmy(x.paid_until)}`}</span> : <span className="chip">жоқ</span>}
              {on && <button className="link subm__rm" type="button" disabled={busy} onClick={() => revoke([g], 'g' + g)}>{sure === 'g' + g ? 'Растау: алып тастау' : 'Алып тастау'}</button>}
            </div>); })}
        </div>
        <details className="adm__more"><summary>Жазылым беру немесе ұзарту</summary><div className="adm__more-b">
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
        </div></details>
    </>
  );
}


export type Filter = 'all' | 'paid' | 'sus' | 'blocked';

/** Күдікті аккаунттар: тіркелген соң алғашқы тәулікте көп жүктеу немесе бір IP-ден бірнеше аккаунт (соңғы 30 күн) */
export function useSuspects(P: Profile[], D30: Row[]) {
  return useMemo(() => {
    const m = new Map(P.map((x) => [x.id, x])), dl30: Record<string, number> = {}, first24: Record<string, number> = {}, ipsOf: Record<string, Set<string>> = {}, usersOfIp: Record<string, Set<string>> = {};
    D30.forEach((x) => {
      dl30[x.user_id] = (dl30[x.user_id] || 0) + 1;
      const c = m.get(x.user_id)?.created_at;
      if (c && Date.parse(x.created_at) - Date.parse(c) < 864e5) first24[x.user_id] = (first24[x.user_id] || 0) + 1;
      if (x.ip) { (ipsOf[x.user_id] ||= new Set()).add(x.ip); (usersOfIp[x.ip] ||= new Set()).add(x.user_id); }
    });
    const why: Record<string, string> = {};
    for (const u of P) {
      if (u.is_admin) continue;
      const w: string[] = [], o = new Set<string>();
      if ((first24[u.id] || 0) >= SUS_FIRST_DAY) w.push(`алғашқы тәулікте ${first24[u.id]} файл жүктеген`);
      ipsOf[u.id]?.forEach((ip) => usersOfIp[ip].forEach((x) => x !== u.id && o.add(x)));
      if (o.size) w.push(`бір IP-ден тағы ${o.size} аккаунт: ${[...o].slice(0, 3).map((id) => m.get(id)?.full_name || m.get(id)?.email || '—').join(', ')}`);
      if (w.length) why[u.id] = w.join('; ');
    }
    return { why, dl30, first24, ips: (id: string) => [...(ipsOf[id] || [])] };
  }, [P, D30]);
}
type Suspects = ReturnType<typeof useSuspects>;
const lessonName = (x: Row, L: Record<string, Lesson>) => { const vk = x.variant || String(x.grade), l = L[vk + ':' + x.n], vv = VARIANT[vk]; return { t: `${x.grade}-сынып${vv?.dir ? ' · ' + vv.short : ''}, №${l?.disp || x.n}`, topic: l?.topic }; };

/** Мұғалімдер: қысқа тізім; басқанда бәрі бір карточкада ашылады */
export function AdminTeachers({ P, S, D30, L, B, sus, today, session, filter, setFilter, reload }: {
  P: Profile[]; S: (Sub & { user_id: string })[]; D30: Row[]; L: Record<string, Lesson>; B: Record<string, Block>; sus: Suspects; today: string; session: Session | null; filter: Filter; setFilter: (f: Filter) => void; reload: () => Promise<void>;
}) {
  const [view, setView] = useState<'list' | 'dl'>('list');
  const [q, setQ] = useState('');
  const [n, setN] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => setN(PAGE), [q, filter, view]);
  const subsOf = useMemo(() => { const m: Record<string, Sub[]> = {}; S.forEach((x) => (m[x.user_id] ||= []).push(x)); Object.values(m).forEach((a) => a.sort((x, y) => x.grade - y.grade)); return m; }, [S]);
  const paid = (id: string) => (subsOf[id] || []).filter((x) => !x.trial && x.paid_until >= today);
  const test: Record<Filter, (u: Profile) => boolean> = { all: (u) => !u.is_admin, paid: (u) => !u.is_admin && paid(u.id).length > 0, sus: (u) => !!sus.why[u.id] && !B[u.id], blocked: (u) => !!B[u.id] };
  const names: [Filter, string][] = [['all', 'Барлығы'], ['paid', 'Төлеген'], ['sus', 'Күдікті'], ['blocked', 'Бұғатталған']];
  const ql = q.trim().toLowerCase(), hit = (u?: Profile) => !ql || [u?.full_name, u?.phone, u?.email, u?.school].join(' ').toLowerCase().includes(ql);
  const users = P.filter((u) => test[filter](u) && hit(u));
  const byId = useMemo(() => new Map(P.map((x) => [x.id, x])), [P]);
  const D = D30.filter((x) => x.created_at >= new Date(Date.now() - 7 * 864e5).toISOString());
  const per: Record<string, number> = {}; D.forEach((x) => { per[x.user_id] = (per[x.user_id] || 0) + 1; });
  const dl = D.filter((x) => hit(byId.get(x.user_id)));
  const state = (u: Profile): [string, string] => {
    if (B[u.id]) return ['err', 'бұғатталған'];
    if (u.is_admin) return ['', 'әкімші'];
    const p = paid(u.id); if (p.length) return ['ok', `${p.map((x) => x.grade).join(', ')}-сынып, ${dmy(p.reduce((a, x) => (x.paid_until < a ? x.paid_until : a), p[0].paid_until))} дейін`];
    const ss = subsOf[u.id] || [], t = ss.find((x) => x.trial && x.paid_until >= today); if (t) return ['warn', `сынақ, ${dmy(t.paid_until)} дейін`];
    return ['', ss.some((x) => !x.trial) ? 'мерзімі өтті' : 'жазылым жоқ'];
  };
  return (
    <section className="adm__sec">
      <div className="adm__bar">
        <label className="search"><input type="search" placeholder="Аты, телефон, email, мектеп" aria-label="Мұғалімді іздеу" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Segmented label="Көрініс" value={view} onChange={setView} items={[{ value: 'list', label: 'Тізім' }, { value: 'dl', label: 'Соңғы жүктеулер' }]} />
      </div>
      {view === 'list' ? <>
        <div className="subm__grades" role="group" aria-label="Сүзгі">
          {names.map(([k, t]) => <button key={k} type="button" className={`chip subm__g${filter === k ? ' is-on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>{t} · {P.filter(test[k]).length}</button>)}
        </div>
        {filter === 'sus' && <p className="hint">Тіркелген соң алғашқы тәулікте {SUS_FIRST_DAY} не одан көп файл жүктеген немесе бір IP-ден бірнеше аккаунт ашқандар. Бір мектептің мұғалімдері де осында шығуы мүмкін.</p>}
        {users.length ? <div className="group adm__users">
          {users.slice(0, n).map((u) => { const [c, t] = state(u); return (
            <button key={u.id} type="button" className="group__row" onClick={() => setOpenId(u.id)}>
              <span className="group__t"><b>{u.full_name || u.email || '—'}</b><small>{[u.school, u.phone].filter(Boolean).join(' · ') || u.email}</small>{filter === 'sus' && <small className="adm__why">{sus.why[u.id]}</small>}</span>
              {filter !== 'sus' && sus.why[u.id] && !B[u.id] && <span className="chip chip--warn">күдікті</span>}
              <span className={`chip${c ? ' chip--' + c : ''}`}>{t}</span>
              <span className="adm__cnt tabular">{sus.dl30[u.id] || 0} файл</span>
            </button>); })}
        </div> : <div className="empty">Мұғалім табылмады.</div>}
        {users.length > n && <button className="btn btn--sm adm__next" type="button" onClick={() => setN(n + 50)}>Тағы көрсету · {users.length - n}</button>}
      </> : dl.length ? <>
        <p className="hint">Соңғы 7 күн: {dl.length} файл. Бір мұғалім {MANY_WEEK}-тан көп жүктесе, саны сарымен белгіленеді.</p>
        <div className="group adm__users">
          {dl.slice(0, n).map((x, k) => { const u = byId.get(x.user_id), a = lessonName(x, L); return (
            <button key={k} type="button" className="group__row" onClick={() => u && setOpenId(u.id)}>
              <span className="group__t"><b>{u?.full_name || '—'}</b><small>{KIND_LABEL[x.kind]} · {a.t}{a.topic ? ` · ${a.topic}` : ''}</small></span>
              {per[x.user_id] > MANY_WEEK && <span className="chip chip--warn">7 күнде {per[x.user_id]}</span>}
              <span className="adm__cnt tabular">{tm(x.created_at)}</span>
            </button>); })}
        </div>
        {dl.length > n && <button className="btn btn--sm adm__next" type="button" onClick={() => setN(n + 50)}>Тағы көрсету · {dl.length - n}</button>}
      </> : <div className="empty">Соңғы 7 күнде жүктеу болмады.</div>}
      <TeacherSheet user={openId ? byId.get(openId) || null : null} subs={openId ? subsOf[openId] || [] : []} rows={openId ? D30.filter((x) => x.user_id === openId) : []} L={L} block={openId ? B[openId] : undefined} sus={sus} today={today} session={session} onClose={() => setOpenId(null)} reload={reload} />
    </section>
  );
}

/** Бір мұғалім: байланыс, жазылым, құпиясөз, бұғаттау, жүктеулері */
function TeacherSheet({ user: u, subs, rows, L, block, sus, today, session, onClose, reload }: { user: Profile | null; subs: Sub[]; rows: Row[]; L: Record<string, Lesson>; block?: Block; sus: Suspects; today: string; session: Session | null; onClose: () => void; reload: () => Promise<void> }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState('');
  const [ask, setAsk] = useState(false);
  const [reason, setReason] = useState('');
  useEffect(() => { setPw(''); setAsk(false); setReason(''); }, [u?.id]);
  if (!u) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;
  const resetPw = async () => {
    setBusy(true);
    try { const j = await accountFn({ action: 'reset_password', user_id: u.id }, session); setPw(j.password); } catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  const setBlock = async (on: boolean) => {
    setBusy(true);
    const { error } = on ? await sb.from('blocked_users').insert({ user_id: u.id, reason: reason.trim().slice(0, 200) || null }) : await sb.from('blocked_users').delete().eq('user_id', u.id);
    setBusy(false);
    if (error) return toast('Қате: ' + error.message);
    toast(on ? 'Бұғатталды' : 'Бұғат алынды'); setAsk(false); await reload();
  };
  const ips = sus.ips(u.id), wa = waLink(u.phone);
  const text = `Сәлеметсіз бе! Сабақтас кабинетіне кіру: ${CONFIG.siteUrl}/app\nEmail: ${u.email}\nЖаңа құпиясөз: ${pw}\nКіргеннен кейін құпиясөзді сақтап қойыңыз.`;
  return (
    <Sheet open onClose={onClose} title={u.full_name || u.email || 'Мұғалім'} sub={u.school}>
      <div className="sheet__body subm">
        <div className="adm__acts">
          {wa && <a className="btn btn--sm" href={wa} target="_blank" rel="noopener">WhatsApp</a>}
          {u.phone && <a className="btn btn--sm" href={`tel:${u.phone.replace(/[^\d+]/g, '')}`}>{u.phone}</a>}
          {u.tg_chat_id ? <span className="chip">Telegram қосқан</span> : null}
        </div>
        <p className="hint">{u.email}{u.created_at ? ` · ${tm(u.created_at)} тіркелген` : ''}</p>
        {sus.why[u.id] && <p className="adm__alert">Күдікті: {sus.why[u.id]}.</p>}
        {block && <p className="adm__alert adm__alert--err">Бұғатталған{block.reason ? `: ${block.reason}` : ''}.</p>}
        {!u.is_admin && <SubEditor user={u} subs={subs} today={today} onDone={reload} />}
        <details className="adm__more"><summary>Жүктеген файлдары, 30 күн · {rows.length}</summary><div className="adm__more-b">
          {rows.length ? <ul className="adm__dl">{rows.slice(0, 40).map((x, k) => { const a = lessonName(x, L); return <li key={k}><span className="tabular">{tm(x.created_at)}</span><span>{KIND_LABEL[x.kind]} · {a.t}{a.topic && <small>{a.topic}</small>}</span></li>; })}</ul> : <p className="hint">Файл жүктемеген.</p>}
          {rows.length > 40 && <p className="hint">Соңғы 40-ы көрсетілді.</p>}
          {ips.length > 0 && <p className="hint">IP: {ips.slice(0, 5).join(', ')}{ips.length > 5 ? ' …' : ''}</p>}
        </div></details>
        {!u.is_admin && <details className="adm__more"><summary>Құпиясөз және бұғаттау</summary><div className="adm__more-b">
          {pw ? <div className="adm__acts"><span className="chip chip--warn" style={{ userSelect: 'all' }}>{pw}</span>{wa && <a className="btn btn--sm btn--primary" target="_blank" rel="noopener" href={`${wa}?text=${encodeURIComponent(text)}`}>WhatsApp-қа жіберу</a>}</div>
            : <div><button className="btn btn--sm" type="button" disabled={busy} onClick={() => void resetPw()}>Жаңа құпиясөз беру</button><p className="hint">Ескі құпиясөзі бірден істемей қалады.</p></div>}
          {block ? <button className="btn btn--sm" type="button" disabled={busy} onClick={() => void setBlock(false)}>Бұғатты алу</button>
            : ask ? <div className="adm__ask"><input className="input" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="Себебі (міндетті емес)" aria-label="Бұғаттау себебі" />
              <div className="adm__acts"><button className="btn btn--sm btn--danger" type="button" disabled={busy} onClick={() => void setBlock(true)}>Иә, бұғаттау</button><button className="btn btn--sm" type="button" onClick={() => setAsk(false)}>Болдырмау</button></div></div>
            : <div><button className="btn btn--sm btn--danger" type="button" onClick={() => { setAsk(true); setReason(sus.why[u.id] || ''); }}>Бұғаттау</button><p className="hint">Материалды жүктей де, аша да алмайды.</p></div>}
        </div></details>}
      </div>
    </Sheet>
  );
}
