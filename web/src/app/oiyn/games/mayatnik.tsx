import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { MAYATNIK } from '../swing';
import { SwingShow } from './swingShow';
import base from '../img/base0.webp'; import stange from '../img/stange.webp';

export const def: GameDef = { id: 'mayatnik', title: NAMES.mayatnik, intro: ['Есепті шығарыңдар. Маятниктерің сағатпен бір мезетте жіберіледі. Онымен бірге тербеле берсе, жауап дұрыс.', 'Решите задачу. Ваш маятник отпустят вместе с маятником часов. Если они качаются в такт, ответ верный.'], bank: MAYATNIK, short: [0, 1, 3], base, parts: { stange: [stange, 0, [0.1, 10.6, -0.4, 3.05]] }, noRule: true, show: (d) => new SwingShow(d), go: ['Жібер!', 'Отпускай!'], look: ['Тақтаға қара: сағатпен бірге тербеле ме?', 'Смотри на доску: качается ли в такт часам?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
