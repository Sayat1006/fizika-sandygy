import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { KRAN } from '../crane';
import { CraneShow } from './craneShow';
import base from '../img/base0.webp'; 

const def: GameDef = { id: 'kran', title: NAMES.kran, intro: ['Есепті шығарыңдар. Кран жүкті сендердің жауаптарыңмен көтереді: дәл болса, белгіде тоқтайды.', 'Решите задачу. Кран поднимет груз по вашему ответу: при точном он остановится на метке.'], bank: KRAN, short: [0, 1, 3], base, parts: {}, noRule: true, show: (d) => new CraneShow(d), go: ['Көтер!', 'Поднимай!'], look: ['Тақтаға қара: белгіге жетті ме?', 'Смотри на доску: дошёл до метки?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
