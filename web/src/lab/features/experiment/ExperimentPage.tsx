import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getExperiment } from '../../data/experiments';
import type { ExperimentDef } from '../../data/types';
import { fmt, formatSig } from '../../engines/physics/uncertainty';
import { sub } from '../../lib/format';
import { newSession, rowId, useApp, useLab, type Session } from '../../lib/store';
import { tr } from '../../lib/tr';
import { analyze, score, type Analysis } from './analysis';
import Chart from './Chart';
import DataTable from './DataTable';
import Report from './Report';
import { Ask, Guide, useSync, type TaskCtx } from '../task/task';
import { ParamControl, Stage, useSimulation } from './Stage';

type View = 'predict' | 'measure' | 'result';
const VIEWS: [View, string][] = [['predict', 'Болжам'], ['measure', 'Өлшеу'], ['result', 'Нәтиже']];

/** Терезе: анықтама немесе есеп. Esc пен фонды басу жабады. */
function Sheet({ title, wide, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={`sheet${wide ? ' wide' : ''}`} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet-in">
        <header className="no-print"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Жабу">×</button></header>
        {children}
      </div>
    </dialog>
  );
}

function Help({ def }: { def: ExperimentDef }) {
  return (
    <>
      <h3>Қалай орындау керек</h3>
      <ol>{def.guide.map((g) => <li key={g}>{g}</li>)}</ol>
      <h3>Формулалар</h3>
      {def.theory.formulas.map((f) => <div key={f.expr} className="formula"><code>{sub(f.expr)}</code><span>{f.note}</span></div>)}
      <h3>Теория</h3>
      {def.theory.paragraphs.map((p) => <p key={p}>{p}</p>)}
      <h3>Қателік көздері</h3>
      <ul>{def.errorSources.map((s) => <li key={s}>{s}</li>)}</ul>
    </>
  );
}

function Result({ def, session, a }: { def: ExperimentDef; session: Session; a: Analysis }) {
  const r = def.result, k = r.scale ?? 1, g = def.graph, h = def.hypothesis;
  if (!a.valid.length) return <p className="empty">Алдымен өлшеу жасаңыз.</p>;
  const guess = session.hypothesis;
  // Бірдей жағдайда орташа мәннің, әртүрлі жағдайда әр өлшеудің ауытқуы
  const dev = a.mean !== null && a.ref ? Math.abs(a.mean / a.ref - 1) * 100 : a.deviation;
  return (
    <>
      <div className="answer">
        {a.mean !== null ? (
          <>
            <span>{r.name}</span>
            <b>{sub(r.symbol)} = {formatSig(a.mean * k, 3)} {r.unit}</b>
            {a.ref !== null && <small>{r.refLabel}: {formatSig(a.ref * k, 3)} {r.unit}</small>}
          </>
        ) : <span>{r.name}</span>}
        {dev !== null && <em className={dev <= 10 ? 'ok' : ''}>{`Айырма ${fmt(dev, 1)} %`}</em>}
      </div>
      <Chart points={a.points} fit={a.fit} xLabel={g.xLabel} yLabel={g.yLabel} title={g.title} mode={g.fit === 'none' ? 'scatter-line' : 'scatter'} width={380} height={280} />
      {guess !== null && (
        <div className={`verdict${guess === h.correct ? ' ok' : ''}`}>
          <strong>{guess === h.correct ? 'Болжамыңыз расталды' : 'Болжамыңыз расталмады'}</strong>
          {guess !== h.correct && <p>{h.options[h.correct]}</p>}
          <p>{h.explain}</p>
        </div>
      )}
    </>
  );
}

