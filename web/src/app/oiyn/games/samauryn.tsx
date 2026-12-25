import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { SAMAURYN } from '../heat';
import { HeatShow } from './heatShow';
import base from '../img/base0.webp';

export const def: GameDef = { id: 'samauryn', title: NAMES.samauryn, intro: ['Есепті шығарыңдар. Самаурындағы су сендердің жауаптарыңа сай жылиды: дәл болса, белгіде тоқтайды.', 'Решите задачу. Вода в самоваре нагреется по вашему ответу: при точном остановится на метке.'], bank: SAMAURYN, short: [0, 1, 4], base, parts: {}, noRule: true, show: (d) => new HeatShow(d), go: ['От жақ!', 'Разжигай!'], look: ['Тақтаға қара: су жылыды ма?', 'Смотри на доску: нагрелась ли вода?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
