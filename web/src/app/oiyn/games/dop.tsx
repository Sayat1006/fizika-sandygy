import Game from '../Game';
import type { GameDef } from '../desk';
import { BANK } from '../rounds';
import { CannonShow, PARTS, base } from './cannonShow';

const def: GameDef = { id: 'dop', title: ['Дәл тигіз', 'Точно в цель'], intro: ['Есепті шығарыңдар. Жауаптарың бойынша зеңбірек атады, доптың қайда түскенін бәрі көреді.', 'Решите задачу. Пушка выстрелит по вашему ответу, и все увидят, куда попадёт ядро.'], bank: BANK, short: [0, 1, 3], base, parts: PARTS, show: (d) => new CannonShow(d), go: ['Ату!', 'Огонь!'], look: ['Тақтаға қара: доп ұшты!', 'Смотри на доску: выстрел!'] };
export default ({ back }: { back?: string }) => <Game def={def} back={back} />;
