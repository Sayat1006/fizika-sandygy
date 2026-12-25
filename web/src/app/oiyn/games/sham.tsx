import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { SHAM } from '../lamp';
import { LampShow } from './lampShow';
import base from '../img/base0.webp'; 
export const def: GameDef = { id: 'sham', title: NAMES.sham, intro: ['Есепті шығарыңдар. Әркімнің өз шамы бар: ток аз болса, жанбайды, көп болса, күйіп кетеді.', 'Решите задачу. У каждого своя лампа: при малом токе она не загорится, при большом сгорит.'], bank: SHAM, short: [0, 1, 3], base, parts: {}, noRule: true, show: (d) => new LampShow(d), go: ['Қос!', 'Включай!'], look: ['Тақтаға қара: шамың жанды ма?', 'Смотри на доску: горит ли твоя лампа?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
