import Game from '../Game';
import { NAMES } from '../games';
import { SAMAURYN10 } from '../heat';
import { def as base } from './samauryn';

const def: typeof base = { ...base, id: 'samauryn10', title: NAMES.samauryn10, bank: SAMAURYN10, short: [0, 2, 3] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
