import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { refreshAppPack, registerSW } from './lib/offline';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/cabinet.css';
import './styles/board.css';
import './deck/deck.css';
import './deck/v3/deck3.css'; // негізгі стильде: тақта интернетсіз ашылғанда бөлек CSS жүктелмей қалмасын

registerSW();
// сайт жаңарса — офлайнға сақталған сабақтар интернетсіз ашыла беруі үшін жаңа нұсқаны фонда жүктеп қоямыз
if (import.meta.env.PROD) setTimeout(() => void refreshAppPack(), 5000);
// Келушілер саны (Vercel Web Analytics, cookie жоқ): тек тірі сайтта; оқушы мен пульт беттері есептелмейді, сілтемедегі кодтар жіберілмейді
if (import.meta.env.PROD && /^(sabaqtas-kz|sabaqhana|fizika-sandygy)\.vercel\.app$/.test(location.hostname)) {
  type Ev = { type: string; url: string };
  const w = window as Window & { va?: (...a: unknown[]) => void; vaq?: unknown[] };
  w.va = w.va || ((...a) => { (w.vaq = w.vaq || []).push(a); });
  let go = /^\/go\//.test(location.pathname) ? location.pathname : ''; // файлдағы сілтемемен келген: қайсысы басылғаны бірінші ашылуға жазылады
  w.va('beforeSend', (e: Ev) => { const u = new URL(e.url); if (go) { u.pathname = go; go = ''; } return /^\/(s|r|h)(\/|$)/.test(u.pathname) ? null : { ...e, url: u.origin + u.pathname }; });
  const x = document.createElement('script'); x.defer = true; x.src = '/_vercel/insights/script.js'; document.head.appendChild(x);
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
