import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { ZARIAD } from '../charge';
import { ChargeShow } from './chargeShow';
import base from '../img/base0.webp';

export const def: GameDef = { id: 'zariad', title: NAMES.zariad, intro: ['Есепті шығарыңдар. Жауаптарың дәл болса, зарядталған шар ауада қалқып тұрады.', 'Решите задачу. При точном ответе заряженный шарик зависнет в воздухе.'], bank: ZARIAD, short: [0, 1, 2], base, parts: {}, noRule: true, show: (d) => new ChargeShow(d), go: ['Заряд бер!', 'Заряжай!'], look: ['Тақтаға қара: шар қалқып тұр ма?', 'Смотри на доску: шарик парит?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
