/* Сахнаның сапа деңгейлері. Әлсіз тақтада көрініс біртіндеп жеңілдейді: айқындық → көлеңке → жарқыл */
export interface Level { /** айқындық үлесі */ px: number; /** қозғалмалы көлеңке неше кадрда бір есептеледі */ sh: number; bloom: boolean; aa: number }
export const LEVELS: Level[] = [{ px: 1, sh: 1, bloom: true, aa: 4 }, { px: 0.75, sh: 2, bloom: true, aa: 4 }, { px: 0.62, sh: 4, bloom: true, aa: 0 }, { px: 0.55, sh: 8, bloom: false, aa: 0 }, { px: 0.42, sh: 30, bloom: false, aa: 0 }];
const MAXPX = 3.7e6;
/** 4K тақтада толық айқындық керек емес: пиксель санына шек */
export const ratio = (dpr: number, w: number, h: number, lv: number) => Math.min(Math.min(dpr, 2), Math.sqrt(MAXPX / Math.max(1, w * h))) * LEVELS[lv].px;
/** Кадр уақытын бақылап, деңгейді түсіреді. Баяу кадр неғұрлым ұзақ болса, соғұрлым тез шешеді */
export class Pace {
  private sum = 0; private n = 0; private wait = 1.5; /** ең жеңіл деңгейде де баяу */ poor = false;
  constructor(public lv = 0) {}
  /** true — деңгей өзгерді */
  feed(dt: number): boolean {
    const d = Math.min(dt, 1); if (dt > 4) return false; // бет жасырын тұрған
    if (this.wait > 0) { this.wait -= d; return false; }
    this.sum += d; this.n++; if (this.sum < 1.2 || this.n < 3) return false;
    const a = this.sum / this.n; this.sum = this.n = 0; if (a < 1 / 28) { this.poor = false; return false; }
    if (this.lv === LEVELS.length - 1) { this.poor = a > 1 / 14; return false; }
    this.lv = Math.min(LEVELS.length - 1, this.lv + (a > 1 / 9 ? 2 : 1)); this.wait = 0.6; return true;
  }
}
const KEY = 'sahna-quality';
/** Осы құрылғыға келген деңгей бір тәулік есте қалады: келесі сахна бірден жеңіл ашылады */
export const recall = () => { try { const [l, t] = (localStorage.getItem(KEY) || '').split(':').map(Number); return l > 0 && l < LEVELS.length && Date.now() - t < 864e5 ? l : 0; } catch { return 0; } };
export const remember = (l: number) => { try { localStorage.setItem(KEY, `${l}:${Date.now()}`); } catch { /* жеке режим */ } };
