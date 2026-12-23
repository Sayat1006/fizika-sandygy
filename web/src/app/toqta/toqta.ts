import { createElement, lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { BASE, type SceneInfo, type SceneProps } from '../sahna/scenes';
import type { Moment } from './types';

/* Тізім: сабақ → тоқтайтын сәт. three.js мұнда жоқ, оқиға ашылғанда ғана жүктеледі */
export const LOAD: Record<string, () => Promise<{ default: Moment }>> = {
  '7:41': () => import('./m-air'), '7:44': () => import('./m-lake'), '8:4': () => import('./m-heat'), '8:21': () => import('./m-motor'), '8:37': () => import('./m-lamp'), '8:51': () => import('./m-ring'),
  '8:54': () => import('./m-sun'), '8:58': () => import('./m-light'), '9:29': () => import('./m-cannon'), '9:34': () => import('./m-space'), '9:45': () => import('./m-pend'), '9:63': () => import('./m-atom'),
};
const steps: [string, string][] = [['Оқиға', 'Событие'], ['Болжам', 'Прогноз'], ['Жауабы', 'Ответ']];
export const TOQTA: Record<string, SceneInfo> = Object.fromEntries(Object.entries(LOAD).map(([k, load]) => [k, {
  steps, View: lazy(async () => { const [F, M] = await Promise.all([import('./Flow'), load()]); return { default: ((p: SceneProps) => createElement(F.default, { ...p, M: M.default })) as ComponentType<SceneProps> }; }) as LazyExoticComponent<ComponentType<SceneProps>>,
}]));
/** Жоғары сыныптың сол тақырыбына да сол оқиға шығады */
export const toqtaOf = (v: string, n: number): SceneInfo | null => TOQTA[BASE[`${v}:${n}`] || `${v}:${n}`] || null;
