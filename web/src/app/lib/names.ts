/** «Серікова Айгүл Маратқызы» → «Айгүл С.»: толық тегі сақталмайды. Журналдағы реттік нөмірі алынып тасталады */
export function shortName(line: string): string {
  const w = line.replace(/^\s*\d+[.)\s]*/, '').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '';
  if (w.length === 1) return w[0].slice(0, 30);
  if (/^\p{L}\.?$/u.test(w[1])) return `${w[0]} ${w[1][0].toUpperCase()}.`.slice(0, 30); // «Айгүл С.»
  return `${w[1]} ${w[0][0].toUpperCase()}.`.slice(0, 30); // «Тегі Аты …»
}
