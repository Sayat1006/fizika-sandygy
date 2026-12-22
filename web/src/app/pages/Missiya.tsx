import { lazy, Suspense, useCallback, useState } from 'react';

const Village = lazy(() => import('../missiya/Village'));
/** «Миссия-сабақ» үлгісі: /missiya — 8-сынып №37, Ом заңы */
export default function Missiya() {
  const [i, setI] = useState(() => Math.max(1, +location.hash.slice(1) || 1) - 1);
  const go = useCallback((n: number) => { setI(n); history.replaceState(null, '', `#${n + 1}`); }, []);
  return <main><Suspense fallback={<div className="sx-wait" />}><Village i={i} onI={go} /></Suspense></main>;
}