export function Experiment({ def, task }: { def: ExperimentDef; task?: TaskCtx }) {
  const stored = useApp((s) => s.sessions[def.id]);
  const patch = useApp((s) => s.patchSession);
  const resetSession = useApp((s) => s.resetSession);
  const session = useMemo(() => stored ?? newSession(def.id), [stored, def.id]);
  const a = useMemo(() => analyze(def, session.rows), [def, session.rows]);
  const { sim, series, ready } = useSimulation(def);
  const canRecord = useLab((s) => s.readings?.canRecord);
  const vectors = useLab((s) => s.vectors);
  const [view, setView] = useState<View>(session.hypothesis === null && !session.rows.length ? 'predict' : 'measure');
  const [sheet, setSheet] = useState<'help' | 'report' | null>(null);
  const net = useSync(task, session, view === 'predict' ? 0 : view === 'measure' ? 1 : 2);
  const root = useRef<HTMLDivElement>(null);
  const running = (sim as { phase?: string }).phase === 'running';
  const n = session.rows.length, enough = n >= def.minRows;

  const save = (rows = session.rows) => {
    if (task) return;
    const an = analyze(def, rows);
    if (an.valid.length >= def.minRows) patch(def.id, { completedAt: new Date().toISOString(), score: score(def, an, session.hypothesis, session.conclusion).total, deviation: an.deviation });
  };
  const show = (v: View) => { if (v === 'result') save(); setView(v); };
  const record = () => {
    const r = sim.readings(useLab.getState().params);
    if (!r.canRecord) return;
    const rows = [...session.rows, { id: rowId(), values: r.values, errors: r.errors, ref: r.ref }];
    patch(def.id, { rows });
  };
  const reset = () => {
    const p = Object.fromEntries(def.params.map((d) => [d.key, d.def]));
    sim.reset(p);
    useLab.setState({ params: p, paused: false });
  };
  const restart = () => {
    if (n && !confirm(tr('Барлық өлшеулер мен жауаптар өшіріледі. Жалғастырасыз ба?'))) return;
    resetSession(def.id);
    reset();
    setView('predict');
  };
  const full = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void root.current?.requestFullscreen?.(); };
  const params = def.params.filter((p) => p.max > p.min);
  const main = params.filter((p) => !p.advanced), more = params.filter((p) => p.advanced);

  return (
    <div className={`x${task && view === 'result' ? ' x--ask' : ''}`} ref={root}>
      <header className="x-bar no-print">
        {!task && <Link to="/" className="icon-btn x-back" aria-label="Барлық жұмыстар">←</Link>}
        <h1>{task ? <span>{task.join.name}</span> : def.number ? <span>№{def.number}</span> : null}{def.title}</h1>
        {net && <em className="x-net" role="status">{net}</em>}
        <div className="tools">
          <button className="chip" aria-pressed={vectors} onClick={() => useLab.setState({ vectors: !vectors })}>Белгілер</button>
          <button className="chip" onClick={() => setSheet('help')}>Көмек</button>
          <button className="icon-btn x-full" onClick={full} aria-label="Толық экран">⛶</button>
        </div>
      </header>
      <Stage def={def} sim={sim} ready={ready} />
      <aside className="x-side no-print">
        <nav className="phases" aria-label="Жұмыс барысы">
          {VIEWS.map(([v, l]) => <button key={v} aria-current={v === view ? 'step' : undefined} className={v === view ? 'on' : ''} disabled={v === 'result' && !n} onClick={() => show(v)}>{task && v === 'result' ? 'Есептеу' : l}</button>)}
        </nav>
        <div className="x-body" key={view}>
          {view === 'predict' && (
            <>
              <h2>{def.hypothesis.question}</h2>
              <div className="options" role="radiogroup" aria-label="Болжам">
                {def.hypothesis.options.map((o, i) => (
                  <button key={o} role="radio" aria-checked={session.hypothesis === i} className={session.hypothesis === i ? 'on' : ''} onClick={() => { patch(def.id, { hypothesis: i }); setView('measure'); }}>{o}</button>
                ))}
              </div>
              <p className="note">Жауабын тәжірибеден білесіз.</p>
            </>
          )}
          {view === 'measure' && (
            <>
              {main.map((p) => <ParamControl key={p.key} p={p} disabled={running} />)}
              {more.length > 0 && <details className="more"><summary>Тағы баптау</summary>{more.map((p) => <ParamControl key={p.key} p={p} disabled={running} />)}</details>}
              <button className="link" onClick={reset}>Қондырғыны қайта орнату</button>
              {def.scene === 'track' && series.length > 1 && <Chart points={series.map((s) => ({ x: s.t, y: s.v }))} mode="line" xLabel="t, с" yLabel="v, м/с" width={380} height={210} />}
              {n > 0 && <DataTable def={def} session={session} compact />}
            </>
          )}
          {view === 'result' && (task ? <Ask task={task} session={session} def={def} /> : <Result def={def} session={session} a={a} />)}
        </div>
        <footer className="x-foot">
          {view === 'predict' && !task && <button className="btn" onClick={() => setView('measure')}>Болжамсыз өту</button>}
          {view === 'measure' && (
            <>
              {def.actions?.map((x) => <button key={x.id} className={`btn${canRecord ? '' : ' primary'}`} disabled={running} onClick={() => sim.action?.(x.id, useLab.getState().params)}>{x.label}</button>)}
              <button className={`btn${(!enough || canRecord) && (canRecord || !def.actions?.length) ? ' primary' : ''}`} disabled={!canRecord} onClick={record}><span>Өлшеуді жазу</span><small>{`${n} / ${def.minRows}`}</small></button>
              {enough && <button className="btn success" onClick={() => show('result')}>{task ? 'Есептеуге өту' : 'Нәтижені көру'}</button>}
            </>
          )}
          {view === 'result' && task && <button className="btn" onClick={() => setView('measure')}>Тағы өлшеу</button>}
          {view === 'result' && !task && (
            <>
              <button className="btn primary" onClick={() => setSheet('report')}>Есеп шығару</button>
              <button className="btn" onClick={() => setView('measure')}>Тағы өлшеу</button>
              <button className="btn" onClick={restart}>Басынан бастау</button>
            </>
          )}
        </footer>
      </aside>
      {sheet === 'help' && <Sheet title="Көмек" onClose={() => setSheet(null)}>{task ? <Guide task={task} def={def} /> : <Help def={def} />}</Sheet>}
      {sheet === 'report' && !task && <Sheet title="Есеп" wide onClose={() => { save(); setSheet(null); }}><Report def={def} session={session} a={a} sc={score(def, a, session.hypothesis, session.conclusion)} /></Sheet>}
    </div>
  );
}

export default function ExperimentPage() {
  const def = getExperiment(useParams().id ?? '');
  return def ? <Experiment def={def} /> : <Navigate to="/" replace />;
}
