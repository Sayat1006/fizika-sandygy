import Game from '../Game';
import { NAMES } from '../games';
import { SHANA10 } from '../sled';
import { def as base } from './shana';

const def: typeof base = { ...base, id: 'shana10', title: NAMES.shana10, bank: SHANA10, short: [0, 1, 3] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
