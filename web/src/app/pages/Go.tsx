import { Navigate, useParams } from 'react-router-dom';
import { gameOf } from '../oiyn/games';

/** Файлдардағы сілтемелер: /go/{p|w}/{сабақ}/{не}. p — презентациядан, w — жұмыс парағынан (Vercel санағында бөлек көрінеді).
    Олар мұғалімнің компьютерінде қалады, сондықтан бұл мекенжайлардың пішімі өзгермеуі керек (tools/deck/open_links.py). */
export function goTo(lesson: string, what: string): string {
  const m = /^((?:7|8|9|10|11)(?:-(?:zhmb|kgb)-[123])?)-(\d{1,3})$/.exec(lesson);
  if (!m) return '/oiyn';
  const [, v, n] = m, g = gameOf(v, +n), at = `v=${v}&n=${+n}`;
  if (/^g\d+-[a-z0-9]+$/.test(what)) return `/lab/experiments/${what}`;
  if (what === 'sahna') return `/board?${at}&scene=1`;
  if (what === 'missiya' && v === '8' && +n === 37) return '/missiya'; // ашық үлгі, кабинетсіз
  if (what === 'missiya') return `/board?${at}&mission=1`;
  if (!g) return '/oiyn';
  return what === 'home' ? `/oiyn/${g}?home` : `/oiyn/${g}?${at}`;
}
export default function Go() {
  const { lesson = '', what = '' } = useParams(), to = goTo(lesson, what);
  if (to.startsWith('/lab/')) { location.replace(to); return null; } // зертхана — бөлек қосымша
  // from=file — есепке: ойын файлдағы сілтемеден ашылды
  return <Navigate to={/^\/oiyn\/./.test(to) ? `${to}&from=file` : to} replace />;
}
