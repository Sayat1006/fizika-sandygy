import Game from '../Game';
import { NAMES } from '../games';
import { TEJEU10 } from '../road';
import { def as base } from './tejeu';

const def: typeof base = { ...base, id: 'tejeu10', title: NAMES.tejeu10, bank: TEJEU10, short: [0, 1, 4] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
