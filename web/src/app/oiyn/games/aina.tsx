import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { AINA } from '../beam';
import { BeamShow } from './beamShow';
import base from '../img/basecm.webp'; import mirror from '../img/mirror.webp'; import board from '../img/board.webp'; import glass from '../img/glass.webp';

const def: GameDef = { id: 'aina', title: NAMES.aina, intro: ['Есепті шығарыңдар. Лазердің сәулесі жауаптарың бойынша айнадан шағылады. Нысанаға дәл тигізген жеңеді.', 'Решите задачу. Луч лазера отразится от зеркала по вашему ответу. Побеждает тот, кто попадёт в мишень.'], bank: AINA, short: [0, 1, 3], base, parts: { mirror: [mirror, 0, [-0.45, 9.9, -0.4, 0.35]], board: [board, 80, [7.2, 8.8, -0.4, 3.2]], glass: [glass, 50, [4.4, 5.7, -0.4, 2]] }, show: (d) => new BeamShow(d), go: ['Жарық!', 'Луч!'], look: ['Тақтаға қара: сәуле қайда түсті?', 'Смотри на доску: куда попал луч?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
