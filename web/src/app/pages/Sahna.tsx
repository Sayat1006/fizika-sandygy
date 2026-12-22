import { Suspense, useCallback, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { SCENES } from '../sahna/scenes';

/** «Тірі сахна» бөлек бет ретінде: /sahna — ашық үлгі (8-сынып, №4). Қалған сахналар тақтада ашылады; сынақ хостында /sahna/7-44 түрінде де көруге болады. */
export default function Sahna() {
  const { id } = useParams(), key = (id || '8-4').replace(/-(\d+)$/, ':$1'), s = SCENES[key];
  const [i, setI] = useState(() => Math.max(1, +location.hash.slice(1) || 1) - 1);
  const go = useCallback((n: number) => { setI(n); history.replaceState(null, '', `#${n + 1}`); }, []);
  if (!s || (key !== '8:4' && location.hostname === 'sabaqtas-kz.vercel.app')) return <Navigate to="/" replace />;
  return <main><Suspense fallback={<div className="sx-wait" />}><s.View i={Math.min(s.steps.length - 1, i)} onI={go} /></Suspense></main>;
}
