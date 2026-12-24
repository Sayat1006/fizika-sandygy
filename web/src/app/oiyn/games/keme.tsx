import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { KEME } from '../tank';
import { TankShow } from './tankShow';
import base from '../img/base0.webp'; import tank from '../img/tank.webp';

const def: GameDef = { id: 'keme', title: NAMES.keme, intro: ['Есепті шығарыңдар. Жауаптарың суда бірден тексеріледі: артық болса батады, кем болса қалқып шығады.', 'Решите задачу. Ответ сразу проверит вода: слишком много — утонет, слишком мало — всплывёт.'], bank: KEME, short: [0, 1, 3], base, parts: { tank: [tank, 0, [0.2, 10.5, -0.6, 3]] }, noRule: true, show: (d) => new TankShow(d), go: ['Суға түсір!', 'На воду!'], look: ['Тақтаға қара: батты ма, жүзді ме?', 'Смотри на доску: утонет или поплывёт?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
