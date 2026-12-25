import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { SHANA } from '../sled';
import { RoadShow } from './roadShow';
import base from '../img/base.webp';

export const def: GameDef = { id: 'shana', title: NAMES.shana, intro: ['Есепті шығарыңдар. Шана жауаптарыңа сай қозғалады, оны дәл сызыққа жеткізу керек.', 'Решите задачу. Санки поедут по вашему ответу, нужно довести их точно до линии.'], bank: SHANA, short: [0, 1, 2], base, parts: {}, show: (d) => new RoadShow(d), go: ['Тарт!', 'Тяни!'], look: ['Тақтаға қара: шаналар қозғалды!', 'Смотри на доску: санки поехали!'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
