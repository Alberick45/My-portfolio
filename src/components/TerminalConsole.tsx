import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, Terminal as TerminalIcon } from 'lucide-react';
import { adminLogin, adminLogout } from '../lib/adminAuth';
import { fetchVisitCount } from '../lib/visits';
import { answer } from './system/Alverri';
import {
  ACHIEVEMENTS,
  EXPERIENCE,
  PANELS,
  PROFILE,
  PROJECTS,
  SKILLS,
} from '../config/siteContent';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onMode?: (mode: 'system' | 'classic', sectionId?: string) => void;
}

type Kind = 'input' | 'out' | 'ok' | 'err' | 'dim' | 'accent';
interface Line {
  text: string;
  kind: Kind;
}

const CHIP = [
  '    ╷ ╷ ╷ ╷ ╷ ╷ ╷',
  '  ┌─┴─┴─┴─┴─┴─┴─┐',
  '──┤  ALBERT·32  ├──',
  '──┤ EMBEDDED·IoT ├──',
  '  └─┬─┬─┬─┬─┬─┬─┘',
  '    ╵ ╵ ╵ ╵ ╵ ╵ ╵',
];

const COMMANDS = [
  'help', 'neofetch', 'about', 'skills', 'ls', 'cat', 'projects', 'journal', 'wins', 'resume',
  'contact', 'hire', 'visitors', 'alverri', 'mode', 'goto', 'flash', 'date', 'history', 'echo',
  'arena', 'whoami', 'sudo', 'login', 'logout', 'clear', 'exit',
];

