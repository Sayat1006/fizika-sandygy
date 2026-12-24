/* Сыныпқа берілетін зертханалық жұмыстардың тізімі. Зертхана (оқушы) мен негізгі сайт (мұғалім) екеуі де қолданады.
   Көлемі үлкен: тек осы екі бет жүктейді, басқа жерден импорттамаңыз. */
import { G7 } from './tasks/g7';
import { G8 } from './tasks/g8';
import { G10 } from './tasks/g10';
import type { Item, LabTask, T2 } from './tasks/kit';
export { parseNum } from './tasks/kit';
export type { Ask, Item, LabTask, T2, WorkState } from './tasks/kit';

export const TASKS: Record<string, LabTask> = { ...G7, ...G8, ...G10 };
export const gradeOf = (exp: string) => (exp === 'mech-n2' ? 9 : Number(exp.slice(1).split('-')[0]));
export const sum = (a: Item[]) => a.reduce((s, x) => s + x.got, 0);
export const STEPS: T2[] = [['Болжам', 'Гипотеза'], ['Өлшеу', 'Измерения'], ['Есептеу', 'Расчёт'], ['Тапсырды', 'Сдано']];
