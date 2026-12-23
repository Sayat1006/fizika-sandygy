import { useEffect, useState } from 'react';
import { allReviews, deleteReview, setApproved, type Review } from '../lib/reviews';
import { useToast } from '../ui/kit';

/** Мұғалімдердің пікірлері: бекітілгені басты бетте шығады (ең көбі 6, ең жаңалары) */
export function AdminReviews() {
  const [list, setList] = useState<Review[] | null>(null);
  const toast = useToast();
  const load = () => allReviews().then(setList);
  useEffect(() => { void load(); }, []);
  const act = async (f: () => Promise<unknown>) => { try { await f(); await load(); } catch { toast('Орындалмады'); } };
  return (
    <section className="adm__sec">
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
                <button className="btn btn--sm btn--danger" type="button" onClick={() => { if (confirm('Пікір біржола өшірілсін бе?')) void act(() => deleteReview(r.id)); }}>Өшіру</button>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="empty">Әзірге пікір жоқ.</div>}
    </section>
  );
}
