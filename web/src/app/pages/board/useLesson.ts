import { useEffect, useMemo, useRef, useState } from 'react';
import type { DeckData } from '../../deck/types';
import type { PathStage } from '../../lib/data';
import type { Room } from '../../lib/room';
import type { RemoteHost } from '../../lib/remote';
import type { ClassRow } from '../../lib/school';
import {
  TEAM_COLORS, answerOf, buildReport, makeTeams, peopleOf, stageAt, stageByTime, teamScore, wayOf,
  type CardAnswers, type ReportData, type Student, type Team,
} from '../../lib/lesson';
import type { LiveQuestion, SlideQ } from '../../lib/question';

/* Сабақ барысы: уақыт, кезеңдер, сұрақтар, командалар. Бәрі осы бетте сақталады (бет жаңарса да жалғасады).
   Сайттан тыс (флешка) site болмайды: жол, таймер, сұрақ көрсету онсыз да жұмыс істейді. */

/** Сайтта ғана бар мүмкіндіктер (телефондар, пульт, сыныптар, қорытынды, үй тапсырмасы) */
export interface SiteTools {
  v: string; n: number; classes: ClassRow[]; warm: SlideQ[]; room: Room; remote: RemoteHost; online: boolean; autostart: boolean;
  saveReport: (r: { class_id: string | null; started_at: string; ended_at: string; data: ReportData }) => Promise<boolean>;
  makeHomework: (h: { class_id: string | null; note: string; due: string; qs: SlideQ[] }) => Promise<string>;
}
export type Mode = 'phone' | 'card' | 'hand';
export interface Run { start: number; dur: number; classId: string | null; mode: Mode; asked: AskedQ[]; cards: CardAnswers; teams: Team[] | null; spent: number[] }
export type AskedQ = LiveQuestion & { src: string };
export interface ShowState { kind: string; qs: SlideQ[]; at: number; reveal: boolean }

