import React from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { Node } from '../../../shared/game/engine';

type Target = string; // 'root' | '<id>:body' | '<id>:then' | '<id>:else'

const COND_LABELS: Record<string, string> = {
  frontClear: 'path ahead is clear',
  itemAhead: 'a cube is ahead',
  binAhead: 'a bin is ahead',
  holding: 'I am holding a cube',
  atGoal: 'I am on the finish pad',
  binMatches: 'the bin ahead matches my cube',
};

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
const PALETTE: { label: string; make: () => Node; tone: string }[] = [
  { label: 'Move forward', make: () => ({ t: 'fwd', n: 1, id: uid() }), tone: 'border-sky-400/60 text-sky-200' },
  { label: 'Turn left', make: () => ({ t: 'left', id: uid() }), tone: 'border-sky-400/60 text-sky-200' },
  { label: 'Turn right', make: () => ({ t: 'right', id: uid() }), tone: 'border-sky-400/60 text-sky-200' },
  { label: 'Pick up', make: () => ({ t: 'pick', id: uid() }), tone: 'border-emerald-400/60 text-emerald-200' },
  { label: 'Put down', make: () => ({ t: 'drop', id: uid() }), tone: 'border-emerald-400/60 text-emerald-200' },
  { label: 'Repeat ×', make: () => ({ t: 'repeat', n: 2, body: [], id: uid() }), tone: 'border-amber-400/60 text-amber-200' },
  { label: 'Repeat until', make: () => ({ t: 'until', cond: 'atGoal', body: [], id: uid() }), tone: 'border-amber-400/60 text-amber-200' },
  { label: 'If / else', make: () => ({ t: 'if', cond: 'frontClear', then: [], else: [], id: uid() }), tone: 'border-fuchsia-400/60 text-fuchsia-200' },
];

interface Props {
  program: Node[];
  onChange: (p: Node[]) => void;
  target: Target;
  onTarget: (t: Target) => void;
  disabled?: boolean;
}

const num = 'w-12 rounded border border-[#c9a24b]/40 bg-[#050c0b] px-1 py-0.5 text-center text-[#e8dcc0]';
const sel = 'rounded border border-[#c9a24b]/40 bg-[#050c0b] px-1 py-0.5 text-[#e8dcc0]';

const BlockEditor: React.FC<Props> = ({ program, onChange, target, onTarget, disabled }) => {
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
        <label className="flex items-center gap-1 text-[10px] text-[#e8dcc0]/60">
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
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </span>
    );
  };

  const slot = (owner: string, label: string | undefined, nodes: Node[]) => (
    <div
      key={owner}
      className={`rounded-md border border-dashed p-1.5 ${target === owner ? 'border-[#7dffc4] bg-[#7dffc4]/5' : 'border-[#c9a24b]/25'}`}
    >
      {label && <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-[#e8dcc0]/50">{label}</p>}
      {seq(nodes)}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onTarget(owner)}
        className={`mt-1 w-full rounded py-0.5 font-mono text-[10px] ${target === owner ? 'text-[#7dffc4]' : 'text-[#e8dcc0]/40 hover:text-[#e8dcc0]'}`}
      >
        {target === owner ? '▼ new blocks go here' : '+ add blocks here'}
      </button>
    </div>
  );

  const row = (n: Node) => {
    const tone = PALETTE.find((p) => p.make().t === n.t)?.tone || '';
    return (
      <div className={`rounded-md border bg-[#0b1815] p-1.5 ${tone}`}>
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
            <button type="button" aria-label="Move block up" disabled={disabled} onClick={() => onChange(moveId(program, n.id!, -1))} className="rounded p-1 text-[#e8dcc0]/50 hover:text-white"><ArrowUp size={12} /></button>
            <button type="button" aria-label="Move block down" disabled={disabled} onClick={() => onChange(moveId(program, n.id!, 1))} className="rounded p-1 text-[#e8dcc0]/50 hover:text-white"><ArrowDown size={12} /></button>
            <button type="button" aria-label="Delete block" disabled={disabled} onClick={() => { onChange(removeId(program, n.id!)); if (target.startsWith(n.id + ':')) onTarget('root'); }} className="rounded p-1 text-rose-400 hover:text-white"><Trash2 size={12} /></button>
          </span>
        </div>
        {kids(n).length > 0 && (
          <div className="mt-1.5 space-y-1.5 border-l-2 border-[#c9a24b]/30 pl-2">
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
      <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Block palette">
        {PALETTE.map((p) => (
          <button
            key={p.label}
            type="button"
            disabled={disabled}
            onClick={() => add(p.make)}
            className={`rounded-md border bg-[#0b1815] px-2.5 py-1.5 text-xs transition-colors hover:bg-[#12251f] disabled:opacity-40 ${p.tone}`}
          >
            + {p.label}
          </button>
        ))}
      </div>

      <div
        className={`rounded-lg border p-2 ${target === 'root' ? 'border-[#7dffc4]/70' : 'border-[#c9a24b]/30'} bg-[#08110f]`}
      >
        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-[#c9a24b]">Program · starts here</p>
        {seq(program)}
        {program.length === 0 && <p className="py-3 text-center text-xs text-[#e8dcc0]/40">Tap a block above to start programming.</p>}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onTarget('root')}
          className={`mt-1 w-full rounded py-0.5 font-mono text-[10px] ${target === 'root' ? 'text-[#7dffc4]' : 'text-[#e8dcc0]/40 hover:text-[#e8dcc0]'}`}
        >
          {target === 'root' ? '▼ new blocks go here' : '+ add blocks at the end'}
        </button>
      </div>
    </div>
  );
};

export default BlockEditor;
