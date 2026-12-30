import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Command } from 'lucide-react';
import { PROFILE } from '../../config/siteContent';

interface Props {
  onNavigate: (sectionId: string) => void;
  onOpenTerminal: () => void;
}

// Ctrl+K / Cmd+K: jump anywhere without the mouse.
const CommandPalette: React.FC<Props> = ({ onNavigate, onOpenTerminal }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const actions = useMemo(
    () => [
      { name: 'Tell Albert your problem', hint: 'contact', run: () => onNavigate('contact') },
      { name: 'Common problems I solve', hint: 'section', run: () => onNavigate('problems') },
      { name: 'Things I have built', hint: 'section', run: () => onNavigate('work') },
      { name: 'How I use AI', hint: 'section', run: () => onNavigate('ai') },
      { name: 'Explain it to me', hint: 'section', run: () => onNavigate('learn') },
      { name: 'The 3D build bench', hint: 'section', run: () => onNavigate('bench') },
      { name: 'About Albert', hint: 'section', run: () => onNavigate('about') },
      { name: 'Journal', hint: 'section', run: () => onNavigate('journal') },
      { name: 'Open the terminal', hint: 'shell', run: onOpenTerminal },
      { name: 'Open GitHub', hint: 'link', run: () => window.open(PROFILE.github, '_blank', 'noopener') },
      { name: 'Open the résumé', hint: 'file', run: () => window.open(PROFILE.cv, '_blank', 'noopener') },
      { name: 'Email Albert', hint: 'link', run: () => { window.location.href = `mailto:${PROFILE.email}`; } },
    ],
    [onNavigate, onOpenTerminal],
  );
  const hits = actions.filter((a) => `${a.name} ${a.hint}`.toLowerCase().includes(q.trim().toLowerCase()));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setSel(0);
    input.current?.focus();
  }, [open]);

  const run = (i: number) => {
    const a = hits[i];
    if (!a) return;
    setOpen(false);
    a.run();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open the command menu"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1b1c20]/90 px-3 py-2 font-mono text-xs text-slate-200 shadow-lg backdrop-blur hover:border-amber-300/60"
      >
        <Command size={13} /> <span className="hidden sm:inline">Ctrl K</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[65] flex items-start justify-center bg-black/65 p-4 pt-[14vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            onClick={(e) => e.stopPropagation()}
            className="theme-dark reveal-in w-full max-w-lg overflow-hidden rounded-xl border border-white/15 bg-[#17181b] font-mono text-sm text-slate-200 shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-white/10 px-4">
              <span className="text-amber-300">&gt;</span>
              <input
                ref={input}
                value={q}
                onChange={(e) => { setQ(e.target.value); setSel(0); }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.max(0, Math.min(hits.length - 1, s + 1))); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
                  if (e.key === 'Enter') { e.preventDefault(); run(sel); }
                }}
                placeholder="Type a command…"
                style={{ outline: 'none' }} // the open menu is the focus cue
                aria-label="Search commands"
                className="w-full bg-transparent py-3.5 outline-none placeholder:text-slate-500"
              />
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-1.5">
              {hits.map((a, i) => (
                <li key={a.name}>
                  <button
                    type="button"
                    onClick={() => run(i)}
                    onMouseMove={() => setSel(i)}
                    ref={(el) => { if (i === sel) el?.scrollIntoView({ block: 'nearest' }); }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left ${i === sel ? 'bg-amber-400/15 text-amber-100' : ''}`}
                  >
                    {a.name}
                    <span className="text-xs text-slate-500">{a.hint}</span>
                  </button>
                </li>
              ))}
              {!hits.length && <li className="px-3 py-3 text-slate-500">command not found</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
};

export default CommandPalette;
