import Game from '../Game';
import { NAMES } from '../games';
import type { GameDef } from '../desk';
import { TOBESHIK } from '../hill';
import { HillShow } from './hillShow';
import base from '../img/base0.webp'; import ramp from '../img/ramp.webp';

export const def: GameDef = { id: 'tobeshik', title: NAMES.tobeshik, intro: ['Есепті шығарыңдар. Арбашаның энергиясы дәл болса, ол төбенің ұшына шығып тоқтайды.', 'Решите задачу. Если энергия точная, тележка заедет на вершину и остановится.'], bank: TOBESHIK, short: [0, 1, 3], base, parts: { ramp: [ramp, 0, [0.2, 10.5, -0.75, 2.9]] }, noRule: true, show: (d) => new HillShow(d), go: ['Жібер!', 'Поехали!'], look: ['Тақтаға қара: төбеге шықты ма?', 'Смотри на доску: заехала на вершину?'] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
