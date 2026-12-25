import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { ARBA } from '../road';
import { RoadShow } from './roadShow';
import base from '../img/base.webp';

export const def: GameDef = { id: 'arba', title: NAMES.arba, intro: ['Есепті шығарыңдар. Арбалар жауаптарың бойынша соқтығысып, тіркеседі. Сызыққа дәл жеткен жеңеді.', 'Решите задачу. Тележки столкнутся и сцепятся по вашему ответу. Побеждает тот, кто окажется точно на линии.'], bank: ARBA, short: [0, 2, 4], base, parts: {}, show: (d) => new RoadShow(d), go: ['Жібер!', 'Пуск!'], look: ['Тақтаға қара: арбалар қозғалды!', 'Смотри на доску: тележки поехали!'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
