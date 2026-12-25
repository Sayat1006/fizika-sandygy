import Game from '../Game';
import { NAMES } from '../games';
import { MUZ10 } from '../ice';
import { def as base } from './muz';

const def: typeof base = { ...base, id: 'muz10', title: NAMES.muz10, bank: MUZ10, short: [0, 2, 4] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
