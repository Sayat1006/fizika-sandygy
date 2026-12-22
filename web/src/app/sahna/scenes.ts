import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/* «Тірі сахналар» тізімі. Мұнда three.js жоқ: тізімді кабинет те, тақта да жеңіл оқиды, сахнаның өзі ашылғанда ғана жүктеледі. */
export interface SceneProps { i: number; onI: (i: number) => void; /** тақтаның ішінде: логотип пен қадам жолағын тақта көрсетеді */ embedded?: boolean }
export interface SceneInfo {
  /** қадам атаулары: [қазақша, орысша] */ steps: [string, string][];
  /** қадам → сабақ презентациясындағы сұрақ слайды: «Сыныптан жауап алу» соны жібереді */ ask?: Record<number, number>;
  View: LazyExoticComponent<ComponentType<SceneProps>>;
}
export const SCENES: Record<string, SceneInfo> = {
  '8:4': {
    steps: [['Сұрақ', 'Вопрос'], ['Үш жол', 'Три способа'], ['Жылуөткізгіштік', 'Теплопроводность'], ['Конвекция', 'Конвекция'], ['Сәуле шығару', 'Излучение'], ['Қара ма, ақ па?', 'Чёрное или белое?'], ['Бөлме', 'Комната'], ['Термос', 'Термос'], ['Жауап', 'Ответ'], ['Үйге', 'На дом']],
    ask: { 2: 12, 5: 8, 7: 7 }, View: lazy(() => import('./heat/Heat')),
  },
  '7:44': {
    steps: [['Сұрақ', 'Вопрос'], ['Өлшеу', 'Измерение'], ['Екі күш', 'Две силы'], ['Қысым', 'Давление'], ['Сұйық', 'Жидкость'], ['Темір', 'Железо'], ['Әуе шары', 'Воздушный шар'], ['Есеп', 'Задача'], ['Жауап', 'Ответ'], ['Үйге', 'На дом']],
    ask: { 4: 9, 5: 10, 8: 14 }, View: lazy(() => import('./archi/Archi')),
  },
  '8:37': {
    steps: [['Сұрақ', 'Вопрос'], ['Сымның іші', 'Внутри провода'], ['Кернеу', 'Напряжение'], ['Кедергі', 'Сопротивление'], ['Ом заңы', 'Закон Ома'], ['220 В', '220 В'], ['Есеп', 'Задача'], ['Қауіпсіздік', 'Безопасность'], ['Жауап', 'Ответ'], ['Үйге', 'На дом']],
    ask: { 1: 11, 2: 16, 4: 12 }, View: lazy(() => import('./ohm/Ohm')),
  },
};
export const sceneOf = (v: string, n: number): SceneInfo | null => SCENES[`${v}:${n}`] || null;
export const hasWebgl = (() => { let r: boolean | null = null; return () => { if (r === null) { try { r = !!document.createElement('canvas').getContext('webgl2'); } catch { r = false; } } return r; }; })();
