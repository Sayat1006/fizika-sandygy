import { Suspense, useCallback, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { MISSIONS } from '../missiya/missions';

/** «Миссия-сабақ»: /missiya — ашық үлгі (8-сынып №37, Ом заңы). Қалғандары тақтада ашылады; сынақ хостында /missiya/7-12 түрінде де көруге болады. */
export default function Missiya() {
  const { id } = useParams(), key = (id || '8-37').replace(/-(\d+)$/, ':$1'), s = MISSIONS[key];
  const [i, setI] = useState(() => Math.max(1, +location.hash.slice(1) || 1) - 1);
  const go = useCallback((n: number) => { setI(n); history.replaceState(null, '', `#${n + 1}`); }, []);
  if (!s || (key !== '8:37' && location.hostname === 'sabaqtas-kz.vercel.app')) return <Navigate to="/" replace />;
  return <main><Suspense fallback={<div className="sx-wait" />}><s.View i={Math.min(s.steps.length - 1, i)} onI={go} /></Suspense></main>;
}
