import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Play, RotateCcw, Trophy, Trash2, Lightbulb } from 'lucide-react';
import Board from './Board';
const Board3D = lazy(() => import('./Board3D'));

const hasWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};
import BlockEditor, { stripIds } from './BlockEditor';
import { toC, toPython } from './codegen';
import CodeEditor from './CodeEditor';
import { parseProgram } from '../../../shared/game/lang';
import { getLevel } from '../../../shared/game/levels';
import { BATTERIES, BLOCK_WEIGHT, DRIVE_DEFAULTS, PARTS, countBlocks, formatTime, minimalVehicle, neededParts, normalizeVehicle, partsCost, simulate, totalOf, validateProgram, type Node, type PartKey, type SimResult, type Vehicle } from '../../../shared/game/engine';
import { COND_DOCS } from './commands';
import LevelPicker, { nextId } from './LevelPicker';
import Garage from './Garage';
import ShareButton from '../ShareButton';
import AdminAlerts from './AdminAlerts';
import HowToPlay from './HowToPlay';
import DifficultyPicker from './DifficultyPicker';
import { challengeUrl, readChallenge, MODES, type Mode } from '../../lib/share';
import { getVisitorNumber } from '../../lib/visits';
import { fetchBoard, removeEntry, submitRun, type BoardData, type SubmitResult } from '../../lib/game';

const NICK_KEY = 'arena_nick';
const AUTOPOST_KEY = 'arena_autopost';
const LEVEL_KEY = 'arena_level';
const CODE_KEY = 'arena_code_v1';
const DONE_KEY = 'arena_done_v1';
const MODE_KEY = 'arena_mode';
const VEHICLE_KEY = 'arena_vehicle_v1';
const DEFAULT_VEHICLE: Vehicle = { gripper: false, plow: false, ir: false, ultrasonic: false, line: false, color: false, turbo: false, ...DRIVE_DEFAULTS, wired: false, wiring: {} };

const loadJson = <T,>(key: string, fallback: T): T => {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') };
  } catch {
    return fallback;
  }
};
const PROG_KEY = 'arena_programs_v1';

const loadPrograms = (): Record<string, Node[]> => {
  try {
    return JSON.parse(localStorage.getItem(PROG_KEY) || '{}');
  } catch {
    return {};
  }
};

const REASONS: Record<string, string> = {
  unfinished: 'The program ended before reaching the goal.',
  noGripper: 'The robot reached a pick up / put down block, but there is no Gripper on the vehicle.',
  noDrive: 'The motors never turned: the motor driver is not wired correctly.',
  miswired: 'The robot stopped at a part that is wired wrong, so it did nothing.',
  noPower: 'The battery ran flat before the job was done.',
  noSensor: 'The robot reached an "if" or "repeat until" block that needs a sensor you have not fitted.',
  budget: 'The program looped for too long without finishing.',
  tooLong: 'Too many actions without finishing.',
  invalid: 'The program contained an unknown block.',
};

interface Props {
  onExit: () => void;
}

