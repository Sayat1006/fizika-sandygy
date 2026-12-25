import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { ALTYN } from '../gold';
import { GoldShow } from './goldShow';
import base from '../img/base0.webp'; 

const def: GameDef = { id: 'altyn', title: NAMES.altyn, intro: ['Есепті шығарыңдар. Жауаптарың таразыға қойылады: дәл болса, тәж теңеседі.', 'Решите задачу. Ваш ответ положат на весы: если он точный, корона уравновесится.'], bank: ALTYN, short: [0, 1, 3], base, parts: {}, noRule: true, show: (d) => new GoldShow(d), go: ['Таразыға!', 'На весы!'], look: ['Тақтаға қара: теңесті ме?', 'Смотри на доску: равновесие?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
