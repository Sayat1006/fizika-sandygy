/** Жаңа тәжірибелердің көріністері: тәжірибе id → камера мен 3D қондырғы. */
import type { XScene } from './kit3d';
import { SCENES10 } from './scenes10';
import { SCENES7 } from './scenes7';

export const XSCENES: Record<string, XScene | undefined> = { ...SCENES7, ...SCENES10 };
