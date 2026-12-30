import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Github, Mail } from 'lucide-react';
import { PROFILE } from '../../config/siteContent';

interface Repo { id: number; name: string; html_url: string; language: string | null; pushed_at: string; fork: boolean }

const USER = PROFILE.github.split('/').pop();
const CLONE = `git clone ${PROFILE.github}/Thoughtholder.git`;

const ago = (iso: string) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return 'today';
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
};

// Invitation to other builders, with what has actually been pushed to GitHub lately.
const Builders: React.FC = () => {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    let dead = false;
    fetch(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=12`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d: Repo[]) => !dead && setRepos(d.filter((r) => !r.fork).slice(0, 5)))
      .catch(() => {});
    return () => { dead = true; clearTimeout(timer.current); };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CLONE);
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section id="builders" className="relative border-t border-white/5 px-5">
      <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-2">
        <div>
          <div>
            <h2 className="text-3xl font-bold text-white md:text-4xl">Build <span className="text-sky-400">with me</span></h2>
          </div>
          <p className="mt-4 max-w-md text-lg text-slate-300">
            Making hardware, apps or games? Clone something, break it, and tell me what you would do differently.
          </p>
          <button type="button" onClick={copy} className="mt-6 flex w-full max-w-md items-center gap-3 rounded-lg border border-white/10 bg-black/80 px-4 py-3 text-left theme-dark font-mono text-xs text-emerald-200 hover:border-emerald-400/50">
            <span className="text-slate-500">$</span>
            <span className="flex-1 break-all">{CLONE}</span>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span className="sr-only">{copied ? 'Copied' : 'Copy command'}</span>
          </button>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`mailto:${PROFILE.email}?subject=${encodeURIComponent("Let's build something")}`} className="btn-shine inline-flex items-center gap-2 rounded-lg bg-sky-400 px-5 py-3 font-semibold text-slate-950">
              <Mail size={17} /> Pitch me an idea
            </a>
            <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-5 py-3 font-medium text-slate-100 hover:border-slate-300">
              <Github size={17} /> Follow on GitHub
            </a>
          </div>
        </div>

        <div className="fx-panel overflow-hidden rounded-xl border border-white/10 bg-[#101114] font-mono text-sm">
          <p className="border-b border-white/10 bg-[#1d1f23] px-4 py-2.5 text-xs text-slate-400">~/{USER} · recently pushed</p>
          <ul className="divide-y divide-white/5">
            {repos.map((r) => (
              <li key={r.id}>
                <a href={r.html_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 hover:bg-white/5">
                  <span className="text-amber-300">●</span>
                  <span className="min-w-0 flex-1 truncate text-slate-100">{r.name}</span>
                  <span className="text-xs text-slate-500">{r.language}</span>
                  <span className="w-16 text-right text-xs text-emerald-300">{ago(r.pushed_at)}</span>
                </a>
              </li>
            ))}
            {!repos.length && <li className="px-4 py-3 text-slate-500">The public repositories are on GitHub.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Builders;
