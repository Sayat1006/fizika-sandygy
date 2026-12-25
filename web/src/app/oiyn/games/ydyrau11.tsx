import Game from '../Game';
import { NAMES } from '../games';
import { YDYRAU11 } from '../decay';
import { def as base } from './ydyrau';

const def: typeof base = { ...base, id: 'ydyrau11', title: NAMES.ydyrau11, bank: YDYRAU11, short: [0, 1, 3] };
export default function Play({ back }: { back?: string }) { return <Game def={def} back={back} />; }
