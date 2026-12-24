import { Suspense, lazy, useEffect } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { L } from '../lib/i18n';

const GAMES: Record<string, ReturnType<typeof lazy>> = { dop: lazy(() => import('../oiyn/Game')) };
/** /oiyn/dop — сыныптың ойыны: жеке, жұппен, топпен. ?v=&n= — қай сабақтан келгені, соңында сол сабақтың тақтасына қайтады */
export default function Oiyn() {
  const { id = 'dop' } = useParams(), [q] = useSearchParams(), G = GAMES[id] as ReturnType<typeof lazy<(p: { back?: string }) => React.ReactNode>> | undefined, v = q.get('v'), n = q.get('n');
  useEffect(() => { document.title = L('Дәл тигіз · SABAQTAS', 'Точно в цель · SABAQTAS'); }, []);
  if (!G) return <Navigate to="/" replace />;
  return <main><Suspense fallback={<div className="sx-wait" />}><G back={v && n ? `/board?v=${encodeURIComponent(v)}&n=${Number(n)}` : undefined} /></Suspense></main>;
}
