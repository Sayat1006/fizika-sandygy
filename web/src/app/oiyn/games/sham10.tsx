import Game from '../Game';
import { NAMES } from '../games';
import { SHAM10 } from '../lamp';
import { def as base } from './sham';

const def: typeof base = { ...base, id: 'sham10', title: NAMES.sham10, bank: SHAM10, short: [0, 1, 4] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
