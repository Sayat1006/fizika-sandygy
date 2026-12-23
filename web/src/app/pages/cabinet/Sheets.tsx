import { Link } from 'react-router-dom';
import ClassPicker, { useClassPicker } from './ClassPicker';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAccount } from '../../lib/account';
import { CONFIG, GRADES, VARIANT, week } from '../../lib/config';
import { findRow, priceOf, range, rowNow, separateSum, usePrices } from '../../lib/pricing';
import { authError, KIND_LABEL, kkOnly, dm, dmy, money, sb, tgPayLink, viewPages, type Kind, type Lesson, type ViewPages } from '../../lib/data';
import { IcLock } from '../../ui/icons';
import { Note, PageImg, Segmented, Sheet, useToast } from '../../ui/kit';
import { DownloadAct } from './LessonActions';
import { deleteReview, myReview, sendReview, type Review } from '../../lib/reviews';
import { L } from '../../lib/i18n';

/* ───────── Қарау: ҚМЖ, слайд, парақ беттері ───────── */

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
const IcCopy = () => <svg {...svg}><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>;
const IcOk = () => <svg {...svg} strokeWidth={2.6}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const IcTg = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 4.3 2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.8.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.3-1.5zM9.1 14.2l9-5.7c.4-.3.8-.1.5.2l-7.4 6.7-.3 3.1-1.8-4.3z"/></svg>;
const IcWa = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2zm0 17.9c-1.5 0-3-.4-4.2-1.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2z"/></svg>;
const BANKS = [['kaspi', 'Kaspi'], ['halyk', 'Halyk'], ['forte', 'Forte']] as const;

export function ViewerSheet({ lesson, onClose, onLock }: { lesson: Lesson | null; onClose: () => void; onLock: (g: number) => void }) {
  const { subOf } = useAccount();
  const kinds = lesson ? (['kmzh', 'pres', 'ws', 'sa'] as Kind[]).filter((k) => lesson[k]) : [];
  const [kind, setKind] = useState<Kind>('kmzh');
  const [cache, setCache] = useState<Partial<Record<Kind, ViewPages | string>>>({});
  useEffect(() => { setCache({}); if (lesson) setKind(kinds[0]); }, [lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!lesson || cache[kind] !== undefined) return;
    viewPages(lesson.v, lesson.n, kind).then((j) => setCache((c) => ({ ...c, [kind]: j }))).catch((e) => setCache((c) => ({ ...c, [kind]: (e as Error).message })));
  }, [lesson, kind, cache]);
  if (!lesson) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;
  const g = VARIANT[lesson.v]?.grade || lesson.grade, ok = !!subOf(g), data = cache[kind];
  return (
    <Sheet open wide onClose={onClose} title={lesson.topic} sub={`${L(`${g}-сынып`, `${g} класс`)} · №${lesson.disp} · ${dm(lesson.date)}`}
      foot={ok ? <><DownloadAct l={lesson} kind={kind} big />{lesson.pres && <Link className="btn btn--lg" to={`/board?v=${encodeURIComponent(lesson.v)}&n=${lesson.n}`}>{L('Тақтада ашу', 'Открыть на доске')}</Link>}</> : <><p className="hint" style={{ flex: 1 }}>{L('Толық нұсқасы жазылыммен ашылады.', 'Полная версия доступна по подписке.')}</p><button className="btn btn--primary" type="button" onClick={() => onLock(g)}>{L('Жазылу', 'Подписаться')}</button></>}>
      <div style={{ padding: '0 22px 12px' }}>
        <Segmented label={L('Материал', 'Материал')} value={kind} onChange={setKind} items={kinds.map((k) => ({ value: k, label: KIND_LABEL[k] + (kkOnly(lesson, k) ? ' · каз.' : '') }))} />
      </div>
      <div className="sheet__body viewer">
        {data === undefined ? <div className="viewer__msg">{L('Жүктелуде…', 'Загрузка…')}</div>
          : typeof data === 'string' ? <div className="viewer__msg">{data}</div>
          : <>
              {data.pages.map((src, i) => (
                <figure key={src} className={`viewer__pg${data.w > data.h ? ' viewer__pg--wide' : ''}`}>
                  <PageImg src={src} alt={L(`${KIND_LABEL[kind]}, ${i + 1}-бет`, `${KIND_LABEL[kind]}, стр. ${i + 1}`)} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" width={data.w} height={data.h} />
                  <i>{i + 1}/{data.total}</i>
                </figure>
              ))}
              {data.locked && (
                <div className="viewer__lock"><IcLock /><b>{L('Тағы', 'Ещё')} {data.total - data.pages.length} {kind === 'pres' ? L('слайд', 'слайд(ов)') : L('бет', 'стр.')}</b><p>{L(`Толық нұсқасы ${g}-сыныпқа жазылыммен ашылады.`, `Полная версия открывается по подписке на ${g} класс.`)}</p><button className="btn btn--primary" type="button" onClick={() => onLock(g)}>{L('Жазылу', 'Подписаться')}</button></div>
              )}
            </>}
      </div>
    </Sheet>
  );
}

