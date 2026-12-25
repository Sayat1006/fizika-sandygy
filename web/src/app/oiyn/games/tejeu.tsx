import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { TEJEU } from '../road';
import { RoadShow } from './roadShow';
import base from '../img/base.webp';

export const def: GameDef = { id: 'tejeu', title: NAMES.tejeu, intro: ['Есепті шығарыңдар. Машина жауаптарың бойынша жылдамдайды, тежеледі. Сызыққа дәл келген жеңеді.', 'Решите задачу. Машина разгонится и затормозит по вашему ответу. Побеждает тот, кто окажется точно на линии.'], bank: TEJEU, short: [0, 1, 3], base, parts: {}, show: (d) => new RoadShow(d), go: ['Жүріп кет!', 'Поехали!'], look: ['Тақтаға қара: машиналар жолға шықты!', 'Смотри на доску: машины поехали!'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
