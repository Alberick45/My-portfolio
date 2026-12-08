import React from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { COND_NEEDS, PARTS, condSupported, type Node, type Vehicle } from '../../../shared/game/engine';
import { COMMANDS, COND_DOCS } from './commands';

type Target = string; // 'root' | '<id>:body' | '<id>:then' | '<id>:else'

const COND_LABELS = COND_DOCS;

const uid = () => Math.random().toString(36).slice(2, 9);

// ---- immutable tree helpers ------------------------------------------------
const kids = (n: Node): [string, Node[]][] =>
  n.t === 'repeat' || n.t === 'until'
    ? [['body', n.body]]
    : n.t === 'if'
      ? [['then', n.then], ['else', n.else]]
      : [];

function mapTree(list: Node[], fn: (n: Node) => Node | null): Node[] {
  const out: Node[] = [];
  for (const n of list) {
    let next: Node | null = n;
    if (n.t === 'repeat' || n.t === 'until') next = { ...n, body: mapTree(n.body, fn) };
    else if (n.t === 'if') next = { ...n, then: mapTree(n.then, fn), else: mapTree(n.else, fn) };
    const res = fn(next);
    if (res) out.push(res);
  }
  return out;
}

export function addTo(list: Node[], target: Target, node: Node): Node[] {
  if (target === 'root') return [...list, node];
  const [id, slot] = target.split(':');
  return mapTree(list, (n) => {
    if (n.id !== id) return n;
    if (slot === 'body' && (n.t === 'repeat' || n.t === 'until')) return { ...n, body: [...n.body, node] };
    if (slot === 'then' && n.t === 'if') return { ...n, then: [...n.then, node] };
    if (slot === 'else' && n.t === 'if') return { ...n, else: [...n.else, node] };
    return n;
  });
}

const removeId = (list: Node[], id: string) => mapTree(list, (n) => (n.id === id ? null : n));
const patchId = (list: Node[], id: string, patch: Partial<Node>) =>
  mapTree(list, (n) => (n.id === id ? ({ ...n, ...patch } as Node) : n));

function moveId(list: Node[], id: string, dir: -1 | 1): Node[] {
  const i = list.findIndex((n) => n.id === id);
  if (i >= 0) {
    const j = i + dir;
    if (j < 0 || j >= list.length) return list;
    const c = [...list];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  }
  return list.map((n) => {
    if (n.t === 'repeat' || n.t === 'until') return { ...n, body: moveId(n.body, id, dir) };
    if (n.t === 'if') return { ...n, then: moveId(n.then, id, dir), else: moveId(n.else, id, dir) };
    return n;
  });
}

export const stripIds = (list: Node[]): Node[] =>
  list.map((n) => {
    const { id: _id, ...rest } = n as Node & { id?: string };
    void _id;
    if (rest.t === 'repeat' || rest.t === 'until') return { ...rest, body: stripIds(rest.body) } as Node;
    if (rest.t === 'if') return { ...rest, then: stripIds(rest.then), else: stripIds(rest.else) } as Node;
    return rest as Node;
  });

// ---- palette ----------------------------------------------------------------
const PALETTE: { label: string; key: string; make: () => Node; tone: string }[] = [
  { label: 'Move forward', key: 'fwd', make: () => ({ t: 'fwd', n: 1, id: uid() }), tone: 'border-sky-400/60 text-sky-200' },
  { label: 'Turn left', key: 'left', make: () => ({ t: 'left', id: uid() }), tone: 'border-sky-400/60 text-sky-200' },
  { label: 'Turn right', key: 'right', make: () => ({ t: 'right', id: uid() }), tone: 'border-sky-400/60 text-sky-200' },
  { label: 'Pick up', key: 'pick', make: () => ({ t: 'pick', id: uid() }), tone: 'border-emerald-400/60 text-emerald-200' },
  { label: 'Put down', key: 'drop', make: () => ({ t: 'drop', id: uid() }), tone: 'border-emerald-400/60 text-emerald-200' },
  { label: 'Repeat ×', key: 'repeat', make: () => ({ t: 'repeat', n: 2, body: [], id: uid() }), tone: 'border-amber-400/60 text-amber-200' },
  { label: 'Repeat until', key: 'until', make: () => ({ t: 'until', cond: 'atGoal', body: [], id: uid() }), tone: 'border-amber-400/60 text-amber-200' },
  { label: 'If / else', key: 'if', make: () => ({ t: 'if', cond: 'frontClear', then: [], else: [], id: uid() }), tone: 'border-fuchsia-400/60 text-fuchsia-200' },
];