/* ───────── Жазылым: сыныптардың күйі, өтінімдер, жаңа өтінім, төлем ───────── */
export function SubscribeSheet({ open, onClose, preset }: { open: boolean; onClose: () => void; preset: number | null }) {
  const { profile, session, subs, reqs, reload, subOf } = useAccount();
  const today = week().today;
  const teaches = (g: number) => (profile?.variants || []).some((v) => v === String(g) || v.startsWith(g + '-'));
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [plan, setPlan] = useState<'month' | 'year'>('month');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [pay, setPay] = useState<{ id: string; amount: number; grades: number[]; plan: 'month' | 'year' } | null>(null);
  const toast = useToast();
  const prices = usePrices();
  const [promo, setPromo] = useState('');
  const [quote, setQuote] = useState<{ code: string; discount: number; amount: number; error: string | null } | null>(null);
  useEffect(() => {
    if (!open) return;
    setPay(null); setErr(''); setQuote(null);
    setPicked(new Set(preset ? [preset] : GRADES.filter((g) => profile?.classes_set && teaches(g))));
  }, [open, preset]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = priceOf(prices, plan, [...picked]);
  const all = GRADES.every((g) => picked.has(g));
  const bundle = rowNow(findRow(prices, plan, 0));
  const bundleOn = all && bundle.now != null;
  const r79 = range(prices, plan, [7, 8, 9]), r1011 = range(prices, plan, [10, 11]);
  const rng = (r: { min: number; max: number }) => r.min === r.max ? money(r.min) : `${money(r.min)}–${money(r.max)}`;
  const sales = GRADES.map((g) => rowNow(findRow(prices, plan, g))).filter((x) => x.old != null);
  // промокод: сома дерекқорда есептеледі; таңдау өзгерсе — қайта есептейміз
  const grades = [...picked].sort((a, b) => a - b);
  const applied = quote && !quote.error && quote.code === promo.trim().toUpperCase() ? quote : null;
  const applyPromo = async (code = promo) => {
    const c = code.trim().toUpperCase(); if (!c || !grades.length) return setQuote(null);
    const { data, error } = await sb.rpc('quote_subscription', { p_grades: grades, p_plan: plan, p_promo: c });
    if (error || !data) return setQuote({ code: c, discount: 0, amount: total, error: L('Тексеру мүмкін болмады.', 'Не удалось проверить.') });
    const j = data as { discount: number; amount: number; error: string | null };
    setQuote({ code: c, discount: j.discount, amount: j.amount, error: j.error });
  };
  useEffect(() => { if (applied) void applyPromo(applied.code); }, [plan, picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!picked.size) return;
    setBusy(true); setErr('');
    const code = applied ? applied.code : null;
    const { data: id, error } = await sb.rpc('request_subscription', { p_grades: grades, p_plan: plan, p_promo: code });
    if (error) { setBusy(false); return setErr(L('Өтінім жіберілмеді. ', 'Заявка не отправлена. ') + authError(error)); }
    // сома — дерекқор есептеген мән
    const { data: row } = await sb.from('payment_requests').select('amount').eq('id', String(id)).maybeSingle();
    setBusy(false);
    await reload();
    setPay({ id: String(id), amount: row?.amount ?? (applied ? applied.amount : total), grades, plan });
  };
  const [copied, setCopied] = useState(false);
  const copyNum = async () => { try { await navigator.clipboard.writeText(CONFIG.kaspi.replace(/\s/g, '')); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { toast(CONFIG.kaspi); } };
  const status = { pending: ['warn', L('Төлем күтілуде', 'Ожидает оплаты')], approved: ['ok', L('Расталды', 'Подтверждено')], rejected: ['err', L('Қабылданбады', 'Отклонено')] } as const;
  const term = (p: 'month' | 'year') => (p === 'month' ? L('1 ай', '1 месяц') : L('1 жыл', '1 год'));
  const gname = (gs: number[]) => L(`${gs.join(', ')}-сынып`, `${gs.join(', ')} кл.`);
  const waText = pay && L(`Сәлеметсіз бе! SABAQTAS, өтінім №${pay.id.slice(0, 8).toUpperCase()}: ${pay.grades.join(', ')}-сынып, ${pay.plan === 'month' ? '1 ай' : '1 жыл'}, ${money(pay.amount)}. Аты-жөні: ${profile?.full_name}. Email: ${session?.user.email}. Төлем чегін қоса жіберемін.`,
    `Здравствуйте! SABAQTAS, заявка №${pay.id.slice(0, 8).toUpperCase()}: ${pay.grades.join(', ')} кл., ${pay.plan === 'month' ? '1 месяц' : '1 год'}, ${money(pay.amount)}. ФИО: ${profile?.full_name}. Email: ${session?.user.email}. Прикладываю чек об оплате.`);

  return (
    <Sheet open={open} onClose={onClose} title={L('Жазылым', 'Подписка')}>
      <div className="sheet__body subsheet">
        <div className="group">
          {GRADES.map((g) => {
            const s = subs.find((x) => x.grade === g && x.paid_until >= today) || subOf(g) || subs.find((x) => x.grade === g);
            const chip = s?.free ? <span className="chip chip--warn">{L(`Тегін кезең, ${dmy(s.paid_until)} дейін`, `Бесплатный период, до ${dmy(s.paid_until)}`)}</span>
              : s && s.paid_until >= today ? <span className={`chip chip--${s.trial ? 'warn' : 'ok'}`}>{s.trial ? L('Тегін сынақ, ', 'Пробный период, ') : ''}{L(`${dmy(s.paid_until)} дейін`, `до ${dmy(s.paid_until)}`)}</span>
              : s ? <span className="chip chip--err">{L('Мерзімі өтті', 'Срок истёк')}</span> : <span className="chip">{L('Жазылым жоқ', 'Нет подписки')}</span>;
            return <div key={g} className="group__row group__row--static"><span className="group__t">{L(`${g}-сынып`, `${g} класс`)}</span>{chip}</div>;
          })}
        </div>

        {pay ? (
          <div className="pay rise">
            <div className="payhero">
              <span className="payhero__k">{L('Төлеуге', 'К оплате')}</span>
              <b className="payhero__sum tabular">{money(pay.amount)}</b>
              <span className="payhero__meta">{gname(pay.grades)} · {term(pay.plan)} · №{pay.id.slice(0, 8).toUpperCase()}</span>
            </div>
            <ol className="steps">
              <li className="step">
                <span className="step__n">1</span>
                <div className="step__b">
                  <b className="step__t">{L('Осы нөмірге аударыңыз', 'Переведите на этот номер')}</b>
                  <div className="payto">
                    <span className="payto__who"><b className="payto__num tabular">{CONFIG.kaspi}</b><span className="payto__name">{CONFIG.payName}</span></span>
                    <button className={`payto__copy${copied ? ' is-on' : ''}`} type="button" onClick={copyNum} aria-label={L('Нөмірді көшіру', 'Скопировать номер')}>{copied ? <><IcOk /><span>{L('Көшірілді', 'Скопировано')}</span></> : <><IcCopy /><span>{L('Көшіру', 'Копировать')}</span></>}</button>
                  </div>
                  <div className="banks" aria-label={L('Аударуға болатын банктер', 'Банки для перевода')}>
                    {BANKS.map(([id, name]) => (
                      <div key={id} className="bank"><span className="bank__logo"><img src={`/assets/banks/${id}.png`} alt="" width={34} height={34} /></span><span className="bank__n">{name}</span></div>
                    ))}
                  </div>
                </div>
              </li>
              <li className="step">
                <span className="step__n">2</span>
                <div className="step__b">
                  <b className="step__t">{L('Төлем чегін жіберіңіз', 'Отправьте чек об оплате')}</b>
                  <div className="paysend">
                    {CONFIG.telegramBot && <a className="btn btn--lg btn--primary paysend__tg" href={tgPayLink(pay.id)} target="_blank" rel="noopener"><IcTg /> Telegram</a>}
                    <a className="btn btn--lg paysend__wa" href={`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(waText || '')}`} target="_blank" rel="noopener"><IcWa /> WhatsApp</a>
                  </div>
                </div>
              </li>
              <li className="step">
                <span className="step__n step__n--ok"><IcOk /></span>
                <div className="step__b">
                  <b className="step__t">{L('Жазылым ашылады', 'Подписка откроется')}</b>
                  <span className="step__d">{L('Төлем расталған сәтте сабақтар мен тақта өзі ашылады.', 'Как только оплата подтвердится, уроки и доска откроются автоматически.')}</span>
                </div>
              </li>
            </ol>
            <button className="link" style={{ justifySelf: 'center' }} type="button" onClick={() => setPay(null)}>{L('Жаңа өтінім', 'Новая заявка')}</button>
          </div>
        ) : (
          <form className="form buy" onSubmit={submit}>
            <h3>{L('Жаңа жазылым', 'Новая подписка')}</h3>
            <div className="picks">
              {GRADES.map((g) => (
                <label key={g} className="pick"><input type="checkbox" checked={picked.has(g)} onChange={(e) => { const p = new Set(picked); if (e.target.checked) p.add(g); else p.delete(g); setPicked(p); }} /><span>{L(`${g}-сынып`, `${g} класс`)}</span></label>
              ))}
            </div>
            <Segmented label={L('Мерзімі', 'Срок')} large value={plan} onChange={setPlan} items={[
              { value: 'month', label: <>{term('month')}</> },
              { value: 'year', label: <>{term('year')}</> },
            ]} />
            <p className="hint">{plan === 'month' ? L('Айына', 'В месяц') : L('Жылына', 'В год')}: {L('7–9-сынып', '7–9 класс')} — {rng(r79)}, {L('10–11-сынып', '10–11 класс')} — {rng(r1011)}{bundle.now != null && <>. {L('Бес сынып бірге', 'Все пять классов')} — {money(bundle.now)}</>}.
              {sales.length > 0 && <> {L('Жеңілдік әрекет етуде', 'Действует скидка')}{sales[0].until ? L(` (${dmy(sales[0].until)} дейін)`, ` (до ${dmy(sales[0].until)})`) : ''}.</>}</p>
            {bundle.now != null && !all && (
              <button className="btn btn--sm" type="button" onClick={() => setPicked(new Set(GRADES))}>{L('Барлық сынып', 'Все классы')} · {term(plan)} — {money(bundle.now)}</button>
            )}
            <div className="promo">
              <input className="input" placeholder="Промокод" value={promo} maxLength={32} autoCapitalize="characters" onChange={(e) => { setPromo(e.target.value); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void applyPromo(); } }} aria-label="Промокод" />
              <button className="btn btn--sm" type="button" disabled={!promo.trim() || !picked.size} onClick={() => void applyPromo()}>{L('Қолдану', 'Применить')}</button>
            </div>
            {quote && quote.code === promo.trim().toUpperCase() && (quote.error ? <p className="hint" style={{ color: 'var(--err, #e5483a)' }}>{quote.error}</p>
              : <p className="hint" style={{ color: 'var(--ok, #17a05d)' }}>{L('Промокод қолданылды', 'Промокод применён')}: −{money(quote.discount)}</p>)}
            <div className="sum"><span>{L('Барлығы', 'Итого')}{bundleOn && <small className="t-small" style={{ display: 'block', color: 'var(--ok, #17a05d)' }}>{L('бес сынып бірге', 'все пять классов')}: {L(`${money(separateSum(prices, plan) - (bundle.now || 0))} үнем`, `экономия ${money(separateSum(prices, plan) - (bundle.now || 0))}`)}</small>}</span>
              <b className="tabular">{applied ? <><s className="t-muted" style={{ fontSize: '.6em', marginRight: 8 }}>{money(total)}</s>{money(applied.amount)}</> : money(total)}</b></div>
            <Note>{err}</Note>
            <button className="btn btn--lg btn--primary btn--block" type="submit" disabled={!picked.size || busy}>{!picked.size ? L('Алдымен сыныпты таңдаңыз', 'Сначала выберите класс') : busy ? L('Жіберіліп жатыр…', 'Отправляем…') : L('Өтінім жіберу', 'Отправить заявку')}</button>
          </form>
        )}

        {reqs.length > 0 && (
          <div className="reqs">
            <h3>{L('Өтінімдер', 'Заявки')}</h3>
            <div className="group">
              {reqs.map((r) => (
                <div key={r.id} className="group__row group__row--static">
                  <span className="group__t"><span className="t-small">{dmy(r.created_at)}</span><br />{gname(r.grades)} · {term(r.plan)} · {money(r.amount)}{r.promo_code ? ` · ${r.promo_code}` : ''}</span>
                  {r.status === 'pending' && CONFIG.telegramBot ? <a className="link" href={tgPayLink(r.id)} target="_blank" rel="noopener">{L('Чек жіберу', 'Отправить чек')}</a>
                    : <span className={`chip chip--${status[r.status][0]}`}>{status[r.status][1]}</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}

/* ───────── Сабақ кестем: 7–9 бір нұсқа; 10–11 бағыт пен сағат ───────── */
export function ClassesSheet({ open, onClose, ready }: { open: boolean; onClose: () => void; ready: Set<string> }) {
  const p = useClassPicker(false, onClose);
  useEffect(() => { if (open) p.reset(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet open={open} onClose={onClose} title={L('Сабақ кестем', 'Моё расписание')} foot={<button className="btn btn--lg btn--primary btn--block" type="button" onClick={p.save} disabled={p.busy}>{L('Сақтау', 'Сохранить')}</button>}>
      <div className="sheet__body">
        <p className="t-muted" style={{ marginBottom: 16 }}>{L('Сабақ күндерін белгілесеңіз, кабинет пен Telegram сіздің кестеңізге сай болады.', 'Отметьте дни уроков, и кабинет с Telegram будут работать по вашему расписанию.')}</p>
        <ClassPicker p={p} ready={ready} />
        <Note>{p.err}</Note>
      </div>
    </Sheet>
  );
}

/* ───────── Telegram ───────── */
export function TelegramSheet({ open, onClose, onClasses }: { open: boolean; onClose: () => void; onClasses: () => void }) {
  const { profile, patchProfile, reload } = useAccount();
  const [wait, setWait] = useState(false);
  const on = !!profile?.tg_chat_id, days = !!Object.keys(profile?.days || {}).length;
  // Telegram-нан қайта оралғанда қосылғанын өзі біледі
  useEffect(() => {
    if (!wait || on) return;
    const f = () => { if (!document.hidden) void reload(); };
    document.addEventListener('visibilitychange', f); window.addEventListener('focus', f);
    return () => { document.removeEventListener('visibilitychange', f); window.removeEventListener('focus', f); };
  }, [wait, on, reload]);
  const toast = useToast();
  const link = async () => {
    const w = window.open('', '_blank');
    const { data: code, error } = await sb.rpc('tg_link_code');
    if (error) { w?.close(); return toast(L('Қате: ', 'Ошибка: ') + error.message); }
    const url = `https://t.me/${CONFIG.telegramBot}?start=${code}`;
    if (w) w.location.href = url; else location.href = url;
    setWait(true); toast(L('Telegram-да «Start» батырмасын басып, осы бетке оралыңыз.', 'Нажмите «Start» в Telegram и вернитесь на эту страницу.'));
  };
  const unlink = async () => {
    const { error } = await sb.rpc('tg_unlink');
    if (error) return toast(L('Қате: ', 'Ошибка: ') + error.message);
    patchProfile({ tg_chat_id: null }); toast(L('Telegram ажыратылды', 'Telegram отключён'));
  };
  return (
    <Sheet open={open} onClose={onClose} title={L('Ертеңгі сабақ Telegram-да', 'Завтрашний урок в Telegram')}>
      <div className="sheet__body form">
        <p className="t-muted">{L('Сабағыңыздың алдындағы кеші, сағат 19:00-де, хабарлама келеді:', 'Накануне урока, в 19:00, придёт сообщение:')}</p>
        <div className="tgm" aria-hidden><b>{L('Ертеңгі сабақ', 'Завтрашний урок')}</b><span>{L('8-сынып, №37', '8 класс, №37')}<br />{L('Ом заңы', 'Закон Ома')}</span><i>{L('ҚМЖ алу', 'Получить КСП')}</i><i>{L('Тақтада ашу', 'Открыть на доске')}</i></div>
        {!on && <button className="btn btn--lg btn--primary" type="button" onClick={link}>{L('Telegram-ды қосу', 'Подключить Telegram')}</button>}
        {on && !days && <><p>{L('Telegram қосылды. Енді сабақ күндеріңізді белгілеңіз.', 'Telegram подключён. Осталось отметить дни уроков.')}</p><button className="btn btn--lg btn--primary" type="button" onClick={onClasses}>{L('Сабақ күндерін белгілеу', 'Отметить дни уроков')}</button></>}
        {on && days && <p>{L('Қосылған.', 'Подключено.')}</p>}
        {on && <button className="link" type="button" onClick={unlink}>{L('Ажырату', 'Отключить')}</button>}
      </div>
    </Sheet>
  );
}

/* ───────── Профиль ───────── */
export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, session, patchProfile } = useAccount();
  const toast = useToast();
  const initial = useMemo(() => ({ full_name: profile?.full_name || '', phone: profile?.phone || '', school: profile?.school || '' }), [profile, open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const upd = { full_name: String(f.get('full_name')).trim(), phone: String(f.get('phone')).trim(), school: String(f.get('school')).trim() };
    const { error } = await sb.from('profiles').update(upd).eq('id', session!.user.id);
    if (error) return toast(L('Сақтау мүмкін болмады: ', 'Не удалось сохранить: ') + error.message);
    patchProfile(upd); toast(L('Сақталды', 'Сохранено')); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={L('Профиль', 'Профиль')}>
      <form className="sheet__body form" onSubmit={submit} key={String(open)}>
        <label className="field"><span>{L('Аты-жөні', 'ФИО')}</span><input className="input" name="full_name" defaultValue={initial.full_name} required /></label>
        <label className="field"><span>{L('Телефон', 'Телефон')}</span><input className="input" name="phone" type="tel" defaultValue={initial.phone} /></label>
        <label className="field"><span>{L('Мектеп, қала', 'Школа, город')}</span><input className="input" name="school" defaultValue={initial.school} /></label>
        <button className="btn btn--lg btn--primary" type="submit">{L('Сақтау', 'Сохранить')}</button>
      </form>
    </Sheet>
  );
}

/* ───────── Пікір: басты бетте (әкімші бекіткен соң) жарияланады ───────── */
export function ReviewSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, session } = useAccount();
  const toast = useToast();
  const [mine, setMine] = useState<Review | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { if (open && session) { setErr(''); myReview(session.user.id).then(setMine); } }, [open, session]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr('');
    const f = new FormData(e.currentTarget);
    if (!f.get('consent')) return setErr(L('Жариялауға келісім белгіленбеген.', 'Не отмечено согласие на публикацию.'));
    setBusy(true);
    try { await sendReview({ name: String(f.get('name')).trim(), school: String(f.get('school')).trim(), text: String(f.get('text')).trim() }); toast(L('Рахмет! Пікіріңіз тексерілгеннен кейін басты бетте шығады.', 'Спасибо! Отзыв появится на главной после проверки.')); onClose(); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  return (
    <Sheet open={open} onClose={onClose} title={L('Пікір қалдыру', 'Оставить отзыв')} sub={L('SABAQTAS сабағыңызға көмектесті ме? Әріптестеріңізге айтыңыз.', 'SABAQTAS помог на уроке? Расскажите коллегам.')}>
      {mine === undefined ? <div className="sheet__body"><div className="skel" style={{ height: 160 }} /></div>
        : mine ? (
          <div className="sheet__body">
            <blockquote className="rv-mine">«{mine.text}»<small>— {mine.name}{mine.school ? `, ${mine.school}` : ''}</small></blockquote>
            <p className="hint">{mine.approved ? L('Пікіріңіз басты бетте жарияланған. Рахмет!', 'Ваш отзыв опубликован на главной. Спасибо!') : L('Пікіріңіз тексерілуде. Бекітілген соң басты бетте шығады.', 'Отзыв на проверке. После одобрения он появится на главной.')}</p>
            <button className="btn btn--outline" type="button" onClick={async () => { await deleteReview(mine.id); setMine(null); }}>{L('Пікірді өшіру', 'Удалить отзыв')}</button>
          </div>
        ) : (
          <form className="sheet__body form" onSubmit={submit}>
            <label className="field"><span>{L('Пікіріңіз', 'Ваш отзыв')}</span><textarea className="input rv-text" name="text" required minLength={20} maxLength={600} rows={5} placeholder={L('Мысалы: сабаққа дайындалу уақытым қысқарды, оқушылар телефоннан жауап бергенді ұнатады…', 'Например: на подготовку уходит меньше времени, ученикам нравится отвечать с телефона…')} /></label>
            <label className="field"><span>{L('Аты-жөні', 'ФИО')}</span><input className="input" name="name" required minLength={2} maxLength={80} defaultValue={profile?.full_name || ''} /></label>
            <label className="field"><span>{L('Мектеп, қала', 'Школа, город')}</span><input className="input" name="school" maxLength={120} defaultValue={profile?.school || ''} /></label>
            <label className="check"><input type="checkbox" name="consent" /> <span>{L('Пікірім аты-жөнім және мектебіммен бірге сайттың басты бетінде жариялануына келісемін', 'Согласен(на) на публикацию отзыва с моими ФИО и школой на главной странице сайта')}</span></label>
            <Note>{err}</Note>
            <button className="btn btn--lg btn--primary" type="submit" disabled={busy}>{L('Жіберу', 'Отправить')}</button>
          </form>
        )}
    </Sheet>
  );
}
