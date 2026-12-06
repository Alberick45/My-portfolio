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
import { LEVELS } from '../../../shared/game/levels';
import { countBlocks, formatTime, simulate, validateProgram, type Node, type SimResult } from '../../../shared/game/engine';
import { fetchBoard, removeEntry, submitRun, type BoardData, type SubmitResult } from '../../lib/game';

const NICK_KEY = 'arena_nick';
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
  budget: 'The program looped for too long without finishing.',
  tooLong: 'Too many actions without finishing.',
  invalid: 'The program contained an unknown block.',
};

interface Props {
  onExit: () => void;
}

const ArenaPage: React.FC<Props> = ({ onExit }) => {
  const [levelIdx, setLevelIdx] = useState(0);
  const level = LEVELS[levelIdx];
  const [programs, setPrograms] = useState<Record<string, Node[]>>(loadPrograms);
  const program = programs[level.id] || [];
  const [target, setTarget] = useState('root');
  const [tab, setTab] = useState<'blocks' | 'python' | 'c'>('blocks');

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
  const [isAdmin, setIsAdmin] = useState(() => !!sessionStorage.getItem('admin_token'));
  const [error, setError] = useState('');
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const on = () => setIsAdmin(!!sessionStorage.getItem('admin_token'));
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  const loadBoard = useCallback(() => {
    fetchBoard(level.id).then((b) => {
      if (b) return setBoard(b);
      // API unreachable (local dev or outage): fall back to the reference par run.
      const par = simulate(level, level.par);
      setBoard({ configured: false, top: [], total: 0, record: { nick: 'PAR', time: par.time, blocks: par.blocks, score: par.score, par: true } });
    });
  }, [level]);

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

  const step = result ? result.steps[Math.min(stepIdx, result.steps.length - 1)] : startStep;
  const angle = result ? angles[Math.min(stepIdx, angles.length - 1)] : startStep.d * 90;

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
    const bad = validateProgram(program);
    if (bad) return setError(bad);
    if (program.length === 0) return setError('Add some blocks first.');
    setError('');
    setSubmitted(null);
    const r = simulate(level, stripIds(program));
    setResult(r);
    setStepIdx(0);
    setFinished(false);
    setPlaying(true);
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
    if (!isAdmin) localStorage.setItem(NICK_KEY, nick.trim());
    const res = await submitRun(level.id, nick, stripIds(program));
    setSubmitted(res);
    setSubmitting(false);
    loadBoard();
  };

  const record = board?.record;
  const beatsRecord = !!(result?.solved && record && result.score < record.score);
  const elapsed = (step.t / 10).toFixed(1);

  const code = tab === 'python' ? toPython(stripIds(program)) : tab === 'c' ? toC(stripIds(program)) : '';

  return (
    <div className="min-h-screen bg-[#050c0b] text-[#e8dcc0]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(20,60,50,0.35),transparent_60%)]" />
      <div className="relative mx-auto max-w-6xl px-4 py-5">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <button onClick={onExit} className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] tracking-widest text-[#c9a24b] hover:text-white">
              <ArrowLeft size={13} /> BACK TO PORTFOLIO
            </button>
            <h1 className="font-serif text-2xl tracking-[0.2em] text-[#c9a24b] md:text-3xl">ARENA // BEAT ALBERT</h1>
            <p className="mt-1 max-w-xl text-sm text-[#e8dcc0]/70">
              Program the robot to finish each course. Fastest run wins; fewer blocks breaks ties. Run times are simulated, so a slow phone
              is never at a disadvantage.
            </p>
          </div>
          {isAdmin && (
            <span className="rounded border border-amber-400/50 bg-amber-500/10 px-2 py-1 font-mono text-[10px] tracking-widest text-amber-300">
              ADMIN · your runs set Albert's record
            </span>
          )}
        </header>

        <nav className="mb-4 flex flex-wrap gap-2" aria-label="Levels">
          {LEVELS.map((l, i) => (
            <button
              key={l.id}
              onClick={() => setLevelIdx(i)}
              aria-current={i === levelIdx}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] tracking-wide transition-colors ${
                i === levelIdx ? 'border-[#c9a24b] bg-[#c9a24b] font-bold text-[#0b1513]' : 'border-[#c9a24b]/40 text-[#e8dcc0]/80 hover:border-[#c9a24b]'
              }`}
            >
              {i + 1}. {l.name} <span className="opacity-60">· {l.tier}</span>
            </button>
          ))}
        </nav>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          {/* Left: arena + controls */}
          <section aria-label="Arena" className="space-y-3">
            <div className="rounded-xl border border-[#c9a24b]/40 bg-[#0b1513] p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg tracking-widest">{level.name}</h2>
                  <p className="text-sm text-[#e8dcc0]/75">{level.brief}</p>
                </div>
                <div className="flex gap-4 font-mono text-xs">
                  <span>TIME <b className="text-[#7dffc4]">{elapsed}s</b></span>
                  <span>BLOCKS <b className="text-[#7dffc4]">{countBlocks(program)}</b></span>
                </div>
              </div>
              <div className="mb-2 flex justify-end gap-1 font-mono text-[11px]" role="group" aria-label="View">
                {(['3d', '2d'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => { setView3d(v === '3d'); localStorage.setItem('arena_view', v); }}
                    aria-pressed={view3d === (v === '3d')}
                    className={`rounded border px-2 py-0.5 uppercase ${view3d === (v === '3d') ? 'border-[#7dffc4] text-[#7dffc4]' : 'border-[#c9a24b]/30 text-[#e8dcc0]/60'}`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              {view3d ? (
                <Suspense fallback={<div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-[#0b1210]" />}>
                  <Board3D level={level} step={step} angle={angle} />
                </Suspense>
              ) : (
                <Board level={level} step={step} angle={angle} />
              )}
              {view3d && <p className="mt-1 text-[10px] text-[#e8dcc0]/40">Drag to rotate · scroll to zoom</p>}
              <p className="mt-2 flex items-start gap-1.5 text-xs text-[#e8dcc0]/60">
                <Lightbulb size={13} className="mt-0.5 shrink-0 text-[#c9a24b]" /> {level.tip}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={run} className="inline-flex items-center gap-2 rounded-full bg-[#c9a24b] px-5 py-2 font-mono text-xs font-bold tracking-widest text-[#0b1513] hover:bg-[#e0bb62]">
                <Play size={14} /> RUN
              </button>
              <button onClick={reset} className="inline-flex items-center gap-2 rounded-full border border-[#c9a24b]/60 px-4 py-2 font-mono text-xs tracking-widest text-[#c9a24b] hover:bg-[#c9a24b]/10">
                <RotateCcw size={14} /> RESET
              </button>
              <div className="ml-auto flex items-center gap-1 font-mono text-[11px]">
                SPEED
                {[1, 2, 4].map((s) => (
                  <button key={s} onClick={() => setSpeed(s)} aria-pressed={speed === s} className={`rounded px-2 py-1 ${speed === s ? 'bg-[#3fb8a0] text-[#06100e]' : 'border border-[#3fb8a0]/40 text-[#3fb8a0]'}`}>
                    {s}×
                  </button>
                ))}
              </div>
            </div>

            {error && <p role="alert" className="rounded border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">{error}</p>}

            {finished && result && (
              <div role="status" className={`rounded-xl border p-4 ${result.solved ? 'border-emerald-400/50 bg-emerald-950/30' : 'border-amber-400/40 bg-amber-950/20'}`}>
                {result.solved ? (
                  <>
                    <p className="font-serif text-lg tracking-widest text-emerald-300">COURSE CLEARED</p>
                    <p className="font-mono text-sm">{formatTime(result.time)} · {result.blocks} blocks</p>
                    {record && (
                      <p className="mt-1 text-sm text-[#e8dcc0]/75">
                        {beatsRecord
                          ? `That beats ${record.par ? 'the par run' : "Albert's record"} (${formatTime(record.time)}, ${record.blocks} blocks)!`
                          : `${record.par ? 'Par' : "Albert's record"}: ${formatTime(record.time)}, ${record.blocks} blocks. Can you go faster?`}
                      </p>
                    )}

                    {!submitted?.saved && (
                      <form
                        onSubmit={(e) => { e.preventDefault(); submit(); }}
                        className="mt-3 flex flex-wrap items-center gap-2"
                      >
                        {!isAdmin && (
                          <input
                            value={nick}
                            onChange={(e) => setNick(e.target.value)}
                            maxLength={16}
                            placeholder="Pick a nickname"
                            aria-label="Nickname"
                            className="w-44 rounded border border-[#c9a24b]/50 bg-[#050c0b] px-3 py-1.5 text-sm text-[#e8dcc0] outline-none focus:border-[#7dffc4]"
                          />
                        )}
                        <button
                          disabled={submitting || (!isAdmin && nick.trim().length < 2)}
                          className="inline-flex items-center gap-2 rounded-full bg-[#3fb8a0] px-4 py-1.5 font-mono text-xs font-bold tracking-widest text-[#06100e] disabled:opacity-40"
                        >
                          <Trophy size={13} /> {submitting ? 'SUBMITTING…' : isAdmin ? 'SET MY RECORD' : 'POST TO LEADERBOARD'}
                        </button>
                      </form>
                    )}
                    {submitted && (
                      <p className={`mt-2 text-sm ${submitted.saved ? 'text-[#7dffc4]' : 'text-rose-300'}`}>
                        {submitted.saved
                          ? submitted.isAdmin
                            ? 'Record saved.'
                            : `${submitted.improved ? 'Saved' : 'Your earlier run was faster, kept that one'}. Rank #${submitted.rank}.${submitted.beatRecord ? ' You beat Albert, and he has been notified.' : ''}`
                          : submitted.detail || (submitted.configured === false ? 'The leaderboard is not switched on yet.' : 'Could not save.')}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="font-serif text-lg tracking-widest text-amber-300">NOT QUITE</p>
                    <p className="text-sm text-[#e8dcc0]/80">{REASONS[result.reason] || 'The course was not completed.'} Edit your blocks and run again.</p>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Right: editor + leaderboard */}
          <section aria-label="Program and leaderboard" className="space-y-4">
            <div className="rounded-xl border border-[#c9a24b]/40 bg-[#0b1513] p-3">
              <div className="mb-3 flex items-center gap-1 font-mono text-[11px]" role="tablist">
                {(['blocks', 'python', 'c'] as const).map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`rounded-full px-3 py-1 uppercase tracking-widest ${tab === t ? 'bg-[#c9a24b] font-bold text-[#0b1513]' : 'border border-[#c9a24b]/40 text-[#e8dcc0]/70'}`}
                  >
                    {t === 'c' ? 'Arduino C' : t}
                  </button>
                ))}
                <span className="ml-auto hidden text-[10px] text-[#e8dcc0]/40 sm:inline">
                  {tab === 'blocks' ? 'easy mode' : 'read-only view · write-your-own levels coming'}
                </span>
              </div>
              {tab === 'blocks' ? (
                <BlockEditor program={program} onChange={setProgram} target={target} onTarget={setTarget} disabled={playing} />
              ) : (
                <pre className="max-h-[420px] overflow-auto rounded-lg border border-[#c9a24b]/25 bg-[#050c0b] p-3 font-mono text-[12px] leading-relaxed text-[#7dffc4]">
                  <code>{code || '# add blocks to see the code'}</code>
                </pre>
              )}
            </div>

            <div className="rounded-xl border border-[#c9a24b]/40 bg-[#0b1513] p-3">
              <h2 className="mb-2 flex items-center gap-2 font-serif text-lg tracking-widest">
                <Trophy size={16} className="text-[#c9a24b]" /> LEADERBOARD · {level.name}
              </h2>
              {record && (
                <p className="mb-2 rounded border border-amber-400/30 bg-amber-500/5 px-2 py-1.5 font-mono text-xs text-amber-200">
                  {record.par ? 'PAR (reference run)' : "ALBERT'S RECORD"}: {formatTime(record.time)} · {record.blocks} blocks
                </p>
              )}
              {board === null && <p className="text-sm text-[#e8dcc0]/50">Loading…</p>}
              {board && !board.configured && (
                <p className="text-sm text-[#e8dcc0]/60">The online leaderboard is not switched on yet. You can still play and beat the par time.</p>
              )}
              {board?.configured && board.top.length === 0 && <p className="text-sm text-[#e8dcc0]/60">No runs yet. Be the first.</p>}
              {board?.configured && board.top.length > 0 && (
                <ol className="space-y-1 font-mono text-xs">
                  {board.top.map((e, i) => (
                    <li key={e.nick} className={`flex items-center gap-3 rounded px-2 py-1 ${e.nick === 'ALBERT' ? 'bg-amber-500/10 text-amber-200' : 'bg-[#050c0b]'}`}>
                      <span className="w-5 text-[#c9a24b]">{i + 1}</span>
                      <span className="flex-1 truncate">{e.nick}</span>
                      <span>{formatTime(e.time)}</span>
                      <span className="w-14 text-right text-[#e8dcc0]/50">{e.blocks} blk</span>
                      {isAdmin && e.nick !== 'ALBERT' && (
                        <button
                          aria-label={`Remove ${e.nick}`}
                          onClick={async () => { if (confirm(`Remove ${e.nick} from the leaderboard?`)) { await removeEntry(level.id, e.nick); loadBoard(); } }}
                          className="text-rose-400 hover:text-white"
                        >
                          <Trash2 size={12} />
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
    </div>
  );
};

export default ArenaPage;
