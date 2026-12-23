import type { Shot, Stage } from '../sahna/engine';

/* «Тоқта! Не болады?»: оқиға ең қызық сәтте қатып қалады, сынып болжайды, сосын жауабын көреді */
export type S2 = [string, string];
export type Phase = 'ready' | 'fly' | 'stop' | 'go' | 'done';
export interface Tag { at: string; t: S2; kind?: string }
export interface Moment<A = any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  make: () => Omit<Stage<A>, 'shots'>; /** камера: басында, тоқтағанда, жауабында */ cams: { ready: Shot; stop?: Shot; done?: Shot };
  title: S2; text: S2; act: S2;
  /** бастапқы күйге қою */ set: (api: A) => void; /** оқиғаны бастау */ go: (api: A) => void; /** әр кадрда; t — оқиға басталғалы өткен сахна уақыты, с */ tick?: (api: A, t: number) => void;
  /** осы сәтте тоқтайды */ stop: (api: A, t: number) => boolean; /** «Жалғастыр» басылғанда */ more?: (api: A) => void; /** жауабы көрінді */ done: (api: A, t: number) => boolean;
  /** уақыттың жүрісі: тоқтағанға дейін, кейін */ rate?: [number, number];
  q: S2; opts: [S2, S2, S2]; right: 0 | 1 | 2; res: S2; why: S2; /** ескерту */ note?: S2;
  tags?: Partial<Record<Phase, Tag[]>>; /** A, B, C белгілері жабысатын нүктелер */ marks?: [string, string, string]; on?: (api: A, ph: Phase, pick: number | null) => void;
}
export const COLOR = ['#ff9d8a', '#8fd0ff', '#d9b0ff'];
