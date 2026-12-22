import { VARIANT } from './config';
import type { Lesson } from './data';

export const gradeOf = (l: Lesson) => VARIANT[l.v]?.grade || l.grade;
export const keyOf = (l: Lesson) => `${l.v}|${l.n}`;

/** Мұғалімнің жақын сабақ күні: бүгін сабақ болса — бүгін, әйтпесе келесі сабақ күні. Сабақтар сынып бойынша реттелген. */
export function nextDay(lessons: Lesson[], variants: string[], today: string): Lesson[] {
  const my = lessons.filter((l) => variants.includes(l.v) && l.date >= today);
  const day = my.map((l) => l.date).sort()[0];
  return my.filter((l) => l.date === day).sort((a, b) => gradeOf(a) - gradeOf(b) || a.v.localeCompare(b.v) || a.n - b.n);
}