export function useLesson(key: string, deck: DeckData | null, path: PathStage[] | undefined, slide: number, site?: SiteTools) {
  const KEY = 'fs-run-' + key;
  const [run, setRunS] = useState<Run | null>(() => { try { const r = JSON.parse(sessionStorage.getItem(KEY) || 'null') as Run | null; return r && Date.now() - r.start < 3 * 3600e3 ? r : null; } catch { return null; } });
  const runR = useRef(run); runR.current = run;
  const setRun = (f: Run | null | ((r: Run) => Run)) => {
    const next = typeof f === 'function' ? (runR.current ? f(runR.current) : null) : f;
    runR.current = next; setRunS(next);
    try { if (next) sessionStorage.setItem(KEY, JSON.stringify(next)); else sessionStorage.removeItem(KEY); } catch { /* */ }
  };
  const [show, setShow] = useState<ShowState | null>(null);
  const showR = useRef(show); showR.current = show;
  // сабақ режимі басталмай қойылған сұрақтардың карточкалары
  const [free, setFree] = useState<CardAnswers>({});
  const [now, setNow] = useState(Date.now());
  const way = useMemo(() => wayOf(path, deck, run?.dur || 45), [path, deck, run?.dur]);
  const stage = stageAt(way, slide), stageR = useRef(stage); stageR.current = stage;

  // уақыт: әр секунд; кезеңдердің нақты ұзақтығы — 5 секунд сайын
  useEffect(() => {
    if (!run) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000); let was = Date.now();
    const m = setInterval(() => { const d = (Date.now() - was) / 1000; was = Date.now(); setRun((r) => { const spent = [...r.spent]; spent[stageR.current] = (spent[stageR.current] || 0) + d; return { ...r, spent }; }); }, 5000);
    return () => { clearInterval(t); clearInterval(m); };
  }, [run?.start]); // eslint-disable-line react-hooks/exhaustive-deps

  const min = run ? (now - run.start) / 60000 : 0;
  const w = way[stage];
  /** кезеңнің соңына дейін қалған минут (теріс — жоспардан кеш) */
  const left = w ? w.to - min : 0;
  const plan = stageByTime(way, min);
  const late = run && w && min > w.to ? Math.floor(min - w.to) : 0;

  /* адамдар мен жауаптар */
  const room = site?.room;
  const list: Student[] = (run?.classId && site?.classes.find((c) => c.id === run.classId)?.students) || [];
  const cards = run?.cards || free;
  const people = useMemo(() => peopleOf(list, room?.people || [], cards), [list, room?.people, cards]);
  const phones = room?.answers || [];
  const asked: AskedQ[] = useMemo(() => {
    const a = run?.asked || [];
    return [...a, ...(room?.hist || []).filter((h) => !a.some((x) => x.id === h.id)).map((h) => ({ ...h, src: '' }))];
  }, [run?.asked, room?.hist]);

  /* сұрақ көрсету */
  const q = show ? show.qs[show.at] : null;
  const live = (x: SlideQ, open: boolean, reveal: boolean): LiveQuestion => { const { tag: _t, ...r } = x; return { ...r, open, reveal }; };
  const put = (x: LiveQuestion | null) => { if (room?.s) void room.put(x); };
  const openShow = (kind: string, qs: SlideQ[]) => { if (!qs.length) return; setShow({ kind, qs, at: 0, reveal: false }); put(live(qs[0], true, false)); };
  const closeShow = () => { setShow(null); put(null); };
  const goShow = (k: number) => { const s = showR.current; if (!s) return; setShow({ ...s, at: k, reveal: false }); put(live(s.qs[k], true, false)); };
  /** Келесі қадам: жауапты ашу → келесі сұрақ → жабу */
  const advance = () => {
    const s = showR.current; if (!s) return;
    const x = s.qs[s.at];
    if (!s.reveal) {
      setShow({ ...s, reveal: true });
      const y = live(x, false, true); put(y);
      setRun((r) => (r.asked.some((z) => z.id === y.id) ? r : { ...r, asked: [...r.asked, { ...y, src: s.kind }] }));
    } else if (s.at < s.qs.length - 1) goShow(s.at + 1); else closeShow();
  };
  const back = () => { const s = showR.current; if (s && s.at > 0) goShow(s.at - 1); };
  const addCards = (qid: string, a: [number, string][]) => {
    const s = showR.current; if (!s || s.reveal || s.qs[s.at].id !== qid) return;
    const add = (c: CardAnswers) => ({ ...c, [qid]: { ...c[qid], ...Object.fromEntries(a) } });
    if (runR.current) setRun((r) => ({ ...r, cards: add(r.cards) })); else setFree(add);
  };
  const got = q ? people.filter((p) => answerOf(p, live(q, true, false), phones, cards) !== null) : [];

  /* командалар */
  const teams = run?.teams || null;
  const scores = useMemo(() => teams?.map((t) => teamScore(t, asked.filter((x) => x.src === 'game'), people, phones, cards)) || [], [teams, asked, people, phones, cards]);
  // Жарыста жауап ашылғанда команда ұпайлары оқушылардың телефонына да барады
  useEffect(() => {
    const s = showR.current;
    if (!s?.reveal || s.kind !== 'game' || !teams || !room?.s) return;
    const who: Record<string, number> = {};
    teams.forEach((t, i) => people.forEach((p) => { if (t.ids.includes(p.id)) p.phone?.forEach((id) => { who[id] = i; }); }));
    put({ ...live(s.qs[s.at], false, true), race: { teams: teams.map((t, i) => [t.name, scores[i], TEAM_COLORS[i]]), who } });
  }, [show?.at, show?.reveal, scores.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const setTeams = (n: number) => setRun((r) => ({ ...r, teams: n ? makeTeams(n, people) : null }));
  const bonus = (k: number, d: number) => setRun((r) => ({ ...r, teams: r.teams?.map((t, i) => (i === k ? { ...t, bonus: t.bonus + d } : t)) || null }));

  const start = (o: { dur: number; classId: string | null; mode: Mode }) => { setFree({}); setRun({ start: Date.now(), ...o, asked: [], cards: {}, teams: null, spent: [] }); };
  const report = (): ReportData => ({
    ...buildReport(asked, people, phones, cards),
    stages: way.map((x, i) => ({ s: x.s, plan: Math.round(x.to - x.from), real: Math.round((run?.spent[i] || 0) / 60) })),
    ...(teams ? { teams: teams.map((t, i) => ({ name: t.name, score: scores[i] })) } : {}),
  });
  return { run, way, stage, plan, min, left, late, people, phones, cards, asked, list, show, q, got, openShow, closeShow, advance, back, addCards, teams, scores, setTeams, bonus, start, end: () => setRun(null), report, live };
}
export type LessonCtl = ReturnType<typeof useLesson>;
