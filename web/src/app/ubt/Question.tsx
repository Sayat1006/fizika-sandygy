import type { ReactNode } from 'react';
import { L } from '../lib/i18n';
import { mathParts, pick, sceneFor, type Ans, type Mark, type Part, type Q } from './ubt';
import { FigureView } from './Figure';

const draw = (p: Part[]): ReactNode => p.map((x, i) => (typeof x === 'string' ? x : 'r' in x ? <span key={i} className="ub-rt">√<span>{draw(x.r)}</span></span> : <sup key={i}>{draw(x.s)}</sup>));
export const M = ({ children }: { children: string }) => <>{/[\^√]/.test(children) ? draw(mathParts(children)) : children}</>;

const LET = 'ABCDEF';
/** Бір сұрақ. mark берілсе — дұрысы мен қатесі боялады, түсіндірмесі шығады */
export default function Question({ q, a, onA, mark, head, children }: { q: Q; a: Ans; onA?: (a: Ans) => void; mark?: Mark; head: ReactNode; children?: ReactNode }) {
  const lock = !onA || !!mark, scene = mark && q.kind === 'single' && mark.points < mark.max ? sceneFor(q.topic) : null;
  const cls = (on: boolean, right: boolean) => `join__opt${mark ? (right ? ' join__opt--ok' : on ? ' join__opt--bad' : '') : on ? ' join__opt--on' : ''}`;
  return (
    <article className="ub-q">
      <div className="ub-q__head">{head}</div>
      {q.context && <p className="ub-ctx"><M>{q.context}</M></p>}
      {q.figure && <FigureView figure={q.figure} />}
      <h2 className="join__qtext"><M>{q.text}</M></h2>
      {q.kind === 'multi' && <p className="ub-hint">{L('Дұрыс жауап біреу немесе бірнеше болуы мүмкін.', 'Верных ответов может быть один или несколько.')}</p>}
      {q.kind === 'match' ? (
        <div className="ub-match">
          <ol className="ub-keys">{q.options.map((o, k) => <li key={k}><b>{LET[k]}</b><span><M>{o}</M></span></li>)}</ol>
          {(q.items || []).map((it, r) => (
            <div key={r} className="ub-row" role="group" aria-label={it}><p><M>{it}</M></p>
              <div>{q.options.map((_, k) => <button key={k} type="button" disabled={lock} aria-pressed={a[r] === k} aria-label={`${it}: ${LET[k]}`} className={cls(a[r] === k, mark?.key[r] === k)} onClick={() => onA?.(pick(q, a, k, r))}>{LET[k]}</button>)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="join__opts">{q.options.map((o, k) => { const on = a.includes(k); return (
          <button key={k} type="button" disabled={lock} aria-pressed={on} className={cls(on, !!mark?.key.includes(k))} onClick={() => onA?.(pick(q, a, k))}><b className={`join__let join__let--${k}`}>{LET[k]}</b><span className="join__otx"><M>{o}</M></span></button>
        ); })}</div>
      )}
      {mark && (
        <div className={`ub-ex${mark.points === mark.max ? ' ub-ex--ok' : ''}`} role="status">
          <b>{mark.points === mark.max ? L('Дұрыс!', 'Верно!') : mark.points ? L(`Жартылай дұрыс: ${mark.points} ұпай`, `Частично верно: ${mark.points} балл`) : L('Қате', 'Неверно')}</b>
          <p lang="kk"><M>{mark.expl}</M></p>
          {scene && <a className="btn btn--sm" href={scene.to} target="_blank" rel="noopener">{L('Тақырыптың тірі сахнасы', 'Живая сцена по теме')}: {scene.name}</a>}
        </div>
      )}
      {children}
    </article>
  );
}