const ArenaPage: React.FC<Props> = ({ onExit }) => {
  // A shared link (?level=c12&beat=234&from=Ama) opens that level with a challenge banner.
  const [challenge, setChallenge] = useState(() => {
    const c = readChallenge();
    return c && getLevel(c.level) ? c : null;
  });
  useEffect(() => {
    if (window.location.search) window.history.replaceState({}, '', window.location.pathname);
  }, []);
  const [mode, setModeState] = useState<Mode>(() => {
    if (challenge?.mode) return challenge.mode;
    const saved = localStorage.getItem(MODE_KEY) || '';
    return (MODES as string[]).includes(saved) ? (saved as Mode) : 'easy';
  });
  const [levelId, setLevelId] = useState(() => {
    if (challenge) return challenge.level;
    const saved = localStorage.getItem(LEVEL_KEY) || 'l1';
    return getLevel(saved) ? saved : 'l1';
  });
  const level = useMemo(() => getLevel(levelId) ?? getLevel('l1')!, [levelId]);
  const [done, setDone] = useState<Record<string, number>>(() => loadJson(DONE_KEY, {}));
  const [chosen, setChosen] = useState<Vehicle>(() => ({ ...DEFAULT_VEHICLE, ...loadJson<Partial<Vehicle>>(VEHICLE_KEY, {}), sensor: undefined } as Vehicle));
  const needs = useMemo(() => neededParts(level), [level]);
  useEffect(() => localStorage.setItem(LEVEL_KEY, levelId), [levelId]);
  const [programs, setPrograms] = useState<Record<string, Node[]>>(loadPrograms);
  const program = programs[level.id] || [];
  const [target, setTarget] = useState('root');
  const [tab, setTab] = useState<'blocks' | 'python' | 'c'>(() => (localStorage.getItem('arena_tab') as 'blocks' | 'python' | 'c') || 'blocks');
  const [codes, setCodes] = useState<Record<string, { python?: string; c?: string }>>(() => loadJson(CODE_KEY, {}));
  useEffect(() => localStorage.setItem('arena_tab', tab), [tab]);

  const [result, setResult] = useState<SimResult | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [view3d, setView3d] = useState(() => localStorage.getItem('arena_view') !== '2d' && hasWebGL());

  const [board, setBoard] = useState<BoardData | null>(null);
  const [nick, setNick] = useState(() => localStorage.getItem(NICK_KEY) || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmitResult | null>(null);
  const changeMode = (m: Mode) => {
    setModeState(m);
    localStorage.setItem(MODE_KEY, m);
    setResult(null);
    setFinished(false);
    setStepIdx(0);
    setPlaying(false);
    setSubmitted(null);
  };
  const [autoPost, setAutoPost] = useState(() => localStorage.getItem(AUTOPOST_KEY) === '1');
  const autoDone = useRef<unknown>(null);
  // No nickname typed: post as "Visitor 1042" (this browser's own number).
  const visitorName = useMemo(() => `Visitor ${getVisitorNumber()}`, []);
  const typedNick = nick.trim();
  const effectiveNick = typedNick ? typedNick : visitorName;
  const nickOk = /^[A-Za-z0-9_\- ]{2,16}$/.test(effectiveNick);
  const [isAdmin, setIsAdmin] = useState(() => !!sessionStorage.getItem('admin_token'));
  const [error, setError] = useState('');
  const timer = useRef<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const jumpToEditor = () => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  useEffect(() => {
    const on = () => setIsAdmin(!!sessionStorage.getItem('admin_token'));
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  const loadBoard = useCallback(() => {
    fetchBoard(level.id, mode).then((b) => {
      if (b) return setBoard(b);
      // API unreachable (local dev or outage): fall back to the reference par run.
      const par = simulate(level, level.par);
      setBoard({ configured: false, top: [], total: 0, record: { nick: 'PAR', time: par.time, blocks: par.blocks, parts: par.parts, score: par.score, par: true } });
    });
  }, [level, mode]);

  useEffect(() => {
    setResult(null);
    setStepIdx(0);
    setPlaying(false);
    setFinished(false);
    setSubmitted(null);
    setError('');
    setTarget('root');
    setBoard(null);
    loadBoard();
  }, [level, loadBoard]);

  const text = tab === 'blocks' ? '' : codes[levelId]?.[tab] ?? '';
  const parsed = useMemo(() => (tab === 'blocks' ? null : parseProgram(tab, text)), [tab, text]);
  const parseError = parsed && parsed.error ? parsed.error : null;
  const activeProgram: Node[] = tab === 'blocks' ? stripIds(program) : parsed && parsed.program ? parsed.program : [];
  // Easy: the parts this program needs are fitted for you (turbo is still your choice).
  // Hard: only what you chose, and weight and battery matter. Extreme: Hard, and you wire every part.
  const rawVehicle = mode === 'easy' ? normalizeVehicle({ ...minimalVehicle(level, activeProgram), turbo: chosen.turbo }) : { ...chosen, wired: mode === 'extreme' };
  const vKey = JSON.stringify(rawVehicle);
  const vehicle = useMemo(() => JSON.parse(vKey) as Vehicle, [vKey]); // stable identity, so the 3D robot is not rebuilt every render
  const dk = (id: string) => (mode === 'easy' ? id : `${mode}:${id}`);
  const doneView = useMemo(
    () => Object.fromEntries(Object.entries(done).filter(([k]) => (mode === 'easy' ? !k.includes(':') : k.startsWith(`${mode}:`))).map(([k, v]) => [k.replace(/^[a-z]+:/, ''), v])),
    [done, mode],
  );

  const setText = (v: string) => {
    if (tab === 'blocks') return;
    const next = { ...codes, [levelId]: { ...codes[levelId], [tab]: v } };
    setCodes(next);
    localStorage.setItem(CODE_KEY, JSON.stringify(next));
    setResult(null);
    setStepIdx(0);
    setPlaying(false);
    setFinished(false);
    setSubmitted(null);
    setError('');
  };
  const fillFromBlocks = () => {
    if (tab === 'blocks') return;
    setText(tab === 'python' ? toPython(stripIds(program)) : toC(stripIds(program)));
  };

  const setProgram = (p: Node[]) => {
    const next = { ...programs, [level.id]: p };
    setPrograms(next);
    localStorage.setItem(PROG_KEY, JSON.stringify(next));
    // Editing invalidates any previous run.
    setResult(null);
    setStepIdx(0);
    setPlaying(false);
    setFinished(false);
    setSubmitted(null);
    setError('');
  };

  // Continuous robot angle so turns animate the short way round.
  const angles = useMemo(() => {
    if (!result) return [0];
    const a: number[] = [];
    let cur = result.steps[0].d * 90;
    a.push(cur);
    for (let i = 1; i < result.steps.length; i++) {
      const target = result.steps[i].d * 90;
      let diff = ((target - cur) % 360 + 360) % 360;
      if (diff > 180) diff -= 360;
      cur += diff;
      a.push(cur);
    }
    return a;
  }, [result]);

  const startStep = useMemo(() => {
    const idle = simulate(level, []);
    return idle.steps[0];
  }, [level]);

  // A finished run belongs to the level it was run on. For one render after a level switch the old
  // result is still in state, so only use it when its shape matches the current level.
  const fits = !!result && result.steps[0]?.items.length === startStep.items.length && (result.steps[0]?.crates?.length ?? 0) === (startStep.crates?.length ?? 0);
  const step = result && fits ? result.steps[Math.min(stepIdx, result.steps.length - 1)] : startStep;
  const angle = result && fits ? angles[Math.min(stepIdx, angles.length - 1)] : startStep.d * 90;

  useEffect(() => {
    if (!playing || !result) return;
    timer.current = window.setInterval(() => {
      setStepIdx((i) => {
        if (i >= result.steps.length - 1) {
          setPlaying(false);
          setFinished(true);
          return i;
        }
        return i + 1;
      });
    }, 340 / speed);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing, result, speed]);

  const run = () => {
    if (parseError) return setError(`Line ${parseError.line}: ${parseError.message}`);
    const bad = validateProgram(activeProgram); // structure only; missing parts show up as a visible failure
    if (bad) return setError(bad);
    if (activeProgram.length === 0) return setError(tab === 'blocks' ? 'Add some blocks first.' : 'Write some code first.');
    setError('');
    setSubmitted(null);
    const r = simulate(level, activeProgram, vehicle);
    setResult(r);
    setStepIdx(0);
    setFinished(false);
    setPlaying(true);
    if (window.innerWidth < 1024) boardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const reset = () => {
    setPlaying(false);
    setResult(null);
    setStepIdx(0);
    setFinished(false);
    setSubmitted(null);
  };

  const submit = async () => {
    if (!result?.solved) return;
    setSubmitting(true);
    if (!isAdmin && typedNick) localStorage.setItem(NICK_KEY, typedNick);
    const res = await submitRun(level.id, effectiveNick, activeProgram, vehicle, tab === 'blocks' ? undefined : { lang: tab, code: text }, mode);
    setSubmitted(res);
    setSubmitting(false);
    loadBoard();
  };

  const record = board?.record;
  const beatsRecord = !!(result?.solved && record && result.score < record.score);
  const elapsed = (step.t / 10).toFixed(1);


  const total = result ? totalOf(result) / 10 : null;
  const live = (step.t + BLOCK_WEIGHT * countBlocks(activeProgram) + partsCost(vehicle)) / 10;
  useEffect(() => {
    if (!(finished && result?.solved)) return;
    const t = totalOf(result);
    setDone((d) => {
      if (d[dk(level.id)] && d[dk(level.id)] <= t) return d;
      const n = { ...d, [dk(level.id)]: t };
      localStorage.setItem(DONE_KEY, JSON.stringify(n));
      return n;
    });
  }, [finished, result, level.id, mode]);

  // Save automatically. Admin: any run that beats the current record is stored as Albert's record.
  // Players: only when they opted in and have a valid nickname, and only for a personal best.
  useEffect(() => {
    if (!(finished && result?.solved) || submitted || submitting || autoDone.current === result) return;
    const t = totalOf(result);
    if (isAdmin) {
      const rec = board?.record;
      if (rec && !rec.par && t >= totalOf(rec)) return;
    } else {
      if (!autoPost || !nickOk) return;
      const prev = done[dk(level.id)];
      if (prev && prev <= t) return;
    }
    autoDone.current = result;
    submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, result]);

  const status = playing ? 'Running' : finished && result ? (result.solved ? 'Cleared' : 'Not finished') : 'Ready';

  const panel = 'rounded-lg border border-white/10 bg-[#1b1c20]';

  return (
    <div className="min-h-screen bg-[#121316] pb-28 text-[#ece8df]">
      <div className="mx-auto max-w-6xl px-4 pt-5">
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <button onClick={onExit} className="mb-3 inline-flex items-center gap-1.5 text-sm text-[#ece8df]/60 hover:text-[#ece8df]">
              <ArrowLeft size={15} /> Portfolio
            </button>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Beat Albert</h1>
            <p className="mt-1 max-w-xl text-base leading-relaxed text-[#ece8df]/75">
              Give a little robot instructions so it finishes each job. The lowest score wins.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {isAdmin && (
              <span className="rounded border border-[#ff6a2b]/50 px-2 py-1 text-xs text-[#ff9a6b]">Admin: your best runs are saved as Albert's record automatically</span>
            )}
            <ShareButton
              variant="outline"
              align="right"
              label="Challenge a friend"
              title="Beat Albert"
              url={challengeUrl(level.id, { beat: record ? totalOf(record) : undefined, mode })}
              text={`Can you beat Albert's robot on "${level.name}"? ${record ? `Score to beat: ${(totalOf(record) / 10).toFixed(1)}.` : ''} Program it with blocks, Python or Arduino C.`}
              className="[&>button]:px-3 [&>button]:py-2 [&>button]:text-sm"
            />
          </div>
        </header>

        {challenge && challenge.level === level.id && (challenge.beat || challenge.from) && (
          <div role="note" className="flex items-start justify-between gap-3 rounded-xl border border-[#ff6a2b]/40 bg-[#ff6a2b]/10 px-4 py-3 text-sm">
            <p className="text-[#ece8df]/90">
              <b className="text-[#ffb08a]">{challenge.from || 'A friend'}</b> challenged you on <b>{level.name}</b>
              {challenge.beat ? <> and posted <b className="text-white">{(challenge.beat / 10).toFixed(1)}</b>. Finish with a lower score to beat it.</> : '. See how low you can score.'}
            </p>
            <button onClick={() => setChallenge(null)} aria-label="Dismiss challenge" className="shrink-0 text-[#ece8df]/60 hover:text-white">×</button>
          </div>
        )}

        {isAdmin && <AdminAlerts onOpenLevel={(id, m) => { setLevelId(id); changeMode(m); }} />}

        <HowToPlay onJump={jumpToEditor} />

        <DifficultyPicker mode={mode} onChange={changeMode} disabled={playing} />

        <LevelPicker levelId={level.id} onSelect={setLevelId} done={doneView} />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <section aria-label="Arena" className="space-y-4">
            <div ref={boardRef} className={`${panel} scroll-mt-4 p-3`}>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{level.name}</h2>
                </div>
                <div className="flex shrink-0 overflow-hidden rounded-md border border-white/15 text-xs" role="group" aria-label="View">
                  {(['3d', '2d'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => { setView3d(v === '3d'); localStorage.setItem('arena_view', v); }}
                      aria-pressed={view3d === (v === '3d')}
                      className={`px-2.5 py-1 uppercase ${view3d === (v === '3d') ? 'bg-white/15 text-white' : 'text-[#ece8df]/55'}`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mb-3 rounded-lg border border-[#ff6a2b]/30 bg-[#ff6a2b]/[0.07] p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#ffb08a]">Your job</p>
                <p className="mt-1 text-base font-medium leading-snug text-white">{level.brief}</p>
                {level.legend && level.legend.length > 0 && (
                  <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#ece8df]/90">
                    {level.legend.map((l) => (
                      <li key={l.color} className="flex items-center gap-2">
                        <span className="inline-block h-3.5 w-3.5 rounded-sm" style={{ background: { red: '#d9453a', blue: '#2f7be0', yellow: '#f2c230', green: '#3fae4a' }[l.color] }} />
                        {l.item} → {l.bin}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2.5 flex items-start gap-2 text-sm leading-snug text-[#ece8df]/80">
                  <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#ff6a2b]" />
                  <span><b className="text-[#ffb08a]">Tip:</b> {level.tip}{view3d ? ' Drag the board to look around.' : ''}</span>
                </p>
              </div>
              {view3d ? (
                <Suspense fallback={<div className="aspect-[4/3] w-full animate-pulse rounded-md bg-[#17181b]" />}>
                  <Board3D level={level} step={step} angle={angle} vehicle={vehicle} />
                </Suspense>
              ) : (
                <Board level={level} step={step} angle={angle} />
              )}
            </div>

            {error && <p role="alert" className="rounded-md border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">{error}</p>}

            {finished && result && (
              <div role="status" className={`${panel} p-4 ${result.solved ? 'border-emerald-500/40' : 'border-amber-500/40'}`}>
                {result.solved ? (
                  <>
                    <p className="text-lg font-semibold text-emerald-300">Course cleared</p>
                    <p className="mt-0.5 text-sm text-[#ece8df]/85">
                      {formatTime(result.time)} + {result.blocks} blocks = <b className="text-white">{total!.toFixed(1)} score</b>
                    </p>
                    {record && (
                      <p className="mt-1 text-sm text-[#ece8df]/65">
                        {beatsRecord
                          ? `That beats ${record.par ? 'the par run' : "Albert's record"} (${(totalOf(record) / 10).toFixed(1)}).`
                          : `${record.par ? 'Par' : "Albert's record"} is ${(totalOf(record) / 10).toFixed(1)} (${formatTime(record.time)}, ${record.blocks} blocks). Try fewer blocks or a shorter route.`}
                      </p>
                    )}

                    {nextId(level.id) && (
                      <button onClick={() => setLevelId(nextId(level.id)!)} className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#ff6a2b] px-4 py-2 text-sm font-semibold text-[#ffb08a] hover:bg-[#ff6a2b]/10">
                        Next level →
                      </button>
                    )}
                    <ShareButton
                      variant="ghost"
                      label="Challenge a friend with this score"
                      title="Beat Albert"
                      url={challengeUrl(level.id, { beat: Math.round(total! * 10), from: effectiveNick, mode })}
                      text={`I cleared "${level.name}" with a score of ${total!.toFixed(1)} in Albert's robot game. Can you beat it?`}
                      className="ml-1 mt-3 align-middle [&>button]:text-[#ffb08a]"
                    />
                    {!submitted?.saved && (
                      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-3 flex flex-wrap items-center gap-2">
                        {!isAdmin && (
                          <input
                            value={nick}
                            onChange={(e) => setNick(e.target.value)}
                            maxLength={16}
                            placeholder={`Nickname (or ${visitorName})`}
                            aria-label="Nickname"
                            className="w-52 rounded-md border border-white/20 bg-[#121316] px-3 py-2 text-sm outline-none focus:border-[#ff6a2b]"
                          />
                        )}
                        <button
                          disabled={submitting || (!isAdmin && !nickOk)}
                          className="inline-flex items-center gap-2 rounded-md bg-[#ece8df] px-4 py-2 text-sm font-semibold text-[#121316] disabled:opacity-40"
                        >
                          <Trophy size={14} /> {submitting ? 'Submitting…' : isAdmin ? 'Set my record' : 'Post to leaderboard'}
                        </button>
                      </form>
                    )}
                    {!isAdmin && (
                      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[#ece8df]/65">
                        <input
                          type="checkbox"
                          checked={autoPost}
                          onChange={(e) => { setAutoPost(e.target.checked); localStorage.setItem(AUTOPOST_KEY, e.target.checked ? '1' : '0'); }}
                          className="accent-[#ff6a2b]"
                        />
                        Post my future personal bests automatically as {effectiveNick}
                      </label>
                    )}
                    {submitted && (
                      <p className={`mt-2 text-sm ${submitted.saved ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {submitted.saved
                          ? submitted.isAdmin
                            ? 'Record saved.'
                            : `${submitted.improved ? 'Saved' : 'Your earlier run was better, so I kept that one'}. Rank #${submitted.rank}.${submitted.beatRecord ? ' You beat Albert, and he has been notified.' : ''}`
                          : submitted.detail || (submitted.configured === false ? 'The leaderboard is not switched on yet.' : 'Could not save.')}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-lg font-semibold text-amber-300">Not quite</p>
                    <p className="text-sm text-[#ece8df]/80">{REASONS[result.reason] || 'The course was not completed.'}</p>
                    {(result.missingOptions || (result.plowBumps > 0 && !vehicle.plow)) && (() => {
                      const options = (result.missingOptions || ['plow']) as PartKey[];
                      const why = options[0] === 'plow'
                        ? `The robot drove into a crate ${result.plowBumps} time${result.plowBumps === 1 ? '' : 's'} but the crate never moved. Without a Plow it just bumps.`
                        : options[0] === 'gripper'
                          ? 'It stopped on the spot, holding nothing. Look at the robot: it is facing the item and cannot grab it.'
                          : `It stopped at the block that reads "${COND_DOCS[result.faultCond || ''] || result.faultCond}". Nothing on the vehicle can sense that, so the robot cannot decide what to do next.`;
                      return (
                        <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                          <p className="font-semibold text-amber-200">
                            {options.length > 1 ? 'Missing: one of these parts' : `Missing part: ${PARTS[options[0]].label}`}
                          </p>
                          <p className="mt-1 text-[#ece8df]/80">{why}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {options.map((part) => (
                              <button
                                key={part}
                                type="button"
                                onClick={() => { const v = { ...chosen, [part]: true }; setChosen(v); localStorage.setItem(VEHICLE_KEY, JSON.stringify(v)); setResult(null); setFinished(false); setStepIdx(0); setPlaying(false); }}
                                className="rounded-md bg-[#ff6a2b] px-3 py-1.5 text-sm font-semibold text-[#121316]"
                              >
                                Add {PARTS[part].label} (+{(PARTS[part].cost / 10).toFixed(1)})
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                    {result.wireFault && (
                      <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                        <p className="font-semibold text-amber-200">Wiring problem: {result.wireFault.label}</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[#ece8df]/85">
                          {result.wireFault.problems.map((p) => (
                            <li key={p.signal}><b>{p.label}:</b> {p.msg}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => { const g = document.getElementById('garage') as HTMLDetailsElement | null; if (g) { g.open = true; g.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }}
                          className="mt-2 rounded-md bg-[#ff6a2b] px-3 py-1.5 text-sm font-semibold text-[#121316]"
                        >
                          Open the wiring
                        </button>
                      </div>
                    )}
                    {result.reason === 'noPower' && (
                      <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                        <p className="font-semibold text-amber-200">Battery flat: {result.energy.toLocaleString()} units used, the {BATTERIES[vehicle.battery].label} holds {result.rig.battery.toLocaleString()}</p>
                        <p className="mt-1 text-[#ece8df]/80">
                          Heavier vehicles, big motors and wasteful drivers drain it faster. Pick a bigger battery, a lighter build, or a more efficient driver.
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {(Object.keys(BATTERIES) as (keyof typeof BATTERIES)[]).filter((k) => BATTERIES[k].cap > result.rig.battery).map((k) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => { const v = { ...chosen, battery: k }; setChosen(v); localStorage.setItem(VEHICLE_KEY, JSON.stringify(v)); setResult(null); setFinished(false); setStepIdx(0); setPlaying(false); }}
                              className="rounded-md bg-[#ff6a2b] px-3 py-1.5 text-sm font-semibold text-[#121316]"
                            >
                              Use {BATTERIES[k].label} ({BATTERIES[k].cap.toLocaleString()} units{BATTERIES[k].cost ? `, +${(BATTERIES[k].cost / 10).toFixed(1)}` : ''})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <p className="mt-2 text-sm text-[#ece8df]/60">Edit your program and run again.</p>
                  </>
                )}
                <p className="mt-3 border-t border-white/10 pt-2 text-xs leading-relaxed text-[#ece8df]/55">
                  Battery used {result.energy.toLocaleString()} of {result.rig.battery.toLocaleString()} units ({Math.round((result.energy / result.rig.battery) * 100)}%).
                  {result.rig.slowedMoves > 0 && (
                    <span className="text-rose-300">
                      {' '}Overloaded: the motor and driver move {result.rig.capacity} g at full speed but your vehicle weighs {result.rig.mass} g, so {result.rig.slowedMoves} move{result.rig.slowedMoves === 1 ? '' : 's'} took longer.
                    </span>
                  )}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={jumpToEditor}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#ff6a2b]/50 bg-[#ff6a2b]/10 px-4 py-3 text-sm font-semibold text-[#ffb08a] lg:hidden"
            >
              Build my program ↓
            </button>
          </section>

          <section aria-label="Program and leaderboard" className="space-y-5">
            <Garage mode={mode} fitted={vehicle} chosen={chosen} needs={needs} disabled={playing} onChange={(v) => { setChosen(v); localStorage.setItem(VEHICLE_KEY, JSON.stringify(v)); setResult(null); setFinished(false); setStepIdx(0); setPlaying(false); }} />
            <div ref={editorRef} className={`${panel} scroll-mt-4 p-3`}>
              <div className="mb-3 flex items-center gap-1 text-sm" role="tablist">
                {(['blocks', 'python', 'c'] as const).map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`rounded-md px-3 py-1.5 ${tab === t ? 'bg-white/15 font-semibold text-white' : 'text-[#ece8df]/60 hover:text-[#ece8df]'}`}
                  >
                    {t === 'blocks' ? 'Blocks' : t === 'python' ? 'Python' : 'Arduino C'}
                  </button>
                ))}
                <span className="ml-auto hidden text-xs text-[#ece8df]/40 sm:inline">
                  {tab === 'blocks' ? '' : 'Same scoring as blocks'}
                </span>
              </div>
              {tab === 'blocks' ? (
                <BlockEditor program={program} onChange={setProgram} target={target} onTarget={setTarget} disabled={playing} vehicle={vehicle} />
              ) : (
                <CodeEditor lang={tab} value={text} onChange={setText} error={parseError} blocks={countBlocks(activeProgram)} disabled={playing} onFromBlocks={fillFromBlocks} />
              )}
            </div>

            <div className={`${panel} p-3`}>
              <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold">
                <Trophy size={16} className="text-[#ff6a2b]" /> Leaderboard: {level.name}
              </h2>
              {record && (
                <p className="mb-3 rounded-md border border-[#ff6a2b]/30 bg-[#ff6a2b]/5 px-3 py-2 text-sm">
                  <span className="text-[#ff9a6b]">{record.par ? 'Par run' : "Albert's record"}</span>{' '}
                  {(totalOf(record) / 10).toFixed(1)} <span className="text-[#ece8df]/50">({formatTime(record.time)}, {record.blocks} blocks)</span>
                </p>
              )}
              {board === null && <p className="text-sm text-[#ece8df]/50">Loading…</p>}
              {board && !board.configured && (
                <p className="text-sm text-[#ece8df]/60">The online leaderboard is not switched on yet. You can still play and beat the par score.</p>
              )}
              {board?.configured && board.top.length === 0 && <p className="text-sm text-[#ece8df]/60">No runs yet. Be the first.</p>}
              {board?.configured && board.top.length > 0 && (
                <ol className="space-y-1 text-sm">
                  {board.top.map((e, i) => (
                    <li key={e.nick} className={`flex items-center gap-3 rounded-md px-2 py-1.5 ${e.nick === 'ALBERT' ? 'bg-[#ff6a2b]/10 text-[#ffb08a]' : 'bg-[#121316]'}`}>
                      <span className="w-5 text-[#ece8df]/45">{i + 1}</span>
                      <span className="flex-1 truncate">{e.nick}</span>
                      <span className="font-semibold">{(totalOf(e) / 10).toFixed(1)}</span>
                      <span className="hidden w-28 text-right text-xs text-[#ece8df]/45 sm:inline">{formatTime(e.time)} · {e.blocks} blk</span>
                      {isAdmin && e.nick !== 'ALBERT' && (
                        <button
                          aria-label={`Remove ${e.nick}`}
                          onClick={async () => { if (confirm(`Remove ${e.nick} from the leaderboard?`)) { await removeEntry(level.id, e.nick, mode); loadBoard(); } }}
                          className="text-rose-400 hover:text-white"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Action bar: always on screen, so Run is never hunted for */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#121316]/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 text-xs leading-tight text-[#ece8df]/60">
            <p className="text-sm font-semibold text-[#ece8df]">{status}</p>
            <p>
              {elapsed}s · {countBlocks(activeProgram)} blocks · score {live.toFixed(1)}
            </p>
          </div>
          <button
            onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
            aria-label={`Playback speed ${speed}x. Tap to change.`}
            className="h-11 rounded-md border border-white/20 px-3 text-sm text-[#ece8df]/80"
          >
            {speed}×
          </button>
          <button onClick={reset} className="inline-flex h-11 items-center gap-1.5 rounded-md border border-white/20 px-3 text-sm text-[#ece8df]/80 hover:border-white/40">
            <RotateCcw size={15} /> <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            onClick={run}
            disabled={playing}
            className="inline-flex h-12 min-w-[7.5rem] items-center justify-center gap-2 rounded-md bg-[#ff6a2b] px-6 text-base font-bold text-[#1a0d06] shadow-[0_2px_0_#b8430f] transition active:translate-y-px active:shadow-none disabled:opacity-60"
          >
            <Play size={17} fill="currentColor" /> Run
          </button>
        </div>
      </div>
    </div>
  );
};

export default ArenaPage;
