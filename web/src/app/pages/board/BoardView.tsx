import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Deck, { THEMES, type Theme } from '../../deck/Deck';
import { stepsOf, type DeckData } from '../../deck/types';
import type { PathStage, Stage } from '../../lib/data';
import { fromSlide, quizOf } from '../../lib/question';
import { skippable, slideAnswer, slideName } from '../../lib/lesson';
import type { Cmd } from '../../lib/remote';
import type { Video } from '../../lib/videos';
import { IcChevronL, IcChevronR, IcClose } from '../../ui/icons';
import { L } from '../../lib/i18n';
import { useLesson, type SiteTools } from './useLesson';
import { GameCard, HomeCard, PathBar, StageBtn, PathPanel, RemotePair, Show, StartCard, Summary, workOf } from './Lesson';
import type { ReportData } from '../../lib/lesson';
import type { SceneInfo } from '../../sahna/scenes';

/* Тақта: интерактивті панельге арналған толық экранды сабақ режимі.
   Слайд / жұмыс парағы / ақ тақта / 3D тәжірибе, қалам қабаты, сабақ кезеңдері мен уақыт, кездейсоқ оқушы, таймер.
   Деректер сырттан келеді: сайтта — pages/Board.tsx (API), флешкада — src/portable (data.js). */

type Src = 'scene' | 'mission' | 'toqta' | 'pres' | 'ws' | 'board' | 'lab' | 'video';
type Tool = 'hand' | 'pen' | 'hl' | 'erase';
interface Stroke { t: Tool; c: string; w: number; p: [number, number][] }

/** Тақтаға керек деректер. pages.pres — анимациялы презентация болса 'deck:0', 'deck:1'… */
export interface BoardData {
  lesson: { grade: number; disp: string; topic: string };
  pages: { pres: string[]; ws: string[] };
  deck: DeckData | null;
  stages: Stage[];
  videos: Video[];
  /** 3D тәжірибенің iframe мекенжайы */
  lab: string | null;
  /** зертхананы оқушылардың телефонына беру беті */
  labTask?: string; /** сыныптың ойыны; on — мұғалім сабаққа қосқан */ game?: { url: string; name: [string, string]; on: boolean };
  /** «Сабақ жолы»: ҚМЖ кезеңдері */
  path?: PathStage[];
  /** «Тірі сахна»: осы сабақтың 3D сахнасы (бар болса және құрылғы көтерсе) */
  scene?: SceneInfo | null;
  /** «Миссия-сабақ» */ mission?: SceneInfo | null;
  /** «Тоқта! Не болады?» — сабақ басындағы болжам */ toqta?: SceneInfo | null;
  /** тақта бірден осылардың бірінен ашылсын */ first?: 'scene' | 'mission' | 'toqta';
}
export interface LiveProps { open: boolean; onClose: () => void; deck: DeckData | null; at: number; onNames: (n: string[]) => void; big: boolean; setBig: (b: boolean) => void }

const mmss = (s: number) => { const a = Math.abs(Math.round(s)); return (s < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); };
const store = { get: (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } } };
const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = (d: string, fill = false) => <svg viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const PENS = [['#111111', 'Қара', 'Чёрное'], ['#0A84FF', 'Көк', 'Синее'], ['#FF3B30', 'Қызыл', 'Красное']] as const;
const THEME_RU: Record<string, string> = { a: 'Белый лист', b: 'Ночная лаборатория', c: 'Тетрадь' };
const PHONE = S('M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2');
const themeName = (id: string) => L(THEMES.find((x) => x.id === id)!.name, THEME_RU[id]);

