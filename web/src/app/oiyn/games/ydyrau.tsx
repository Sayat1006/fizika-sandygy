import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { YDYRAU } from '../decay';
import { DecayShow } from './decayShow';
import base from '../img/base0.webp';

export const def: GameDef = { id: 'ydyrau', title: NAMES.ydyrau, intro: ['Есепті шығарыңдар. Оң жақтағы атомдар жауаптарың бойынша ыдырайды, саны сол жақтағымен теңесуі керек.', 'Решите задачу. Атомы справа распадутся по вашему ответу, их число должно совпасть с левой доской.'], bank: YDYRAU, short: [0, 1, 2], base, parts: {}, noRule: true, show: (d) => new DecayShow(d), go: ['Ыдырат!', 'Запустить распад!'], look: ['Тақтаға қара: атом саны теңесті ме?', 'Смотри на доску: совпало ли число атомов?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