const FILES: Record<string, () => string[]> = {
  'about.txt': () => [PROFILE.summary, PROFILE.seeking, `${PROFILE.degree}, ${PROFILE.school}`],
  'wins.txt': () => ACHIEVEMENTS.map((a) => `• ${a.title}${a.detail ? ' — ' + a.detail : ''}`),
  'skills.txt': () => SKILLS.map((s) => `${s.group.padEnd(14)} ${s.items.join(', ')}`),
  'experience.txt': () =>
    EXPERIENCE.flatMap((e) => [`${e.title}, ${e.org}${e.dates ? ' (' + e.dates + ')' : ''}`, ...e.points.map((p) => '  - ' + p)]),
  'contact.txt': () => [`email    ${PROFILE.email}`, `github   ${PROFILE.github}`, `linkedin ${PROFILE.linkedin}`, `where    ${PROFILE.location}`],
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const TerminalConsole: React.FC<Props> = ({ isOpen, onClose, onMode }) => {
  const isAdmin = () => localStorage.getItem('isAdminLoggedIn') === 'true';
  const [lines, setLines] = useState<Line[]>([
    ...CHIP.map((t) => ({ text: t, kind: 'accent' as Kind })),
    { text: 'ALBERT·32 shell v3. Type "help", or press Tab to complete.', kind: 'ok' },
  ]);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [askingPassword, setAskingPassword] = useState(false);
  const [, force] = useState(0);
  const hist = useRef<string[]>([]);
  const histPos = useRef(-1);
  const bottom = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) setTimeout(() => input.current?.focus(), 80);
  }, [isOpen]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [lines]);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const print = useCallback((texts: string[], kind: Kind = 'out') => {
    setLines((l) => [...l, ...texts.map((text) => ({ text, kind }))]);
  }, []);

  const run = async (raw: string) => {
    const cmdline = raw.trim();
    if (askingPassword) {
      setLines((l) => [...l, { text: 'password: ••••••••', kind: 'input' }]);
      setAskingPassword(false);
      setBusy(true);
      const ok = await adminLogin(cmdline);
      print([ok ? 'Access granted. Administrator session unlocked.' : 'Access denied.'], ok ? 'ok' : 'err');
      setBusy(false);
      force((n) => n + 1);
      return;
    }
    if (!cmdline) return;
    hist.current.push(cmdline);
    histPos.current = -1;
    setLines((l) => [...l, { text: `${prompt()} ${cmdline}`, kind: 'input' }]);

    const [cmd, ...args] = cmdline.split(/\s+/);
    const arg = args.join(' ');

    switch (cmd.toLowerCase()) {
      case 'help':
        print([
          'about · skills · projects · wins · contact     what I do',
          'ls · cat <file>                                browse as files',
          'journal [n]                                    list entries, or read entry n',
          'resume                                         download the CV',
          'hire                                           the 20-second pitch',
          'neofetch                                       system card',
          'visitors                                       anonymous visit count',
          'alverri <question>                             ask the site assistant',
          'mode <system|classic> · goto <section>         move around the site',
          'arena                                          play the robot-programming game',
          'flash                                          live self-test of this site (APIs, feeds, speed)',
          'date · history · echo · clear · exit',
          'sudo                                           admin login',
        ]);
        break;

      case 'neofetch': {
        const mem = (navigator as any).deviceMemory;
        print(
          [
            ...CHIP,
            '',
            `visitor@albert32`,
            `----------------`,
            `Role      ${PROFILE.role}`,
            `School    UMaT, Level 400`,
            `Location  ${PROFILE.location}`,
            `Stack     React · TypeScript · ESP32 · Flutter · FastAPI`,
            `Seeking   Internship: embedded web, software, IoT`,
            `Browser   ${navigator.userAgent.split(') ').pop()?.split(' ')[0] || 'unknown'}`,
            `Screen    ${window.innerWidth}x${window.innerHeight}${mem ? `  RAM~${mem}GB` : ''}`,
          ],
          'accent'
        );
        break;
      }

      case 'about':
        print(FILES['about.txt']());
        break;
      case 'skills':
        print(FILES['skills.txt']());
        break;
      case 'wins':
        print(FILES['wins.txt']());
        break;
      case 'contact':
        print(FILES['contact.txt']());
        break;

      case 'projects':
        print(
          PROJECTS.map((p, i) => `[${i + 1}] ${p.name.padEnd(26)} ${p.status.replace('_', ' ').padEnd(12)} ${p.kind}`)
        );
        print(['Tip: cat projects/<name>, e.g. cat projects/thoughtholder'], 'dim');
        break;

      case 'ls':
        print([
          ...Object.keys(FILES),
          'resume.pdf',
          'projects/   ' + PROJECTS.map((p) => p.id).join('  '),
        ]);
        break;

      case 'cat': {
        const name = arg.replace(/^\.\//, '').toLowerCase();
        if (FILES[name]) {
          print(FILES[name]());
        } else if (name.startsWith('projects/')) {
          const p = PROJECTS.find((x) => x.id === name.slice(9));
          if (!p) print([`cat: ${name}: No such project. Try "ls".`], 'err');
          else
            print([
              `${p.name}  [${p.status.replace('_', ' ')}]`,
              p.kind,
              '',
              p.blurb,
              '',
              `tags: ${p.tags.join(', ')}`,
              ...(p.link ? [`repo: ${p.link}`] : []),
            ]);
        } else if (!arg) {
          print(['usage: cat <file>   (try "ls")'], 'err');
        } else {
          print([`cat: ${arg}: No such file. Try "ls".`], 'err');
        }
        break;
      }

      case 'journal': {
        setBusy(true);
        try {
          const res = await fetch('/posts.json');
          const posts: any[] = res.ok ? await res.json() : [];
          const live = posts
            .filter((p) => !p.draft)
            .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
          const n = parseInt(arg, 10);
          if (!live.length) print(['No journal entries yet.'], 'dim');
          else if (n >= 1 && n <= live.length) {
            const p = live[n - 1];
            print([p.title, `${p.date}  ·  ${p.category}`, '', p.excerpt, '', `Read it: /journal?post=${p.id}`]);
          } else {
            print(live.slice(0, 8).map((p, i) => `[${i + 1}] ${p.date.padEnd(20)} ${p.title}`));
            print(['Tip: journal <n> to read an entry summary'], 'dim');
          }
        } catch {
          print(['Could not read the journal right now.'], 'err');
        }
        setBusy(false);
        break;
      }

      case 'resume':
      case 'cv': {
        print(['Downloading resume.pdf …'], 'ok');
        const a = document.createElement('a');
        a.href = PROFILE.cv;
        a.download = 'Albert-Baiden-Amissah-Resume.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        break;
      }

      case 'hire':
        print(
          [
            `${PROFILE.name}: ${PROFILE.degree}.`,
            'Ships firmware, web and mobile. Fingerprint vending controller (built), encrypted Flutter app (in progress).',
            '1st UMaT Hackathon · 3rd Goldfields Innovation Fair · 3rd Yango onsite · Best Notebook, GRC 2025.',
            PROFILE.seeking,
            `→ ${PROFILE.email}`,
          ],
          'ok'
        );
        break;

      case 'visitors': {
        setBusy(true);
        const n = await fetchVisitCount(false);
        print(
          n === null
            ? ['Visit counter is not available (not configured, or offline).']
            : [`This site has had ${n.toLocaleString()} visits. Counted anonymously: no names, no IPs.`],
          n === null ? 'dim' : 'ok'
        );
        setBusy(false);
        break;
      }

      case 'alverri':
        if (!arg) print(['usage: alverri <question>   e.g. alverri what has he built'], 'err');
        else print(['alverri › ' + answer(arg).text], 'accent');
        break;

      case 'arena':
      case 'play':
        print(['Loading the arena. Beat my times: program a robot through the GRC-style courses.'], 'ok');
        window.history.pushState({}, '', '/arena');
        window.dispatchEvent(new Event('pushstate-changed'));
        setTimeout(onClose, 300);
        break;

      case 'mode': {
        const m = args[0]?.toLowerCase();
        if (m === 'system' || m === 'classic') {
          print([`Switching to ${m} mode …`], 'ok');
          onMode?.(m);
          setTimeout(onClose, 300);
        } else print(['usage: mode <system|classic>'], 'err');
        break;
      }

      case 'goto': {
        const target = PANELS.find((p) => p.id === arg.toLowerCase() || p.label.toLowerCase() === arg.toLowerCase());
        if (!target) print([`usage: goto <${PANELS.map((p) => p.id).join('|')}>`], 'err');
        else {
          print([`Opening ${target.label} in classic view …`], 'ok');
          onMode?.('classic', target.classicId);
          setTimeout(onClose, 300);
        }
        break;
      }

      case 'flash': {
        // Real self-test of the live site: every line below is measured, not scripted.
        setBusy(true);
        print(['ALBERT·32 boot diagnostics  (probing the live site)'], 'accent');
        const check = async (label: string, fn: () => Promise<string>) => {
          const t0 = performance.now();
          let ok = true;
          let note = '';
          try {
            note = await fn();
          } catch (e: any) {
            ok = false;
            note = e?.message || 'failed';
          }
          const ms = Math.round(performance.now() - t0);
          print([`[${ok ? ' OK ' : 'FAIL'}] ${label.padEnd(22)} ${note} (${ms}ms)`], ok ? 'ok' : 'err');
        };
        await check('resume.pdf', async () => {
          const r = await fetch(PROFILE.cv, { method: 'HEAD' });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const kb = Math.round(Number(r.headers.get('content-length') || 0) / 1024);
          return kb ? kb + ' KB' : 'reachable';
        });
        await check('journal feed', async () => {
          const r = await fetch('/posts.json');
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const d = await r.json();
          return d.length + ' entries';
        });
        await check('project build logs', async () => {
          const r = await fetch('/projects.json');
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const d = await r.json();
          return d.length + ' projects';
        });
        await check('admin API locked', async () => {
          const r = await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(4000) });
          if (r.status === 401) return 'rejects anonymous writes';
          if (r.status === 404) return 'no API here (local dev)';
          throw new Error('anonymous write returned HTTP ' + r.status + ' - FIX THIS');
        });
        await check('visit counter', async () => {
          const n = await fetchVisitCount(false);
          return n === null ? 'not configured' : n.toLocaleString() + ' visits';
        });
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        const mem = (performance as any).memory;
        print(
          [
            '',
            nav ? `page load      ${Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd)} ms (DOMContentLoaded ${Math.round(nav.domContentLoadedEventEnd)} ms)` : 'page load      n/a',
            `transferred    ${Math.round(performance.getEntriesByType('resource').reduce((n, r: any) => n + (r.transferSize || 0), 0) / 1024)} KB over ${performance.getEntriesByType('resource').length} requests`,
            mem ? `JS heap        ${Math.round(mem.usedJSHeapSize / 1048576)} MB` : 'JS heap        n/a in this browser',
            `connection     ${(navigator as any).connection?.effectiveType || (navigator.onLine ? 'online' : 'offline')}`,
            `secure context ${window.isSecureContext ? 'yes (HTTPS)' : 'no'}`,
          ],
          'dim'
        );
        print(['Diagnostics complete.'], 'ok');
        setBusy(false);
        break;
      }

      case 'date':
        print([new Date().toString()]);
        break;
      case 'history':
        print(hist.current.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`));
        break;
      case 'echo':
        print([arg]);
        break;
      case 'whoami':
        print([isAdmin() ? 'albert (administrator)' : 'visitor (read-only)']);
        break;

      case 'sudo':
      case 'login':
        if (isAdmin()) print(['Already signed in as administrator.'], 'ok');
        else {
          print(['Admin password required.'], 'dim');
          setAskingPassword(true);
        }
        break;
      case 'logout':
        adminLogout();
        print(['Signed out.'], 'dim');
        force((n) => n + 1);
        break;

      case 'clear':
        setLines([]);
        break;
      case 'exit':
      case 'close':
        onClose();
        break;

      default: {
        const near = COMMANDS.find((c) => c.startsWith(cmd.toLowerCase()));
        print([`${cmd}: command not found.${near ? ` Did you mean "${near}"?` : ' Type "help".'}`], 'err');
      }
    }
  };

  const prompt = () => (isAdmin() ? 'albert@albert32:~#' : 'visitor@albert32:~$');

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hist.current.length) return;
      histPos.current = histPos.current < 0 ? hist.current.length - 1 : Math.max(0, histPos.current - 1);
      setValue(hist.current[histPos.current]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histPos.current < 0) return;
      histPos.current += 1;
      if (histPos.current >= hist.current.length) {
        histPos.current = -1;
        setValue('');
      } else setValue(hist.current[histPos.current]);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = value.split(/\s+/);
      if (parts.length === 1) {
        const hits = COMMANDS.filter((c) => c.startsWith(parts[0].toLowerCase()));
        if (hits.length === 1) setValue(hits[0] + ' ');
        else if (hits.length > 1) print([hits.join('  ')], 'dim');
      } else if (parts[0] === 'cat') {
        const all = [...Object.keys(FILES), ...PROJECTS.map((p) => 'projects/' + p.id)];
        const hits = all.filter((f) => f.startsWith(parts[1] || ''));
        if (hits.length === 1) setValue('cat ' + hits[0]);
        else if (hits.length > 1) print([hits.join('  ')], 'dim');
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  if (!isOpen) return null;

  const color: Record<Kind, string> = {
    input: 'text-[#c9a24b]',
    out: 'text-[#e8dcc0]',
    ok: 'text-[#7dffc4]',
    err: 'text-rose-400',
    dim: 'text-[#e8dcc0]/50',
    accent: 'text-[#3fb8a0]',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Terminal"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[min(520px,85vh)] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#c9a24b]/50 bg-[#050c0b] shadow-[0_30px_80px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-center justify-between border-b border-[#c9a24b]/25 bg-[#0b1513] px-4 py-2.5 font-mono text-[11px]">
          <span className="flex items-center gap-2 tracking-[0.2em] text-[#c9a24b]">
            <TerminalIcon size={13} /> ALBERT·32 // TTY0
            {isAdmin() && <span className="rounded bg-amber-500/20 px-1.5 text-amber-300">ADMIN</span>}
          </span>
          <button onClick={onClose} aria-label="Close terminal" className="text-[#e8dcc0]/60 hover:text-white">
            <X size={14} />
          </button>
        </div>

        <div
          onClick={() => input.current?.focus()}
          className="flex-1 cursor-text overflow-y-auto p-4 font-mono text-[12px] leading-relaxed"
          aria-live="polite"
        >
          {lines.map((l, i) => (
            <div key={i} className={`whitespace-pre-wrap break-words ${color[l.kind]}`}>
              {l.text || ' '}
            </div>
          ))}
          <div ref={bottom} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (busy) return;
            const v = value;
            setValue('');
            run(v);
          }}
          className="flex items-center border-t border-[#c9a24b]/25 bg-[#0b1513] px-4 py-2.5 font-mono text-[12px]"
        >
          <span className="mr-2 select-none text-[#c9a24b]">{askingPassword ? 'password:' : prompt()}</span>
          <input
            ref={input}
            type={askingPassword ? 'password' : 'text'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={busy}
            aria-label="Terminal input"
            className="flex-1 bg-transparent text-[#e8dcc0] outline-none"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </form>
      </div>
    </div>
  );
};

export default TerminalConsole;
