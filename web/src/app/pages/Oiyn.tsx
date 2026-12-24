import { Suspense, lazy, useEffect } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { L } from '../lib/i18n';
import { NAMES } from '../oiyn/games';

const GAMES: Record<string, ReturnType<typeof lazy>> = { dop: lazy(() => import('../oiyn/games/dop')), jol: lazy(() => import('../oiyn/games/jol')), tejeu: lazy(() => import('../oiyn/games/tejeu')), arba: lazy(() => import('../oiyn/games/arba')), keme: lazy(() => import('../oiyn/games/keme')), aina: lazy(() => import('../oiyn/games/aina')) };
/** /oiyn/dop — сыныптың ойыны: жеке, жұппен, топпен. ?v=&n= — қай сабақтан келгені, соңында сол сабақтың тақтасына қайтады */
export default function Oiyn() {
  const { id = 'dop' } = useParams(), [q] = useSearchParams(), G = GAMES[id] as ReturnType<typeof lazy<(p: { back?: string }) => React.ReactNode>> | undefined, v = q.get('v'), n = q.get('n');
  useEffect(() => { document.title = `${L(...(NAMES[id] || NAMES.dop))} · SABAQTAS`; }, [id]);
  if (!G) return <Navigate to="/" replace />;
  return <main key={id}><Suspense fallback={<div className="sx-wait" />}><G back={v && n ? `/board?v=${encodeURIComponent(v)}&n=${Number(n)}` : undefined} /></Suspense></main>;
}
