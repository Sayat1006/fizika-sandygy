import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { KOTERGISH } from '../press';
import { PressShow } from './pressShow';
import base from '../img/base0.webp'; 
const def: GameDef = { id: 'kotergish', title: NAMES.kotergish, intro: ['Есепті шығарыңдар. Машина жауаптарың бойынша көтеріледі. Белгіге дәл жеткізген жеңеді.', 'Решите задачу. Машина поднимется по вашему ответу. Побеждает тот, кто остановит её точно на метке.'], bank: KOTERGISH, short: [0, 1, 3], base, parts: {}, noRule: true, show: (d) => new PressShow(d), go: ['Көтер!', 'Поднимай!'], look: ['Тақтаға қара: машина белгіге жетті ме?', 'Смотри на доску: машина дошла до метки?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
