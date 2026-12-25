import Game from '../Game';
import { NAMES } from '../games';
import { ARBA10 } from '../road';
import { def as base } from './arba';

const def: typeof base = { ...base, id: 'arba10', title: NAMES.arba10, bank: ARBA10, short: [0, 1, 4] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
