import { famOfLesson, type Fam } from '../../lib/topic';
import type { Lesson } from '../../lib/data';
import { L } from '../../lib/i18n';

/** Оқу жылының барысы: бөлімдер өз түсімен, ҚТЖ бойынша өткен бөлігі боялған */
export default function YearBar({ lessons, today, label }: { lessons: Lesson[]; today: string; label: string }) {
  if (!lessons.length) return null;
  const parts: { f: Fam; name: string; all: number; done: number }[] = [];
  for (const l of lessons) {
    const last = parts[parts.length - 1], p = last?.name === l.bolim ? last : (parts.push({ f: famOfLesson(l), name: l.bolim, all: 0, done: 0 }), parts[parts.length - 1]);
    p.all++; if (l.date < today) p.done++;
  }
  const done = lessons.filter((l) => l.date < today).length;
  return (
    <div className="yb">
      <p className="yb__t"><span>{L('Оқу жылы', 'Учебный год')}{label ? ` · ${label}` : ''}</span><b className="tabular">{L(`${done} / ${lessons.length} сабақ өтті`, `пройдено уроков: ${done} / ${lessons.length}`)}</b></p>
      <div className="yb__bar" aria-hidden>{parts.map((p, i) => <span key={i} className={`fam--${p.f}`} style={{ flexGrow: p.all }} title={p.name}><i style={{ width: `${(p.done / p.all) * 100}%` }} /></span>)}</div>
    </div>
  );
}
