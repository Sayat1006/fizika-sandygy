import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { TARAZY } from '../lever';
import { LeverShow } from './leverShow';
import base from '../img/base0.webp'; 
const def: GameDef = { id: 'tarazy', title: NAMES.tarazy, intro: ['Есепті шығарыңдар. Жауаптарың иіндікке бірден ілінеді: қате болса, ауып кетеді, дәл болса, теңеседі.', 'Решите задачу. Ваш ответ сразу повесят на рычаг: при ошибке он перевесит, при точном ответе уравновесится.'], bank: TARAZY, short: [0, 1, 3], base, parts: {}, noRule: true, show: (d) => new LeverShow(d), go: ['Ілеміз!', 'Вешаем!'], look: ['Тақтаға қара: теңесті ме?', 'Смотри на доску: равновесие?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
