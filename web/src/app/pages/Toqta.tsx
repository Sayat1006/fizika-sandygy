import { Suspense, useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { TOQTA } from '../toqta/toqta';

/** «Тоқта! Не болады?» бөлек бет ретінде, тек тексеру үшін: /toqta/9-29. Тірі сайтта тақтаның ішінде ашылады. */
export default function Toqta() {
  const { id } = useParams(), s = TOQTA[(id || '9-29').replace('-', ':')], [i, setI] = useState(0);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (['ArrowRight', 'PageDown'].includes(e.key)) setI((x) => Math.min(2, x + 1)); if (['ArrowLeft', 'PageUp'].includes(e.key)) setI((x) => Math.max(0, x - 1)); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
  if (!s || location.hostname === 'sabaqtas-kz.vercel.app') return <Navigate to="/" replace />;
  return <main><Suspense fallback={<div className="sx-wait" />}><s.View i={i} onI={setI} /></Suspense></main>;
}
