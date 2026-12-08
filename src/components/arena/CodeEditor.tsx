import React, { useRef } from 'react';
import { Check, AlertTriangle, FileDown } from 'lucide-react';
import { COND_NEEDS, PARTS } from '../../../shared/game/engine';
import { COMMANDS, COND_DOCS } from './commands';

const needsText = (cond: string) => (COND_NEEDS[cond] || []).map((k) => PARTS[k].label).join(' or ');

interface Props {
  lang: 'python' | 'c';
  value: string;
  onChange: (v: string) => void;
  error: { line: number; message: string } | null;
  blocks: number;
  disabled?: boolean;
  onFromBlocks: () => void;
}

const SNIPPETS: Record<'python' | 'c', { label: string; text: string }[]> = {
  python: [
    { label: 'forward(1)', text: 'forward(1)\n' },
    { label: 'turn_left()', text: 'turn_left()\n' },
    { label: 'turn_right()', text: 'turn_right()\n' },
    { label: 'pick()', text: 'pick()\n' },
    { label: 'drop()', text: 'drop()\n' },
    { label: 'for … range', text: 'for _ in range(2):\n    \n' },
    { label: 'while not …', text: 'while not at_goal():\n    \n' },
    { label: 'if / else', text: 'if front_clear():\n    forward(1)\nelse:\n    turn_right()\n' },
  ],
  c: [
    { label: 'forward(1);', text: 'forward(1);\n' },
    { label: 'turnLeft();', text: 'turnLeft();\n' },
    { label: 'turnRight();', text: 'turnRight();\n' },
    { label: 'pick();', text: 'pick();\n' },
    { label: 'drop();', text: 'drop();\n' },
    { label: 'for loop', text: 'for (int i = 0; i < 2; i++) {\n  \n}\n' },
    { label: 'while (!…)', text: 'while (!atGoal()) {\n  \n}\n' },
    { label: 'if / else', text: 'if (frontClear()) {\n  forward(1);\n} else {\n  turnRight();\n}\n' },
  ],
};

const SENSORS: Record<'python' | 'c', Record<string, string>> = {
  python: {
    frontClear: 'front_clear()', itemAhead: 'item_ahead()', binAhead: 'bin_ahead()', holding: 'holding()',
    atGoal: 'at_goal()', binMatches: 'bin_matches()', crateAhead: 'crate_ahead()', slotAhead: 'slot_ahead()',
  },
  c: {
    frontClear: 'frontClear()', itemAhead: 'itemAhead()', binAhead: 'binAhead()', holding: 'holding()',
    atGoal: 'atGoal()', binMatches: 'binMatches()', crateAhead: 'crateAhead()', slotAhead: 'slotAhead()',
  },
};

