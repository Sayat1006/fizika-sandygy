import Game from '../Game';
import { NAMES } from '../games';
import { TOBESHIK10 } from '../hill';
import { def as base } from './tobeshik';

const def: typeof base = { ...base, id: 'tobeshik10', title: NAMES.tobeshik10, bank: TOBESHIK10, short: [0, 1, 3] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
