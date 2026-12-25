import { Component, Suspense, lazy, useEffect, type ReactNode } from 'react';
import { Navigate, BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AccountProvider } from './lib/account';
import { ToastProvider } from './ui/kit';
import { Footer, Nav } from './ui/Layout';
import Landing from './pages/Landing';
import { L, useLang } from './lib/i18n';

/* Бір қосымша: басты бет, кабинет, тақта, үлгілер, құжаттар, әкімші. 3D зертхана — бөлек кіру нүктесі (/lab). */
const Cabinet = lazy(() => import('./pages/cabinet/Cabinet'));
const Board = lazy(() => import('./pages/Board'));
const Samples = lazy(() => import('./pages/Samples'));
const Legal = lazy(() => import('./pages/Legal'));
const Admin = lazy(() => import('./pages/Admin'));
const Join = lazy(() => import('./pages/Join'));
const Ubt = lazy(() => import('./pages/Ubt'));
const Remote = lazy(() => import('./pages/Remote'));
const Homework = lazy(() => import('./pages/Homework'));
const Sahna = lazy(() => import('./pages/Sahna')); // «тірі сахна»: ашық үлгі
const Missiya = lazy(() => import('./pages/Missiya'));
const Toqta = lazy(() => import('./pages/Toqta'));
const Oiyn = lazy(() => import('./pages/Oiyn'));
const Go = lazy(() => import('./pages/Go')); // жүктелген презентация мен жұмыс парағындағы сілтемелер
const El = lazy(() => import('./el/El'));
const School = lazy(() => import('./pages/School'));

const titles = (): Record<string, string> => ({ '/': 'SABAQTAS', '/app': L('Кабинет · SABAQTAS', 'Кабинет · SABAQTAS'), '/samples': L('Тегін үлгілер · SABAQTAS', 'Бесплатные образцы · SABAQTAS'), '/admin': L('Әкімші · SABAQTAS', 'Админ · SABAQTAS') });

function Titles() {
  const { pathname } = useLocation();
  const lang = useLang();
  useEffect(() => { const t = titles(); if (t[pathname]) document.title = t[pathname]; }, [pathname, lang]);
  return null;
}

/** Бет бөлігі жүктелмей қалса (интернет үзілді, жаңа нұсқа шықты) — ақ экран орнына түсінікті хабар */
class Guard extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  /** Мұғалім бетті ашық қалдырған кезде сайт жаңарса, ескі бөліктер табылмайды: бетті өзіміз бір рет қайта жүктейміз */
  componentDidCatch(e: Error) {
    if (!/dynamically imported module|module script|preload CSS/i.test(e?.message || '') || !navigator.onLine) return;
    try { const k = 'fs-chunk-reload'; if (Date.now() - +(sessionStorage.getItem(k) || 0) < 60000) return; sessionStorage.setItem(k, String(Date.now())); location.reload(); } catch { /* хабар мен батырма қалады */ }
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="shell"><main className="container notfound">
        <h1 className="t-title">{L('Бет жүктелмеді', 'Страница не загрузилась')}</h1>
        <p className="t-muted">{L('Интернет байланысын тексеріп, бетті қайта жүктеңіз.', 'Проверьте подключение к интернету и перезагрузите страницу.')}</p>
        <button className="btn btn--primary" type="button" onClick={() => location.reload()}>{L('Қайта жүктеу', 'Перезагрузить')}</button>
      </main></div>
    );
  }
}

function NotFound() {
  return (
    <div className="shell">
      <Nav />
      <main className="container notfound">
        <h1 className="t-title">{L('Бет табылмады', 'Страница не найдена')}</h1>
        <p className="t-muted">{L('Сілтеме ескірген немесе қате терілген болуы мүмкін.', 'Ссылка устарела или набрана с ошибкой.')}</p>
        <Link className="btn btn--primary" to="/">{L('Басты бет', 'Главная')}</Link>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const lang = useLang(); // тіл ауысқанда бүкіл қосымша жаңа тілмен қайта салынады
  return (
    <BrowserRouter>
      <ToastProvider>
        <AccountProvider>
          <Titles />
          <Guard key={lang}>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/sahna/:id?" element={<Sahna />} />
              <Route path="/missiya/:id?" element={<Missiya />} />
              <Route path="/toqta/:id?" element={<Toqta />} />
              <Route path="/oiyn/:id?" element={<Oiyn />} />
              <Route path="/go/:src/:lesson/:what" element={<Go />} />
              <Route path="/el/:v?" element={<El />} />
              <Route path="/app" element={<Cabinet />} />
              <Route path="/board" element={<Board />} />
              <Route path="/samples" element={<Samples />} />
              <Route path="/oferta" element={<Legal doc="oferta" />} />
              <Route path="/privacy" element={<Legal doc="privacy" />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/s" element={<Join />} />
              <Route path="/r" element={<Remote />} />
              <Route path="/ubt" element={<Ubt />} />
              <Route path="/h" element={<Homework />} />
              <Route path="/class" element={<School />} />
              {/* мұғалім мекенжайды өзі терсе */}
              <Route path="/login" element={<Navigate to="/app" replace />} />
              <Route path="/register" element={<Navigate to="/app?signup" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          </Guard>
        </AccountProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
