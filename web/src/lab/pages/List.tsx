import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EXPERIMENTS } from '../data/experiments';
import { useApp } from '../lib/store';
import OfflinePack from './OfflinePack';

const KEY = 'lab-grade';
const GRADES = [...new Set(EXPERIMENTS.map((e) => e.grade))].sort((a, b) => a - b);
/** Басқа сыныптың жұмысы осы сыныпта да өтеді: көлбеу жазықтық, шынының сыну көрсеткіші */
const ALSO: Record<number, string[]> = { 10: ['g9-1'], 11: ['g8-10'] };
const first = () => {
  const q = Number(new URLSearchParams(location.search).get('grade'));
  let s = 0;
  try { s = Number(localStorage.getItem(KEY)); } catch { /* */ }
  return GRADES.find((g) => g === q) ?? GRADES.find((g) => g === s) ?? GRADES[0];
};

/** Зертхананың басты беті: сынып таңдалады да, жұмыстар бірден көрініп тұрады. */
export default function List() {
  const [grade, setGrade] = useState(first);
  const sessions = useApp((s) => s.sessions);
  const pick = (g: number) => { setGrade(g); try { localStorage.setItem(KEY, String(g)); } catch { /* */ } };
  const list = EXPERIMENTS.filter((e) => e.grade === grade || ALSO[grade]?.includes(e.id)).sort((a, b) => (a.number ?? 99) - (b.number ?? 99));
  return (
    <div className="page">
      <div className="list-head">
        <h1>Зертханалық жұмыстар</h1>
        <div className="seg big" role="radiogroup" aria-label="Сынып">
          {GRADES.map((g) => <button key={g} role="radio" aria-checked={g === grade} className={g === grade ? 'on' : ''} onClick={() => pick(g)}>{`${g}-сынып`}</button>)}
        </div>
      </div>
      <div className="works" key={grade}>
        {list.map((e) => {
          const s = sessions[e.id];
          return (
            <Link key={e.id} to={`/experiments/${e.id}`} className="work">
              <img src={`/lab-img/${e.id}.webp`} width={720} height={450} alt="" loading="lazy" decoding="async" />
              <span>{grade > 9 ? '' : e.number ? `№${e.number}` : 'Қосымша'}{s?.completedAt ? <em>Аяқталды</em> : s?.rows.length ? <em>Жалғасуда</em> : null}</span>
              <strong>{e.title}</strong>
            </Link>
          );
        })}
      </div>
      <OfflinePack compact />
    </div>
  );
}
