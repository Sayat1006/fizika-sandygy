import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from '../lib/account';
import { CONFIG } from '../lib/config';
import { AccountError, accountFn, authError, sb } from '../lib/data';
import { Note, PasswordInput, Segmented } from '../ui/kit';
import { L } from '../lib/i18n';
import { useFreeOffer } from '../lib/free';

const toEmail = (login: string) => { const l = login.trim().toLowerCase(); return l.includes('@') ? l : l + CONFIG.loginDomain; };

/** Кіру және тіркелу (кабинетке кірмеген мұғалім /app бетінде осыны көреді) */
export function AuthView() {
  const offer = useFreeOffer();
  const [tab, setTab] = useState<'login' | 'signup'>(() => (/[?&]signup/.test(location.search) ? 'signup' : 'login'));
  // email екі бөлімде ортақ: «Тіркелу» мен «Кіру» арасында ауысқанда қайта терілмейді
  const [email, setEmail] = useState('');
  const [known, setKnown] = useState(false);
  return (
    <section className="auth page-enter">
      <div className="auth__head">
        <h1 className="t-title">{L('Мұғалім кабинеті', 'Кабинет учителя')}</h1>
        <p>{L('ҚМЖ, презентация, жұмыс парағы, БЖБ/ТЖБ және сабақ өткізетін тақта.', 'КСП, презентации, рабочие листы, СОР/СОЧ и доска для ведения урока.')} {offer.title}</p>
      </div>
      {CONFIG.googleLogin && <Google />}
      <Segmented label={L('Кіру немесе тіркелу', 'Вход или регистрация')} large value={tab} onChange={(t) => { setKnown(false); setTab(t); }} items={[{ value: 'login', label: L('Кіру', 'Вход') }, { value: 'signup', label: L('Тіркелу', 'Регистрация') }]} />
      {tab === 'login' ? <Login login={email} setLogin={setEmail} known={known} /> : <Signup email={email} setEmail={setEmail} onKnown={() => { setKnown(true); setTab('login'); }} />}
    </section>
  );
}

function Login({ login, setLogin, known }: { login: string; setLogin: (v: string) => void; known: boolean }) {
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: React.ReactNode } | null>(known ? { kind: 'ok', text: L('Бұл email бұрын тіркелген. Құпиясөзіңізді жазып, кіріңіз.', 'Этот email уже зарегистрирован. Введите пароль и войдите.') } : null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setMsg(null); setBusy(true);
    const f = new FormData(e.currentTarget);
    const { error } = await sb.auth.signInWithPassword({ email: toEmail(String(f.get('login'))), password: String(f.get('password')) });
    setBusy(false);
    if (error) setMsg({ kind: 'err', text: authError(error) });
  };
  const forgot = () => {
    const t = L(`Сәлеметсіз бе! SABAQTAS кабинетінің құпиясөзін ұмытып қалдым. Email: ${login.trim()}`, `Здравствуйте! Я забыл(а) пароль от кабинета SABAQTAS. Email: ${login.trim()}`);
    setMsg({ kind: 'ok', text: <>{L('Жаңа құпиясөз алу үшін WhatsApp-қа жазыңыз:', 'Чтобы получить новый пароль, напишите в WhatsApp:')} <a href={`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`} target="_blank" rel="noopener">{CONFIG.whatsappShow}</a></> });
  };
  return (
    <form className="form" onSubmit={submit}>
      <label className="field"><span>{L('Email немесе логин', 'Email или логин')}</span><input className="input" name="login" autoComplete="username" autoCapitalize="off" spellCheck={false} required value={login} onChange={(e) => setLogin(e.target.value)} /></label>
      <label className="field"><span>{L('Құпиясөз', 'Пароль')}</span><PasswordInput name="password" autoComplete="current-password" required minLength={6} autoFocus={known} /></label>
      {msg && <Note kind={msg.kind}>{msg.text}</Note>}
      <button className="btn btn--lg btn--primary btn--block" type="submit" disabled={busy}>{busy ? L('Кіріп жатыр…', 'Входим…') : L('Кіру', 'Войти')}</button>
      <button className="link" type="button" style={{ justifySelf: 'center' }} onClick={forgot}>{L('Құпиясөзді ұмыттым', 'Забыли пароль?')}</button>
    </form>
  );
}

