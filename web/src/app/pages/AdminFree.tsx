/* Әкімші: тегін кезең — белгілі мерзімге барлық тіркелген мұғалімге материалдар, тақта және ЖИ ашылады.
   Дерекқор: free_periods (тек әкімші өзгертеді). Мұғалімдердің нақты жазылымы өзгермейді. */
import { useEffect, useState } from 'react';
import { GRADES, week } from '../lib/config';
import { dmy, sb, type FreePeriod } from '../lib/data';
import { useToast } from '../ui/kit';

const addDays = (d: string, n: number) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

export function AdminFree({ users }: { users: number }) {
  const toast = useToast();
  const today = week().today;
  const [list, setList] = useState<FreePeriod[] | null>(null);
  const [sel, setSel] = useState<number[]>([...GRADES]);
  const [starts, setStarts] = useState(today);
  const [ends, setEnds] = useState(addDays(today, 6));
  const [files, setFiles] = useState('20');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error } = await sb.from('free_periods').select('*').order('created_at', { ascending: false }).limit(20);
    if (error) { toast('Тегін кезеңдер жүктелмеді: ' + error.message); setList([]); return; }
    setList(data as FreePeriod[]);
  };
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (g: number) => setSel((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g].sort((a, b) => a - b)));
  const all = sel.length === GRADES.length;
  const presets: [string, number][] = [['3 күн', 2], ['1 апта', 6], ['2 апта', 13], ['1 ай', 29]];
  const lim = files.trim() === '' ? null : Math.max(0, Math.round(Number(files) || 0));

  const start = async () => {
    if (!sel.length) return toast('Кемінде бір сыныпты таңдаңыз');
    if (!ends || ends < starts) return toast('Аяқталу күні басталу күнінен кейін болуы керек');
    if (ends < today) return toast('Аяқталу күні бүгіннен ерте болмауы керек');
    setBusy(true);
    const { error } = await sb.from('free_periods').insert({ starts, ends, grades: sel, max_files: lim, note: note.trim() || null, active: true });
    if (error) { setBusy(false); return toast('Ашылмады: ' + error.message); }
    if (notice) {
      const cls = all ? 'барлық сыныптың' : sel.join(', ') + '-сыныптың';
      const body = `${dmy(starts)}–${dmy(ends)} аралығында ${cls} ҚМЖ, презентация, жұмыс парағы, интерактивті тақта және Сабақтас ЖИ тегін ашық.` +
        (lim != null ? ` Осы кезеңде ${lim} файл жүктеуге болады.` : '') + (note.trim() ? ` ${note.trim()}` : '');
      const r = await sb.from('announcements').insert({ kind: 'sale', title: 'Тегін кезең басталды!', body,
        starts_at: new Date(starts + 'T00:00:00+05:00').toISOString(), ends_at: new Date(ends + 'T23:59:59+05:00').toISOString(), active: true });
      if (r.error) toast('Кезең ашылды, бірақ хабарландыру жіберілмеді: ' + r.error.message);
    }
    setBusy(false);
    toast(starts <= today ? 'Тегін кезең ашылды: мұғалімдер бетті жаңартқанда көреді' : `Тегін кезең ${dmy(starts)} күні басталады`);
    setNote(''); void load();
  };
  const stop = async (f: FreePeriod) => {
    const { error } = await sb.from('free_periods').update({ active: !f.active }).eq('id', f.id);
    if (error) return toast(error.message);
    // кезең тоқтатылса, оның хабарландыруы да жасырылады
    if (f.active) await sb.from('announcements').update({ active: false }).eq('title', 'Тегін кезең басталды!').eq('active', true);
    toast(f.active ? 'Тоқтатылды' : 'Қайта қосылды'); void load();
  };
  const del = async (f: FreePeriod) => {
    if (!confirm(`${dmy(f.starts)}–${dmy(f.ends)} тегін кезеңі өшірілсін бе?`)) return;
    const { error } = await sb.from('free_periods').delete().eq('id', f.id); if (error) toast(error.message); else { toast('Өшірілді'); void load(); }
  };
  const state = (f: FreePeriod): [string, string] => !f.active ? ['', 'Тоқтатылған'] : f.ends < today ? ['', 'Аяқталды'] : f.starts > today ? ['warn', 'Күтілуде'] : ['ok', 'Жүріп жатыр'];
  const live = (list || []).find((f) => f.active && f.starts <= today && f.ends >= today);

  return (
    <section className="adm__sec">
      <p className="hint">Барлық тіркелген мұғалімге ({users}) таңдалған мерзімге материалдар, тақта және ЖИ бірден ашылады. Өтінім керек емес, мұғалімдердің жазылымы өзгермейді: мерзім біткенде бәрі бұрынғы күйіне өзі қайтады. Ақылы жазылымы барларға әсері жоқ.</p>
      {live && <p className="adm__free-live"><span className="chip chip--ok">Қазір жүріп жатыр</span> {dmy(live.ends)} дейін · {live.grades.length === GRADES.length ? 'барлық сынып' : live.grades.join(', ') + '-сынып'}{live.max_files != null ? ` · ${live.max_files} файл` : ' · жүктеу шектеусіз'}</p>}
      <details className="adm__new"><summary className="btn btn--primary">Жаңа тегін кезең ашу</summary>
      <div className="subm adm__free">
        <div className="subm__grades" role="group" aria-label="Сыныптар">
          {GRADES.map((g) => <button key={g} type="button" className={`chip subm__g${sel.includes(g) ? ' is-on' : ''}`} aria-pressed={sel.includes(g)} onClick={() => toggle(g)}>{g}-сынып</button>)}
          <button type="button" className="link" onClick={() => setSel(all ? [] : [...GRADES])}>{all ? 'Бәрін алу' : 'Барлығы'}</button>
        </div>
        <div className="subm__grades">
          {presets.map(([t, n]) => { const d = addDays(starts, n); return <button key={t} type="button" className={`chip subm__g${ends === d ? ' is-on' : ''}`} onClick={() => setEnds(d)}>{t}</button>; })}
        </div>
        <div className="adm__promo">
          <label className="adm__promo-d"><span>басталуы</span><input className="input input--sm" type="date" value={starts} min={today} onChange={(e) => { setStarts(e.target.value); if (ends < e.target.value) setEnds(e.target.value); }} /></label>
          <label className="adm__promo-d"><span>дейін</span><input className="input input--sm" type="date" value={ends} min={starts} onChange={(e) => setEnds(e.target.value)} /></label>
          <label className="adm__promo-d"><span>файл</span><input className="input input--sm tabular" inputMode="numeric" value={files} onChange={(e) => setFiles(e.target.value.replace(/\D/g, ''))} placeholder="бос — шексіз" aria-label="Бір мұғалім жүктей алатын файл саны" /></label>
          <input className="input input--sm" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Себебі (мыс. Тәуелсіздік күніне орай)" />
        </div>
        <label className="adm__free-chk"><input type="checkbox" checked={notice} onChange={(e) => setNotice(e.target.checked)} /> Барлық мұғалімге хабарландыру шығару</label>
        <button className="btn btn--primary" type="button" disabled={busy || !sel.length} onClick={() => void start()}>
          {busy ? 'Ашылуда…' : `Ашу: ${all ? 'барлық сынып' : sel.join(', ') + '-сынып'}, ${dmy(starts)}–${dmy(ends)}`}
        </button>
      </div></details>
      {!list ? <div className="skel" style={{ height: 60 }} /> : list.length > 0 && (
        <div className="tbl tbl--c"><table>
          <thead><tr><th>Мерзім</th><th>Сынып</th><th>Файл</th><th>Күйі</th><th /></tr></thead>
          <tbody>{list.map((f) => { const [c, t] = state(f); return (
            <tr key={f.id}>
              <td className="tabular">{dmy(f.starts)}–{dmy(f.ends)}{f.note && <small>{f.note}</small>}</td>
              <td>{f.grades.length === GRADES.length ? 'барлығы' : f.grades.join(', ')}</td>
              <td className="tabular">{f.max_files ?? 'шексіз'}</td>
              <td><span className={`chip${c ? ' chip--' + c : ''}`}>{t}</span></td>
              <td><div className="adm__acts">
                {f.ends >= today && <button className="btn btn--sm" type="button" onClick={() => void stop(f)}>{f.active ? 'Тоқтату' : 'Қайта қосу'}</button>}
                <button className="btn btn--sm btn--danger" type="button" onClick={() => void del(f)}>Өшіру</button>
              </div></td>
            </tr>); })}</tbody>
        </table></div>
      )}
    </section>
  );
}
