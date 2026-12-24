import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SITE_LANG, useApp, type Lang } from './lib/store';
import List from './pages/List';

const ExperimentPage = lazy(() => import('./features/experiment/ExperimentPage'));
const TaskPage = lazy(() => import('./features/task/TaskPage'));

function Top() {
  const theme = useApp((s) => s.theme);
  const lang = useApp((s) => s.lang);
  const setTheme = useApp((s) => s.setTheme);
  const setLang = useApp((s) => s.setLang);
  const go = (l: Lang) => {
    if (l === lang) return;
    setLang(l);
    try { localStorage.setItem(SITE_LANG, l); } catch { /* */ }
    location.reload(); // мазмұн аудармасы бет ашылғанда орнатылады (өлшеулер сақталып тұр)
  };
  return (
    <header className="topbar">
      <a className="brand" href="/" aria-label="SABAQTAS — басты бет">
        <svg viewBox="118 117.5 390 390" aria-hidden><path d="M495 244 L313 155 L131 244 L131 277 L313 370 L313 345 L153 262 L313 183 L495 272 Z M131 381 L313 470 L495 381 L495 348 L313 255 L313 280 L473 363 L313 442 L131 353 Z" fill="currentColor" /></svg>
        <span>SABAQTAS</span>
      </a>
      <div className="tools">
        <div className="seg" role="radiogroup" aria-label="Тіл / Язык">
          {(['kk', 'ru'] as const).map((l) => <button key={l} role="radio" aria-checked={lang === l} className={lang === l ? 'on' : ''} onClick={() => go(l)}>{l === 'kk' ? 'ҚАЗ' : 'РУС'}</button>)}
        </div>
        <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Жарық режим' : 'Қараңғы режим'}>{theme === 'dark' ? '☀' : '☾'}</button>
      </div>
    </header>
  );
}

export function Shell() {
  const theme = useApp((s) => s.theme);
  const lang = useApp((s) => s.lang);
  const { pathname } = useLocation();
  const inside = pathname.startsWith('/experiments/') || pathname === '/t';
  useEffect(() => {
    const d = document.documentElement;
    d.dataset.theme = theme;
    d.classList.toggle('embed', new URLSearchParams(window.location.search).has('embed'));
    d.lang = lang;
  }, [theme, lang]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);
  return (
    <>
      {!inside && <Top />}
      <main id="main">
        <Suspense fallback={<p className="empty center">Жүктелуде…</p>}>
          <Routes>
            <Route path="/" element={<List />} />
            <Route path="/experiments/:id" element={<ExperimentPage key={pathname} />} />
            <Route path="/t" element={<TaskPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/lab">
      <Shell />
    </BrowserRouter>
  );
}
