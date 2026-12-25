import Game from '../Game';
import { NAMES } from '../games';
import { ZARIAD10 } from '../charge';
import { def as base } from './zariad';

const def: typeof base = { ...base, id: 'zariad10', title: NAMES.zariad10, bank: ZARIAD10, short: [0, 1, 2] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
