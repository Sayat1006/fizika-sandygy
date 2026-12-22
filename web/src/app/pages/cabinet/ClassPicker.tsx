import { useState } from 'react';
import { useAccount } from '../../lib/account';
import { GRADES, VARIANT, VARIANTS } from '../../lib/config';
import { sb } from '../../lib/data';
import type { Days } from '../../lib/days';
import { L } from '../../lib/i18n';
import { useToast } from '../../ui/kit';

const WD = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб'], WD_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const FULL = ['дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'], FULL_RU = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

/** Сыныптар мен олардың сабақ күндері: алғашқы кіру экраны мен «Менің сыныптарым» терезесіне ортақ */
export function useClassPicker(blank: boolean, onSaved: () => void) {
  const { profile, session, patchProfile } = useAccount();
  const start = () => ({ vs: new Set(blank ? [] : profile?.variants || []), days: { ...(profile?.days || {}) } as Days });
  const [d, setD] = useState(start);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const save = async () => {
    const vs = VARIANTS.map((x) => x.id).filter((v) => d.vs.has(v));
    if (!vs.length) return setErr(L('Кемінде бір сыныпты таңдаңыз.', 'Выберите хотя бы один класс.'));
    const days: Days = Object.fromEntries(vs.filter((v) => d.days[v]?.length).map((v) => [v, d.days[v]]));
    setBusy(true); setErr('');
    const { error } = await sb.from('profiles').update({ variants: vs, classes_set: true, days }).eq('id', session!.user.id);
    setBusy(false);
    if (error) return setErr(L('Сақтау мүмкін болмады: ', 'Не удалось сохранить: ') + error.message);
    patchProfile({ variants: vs, classes_set: true, days }); toast(L('Сақталды', 'Сохранено')); onSaved();
  };
  return { d, setD, err, setErr, busy, save, reset: () => { setD(start()); setErr(''); } };
}

export default function ClassPicker({ p, ready }: { p: ReturnType<typeof useClassPicker>; ready: Set<string> }) {
  const { d, setD, setErr } = p;
  const has = (g: number) => [...d.vs].some((v) => VARIANT[v]?.grade === g);
  const set = (f: (vs: Set<string>) => void) => { const vs = new Set(d.vs); f(vs); setD({ ...d, vs }); setErr(''); };
  const toggle = (g: number, on: boolean) => set((vs) => {
    if (!on) return VARIANTS.filter((x) => x.grade === g).forEach((x) => vs.delete(x.id));
    vs.add(g < 10 ? String(g) : (VARIANTS.find((x) => x.grade === g && ready.has(x.id))?.id || `${g}-zhmb-2`));
  });
  const day = (v: string, n: number) => {
    const cur = d.days[v] || [];
    setD({ ...d, days: { ...d.days, [v]: cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n].sort() } });
  };
  const Week = ({ v, label }: { v: string; label?: string }) => (
    <div className="cls__days" role="group" aria-label={`${label || L(`${v}-сынып`, `${v} класс`)}: ${L('сабақ күндері', 'дни уроков')}`}>
      <span>{label ? L(`${label}: қай күні сабақ бар?`, `${label}: в какие дни уроки?`) : L('Қай күні сабақ бар?', 'В какие дни уроки?')}</span>
      <div>{L(WD, WD_RU).map((t, i) => <button key={i} type="button" aria-pressed={(d.days[v] || []).includes(i + 1)} aria-label={L(FULL, FULL_RU)[i]} onClick={() => day(v, i + 1)}>{t}</button>)}</div>
    </div>
  );
  return (
    <div className="classes">
      {GRADES.map((g) => {
        const on = has(g), mine = VARIANTS.filter((x) => x.grade === g && d.vs.has(x.id));
        return (
          <div key={g} className={`cls${on ? ' cls--on' : ''}`}>
            <label className="cls__head">
              <span className="cls__n">{g}</span>
              <span className="cls__t"><b>{L(`${g}-сынып`, `${g} класс`)}</b></span>
              <input type="checkbox" className="switch" checked={on} onChange={(e) => toggle(g, e.target.checked)} />
            </label>
            {on && (
              <div className="cls__opts">
                {g >= 10 && (['zhmb', 'kgb'] as const).map((dir) => (
                  <div key={dir} className="cls__row">
                    <span>{dir === 'zhmb' ? L('ЖМБ', 'ЕМН') : L('ҚГБ', 'ОГН')}</span>
                    {[1, 2, 3].map((h) => {
                      const id = `${g}-${dir}-${h}`;
                      return (
                        <label key={id} className="pill-check"><input type="checkbox" checked={d.vs.has(id)} onChange={(e) => set((vs) => { if (e.target.checked) vs.add(id); else vs.delete(id); })} />
                          <span>{h} {L('сағ.', 'ч.')}{ready.has(id) ? '' : <small> {L('жақында', 'скоро')}</small>}</span></label>
                      );
                    })}
                  </div>
                ))}
                {mine.map((x) => <div key={x.id}>{Week({ v: x.id, label: g >= 10 ? x.short : undefined })}</div>)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