function Signup({ email, setEmail, onKnown }: { email: string; setEmail: (v: string) => void; onKnown: () => void }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setMsg('');
    const f = new FormData(e.currentTarget), mail = email.trim(), password = String(f.get('password'));
    if (String(f.get('phone')).replace(/\D/g, '').length < 10) { e.currentTarget.querySelector<HTMLInputElement>('[name=phone]')?.focus(); return setMsg(L('Телефон нөмірін толық жазыңыз.', 'Укажите номер телефона полностью.')); }
    setBusy(true);
    try {
      await accountFn({ action: 'signup', email: mail, password, full_name: String(f.get('name')).trim(), phone: String(f.get('phone')).trim(), school: String(f.get('school')).trim(), consent: f.get('consent') === 'on' });
      const { error } = await sb.auth.signInWithPassword({ email: mail, password });
      if (error) setMsg(authError(error));
    } catch (err) {
      if (err instanceof AccountError && err.status === 409) return onKnown();
      setMsg((err as Error).message || L('Желі қатесі. Қайталап көріңіз.', 'Ошибка сети. Попробуйте ещё раз.'));
    }
    setBusy(false);
  };
  return (
    <form className="form" onSubmit={submit}>
      <label className="field"><span>{L('Аты-жөні', 'ФИО')}</span><input className="input" name="name" autoComplete="name" required /></label>
      <label className="field"><span>{L('Телефон (WhatsApp)', 'Телефон (WhatsApp)')}</span><input className="input" name="phone" type="tel" autoComplete="tel" placeholder="+7 7__ ___ __ __" required /></label>
      <label className="field"><span>{L('Мектеп, қала', 'Школа, город')}</span><input className="input" name="school" placeholder={L('№12 мектеп-гимназия, Шымкент', 'Школа-гимназия №12, Шымкент')} /></label>
      <label className="field"><span>Email</span><input className="input" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="field"><span>{L('Құпиясөз', 'Пароль')}</span><PasswordInput name="password" autoComplete="new-password" required minLength={6} /><span className="hint">{L('Кемінде 6 таңба', 'Не менее 6 символов')}</span></label>
      <label className="check"><input type="checkbox" name="consent" required />{L(<span><Link to="/oferta" target="_blank">Оферта</Link> шарттарымен келісемін және дербес деректерімді <Link to="/privacy" target="_blank">құпиялылық саясатына</Link> сәйкес өңдеуге келісім беремін.</span>,
        <span>Принимаю условия <Link to="/oferta" target="_blank">оферты</Link> и даю согласие на обработку персональных данных в соответствии с <Link to="/privacy" target="_blank">политикой конфиденциальности</Link>.</span>)}</label>
      <Note>{msg}</Note>
      <button className="btn btn--lg btn--primary btn--block" type="submit" disabled={busy}>{busy ? L('Тіркеліп жатыр…', 'Регистрируем…') : L('Тіркелу', 'Зарегистрироваться')}</button>
    </form>
  );
}

function Google() {
  const [msg, setMsg] = useState('');
  const go = async () => {
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/app' } });
    if (error) setMsg(L('Google арқылы кіру әзірге қосылмаған. Email арқылы кіріңіз.', 'Вход через Google пока не подключён. Войдите по email.'));
  };
  return (
    <>
      <button className="gbtn" type="button" onClick={go}>
        <svg viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
        {L('Google арқылы кіру', 'Войти через Google')}
      </button>
      <p className="hint" style={{ textAlign: 'center' }}>{L(<>Кіру арқылы <Link to="/oferta" target="_blank">офертамен</Link> және <Link to="/privacy" target="_blank">құпиялылық саясатымен</Link> келісесіз.</>, <>Входя, вы принимаете <Link to="/oferta" target="_blank">оферту</Link> и <Link to="/privacy" target="_blank">политику конфиденциальности</Link>.</>)}</p>
      <Note>{msg}</Note>
      <div className="or">{L('немесе', 'или')}</div>
    </>
  );
}

/** «Құпиясөзді жаңарту» сілтемесімен келгенде */
export function RecoverView() {
  const { endRecovery } = useAccount();
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: String(new FormData(e.currentTarget).get('password')) });
    if (error) return setMsg({ kind: 'err', text: authError(error) });
    setMsg({ kind: 'ok', text: L('Құпиясөз жаңартылды.', 'Пароль обновлён.') });
    setTimeout(endRecovery, 900);
  };
  return (
    <section className="auth page-enter">
      <div className="auth__head"><h1 className="t-title">{L('Жаңа құпиясөз', 'Новый пароль')}</h1></div>
      <form className="form" onSubmit={submit}>
        <label className="field"><span>{L('Жаңа құпиясөз', 'Новый пароль')}</span><PasswordInput name="password" autoComplete="new-password" required minLength={6} /></label>
        {msg && <Note kind={msg.kind}>{msg.text}</Note>}
        <button className="btn btn--lg btn--primary btn--block" type="submit">{L('Сақтау', 'Сохранить')}</button>
      </form>
    </section>
  );
}