interface Props {
  program: Node[];
  onChange: (p: Node[]) => void;
  target: Target;
  onTarget: (t: Target) => void;
  disabled?: boolean;
  vehicle: Vehicle;
}

const num = 'w-12 rounded border border-[#ffffff]/20 bg-[#121316] px-1 py-0.5 text-center text-[#ece8df]';
const sel = 'rounded border border-[#ffffff]/20 bg-[#121316] px-1 py-0.5 text-[#ece8df]';

const BlockEditor: React.FC<Props> = ({ program, onChange, target, onTarget, disabled, vehicle }) => {
  const add = (make: () => Node) => {
    const node = make();
    onChange(addTo(program, target, node));
    if (node.t === 'repeat' || node.t === 'until') onTarget(`${node.id}:body`);
    else if (node.t === 'if') onTarget(`${node.id}:then`);
  };

  const condPicker = (n: Node & { cond: string }) => {
    const neg = n.cond.startsWith('!');
    const base = neg ? n.cond.slice(1) : n.cond;
    return (
      <span className="inline-flex flex-wrap items-center gap-1">
        <label className="flex items-center gap-1 text-[10px] text-[#ece8df]/60">
          <input type="checkbox" checked={neg} disabled={disabled} onChange={(e) => onChange(patchId(program, n.id!, { cond: (e.target.checked ? '!' : '') + base } as Partial<Node>))} />
          not
        </label>
        <select
          className={sel}
          disabled={disabled}
          value={base}
          onChange={(e) => onChange(patchId(program, n.id!, { cond: (neg ? '!' : '') + e.target.value } as Partial<Node>))}
          aria-label="Condition"
        >
          {Object.entries(COND_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}{condSupported(vehicle, k) ? '' : '  (needs a part)'}</option>
          ))}
        </select>
        {!condSupported(vehicle, base) && (
          <span className="basis-full text-[10px] text-amber-300">
            Not readable yet. Fit {(COND_NEEDS[base] || []).map((k) => PARTS[k as keyof typeof PARTS].label).join(' or ')}.
          </span>
        )}
      </span>
    );
  };

  const slot = (owner: string, label: string | undefined, nodes: Node[]) => (
    <div
      key={owner}
      className={`rounded-md border border-dashed p-1.5 ${target === owner ? 'border-[#ff6a2b] bg-[#ff6a2b]/5' : 'border-[#ffffff]/15'}`}
    >
      {label && <p className="mb-1 text-[11px] font-medium text-[#ece8df]/50">{label}</p>}
      {seq(nodes)}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onTarget(owner)}
        className={`mt-1 w-full rounded py-0.5 font-mono text-[10px] ${target === owner ? 'text-[#ff6a2b]' : 'text-[#ece8df]/40 hover:text-[#ece8df]'}`}
      >
        {target === owner ? '▼ new blocks go here' : '+ add blocks here'}
      </button>
    </div>
  );

  const row = (n: Node) => {
    const tone = PALETTE.find((p) => p.make().t === n.t)?.tone || '';
    return (
      <div className={`rounded-md border bg-[#1d1f23] p-1.5 ${tone}`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
          <span className="flex flex-wrap items-center gap-1.5">
            {n.t === 'fwd' && (
              <>
                move forward
                <input type="number" min={1} max={9} className={num} disabled={disabled} value={n.n}
                  onChange={(e) => onChange(patchId(program, n.id!, { n: Math.min(9, Math.max(1, Number(e.target.value) || 1)) } as Partial<Node>))}
                  aria-label="Cells to move" />
                cells
              </>
            )}
            {n.t === 'left' && 'turn left ↺'}
            {n.t === 'right' && 'turn right ↻'}
            {n.t === 'pick' && 'pick up the cube ahead'}
            {n.t === 'drop' && 'put the cube down ahead'}
            {n.t === 'repeat' && (
              <>
                repeat
                <input type="number" min={1} max={30} className={num} disabled={disabled} value={n.n}
                  onChange={(e) => onChange(patchId(program, n.id!, { n: Math.min(30, Math.max(1, Number(e.target.value) || 1)) } as Partial<Node>))}
                  aria-label="Repeat count" />
                times
              </>
            )}
            {n.t === 'until' && (
              <>
                repeat until {condPicker(n)}
              </>
            )}
            {n.t === 'if' && (
              <>
                if {condPicker(n)}
              </>
            )}
          </span>
          <span className="flex gap-0.5">
            <button type="button" aria-label="Move block up" disabled={disabled} onClick={() => onChange(moveId(program, n.id!, -1))} className="rounded p-1 text-[#ece8df]/50 hover:text-white"><ArrowUp size={12} /></button>
            <button type="button" aria-label="Move block down" disabled={disabled} onClick={() => onChange(moveId(program, n.id!, 1))} className="rounded p-1 text-[#ece8df]/50 hover:text-white"><ArrowDown size={12} /></button>
            <button type="button" aria-label="Delete block" disabled={disabled} onClick={() => { onChange(removeId(program, n.id!)); if (target.startsWith(n.id + ':')) onTarget('root'); }} className="rounded p-1 text-rose-400 hover:text-white"><Trash2 size={12} /></button>
          </span>
        </div>
        {kids(n).length > 0 && (
          <div className="mt-1.5 space-y-1.5 border-l-2 border-[#ffffff]/15 pl-2">
            {n.t === 'if' ? (
              <>
                {slot(`${n.id}:then`, 'then', n.then)}
                {slot(`${n.id}:else`, 'else', n.else)}
              </>
            ) : (
              slot(`${n.id}:body`, undefined, (n as Extract<Node, { body: Node[] }>).body)
            )}
          </div>
        )}
      </div>
    );
  };

  const seq = (nodes: Node[]) => (
    <div className="space-y-1.5">
      {nodes.map((n) => (
        <React.Fragment key={n.id}>{row(n)}</React.Fragment>
      ))}
    </div>
  );

  return (
    <div className="space-y-3">
      <details className="rounded-md border border-white/10 bg-[#17181b] text-xs">
        <summary className="cursor-pointer select-none px-3 py-2 font-medium text-[#ece8df]/80">What do the blocks do?</summary>
        <div className="space-y-3 border-t border-white/10 px-3 py-3">
          {COMMANDS.map((c) => (
            <div key={c.key}>
              <p className="font-semibold text-[#ece8df]">
                {c.label}
                {(c.needs || c.needsLabel) && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-normal uppercase text-[#ece8df]/60">needs {c.needsLabel || c.needs}</span>}
              </p>
              <p className="mt-0.5 leading-relaxed text-[#ece8df]/70">{c.what}</p>
              <p className="mt-0.5 text-[#ece8df]/50">Time: {c.cost}</p>
              <p className="mt-1 font-mono text-[11px] text-[#ff9a6b]">{c.py} <span className="text-[#ece8df]/30">·</span> {c.c}</p>
            </div>
          ))}
          <p className="leading-relaxed text-[#ece8df]/60">
            Score = run time + 0.6 s per block + the cost of the parts on your vehicle. Lowest wins, so loops and a lean vehicle pay off.
          </p>
        </div>
      </details>

      <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Block palette">
        {PALETTE.map((p) => {
          const doc = COMMANDS.find((c) => c.key === p.key);
          // Blocks stay clickable even when the part is missing: running it shows exactly what goes wrong.
          const missing = !!doc?.needs && !vehicle[doc.needs];
          return (
            <button
              key={p.label}
              type="button"
              disabled={disabled}
              title={missing ? `Needs the ${doc!.needs} on your vehicle. You can still add it and see what happens.` : doc?.what}
              onClick={() => add(p.make)}
              className={`rounded-md border bg-[#1d1f23] px-2.5 py-1.5 text-xs transition-colors hover:bg-[#26282d] disabled:opacity-35 ${p.tone}`}
            >
              + {p.label}
              {missing && <span className="ml-1 text-[10px] text-amber-300">(no {doc!.needs} fitted)</span>}
            </button>
          );
        })}
      </div>

      <div
        className={`rounded-lg border p-2 ${target === 'root' ? 'border-[#ff6a2b]/70' : 'border-[#ffffff]/15'} bg-[#17181b]`}
      >
        <p className="mb-1.5 text-[11px] font-medium text-[#ff9a6b]">Program (starts here)</p>
        {seq(program)}
        {program.length === 0 && <p className="py-4 text-center text-sm leading-relaxed text-[#ece8df]/70">Your list is empty. Tap <b className="text-[#ffb08a]">+ Move forward</b> above to add the first instruction, then press <b className="text-[#ffb08a]">Run</b>.</p>}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onTarget('root')}
          className={`mt-1 w-full rounded py-0.5 font-mono text-[10px] ${target === 'root' ? 'text-[#ff6a2b]' : 'text-[#ece8df]/40 hover:text-[#ece8df]'}`}
        >
          {target === 'root' ? '▼ new blocks go here' : '+ add blocks at the end'}
        </button>
      </div>
    </div>
  );
};

export default BlockEditor;
