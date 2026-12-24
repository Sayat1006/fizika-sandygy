import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { JOL } from '../road';
import { RoadShow } from './roadShow';
import base from '../img/base.webp';

const def: GameDef = { id: 'jol', title: NAMES.jol, intro: ['Есепті шығарыңдар. Машина жауаптарың бойынша жүреді. Сызыққа дәл тоқтаған жеңеді.', 'Решите задачу. Машина поедет по вашему ответу. Побеждает тот, кто остановится точно на линии.'], bank: JOL, short: [0, 1, 4], base, parts: {}, show: (d) => new RoadShow(d), go: ['Жүріп кет!', 'Поехали!'], look: ['Тақтаға қара: машиналар жолға шықты!', 'Смотри на доску: машины поехали!'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
