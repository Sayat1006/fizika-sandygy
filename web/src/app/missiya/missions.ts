import { lazy, type ComponentType, type LazyExoticComponent, createElement } from 'react';
import type { SceneInfo, SceneProps } from '../sahna/scenes';
import type { Mission, S2 } from './types';

/* «Миссия-сабақтар» тізімі. three.js мұнда жоқ: миссия ашылғанда ғана жүктеледі. steps — тақтаның төменгі панелі мен телефон-пульт үшін. */
const mission = (id: string, title: S2, labs: [S2, S2], act: S2, load: () => Promise<{ default: Mission }>): SceneInfo & { title: S2 } => ({
  title, steps: [['Дабыл', 'Тревога'], ...labs, ['Заң', 'Закон'], ['Топқа есеп', 'Задачи групп'], act, id === '8:37' ? ['Ауыл', 'Село'] : ['Қорытынды', 'Итог'], ['Үйге', 'На дом']],
  View: lazy(async () => { const [F, M] = await Promise.all([import('./Flow'), load()]); return { default: ((p: SceneProps) => createElement(F.default, { ...p, id, M: M.default })) as ComponentType<SceneProps> }; }) as LazyExoticComponent<ComponentType<SceneProps>>,
});
export const LOAD: Record<string, () => Promise<{ default: Mission }>> = { '7:12': () => import('./m-bridge'), '7:47': () => import('./m-sub'), '7:60': () => import('./m-lever'), '8:7': () => import('./m-heat'), '8:37': () => import('./m-ohm'), '8:62': () => import('./m-lens'), '9:5': () => import('./m-train'), '9:30': () => import('./m-sat'), '9:43': () => import('./m-clock') };
const sp: S2 = ['Жылдамдық', 'Скорость'], ms: S2 = ['Масса', 'Масса'], add = (k: string, title: S2, labs: [S2, S2], act: S2) => { MISSIONS[k] = mission(k, title, labs, act, LOAD[k]); };
export const MISSIONS: Record<string, ReturnType<typeof mission>> = {};
add('7:12', ['Көтергіш көпір', 'Разводной мост'], [['Уақыт', 'Время'], sp], ['Жолға шығу', 'В путь']);
add('7:47', ['Батискаф', 'Батискаф'], [ms, ['Көлем', 'Объём']], ['Сүңгу', 'Погружение']);
add('7:60', ['Туды көтер', 'Подними флаг'], [['Иін', 'Плечо'], ['Күш', 'Сила']], ['Теңестіру', 'Равновесие']);
add('8:7', ['Қазандағы су', 'Вода в казане'], [['Температура', 'Температура'], ms], ['От жағу', 'Зажигаем огонь']);
add('8:37', ['Ауылға жарық', 'Свет для села'], [['Кернеу', 'Напряжение'], ['Кедергі', 'Сопротивление']], ['Жарық беру', 'Даём свет']);
add('8:62', ['Жайлаудағы кино', 'Кино на джайлау'], [['Кескін', 'Изображение'], ['Экран', 'Экран']], ['Киносеанс', 'Киносеанс']);
add('9:5', ['Пойызды тоқтат', 'Останови поезд'], [sp, ['Үдеу', 'Ускорение']], ['Тоқтату', 'Остановка']);
add('9:30', ['Төрт серік', 'Четыре спутника'], [sp, ['Ғаламшар', 'Планета']], ['Ұшыру', 'Запуск']);
add('9:43', ['Мұнара сағаты', 'Башенные часы'], [['Ұзындық', 'Длина'], ms], ['Іске қосу', 'Пуск']);
export const missionOf = (v: string, n: number) => MISSIONS[`${v}:${n}`] || null;