const CodeEditor: React.FC<Props> = ({ lang, value, onChange, error, blocks, disabled, onFromBlocks }) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const indent = lang === 'python' ? '    ' : '  ';
  const lines = value.split('\n').length;

  const insert = (text: string, inline = false) => {
    const el = ref.current;
    if (!el) return onChange(value + text);
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    // start on a fresh line if we are mid-line (sensors go inline, right where the cursor is)
    const before = value.slice(0, start);
    const lead = !inline && before.length && !before.endsWith('\n') ? '\n' : '';
    const next = before + lead + text + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const caret = (before + lead + text).replace(/\n\s*\n$/, '\n').length;
      el.setSelectionRange(caret, caret);
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const el = e.currentTarget;
    const s = el.selectionStart;
    onChange(value.slice(0, s) + indent + value.slice(el.selectionEnd));
    requestAnimationFrame(() => el.setSelectionRange(s + indent.length, s + indent.length));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {SNIPPETS[lang].map((s) => (
          <button
            key={s.label}
            type="button"
            disabled={disabled}
            onClick={() => insert(s.text)}
            className="rounded-md border border-white/15 bg-[#1d1f23] px-2 py-1 font-mono text-[11px] text-[#ece8df]/85 hover:bg-[#26282d] disabled:opacity-40"
          >
            {s.label}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={onFromBlocks}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-[#ff6a2b]/50 px-2 py-1 text-[11px] text-[#ffb08a] hover:bg-[#ff6a2b]/10 disabled:opacity-40"
          title="Replace the editor with the code for your current blocks"
        >
          <FileDown size={12} /> Start from my blocks
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] uppercase tracking-wide text-[#ece8df]/45">Sensors</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => insert(lang === 'python' ? 'not ' : '!', true)}
          title="Flip a sensor: true becomes false"
          className="rounded-md border border-white/15 bg-[#1d1f23] px-2 py-1 font-mono text-[11px] text-[#ece8df]/85 hover:bg-[#26282d] disabled:opacity-40"
        >
          {lang === 'python' ? 'not' : '!'}
        </button>
        {Object.entries(SENSORS[lang]).map(([k, code]) => (
          <button
            key={k}
            type="button"
            disabled={disabled}
            onClick={() => insert(code, true)}
            title={`${COND_DOCS[k]}. Needs: ${needsText(k)}`}
            className="rounded-md border border-[#ff6a2b]/30 bg-[#1d1f23] px-2 py-1 font-mono text-[11px] text-[#ffb08a] hover:bg-[#26282d] disabled:opacity-40"
          >
            {code}
          </button>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-md border border-white/10 bg-[#121316]">
        <div className="pointer-events-none absolute left-0 top-0 w-9 select-none border-r border-white/10 bg-[#17181b] py-3 text-right font-mono text-[12px] leading-6 text-[#ece8df]/30" aria-hidden>
          {Array.from({ length: Math.max(lines, 12) }, (_, i) => (
            <div key={i} className="pr-2" style={error && error.line === i + 1 ? { color: '#ff6a2b', fontWeight: 700 } : undefined}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={ref}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label={lang === 'python' ? 'Python code' : 'Arduino C code'}
          placeholder={lang === 'python' ? '# type your program, or tap a snippet above\nforward(3)\nturn_left()' : '// type your program, or tap a snippet above\nvoid mission() {\n  forward(3);\n  turnLeft();\n}'}
          rows={Math.min(22, Math.max(12, lines + 1))}
          className="relative block w-full resize-y bg-transparent py-3 pl-12 pr-3 font-mono text-[13px] leading-6 text-[#ece8df] outline-none placeholder:text-[#ece8df]/25 disabled:opacity-60"
          style={{ tabSize: indent.length }}
        />
      </div>

      <p role={error ? 'alert' : 'status'} className={`flex items-start gap-1.5 text-sm ${error ? 'text-rose-300' : 'text-emerald-300'}`}>
        {error ? <AlertTriangle size={15} className="mt-0.5 shrink-0" /> : <Check size={15} className="mt-0.5 shrink-0" />}
        <span>{error ? `Line ${error.line}: ${error.message}` : blocks === 0 ? 'Empty program.' : `Looks good. This is ${blocks} block${blocks === 1 ? '' : 's'} when scored.`}</span>
      </p>

      <details className="rounded-md border border-white/10 bg-[#17181b] text-xs">
        <summary className="cursor-pointer select-none px-3 py-2 font-medium text-[#ece8df]/80">
          {lang === 'python' ? 'Python' : 'Arduino C'} cheat sheet
        </summary>
        <div className="space-y-3 border-t border-white/10 px-3 py-3 leading-relaxed text-[#ece8df]/75">
          <div>
            <p className="mb-1 font-semibold text-[#ece8df]">Commands</p>
            <ul className="space-y-1">
              {COMMANDS.filter((c) => ['fwd', 'left', 'right', 'pick', 'drop'].includes(c.key)).map((c) => (
                <li key={c.key}>
                  <code className="text-[#ff9a6b]">{lang === 'python' ? c.py : c.c}</code> <span className="text-[#ece8df]/60">{c.what.split('.')[0]}.</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1 font-semibold text-[#ece8df]">Loops and choices</p>
            {lang === 'python' ? (
              <pre className="overflow-x-auto rounded bg-[#121316] p-2 font-mono text-[11px] text-[#ece8df]/85">{`for _ in range(4):        # repeat 4 times
    forward(2)
    turn_right()

while not at_goal():      # repeat until true
    if front_clear():
        forward(1)
    else:
        turn_left()`}</pre>
            ) : (
              <pre className="overflow-x-auto rounded bg-[#121316] p-2 font-mono text-[11px] text-[#ece8df]/85">{`void mission() {
  for (int i = 0; i < 4; i++) {   // repeat 4 times
    forward(2);
    turnRight();
  }
  while (!atGoal()) {             // repeat until true
    if (frontClear()) {
      forward(1);
    } else {
      turnLeft();
    }
  }
}`}</pre>
            )}
          </div>
          <div>
            <p className="mb-1 font-semibold text-[#ece8df]">Sensors (each one needs a part from the Garage)</p>
            <ul className="space-y-0.5">
              {Object.entries(SENSORS[lang]).map(([k, code]) => (
                <li key={k}>
                  <code className="text-[#ff9a6b]">{code}</code> <span className="text-[#ece8df]/60">{COND_DOCS[k]}</span> <span className="text-[#ffb08a]/70">needs {needsText(k)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-[#ece8df]/55">Put {lang === 'python' ? '"not"' : '"!"'} in front to flip a sensor. One sensor per condition for now.</p>
          </div>
          <p className="text-[#ece8df]/55">
            Your text is turned into the same blocks the block editor uses, so the score is identical: time, plus 0.6 s per statement, plus parts. Loops are the cheapest way to repeat things.
          </p>
        </div>
      </details>
    </div>
  );
};

export default CodeEditor;
