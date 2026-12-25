import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { SERIPPE } from '../spring';
import { SpringShow } from './springShow';
import base from '../img/base0.webp'; import stange from '../img/stange.webp';

const def: GameDef = { id: 'serippe', title: NAMES.serippe, intro: ['Есепті шығарыңдар. Жүктерің серіппеге ілінеді: дәл болса, қызыл белгіге жетіп тоқтайды.', 'Решите задачу. Ваш груз повесят на пружину: при точном ответе она дотянется до красной метки.'], bank: SERIPPE, short: [0, 1, 3], base, parts: { stange: [stange, 0, [0.1, 10.6, -0.4, 3.05]] }, noRule: true, show: (d) => new SpringShow(d), go: ['Ілеміз!', 'Вешаем!'], look: ['Тақтаға қара: белгіге жетті ме?', 'Смотри на доску: дотянулась до метки?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
