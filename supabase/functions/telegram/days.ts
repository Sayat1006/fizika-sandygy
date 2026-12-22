// Мұғалімнің сабақ күндері: ҚТЖ аптасындағы сабақтарды оның өз күндеріне қою.
// web/src/app/lib/days.ts-пен бірдей болуы керек (web/src/app/lib/days.test.ts тексереді).
export type Days = Record<string, number[]>;
const DAY = 864e5;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Әр аптаның k-сабағы мұғалімнің k-күніне түседі (сабақ артық болса — соңғы күніне). Күндері белгіленбеген нұсқа өзгермейді. */
export function applyDays<T extends { v: string; n: number; date: string }>(lessons: T[], days?: Days | null): T[] {
  if (!days || !Object.keys(days).length) return lessons;
  const at = new Map<string, number>();
  const order = [...lessons].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.n - b.n));
  const to = new Map<T, string>();
  for (const l of order) {
    const ds = [...new Set(days[l.v] || [])].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
    if (!ds.length) continue;
    const t = Date.parse(l.date), mon = t - ((Math.round(t / DAY) + 3) % 7) * DAY, key = l.v + mon, k = at.get(key) || 0;
    at.set(key, k + 1);
    to.set(l, iso(mon + (ds[Math.min(k, ds.length - 1)] - 1) * DAY));
  }
  return lessons.map((l) => (to.has(l) ? { ...l, date: to.get(l)! } : l));
}