export default function BoardView({ data, back, livePanel, banner, aiTool, site }: { data: BoardData; back: ReactNode; livePanel?: (p: LiveProps) => ReactNode; banner?: ReactNode; aiTool?: ReactNode; site?: SiteTools }) {
  const { lesson, pages, deck, stages, videos, lab, mission } = data, grade = lesson.grade;
  const [src, setSrc] = useState<Src>(data.first && data[data.first] ? data.first : pages.pres.length ? 'pres' : 'board');

  const [vidAt, setVidAt] = useState(0);
  const [idx, setIdx] = useState({ pres: 0, ws: 0, scene: 0, mission: 0, toqta: 0 });
  // сахна мен миссия тақтада бірдей жүреді: қадамдары, қаламы, пульті ортақ
  const sk = src === 'mission' || src === 'toqta' ? src : 'scene', scene = data[sk], SceneView = scene?.View;
  const [tool, setToolS] = useState<Tool>('hand');
  const [color, setColor] = useState('#111111');
  const [notes, setNotes] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [fs, setFs] = useState(false);
  const [pop, setPop] = useState<'pick' | 'timer' | null>(null);
  const [step, setStep] = useState(0);
  const [theme, setTheme] = useState<Theme>(() => (['a', 'b', 'c'].includes(store.get('fs-deck-theme', 'a')) ? store.get('fs-deck-theme', 'a') : 'a') as Theme);
  const [dark, setDark] = useState(false); // «B» — экранды қарайту (оқушылар мұғалімге қарасын)
  const [zoom, setZoomS] = useState(() => Math.min(1.5, Math.max(1, +store.get('fs-bd-zoom', '1') || 1)));
  const setZoom = (z: number) => { const v = Math.round(Math.min(1.5, Math.max(1, z)) * 100) / 100; setZoomS(v); store.set('fs-bd-zoom', String(v)); };
  const [menu, setMenu] = useState<'src' | 'more' | null>(null);
  // әдетте құралдар жолағы әрқашан көрінеді; «full» — слайд бүкіл экранда, жолақ қажет кезде ғана шығады
  const [full, setFullS] = useState(() => store.get('fs-bd-full', '') === '1');
  const setFull = (b: boolean) => { setFullS(b); store.set('fs-bd-full', b ? '1' : ''); };

  /* ───────── беттер ───────── */
  const paged = src === 'pres' || src === 'ws';
  const onScene = src === sk && !!scene, total = onScene ? scene!.steps.length : paged ? pages[src].length : 0;
  const list = paged ? pages[src] : [];
  const i = paged || onScene ? idx[src as 'pres'] : 0;
  const onDeck = src === 'pres' && !!deck;
  /* ───────── сабақ режимі ───────── */
  const ls = useLesson(site ? `${site.v}:${site.n}` : `usb:${grade}:${lesson.disp}`, deck, data.path, idx.pres, site);
  const [pathOpen, setPathOpen] = useState(false);
  // бет кездейсоқ жаңарса, сабақ тоқтаған слайдынан жалғасады
  const atKey = `fs-at-${site?.v || grade}:${site?.n || lesson.disp}`, atReady = useRef(false);
  useEffect(() => { try { const k = ls.run ? +(sessionStorage.getItem(atKey) || 0) : 0; if (k > 0 && k < pages.pres.length) setIdx((x) => ({ ...x, pres: k })); } catch { /* */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!atReady.current) { atReady.current = true; return; } try { sessionStorage.setItem(atKey, String(idx.pres)); } catch { /* */ } }, [idx.pres, atKey]);
  const [card, setCard] = useState<'start' | 'game' | 'home' | 'remote' | null>(() => (site?.autostart && !ls.run ? 'start' : null));
  const [joinBig, setJoinBig] = useState(false);
  const [sum, setSum] = useState<{ data: ReportData; saved: boolean | null; classId: string | null } | null>(null);
  const skips = useRef(new Set<number>()), [, setSkipN] = useState(0);
  const [timerCmd, setTimerCmd] = useState<{ s: number; k: number } | null>(null);
  const live = useRef({ src, i, tool, color, step, deck });
  live.current = { src, i, tool, color, step, deck };
  const lessonRef = useRef(ls); lessonRef.current = ls;
  const go = useCallback((d: number) => {
    const { src: s, i: at, step: st, deck: dk } = live.current;
    const L_ = lessonRef.current;
    if (L_.show) return d > 0 ? L_.advance() : L_.back();
    if (s === 'scene' || s === 'mission' || s === 'toqta') return setIdx((x) => ({ ...x, [s]: Math.max(0, Math.min((scene?.steps.length || 1) - 1, x[s] + d)) }));
    if (s !== 'pres' && s !== 'ws') return;
    if (s === 'pres' && dk) {
      // анимациялы презентация: алдымен слайдтағы қадамдар, сосын келесі слайд
      const max = stepsOf(dk.slides[at]);
      if (d > 0) { if (st < max) return setStep(st + 1); let to = at + 1; while (skips.current.has(to) && to < dk.slides.length - 1) to++; if (to < dk.slides.length) { setIdx((x) => ({ ...x, pres: to })); setStep(0); } }
      else { if (st > 0) return setStep(st - 1); if (at > 0) { setIdx((x) => ({ ...x, pres: at - 1 })); setStep(stepsOf(dk.slides[at - 1])); } }
      return;
    }
    setIdx((x) => ({ ...x, [s]: Math.max(0, Math.min(pages[s].length - 1, x[s] + d)) }));
  }, [pages, scene]);

  /* ───────── қалам қабаты ───────── */
  const stageRef = useRef<HTMLElement>(null), cvRef = useRef<HTMLCanvasElement>(null), imgRef = useRef<HTMLImageElement>(null), deckRef = useRef<HTMLDivElement>(null);
  const ink = useRef(new Map<string, Stroke[]>());
  const drawing = useRef<Stroke | null>(null);
  const pointers = useRef(new Set<number>());
  const keyOf = () => `${live.current.src}:${live.current.i}`;

  // Сызық беттің өзіне (слайд суретіне) байланады: object-fit: contain — суреттің нақты көрінетін бөлігі
  const box = useCallback(() => {
    const st = stageRef.current!.getBoundingClientRect(), img = imgRef.current;
    if (live.current.src === 'pres' && live.current.deck && deckRef.current) {
      const r = deckRef.current.getBoundingClientRect();
      if (r.width) return { x: r.left - st.left, y: r.top - st.top, w: r.width, h: r.height };
    }
    if (img && img.naturalWidth && (live.current.src === 'pres' || live.current.src === 'ws')) {
      const r = img.getBoundingClientRect(), k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
      const w = img.naturalWidth * k, h = img.naturalHeight * k;
      return { x: r.left - st.left + (r.width - w) / 2, y: r.top - st.top + (r.height - h) / 2, w, h };
    }
    return { x: 0, y: 0, w: st.width, h: st.height };
  }, []);
  const redraw = useCallback(() => {
    const cv = cvRef.current, st = stageRef.current; if (!cv || !st) return;
    const ctx = cv.getContext('2d')!, r = st.getBoundingClientRect(), b = box();
    ctx.clearRect(0, 0, r.width, r.height);
    const paint = (s: Stroke) => {
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = s.t === 'hl' ? 'multiply' : 'source-over';
      ctx.globalAlpha = s.t === 'hl' ? 0.35 : 1;
      ctx.strokeStyle = s.c; ctx.lineWidth = s.w * b.w;
      const p = s.p; if (!p.length) return;
      const X = (q: [number, number]) => b.x + q[0] * b.w, Y = (q: [number, number]) => b.y + q[1] * b.h;
      ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[0]));
      if (p.length === 1) ctx.lineTo(X(p[0]) + 0.1, Y(p[0]));
      for (let k = 1; k < p.length - 1; k++) { // тегіс сызық: нүктелер арасындағы орта нүкте арқылы
        ctx.quadraticCurveTo(X(p[k]), Y(p[k]), b.x + (p[k][0] + p[k + 1][0]) / 2 * b.w, b.y + (p[k][1] + p[k + 1][1]) / 2 * b.h);
      }
      if (p.length > 1) ctx.lineTo(X(p[p.length - 1]), Y(p[p.length - 1]));
      ctx.stroke();
    };
    for (const s of ink.current.get(keyOf()) || []) paint(s);
    if (drawing.current) paint(drawing.current);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }, [box]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const st = stageRef.current, cv = cvRef.current; if (!st || !cv) return;
    const fit = () => { const r = st.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); cv.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0); redraw(); };
    const ro = new ResizeObserver(fit); ro.observe(st);
    return () => ro.disconnect();
  }, [redraw]);
  useEffect(redraw, [src, i, redraw]);

  const at = (e: { clientX: number; clientY: number }): [number, number] => { const st = stageRef.current!.getBoundingClientRect(), b = box(); return [(e.clientX - st.left - b.x) / b.w, (e.clientY - st.top - b.y) / b.h]; };
  const eraseAt = (pt: [number, number]) => {
    const l = ink.current.get(keyOf()); if (!l) return;
    const b = box(), R = 18 / b.w;
    const keep = l.filter((s) => !s.p.some((q) => Math.hypot(q[0] - pt[0], (q[1] - pt[1]) * b.h / b.w) < R + s.w / 2));
    if (keep.length !== l.length) { ink.current.set(keyOf(), keep); redraw(); }
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.add(e.pointerId);
    if (pointers.current.size > 1) { drawing.current = null; redraw(); return; } // екі саусақ — сызбаймыз
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = at(e), t = live.current.tool;
    if (t === 'erase') return eraseAt(pt);
    drawing.current = { t, c: t === 'hl' ? '#FFD60A' : live.current.color, w: (t === 'hl' ? 22 : 3.2) / box().w, p: [pt] };
    redraw();
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointers.current.has(e.pointerId) || pointers.current.size > 1) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent];
    if (live.current.tool === 'erase') return evs.forEach((x) => eraseAt(at(x)));
    if (!drawing.current) return;
    evs.forEach((x) => drawing.current!.p.push(at(x)));
    redraw();
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (!drawing.current) return;
    const k = keyOf(); ink.current.set(k, [...(ink.current.get(k) || []), drawing.current]); drawing.current = null; redraw();
  };
  const undo = () => { const l = ink.current.get(keyOf()); if (l?.length) { l.pop(); redraw(); } };
  const clear = () => { ink.current.delete(keyOf()); redraw(); };
  const setTool = (t: Tool, c?: string) => {
    if (src === 'lab' && t !== 'hand') setSrc('board'); // 3D тәжірибенің үстінен сызбаймыз — ақ тақтаға ауысады
    setToolS(t); if (c) setColor(c);
  };

  // «Басқару» режимінде слайдты саусақпен сырғыту
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const stDown = (e: React.PointerEvent) => { if (tool === 'hand' && !(e.target as HTMLElement).closest('button, iframe, input, select, .bd-notes, .bd-live, .bd-joinbig, .ls-path, .ls-full, .ls-show, .dk-ill, .dk-cardf')) swipe.current = { x: e.clientX, y: e.clientY }; };
  const stUp = (e: React.PointerEvent) => {
    const s = swipe.current; if (!s) return; swipe.current = null;
    const r = stageRef.current!.getBoundingClientRect();
    if (e.pointerType !== 'mouse' && Math.abs(e.clientX - s.x) < 12 && (e.clientY - r.top < r.height * 0.14 || r.bottom - e.clientY < r.height * 0.16)) { wake(); return; }
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
    else if (onDeck && Math.abs(dx) < 12 && Math.abs(dy) < 12) go(1); // слайдты басу — келесі қадам
  };
  const cycleTheme = () => { const t = THEMES[(THEMES.findIndex((x) => x.id === theme) + 1) % THEMES.length].id; setTheme(t); store.set('fs-deck-theme', t); };
  const maxStep = deck && onDeck ? stepsOf(deck.slides[i]) : 0;

  /* ───────── пернетақта, толық экран ───────── */
  const zoomRef = useRef(zoom); zoomRef.current = zoom;
  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, dialog') || document.querySelector('.ls-full')) return;
      if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement).closest('button, a')) return;
      // пульттер мен пернетақта: → / PageDown / бос орын — келесі, ← / PageUp — алдыңғы
      // пульттер (презентер) PageDown/PageUp, кейбірі ↓/↑, «.» не «B» — қара экран жібереді
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); setDark(false); go(1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); setDark(false); go(-1); }
      else if (e.key === 'f' || e.key === 'F' || e.key === 'F5') { e.preventDefault(); toggleFs(); }
      else if (['b', 'B', '.', 'и', 'И'].includes(e.key)) setDark((x) => !x);
      else if (e.key === 'Escape') { if (lessonRef.current.show) lessonRef.current.closeShow(); setDark(false); }
      else if (e.key === '+' || e.key === '=') setZoom(zoomRef.current + 0.1);
      else if (e.key === '-') setZoom(zoomRef.current - 0.1);
    };
    const f = () => setFs(!!document.fullscreenElement);
    addEventListener('keydown', k); document.addEventListener('fullscreenchange', f);
    return () => { removeEventListener('keydown', k); document.removeEventListener('fullscreenchange', f); };
  }, [go]);

  /* ───────── панельдер: слайд толық экранда, панельдер қажет кезде ғана ───────── */
  const [awake, setAwake] = useState(true);
  const idleT = useRef(0);
  const wake = useCallback(() => { setAwake(true); clearTimeout(idleT.current); idleT.current = window.setTimeout(() => setAwake(false), 2600); }, []);
  useEffect(() => { wake(); return () => clearTimeout(idleT.current); }, [wake]);
  const pinned = tool !== 'hand' || !!menu || notes || liveOpen || pathOpen || !!pop || src === 'board';

  /* ───────── сабақ режимінің әрекеттері ───────── */
  const slideTo = (k: number) => { if (!deck) return; const n = Math.max(0, Math.min(deck.slides.length - 1, k)); skips.current.delete(n); setSrc('pres'); setIdx((x) => ({ ...x, pres: n })); setStep(0); };
  const qSlide = onDeck ? deck!.slides[i] : onScene && scene!.ask?.[i] !== undefined ? deck?.slides[scene!.ask[i]] : undefined;
  const slideQ = qSlide ? fromSlide(qSlide).filter((x) => x.kind === 'choice' && x.correct) : [];
  const skip = ls.run && onDeck ? skippable(deck, ls.way, i, skips.current) : null;
  const askSlide = () => { if (slideQ.length) { setPathOpen(false); setLiveOpen(false); ls.openShow('slide', slideQ); } };
  const finish = async () => {
    const run = ls.run; if (!run) return;
    const d = ls.report(); setPathOpen(false); setCard(null);
    if (ls.show) ls.closeShow();
    setSum({ data: d, saved: null, classId: run.classId });
    const when = { class_id: run.classId, started_at: new Date(run.start).toISOString(), ended_at: new Date().toISOString() };
    ls.end(); skips.current.clear();
    if (site) { const ok = await site.saveReport({ ...when, data: d }); setSum((x) => x && { ...x, saved: ok }); if (site.room.s) await site.room.stop(); }
  };
  const act = (a: 'start' | 'warm' | 'join' | 'game' | 'quiz' | 'home' | 'remote' | 'end') => {
    setPathOpen(false); setLiveOpen(false);
    if (a === 'warm') ls.openShow('warm', site?.warm || []);
    else if (a === 'quiz') ls.openShow('quiz', quizOf(deck));
    else if (a === 'join') { if (site?.room.s) setJoinBig(true); else void site?.room.start().then((ok) => (ok ? setJoinBig(true) : setLiveOpen(true))); }
    else if (a === 'end') void finish();
    else setCard(a);
  };

  /* «Сабаққа қосу» басылған ойын: есеп шығару кезеңінде бір рет ұсынылады */
  const gk = `fs-gs-${data.game?.url}-${ls.run?.start}`, [seen, setSeen] = useState(''), gameSeen = seen === gk || (() => { try { return !!sessionStorage.getItem(gk); } catch { return false; } })();
  const seeGame = () => { setSeen(gk); try { sessionStorage.setItem(gk, '1'); } catch { /* */ } };

  /* ───────── телефон-пульт ───────── */
  const remote = site?.remote;
  const cmdRef = useRef<(c: Cmd) => void>(() => {});
  cmdRef.current = (c) => {
    wake();
    if (c.c === 'go') { setDark(false); go(c.d); }
    else if (c.c === 'to') { if (ls.show) ls.closeShow(); if (onScene) setIdx((x) => ({ ...x, [sk]: Math.max(0, Math.min(total - 1, c.i)) })); else slideTo(c.i); }
    else if (c.c === 'dark') setDark((x) => !x);
    else if (c.c === 'timer') setTimerCmd({ s: c.s, k: Date.now() });
    else if (c.c === 'ask') askSlide();
    else if (c.c === 'show') ls.advance();
    else if (c.c === 'close') ls.closeShow();
    else if (c.c === 'cards') ls.addCards(c.q, c.a);
  };
  useEffect(() => { if (remote) remote.handler.current = (c) => cmdRef.current(c); }, [remote]);
  const sl = deck?.slides[idx.pres], way = ls.way[ls.stage], q = ls.q;
  const rs = remote?.on ? {
    topic: lesson.topic, grade, ...(onScene
      ? { i, n: total, step: 0, max: 0, title: L(...scene!.steps[i]), next: scene!.steps[i + 1] ? L(...scene!.steps[i + 1]) : '', notes: '', answer: slideAnswer(qSlide) }
      : { i: idx.pres, n: deck?.slides.length || pages.pres.length, step, max: maxStep, title: slideName(sl), next: slideName(deck?.slides[idx.pres + 1]), notes: (sl as { notes?: string } | undefined)?.notes || '', answer: slideAnswer(sl) }),
    canAsk: slideQ.length > 0 && !ls.show, dark, run: !!ls.run,
    stage: way ? { name: way.s, k: ls.stage, of: ls.way.length, left: Math.ceil(ls.left), late: ls.late, notes: way.d } : null,
    show: q ? { id: q.id, text: q.text.replace(/\*\*/g, ''), options: q.options || [], correct: q.correct || '', reveal: ls.show!.reveal, at: ls.show!.at, of: ls.show!.qs.length, got: Object.keys(ls.cards[q.id] || {}).map(Number), answered: ls.got.length, total: ls.people.length } : null,
    students: ls.list,
  } : null;
  const rsKey = rs ? JSON.stringify(rs) : '';
  useEffect(() => { if (!rsKey || !remote) return; const t = setTimeout(() => remote.send(JSON.parse(rsKey)), 60); return () => clearTimeout(t); }, [rsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const showBars = !full || awake || pinned;
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const f = (e: Event) => { if (!(e.target as HTMLElement).closest?.('.bd-menu')) setMenu(null); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setMenu(null); barRef.current?.querySelector<HTMLElement>(`[data-menu="${menu}"]`)?.focus(); } };
    document.addEventListener('pointerdown', f); addEventListener('keydown', k, true);
    return () => { document.removeEventListener('pointerdown', f); removeEventListener('keydown', k, true); };
  }, [menu]);
  const show = (s: Src) => {
    setMenu(null); if (s === src) return;
    setSrc(s); if (s === 'board') setToolS('pen'); else if (s === 'lab' || src === 'board') setToolS('hand');
    const dark3 = s === 'scene' || s === 'mission' || s === 'toqta';
    if (s === 'toqta') setIdx((x) => ({ ...x, toqta: 0 }));
    if (dark3 && color === '#111111') setColor('#FFFFFF'); if (!dark3 && color === '#FFFFFF') setColor('#111111');
  };
  const SRC = ([
    ['pres', L('Слайд', 'Слайды'), 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 16v4M8 20h8', pages.pres.length > 0],
    ['toqta', L('Тоқта! Не болады?', 'Стоп! Что будет?'), 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM9 9v6M15 9v6', !!data.toqta],
    ['mission', L('Миссия', 'Миссия'), 'M5 21V4M5 4h12l-2.5 4L17 12H5', !!mission],
    ['scene', L('Тірі сахна', 'Живая сцена'), 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', !!data.scene],
    ['ws', L('Жұмыс парағы', 'Рабочий лист'), 'M9 4h6v3H9zM6 6h12v15H6zM9 13l2 2 4-4', pages.ws.length > 0],
    ['board', L('Ақ тақта', 'Белая доска'), 'M4 5h16v11H4zM8 20l2-4M16 20l-2-4M8 12l3-3 2 2 3-3', true],
    ['video', 'Видео', 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 9l5 3-5 3z', videos.length > 0],
    ['lab', L('3D тәжірибе', '3D-опыт'), 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3', !!lab],
  ] as [Src, string, string, boolean][]).filter((x) => x[3]);
  const now = SRC.find((x) => x[0] === src) || SRC[0];
  // миссиясы не сахнасы бар сабақта ол бір басумен ашылады: бірінші басу — сахна, екіншісі — слайдқа қайту
  const star = SRC.find((x) => x[0] === (src === 'scene' ? 'scene' : mission ? 'mission' : 'scene'));
  const toggle = (m: 'src' | 'more') => setMenu(menu === m ? null : m);

  return (
    <div className={`bd${onScene ? ' bd--scene' : ''}${full ? ' bd--full' : ''}${showBars ? '' : ' bd--idle'}${tool !== 'hand' ? ' bd--pen' : ''}`} style={{ ['--bz' as string]: zoom }} onPointerMove={(e) => { if (e.pointerType === 'mouse') wake(); }}>
      {dark && <button type="button" className="bd-black" onClick={() => setDark(false)} aria-label={L('Экранды қайтару (B)', 'Вернуть экран (B)')} />}
      {banner}
      <main className="bd-stage" ref={stageRef} onPointerDown={stDown} onPointerUp={stUp}>
        <div className={`bd-view${src === 'board' ? ' bd-view--white' : ''}`}>
          {onScene && SceneView && <Suspense fallback={<div className="sx-wait" />}><SceneView key={sk} i={i} onI={(k) => setIdx((x) => ({ ...x, [sk]: k }))} onExit={pages.pres.length ? () => show('pres') : undefined} embedded /></Suspense>}
          {src === 'pres' && i === 0 && step === 0 && data.toqta && idx.toqta === 0 && <button className="bd-toqta" type="button" onClick={() => show('toqta')}><b>{L('Тоқта! Не болады?', 'Стоп! Что будет?')}</b><span>{L('Сабақты болжамнан бастау, 2 минут', 'Начать урок с прогноза, 2 минуты')}</span></button>}
          {onDeck && <Deck data={deck!} index={i} step={step} theme={theme} stageRef={deckRef} />}
          {paged && !onDeck && list[i] && <img ref={imgRef} src={list[i]} alt={`${src === 'pres' ? L('Слайд', 'Слайд') : L('Бет', 'Стр.')} ${i + 1}`} draggable={false} onLoad={redraw} />}
          {src === 'video' && videos[vidAt] && <video key={videos[vidAt].src} className="bd-video" src={videos[vidAt].src} poster={videos[vidAt].poster || undefined} autoPlay loop muted playsInline controls disablePictureInPicture aria-label={videos[vidAt].title} />}
          {src === 'video' && videos.length > 1 && <div className="bd-vids" role="tablist" aria-label={L('Видеолар', 'Видео')}>{videos.map((v, k) => <button key={v.src} type="button" role="tab" aria-selected={k === vidAt} className={k === vidAt ? 'on' : ''} onClick={() => setVidAt(k)}>{v.title}</button>)}</div>}
          {src === 'lab' && lab && <iframe src={lab} title={L('3D тәжірибе', '3D-опыт')} allow="fullscreen" />}
        </div>
        {paged && <p className="bd-rot">{L('Телефонды көлденең ұстасаңыз, слайд үлкейеді', 'Поверните телефон — слайд станет крупнее')}</p>}
        <canvas ref={cvRef} className={`bd-ink${tool === 'hand' ? ' bd-ink--off' : ''}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
        {(paged || onScene) && <>
          <button className="bd-nav bd-nav--prev" type="button" aria-label={L('Алдыңғы', 'Назад')} disabled={i === 0 && (!onDeck || step === 0)} onClick={() => go(-1)}><IcChevronL /></button>
          <button className="bd-nav bd-nav--next" type="button" aria-label={L('Келесі', 'Вперёд')} disabled={i >= total - 1 && (!onDeck || step >= maxStep)} onClick={() => go(1)}><IcChevronR /></button>
        </>}
        <button type="button" className="bd-wake" onClick={wake} aria-label={L('Басқару панельдерін көрсету', 'Показать панели управления')} tabIndex={showBars ? -1 : 0}><i /><i /><i /></button>
        <aside className={`bd-notes${notes ? ' bd-notes--open' : ''}`} aria-label={L('Сабақ сценарийі', 'Сценарий урока')} aria-hidden={!notes} inert={!notes}>
          <div className="bd-live__head"><b>{L('Мұғалім жазбасы', 'Заметки учителя')}</b><button className="bd-x" type="button" onClick={() => setNotes(false)} aria-label={L('Жабу', 'Закрыть')}><IcClose /></button></div>
          {onDeck && deck && (deck.slides[i] as { notes?: string }).notes && <><h3>{L('Осы слайдқа', 'К этому слайду')}</h3><p>{(deck.slides[i] as { notes?: string }).notes}</p></>}
          {stages.length ? stages.map((st, k) => (
            <div key={k}>
              <h3>{st.stage} · {st.min} мин</h3><p><b>{st.sub}</b></p>
              {st.teacher.map((t, j) => <p key={j}>{t}</p>)}
            </div>
          )) : <p>{L('Бұл сабақтың сценарийі жоқ.', 'Сценария этого урока нет.')}</p>}
        </aside>
        {livePanel?.({ open: liveOpen, onClose: () => setLiveOpen(false), deck: onDeck ? deck : null, at: i, onNames: setNames, big: joinBig, setBig: setJoinBig })}
        <PathBar c={ls} hidden={showBars} onOpen={() => { setPathOpen(true); setNotes(false); setLiveOpen(false); }} />
        <PathPanel open={pathOpen} onClose={() => setPathOpen(false)} c={ls} deck={deck} slide={idx.pres} site={site} skip={skip} onSkip={(k) => { skips.current.add(k); setSkipN((x) => x + 1); }} onSlide={(k) => { slideTo(k); }} onAct={act} game={data.game} />
        {data.game?.on && !gameSeen && ls.run && ls.stage === workOf(ls.way) && !ls.show && !pathOpen && (
          <div className={`ls-game${full && showBars ? ' ls-game--up' : ''}`}><a href={data.game.url} onClick={seeGame}><small>{L('Ойын уақыты', 'Время игры')}</small><b>{L(...data.game.name)}</b></a><button type="button" onClick={seeGame} aria-label={L('Ұсынысты жабу', 'Закрыть предложение')}><IcClose /></button></div>
        )}
        {ls.run && ls.run.mode !== 'hand' && slideQ.length > 0 && !ls.show && !pathOpen && <button type="button" className={`ls-ask${full && showBars ? ' ls-ask--up' : ''}`} onClick={askSlide}>{L('Сыныптан жауап алу', 'Собрать ответы класса')}</button>}
      </main>

      <div className="bd-dock" ref={barRef}>
        {tool !== 'hand' && (
          <div className="bd-penrow"><div className="bd-pen" role="group" aria-label={L('Қалам', 'Перо')}>
            {PENS.map((p) => (onScene && p[0] === '#111111' ? ['#FFFFFF', 'Ақ', 'Белое'] as const : p)).map(([c, nk, nr]) => { const n = L(`${nk} қалам`, `${nr} перо`); return (
              <button key={c} className="bd-ib bd-col" type="button" aria-pressed={tool === 'pen' && color === c} onClick={() => setTool('pen', c)} aria-label={n}><span className="bd-dot" style={{ background: c }} /></button>
            ); })}
            <button className="bd-ib" type="button" aria-pressed={tool === 'hl'} onClick={() => setTool('hl')} aria-label={L('Маркер', 'Маркер')} title={L('Маркер', 'Маркер')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 4l5 5-9 9H6v-5z" /><path d="M4 21h16" stroke="#FFD60A" strokeWidth="3" /></svg>
            </button>
            <button className="bd-ib" type="button" aria-pressed={tool === 'erase'} onClick={() => setTool('erase')} aria-label={L('Өшіргіш', 'Ластик')} title={L('Өшіргіш', 'Ластик')}>{S('M16 3l5 5-11 11H5l-2-2zM9 21h12')}</button>
            <i className="bd-sep" aria-hidden />
            <button className="bd-ib" type="button" onClick={undo} aria-label={L('Болдырмау', 'Отменить')} title={L('Болдырмау', 'Отменить')}>{S('M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3')}</button>
            <button className="bd-ib" type="button" onClick={clear} aria-label={L('Бетті тазалау', 'Очистить')} title={L('Бетті тазалау', 'Очистить')}>{S('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3')}</button>
            <button className="bd-ib" type="button" onClick={() => setTool('hand')} aria-label={L('Қаламды қою', 'Убрать перо')} title={L('Қаламды қою', 'Убрать перо')}><IcClose /></button>
          </div></div>
        )}
        <div className="bd-dock__a">
          {back}
          {ls.run ? <StageBtn c={ls} open={pathOpen} onClick={() => setPathOpen(!pathOpen)} />
            : (deck || ls.way.length > 0) && <button type="button" className="ls-open" onClick={() => setCard('start')}>{L('Сабақты бастау', 'Начать урок')}</button>}
        </div>
        <div className="bd-pager" role="group" aria-label={L('Беттер', 'Страницы')}>
          {(paged || onScene) && <>
            <button className="bd-ib" type="button" aria-label={L('Артқа', 'Назад')} disabled={i === 0 && (!onDeck || step === 0)} onClick={() => go(-1)}><IcChevronL /></button>
            <span className="tabular"><b>{i + 1} / {total}</b>{onDeck && maxStep > 0 && <span className="bd-steps" aria-hidden>{Array.from({ length: maxStep }, (_, k) => <i key={k} className={k < step ? 'on' : ''} />)}</span>}</span>
            <button className="bd-ib" type="button" aria-label={L('Алға', 'Далее')} disabled={i >= total - 1 && (!onDeck || step >= maxStep)} onClick={() => go(1)}><IcChevronR /></button>
          </>}
        </div>
        <div className="bd-kit" role="group" aria-label={L('Тақта құралдары', 'Инструменты доски')}>
          <div className="bd-menu">
            <button className="bd-tb bd-tb--menu" type="button" data-menu="src" aria-haspopup="menu" aria-expanded={menu === 'src'} onClick={() => toggle('src')} title={L('Экранда не көрсету керек', 'Что показать на экране')}>{S(now[2])}<span>{L('Көрсету', 'Показать')}</span></button>
            {menu === 'src' && <div className="bd-pop2 bd-pop2--list" role="menu">
              {SRC.map(([k, label, d]) => <button key={k} type="button" role="menuitemradio" aria-checked={k === src} className="bd-more__item" onClick={() => show(k)}>{S(d)}<span>{label}</span></button>)}
            </div>}
          </div>
          {star && <button className="bd-tb" type="button" aria-pressed={src === star[0]} onClick={() => show(src === star[0] && pages.pres.length ? 'pres' : star[0])}>{S(star[2])}<span>{star[0] === 'scene' ? L('Сахна', 'Сцена') : star[1]}</span></button>}
          <button className="bd-tb" type="button" aria-pressed={tool !== 'hand'} onClick={() => setTool(tool === 'hand' ? 'pen' : 'hand')}>{S('M4 20l1-5L16 4l4 4L9 19z')}<span>{L('Қалам', 'Перо')}</span></button>
          {data.game && <a className="bd-tb" href={data.game.url}>{S('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01')}<span>{L('Ойын', 'Игра')}</span></a>}
          {src === 'lab' && data.labTask && <a className="bd-tb" href={data.labTask} target="_blank" rel="noreferrer">{PHONE}<span>{L('Сыныпқа беру', 'Дать классу')}</span></a>}
          <button className="bd-tb" type="button" onClick={() => setPop('timer')}>{S('M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2.5M9 2h6')}<span>Таймер</span></button>
          <button className="bd-tb" type="button" onClick={() => setPop('pick')} title={L('Кездейсоқ оқушы', 'Случайный ученик')}>{S('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 7 0 0 1 14 0')}<span>{L('Оқушы', 'Ученик')}</span></button>
          {livePanel && (names.length > 0 || site?.room.s) && <button className="bd-tb bd-ib--badge" type="button" aria-pressed={liveOpen} onClick={() => { setLiveOpen(!liveOpen); setNotes(false); }}>{PHONE}<span>{L('Телефон', 'Телефоны')}</span>{names.length > 0 && <em>{names.length}</em>}</button>}
          <div className="bd-menu">
            <button className="bd-tb bd-tb--menu" type="button" data-menu="more" aria-haspopup="menu" aria-expanded={menu === 'more'} onClick={() => toggle('more')}>{S('M5 12h.01M12 12h.01M19 12h.01')}<span>{L('Тағы', 'Ещё')}</span></button>
            {/* мәзір жабық тұрса да DOM-да қалады: ЖИ-көмекшінің терезесі соның ішінде */}
            <div className={`bd-pop2${menu === 'more' ? '' : ' bd-pop2--off'}`} role="menu" aria-label={L('Қосымша құралдар', 'Дополнительные инструменты')}>
              <p className="bd-pop2__ttl"><small>{L(`${grade}-сынып`, `${grade} класс`)} · №{lesson.disp}</small><b>{lesson.topic}</b></p>
              <div className="bd-pop2__grid" onClick={(e) => { if ((e.target as HTMLElement).closest('.bd-tb')) setMenu(null); }}>
                {livePanel && <button className="bd-tb" type="button" role="menuitem" onClick={() => { setLiveOpen(true); setNotes(false); }}>{PHONE}<span>{L('Телефонмен жауап', 'Ответы с телефона')}</span></button>}
                {site?.online && <button className="bd-tb" type="button" role="menuitem" onClick={() => act('remote')}>{S('M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 7v3M10.5 8.5h3M10.5 15h3')}<span>{site.remote.on ? L('Пульт қосулы', 'Пульт подключён') : L('Телефонды пульт ету', 'Телефон как пульт')}</span></button>}
                <button className="bd-tb" type="button" role="menuitem" onClick={() => { setNotes(!notes); setLiveOpen(false); }}>{S('M5 4h14v16H5zM9 8h6M9 12h6M9 16h4')}<span>{L('Мұғалім жазбасы', 'Заметки учителя')}</span></button>
                {aiTool}
                <button className="bd-tb" type="button" role="menuitem" onClick={toggleFs}>{S('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')}<span>{fs ? L('Терезеге қайту', 'Свернуть окно') : L('Толық экран', 'Полный экран')}</span></button>
                <button className="bd-tb" type="button" role="menuitem" onClick={() => setDark(true)}>{S('M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z')}<span>{L('Экранды қарайту', 'Затемнить экран')}</span></button>
                {deck && src === 'pres' && <button className="bd-tb" type="button" role="menuitem" onClick={(e) => { e.stopPropagation(); cycleTheme(); }}>{S('M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-.6-1.6 0-2.4c.5-.7 1.4-.6 2.6-.6A4.4 4.4 0 0 0 21 11.6C21 6.8 17 3 12 3zM7.5 11h.01M10.5 7.5h.01M15 8h.01')}<span>{L('Стиль', 'Стиль')}: {themeName(theme)}</span></button>}
              </div>
              <div className="bd-more__row"><span>{L('Батырма өлшемі', 'Размер кнопок')}</span>
                <div className="bd-zoom"><button type="button" onClick={() => setZoom(zoom - 0.1)} disabled={zoom <= 1} aria-label={L('Кішірейту', 'Уменьшить')}>A−</button><b className="tabular">{Math.round(zoom * 100)}%</b><button type="button" onClick={() => setZoom(zoom + 0.1)} disabled={zoom >= 1.5} aria-label={L('Үлкейту', 'Увеличить')}>A+</button></div>
              </div>
              <label className="bd-more__row"><span>{L('Батырмаларды жасырып тұру', 'Скрывать кнопки')}<small>{L('Экранның төменгі жиегін басқанда шығады', 'Появляются по касанию нижнего края')}</small></span><input type="checkbox" role="switch" checked={full} onChange={(e) => { setFull(e.target.checked); setMenu(null); wake(); }} /></label>
            </div>
          </div>
        </div>
      </div>

      <Picker open={pop === 'pick'} onClose={() => setPop(null)} grade={grade} names={names} />
      <Timer open={pop === 'timer'} onClose={() => setPop(null)} cmd={timerCmd} />
      {ls.show && <Show c={ls} mode={ls.run?.mode || 'hand'} remoteOn={!!remote?.on} />}
      {card === 'start' && <StartCard topic={lesson.topic} grade={grade} site={site} onClose={() => setCard(null)} onStart={(o) => { ls.start(o); skips.current.clear(); setCard(null); if (o.mode === 'phone') { if (site?.room.hist.length) void site.room.start().then((ok) => ok && setJoinBig(true)); else act('join'); } else if (o.mode === 'card' && !remote?.on) setCard('remote'); }} />}
      {card === 'game' && <GameCard c={ls} deck={deck} onClose={() => setCard(null)} />}
      {card === 'home' && site && <HomeCard classId={ls.run?.classId || sum?.classId || null} deck={deck} site={site} onClose={() => setCard(null)} />}
      {card === 'remote' && site && <RemotePair site={site} cards={ls.run?.mode === 'card'} onClose={() => setCard(null)} />}
      {sum && !card && <Summary data={sum.data} saved={sum.saved} site={site} onHome={() => setCard('home')} onClose={() => setSum(null)} />}
    </div>
  );
}

function Pop({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className="bd-pop" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <h2>{title}</h2>{children}
    </dialog>
  );
}

/* кездейсоқ оқушы: барлығы шыққанша қайталанбайды */
function Picker({ open, onClose, grade, names }: { open: boolean; onClose: () => void; grade: number; names: string[] }) {
  if (names.length >= 2) return <NamePicker open={open} onClose={onClose} names={names} />;
  return <NumberPicker open={open} onClose={onClose} grade={grade} />;
}

/* сабаққа телефоннан қосылған оқушылардың аты бойынша: барлығы шыққанша қайталанбайды */
function NamePicker({ open, onClose, names }: { open: boolean; onClose: () => void; names: string[] }) {
  const [bag, setBag] = useState<string[]>([]);
  const [shown, setShown] = useState('?');
  const [rolling, setRolling] = useState(false);
  const pick = () => {
    const b = bag.length ? [...bag] : [...names];
    const p = b.splice(Math.floor(Math.random() * b.length), 1)[0];
    setBag(b);
    if (reduce) return setShown(p);
    setRolling(true); let k = 0;
    const t = setInterval(() => { setShown(names[Math.floor(Math.random() * names.length)]); if (++k > 12) { clearInterval(t); setRolling(false); setShown(p); } }, 80);
  };
  return (
    <Pop open={open} onClose={onClose} title={L('Кездейсоқ оқушы', 'Случайный ученик')}>
      <div className={`bd-big bd-big--name${rolling ? ' bd-big--roll' : ''}`}>{shown}</div>
      <small>{L('Қалды', 'Осталось')}: {bag.length || names.length} · {L('сабаққа қосылғандар ішінен', 'из подключившихся к уроку')}</small>
      <div className="bd-row"><button className="bd-pill" type="button" onClick={pick} disabled={rolling}>{L('Таңдау', 'Выбрать')}</button><button className="bd-pill bd-pill--ghost" type="button" onClick={onClose}>{L('Жабу', 'Закрыть')}</button></div>
    </Pop>
  );
}

function NumberPicker({ open, onClose, grade }: { open: boolean; onClose: () => void; grade: number }) {
  const key = `fs-pick-${grade}`;
  const [size, setSize] = useState(() => +store.get(key, '25') || 25);
  const [bag, setBag] = useState<number[]>([]);
  const [shown, setShown] = useState<string>('?');
  const [rolling, setRolling] = useState(false);
  const fresh = (n: number) => Array.from({ length: n }, (_, k) => k + 1);
  useEffect(() => { if (open && !bag.length) setBag(fresh(size)); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const resize = (v: number) => { const n = Math.max(2, Math.min(45, v || 25)); setSize(n); store.set(key, String(n)); setBag(fresh(n)); setShown('?'); };
  const pick = () => {
    const b = bag.length ? [...bag] : fresh(size);
    const p = b.splice(Math.floor(Math.random() * b.length), 1)[0];
    setBag(b);
    if (reduce) return setShown(String(p));
    setRolling(true); let k = 0;
    const t = setInterval(() => { setShown(String(1 + Math.floor(Math.random() * size))); if (++k > 12) { clearInterval(t); setRolling(false); setShown(String(p)); } }, 70);
  };
  return (
    <Pop open={open} onClose={onClose} title={L('Кездейсоқ оқушы', 'Случайный ученик')}>
      <div className={`bd-big${rolling ? ' bd-big--roll' : ''}`}>{shown}</div>
      <small>{L('Қалды', 'Осталось')}: {bag.length}</small>
      <div className="bd-row"><label>{L('Сыныпта', 'В классе')} <input type="number" min={2} max={45} inputMode="numeric" defaultValue={size} onChange={(e) => resize(+e.target.value)} /> {L('оқушы', 'учеников')}</label></div>
      <div className="bd-row"><button className="bd-pill" type="button" onClick={pick} disabled={rolling}>{L('Таңдау', 'Выбрать')}</button><button className="bd-pill bd-pill--ghost" type="button" onClick={onClose}>{L('Жабу', 'Закрыть')}</button></div>
    </Pop>
  );
}

function Timer({ open, onClose, cmd }: { open: boolean; onClose: () => void; cmd: { s: number; k: number } | null }) {
  const [end, setEnd] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!end) return; const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, [end]);
  useEffect(() => { if (!cmd) return; setNow(Date.now()); setEnd(cmd.s ? Date.now() + cmd.s * 1000 : 0); }, [cmd?.k]); // eslint-disable-line react-hooks/exhaustive-deps
  const l = (end - now) / 1000, over = !!end && l <= 0;
  const start = (sec: number) => { setNow(Date.now()); setEnd(Date.now() + sec * 1000); };
  return (
    <>
      <Pop open={open} onClose={onClose} title={L('Таймер', 'Таймер')}>
        <div className="bd-chips">{[1, 2, 3, 5, 10].map((m) => <button key={m} type="button" onClick={() => { onClose(); start(m * 60); }}>{m} мин</button>)}</div>
        <div className="bd-row"><button className="bd-pill bd-pill--ghost" type="button" onClick={onClose}>{L('Жабу', 'Закрыть')}</button></div>
      </Pop>
      {end > 0 && (
        <div className={`bd-tbig${over ? ' bd-tbig--end' : ''}`}>
          <div className="bd-big">{mmss(Math.max(0, Math.ceil(l)))}</div>
          <div className="bd-row">
            <button className="bd-pill bd-pill--ghost" type="button" onClick={() => (over ? start(60) : setEnd(end + 60000))}>+1 мин</button>
            <button className="bd-pill" type="button" onClick={() => setEnd(0)}>{L('Жабу', 'Закрыть')}</button>
          </div>
        </div>
      )}
    </>
  );
}
