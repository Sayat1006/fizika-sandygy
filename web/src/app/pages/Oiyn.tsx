import { Suspense, lazy, useEffect } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { L } from '../lib/i18n';
import Oiyndar from './Oiyndar';
import { NAMES } from '../oiyn/games';

const GAMES: Record<string, ReturnType<typeof lazy>> = { dop: lazy(() => import('../oiyn/games/dop')), jol: lazy(() => import('../oiyn/games/jol')), tejeu: lazy(() => import('../oiyn/games/tejeu')), arba: lazy(() => import('../oiyn/games/arba')), keme: lazy(() => import('../oiyn/games/keme')), aina: lazy(() => import('../oiyn/games/aina')), tarazy: lazy(() => import('../oiyn/games/tarazy')), kotergish: lazy(() => import('../oiyn/games/kotergish')), sham: lazy(() => import('../oiyn/games/sham')), mayatnik: lazy(() => import('../oiyn/games/mayatnik')), altyn: lazy(() => import('../oiyn/games/altyn')), serippe: lazy(() => import('../oiyn/games/serippe')), kran: lazy(() => import('../oiyn/games/kran')), tobeshik: lazy(() => import('../oiyn/games/tobeshik')), samauryn: lazy(() => import('../oiyn/games/samauryn')), muz: lazy(() => import('../oiyn/games/muz')), zariad: lazy(() => import('../oiyn/games/zariad')), shana: lazy(() => import('../oiyn/games/shana')), ydyrau: lazy(() => import('../oiyn/games/ydyrau')), tejeu10: lazy(() => import('../oiyn/games/tejeu10')), shana10: lazy(() => import('../oiyn/games/shana10')), arba10: lazy(() => import('../oiyn/games/arba10')), tobeshik10: lazy(() => import('../oiyn/games/tobeshik10')), samauryn10: lazy(() => import('../oiyn/games/samauryn10')), muz10: lazy(() => import('../oiyn/games/muz10')), zariad10: lazy(() => import('../oiyn/games/zariad10')), sham10: lazy(() => import('../oiyn/games/sham10')), mayatnik11: lazy(() => import('../oiyn/games/mayatnik11')), synu: lazy(() => import('../oiyn/games/synu')), ydyrau11: lazy(() => import('../oiyn/games/ydyrau11')) };
/** /oiyn/dop — сыныптың ойыны: жеке, жұппен, топпен; /oiyn — тізімі; ?home — үйде жалғыз. ?v=&n= — қай сабақтан келгені, соңында сол сабақтың тақтасына қайтады */
export default function Oiyn() {
  const { id } = useParams(), [q] = useSearchParams(), G = (id ? GAMES[id] : undefined) as ReturnType<typeof lazy<(p: { back?: string }) => React.ReactNode>> | undefined, v = q.get('v'), n = q.get('n');
  useEffect(() => { if (id && NAMES[id]) document.title = `${L(...NAMES[id])} · SABAQTAS`; }, [id]);
  if (!id) return <Oiyndar />;
  if (!G) return <Navigate to="/oiyn" replace />;
  return <main key={id + (q.has('home') ? '-h' : q.has('demo') ? '-d' : '')}><Suspense fallback={<div className="sx-wait" />}><G back={v && n ? `/board?v=${encodeURIComponent(v)}&n=${Number(n)}` : undefined} /></Suspense></main>;
}
