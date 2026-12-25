import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { SYNU } from '../refr';
import { RefrShow } from './refrShow';
import base from '../img/base0.webp'; import tank from '../img/tank.webp';

const def: GameDef = { id: 'synu', title: NAMES.synu, intro: ['Есепті шығарыңдар. Лазердің сәулесі су бетінде жауаптарың бойынша сынады. Дәл тигізген жеңеді.', 'Решите задачу. Луч лазера преломится на поверхности воды по вашему ответу. Побеждает самый точный.'], bank: SYNU, short: [0, 1, 3], base, parts: { tank: [tank, 0, [0.2, 10.5, -0.6, 3]] }, noRule: true, show: (d) => new RefrShow(d), go: ['Жарық!', 'Луч!'], look: ['Тақтаға қара: сәуле қайда кетті?', 'Смотри на доску: куда пошёл луч?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
