import Game from '../Game';
import { NAMES } from '../games';
import { MAYATNIK11 } from '../swing';
import { def as base } from './mayatnik';

const def: typeof base = { ...base, id: 'mayatnik11', title: NAMES.mayatnik11, bank: MAYATNIK11, short: [0, 1, 3] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
