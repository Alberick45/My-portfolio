import React from 'react';
import { Gamepad2, ShieldCheck, Sparkles } from 'lucide-react';

const CARDS = [
  {
    icon: Gamepad2,
    title: 'A real game, not a screenshot',
    body: 'Right here in the page there is a robot-programming game with 100 levels and a live leaderboard. You can drive it with building blocks, Python or Arduino C, in 3D.',
    note: 'React, TypeScript, three.js',
  },
  {
    icon: ShieldCheck,
    title: 'Scores that cannot be faked',
    body: 'When you post a score, the server does not take your word for it. It replays your exact program itself and only then writes it on the board.',
    note: 'Deterministic simulator shared by browser and server',
  },
  {
    icon: Sparkles,
    title: 'Built fast, with Claude Code',
    body: 'I use Claude Code as a power tool. I decide what to build, review every change, test it on real devices and fix what is wrong. This whole site came together that way.',
    note: 'Directed, reviewed and tested by me',
  },
];

const STATS: [number, string, string][] = [
  [111, '', 'puzzle levels, each proved solvable'],
  [3, '', 'ways to program: blocks, Python, C'],
  [4, '', 'vehicle upgrades with a score cost'],
  [2, '', 'looks: System board and Classic'],
];

const Showcase: React.FC = () => (
  <section id="showcase" className="relative border-t border-white/5 py-24">
    <div className="container mx-auto px-5">
      <div className="mb-14 max-w-2xl">
        <p className="mb-3 text-sm font-medium text-sky-400">What you are looking at</p>
        <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
          A portfolio you can <span className="text-sky-400">play with</span>.
        </h2>
        <p className="mt-5 text-lg leading-relaxed text-slate-400">
          Most portfolios are a list. This one is a small product: it has a game, a leaderboard, an assistant, a terminal and two
          different looks. Here is why that matters.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {CARDS.map(({ icon: Icon, title, body, note }) => (
          <article key={title} className="panel-workshop group flex flex-col rounded-2xl p-7">
            <span className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
              <Icon size={24} />
            </span>
            <h3 className="mb-3 text-xl font-semibold text-white">{title}</h3>
            <p className="flex-1 leading-relaxed text-slate-400">{body}</p>
            <p className="mt-6 border-t border-white/10 pt-4 text-xs text-slate-500">{note}</p>
          </article>
        ))}
      </div>

      <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-white/10 pt-12 md:grid-cols-4">
        {STATS.map(([n, suffix, label]) => (
          <div key={label} data-reveal="up">
            <dt className="bg-gradient-to-b from-white to-sky-300 bg-clip-text text-5xl font-bold tabular-nums text-transparent md:text-6xl">
              <span data-count={n} data-suffix={suffix}>0</span>
            </dt>
            <dd className="mt-2 max-w-[16rem] text-sm leading-snug text-slate-400">{label}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default Showcase;
