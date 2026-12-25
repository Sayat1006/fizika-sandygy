import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { MUZ } from '../ice';
import { IceShow } from './iceShow';
import base from '../img/base0.webp';

export const def: GameDef = { id: 'muz', title: NAMES.muz, intro: ['Есепті шығарыңдар. Жауаптарың дәл болса, мұз түгел ериді, ал су 0 °C-та қалады.', 'Решите задачу. При точном ответе лёд растает весь, а вода останется при 0 °C.'], bank: MUZ, short: [0, 1, 3], base, parts: {}, noRule: true, show: (d) => new IceShow(d), go: ['Еріт!', 'Растопить!'], look: ['Тақтаға қара: мұз еріді ме?', 'Смотри на доску: растаял ли лёд?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
