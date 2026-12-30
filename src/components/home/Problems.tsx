import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { go, sendProblem } from './go';

const PROBLEMS = [
  {
    ask: 'My business still runs on paper',
    fix: 'A simple system for orders, stock and staff',
    steps: ['Watch how the work happens today', 'Build the one screen that saves the most time first', 'Show your team how to use it'],
    proof: 'I have built a restaurant management system that tracks orders, inventory, staff and menus.',
  },
  {
    ask: 'I have an idea for an app',
    fix: 'A working first version you can put in people’s hands',
    steps: ['Cut the idea down to the part that matters', 'Build it for phone or desktop', 'Test it with real users and improve'],
    proof: 'ThoughtHolder, my capture app, runs on Android and Windows and works offline.',
  },
  {
    ask: 'People can’t find me online',
    fix: 'A fast website that says what you do and how to reach you',
    steps: ['Write it around what your customers search for', 'Build it to load quickly on a phone', 'Make it easy for you to update'],
    proof: 'I built the BuzzChat Labs community website, with content that can be edited in one file.',
  },
  {
    ask: 'I need a machine or sensor to do something',
    fix: 'A connected device with a dashboard you can check from anywhere',
    steps: ['Choose parts that fit your budget', 'Write the firmware and test each part alone', 'Add a dashboard for live readings'],
    proof: 'Sanitary Hub Pro is a vending machine I built with fingerprint access and live stock.',
  },
  {
    ask: 'I keep doing the same task by hand',
    fix: 'An automation that does it for you',
    steps: ['List the steps you repeat', 'Automate them and keep you in control', 'Check the results with you before relying on it'],
    proof: 'I automated birthday wishes so they go out to people by SMS on their own.',
  },
  {
    ask: 'I don’t understand the tech',
    fix: 'A plain explanation, then a path you can follow',
    steps: ['Start from what you already know', 'Build something tiny together', 'Leave you able to carry on'],
    proof: 'I led the IoT track at Aaenics as a tutor, and I help organise builders at BuzzChat Labs.',
  },
];

const Problems: React.FC = () => {
  const [sel, setSel] = useState(0);
  const p = PROBLEMS[sel];

  return (
    <section id="problems" className="relative border-t border-white/5 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            What's your <span className="text-sky-400">problem</span>?
          </h2>
          <p className="mt-4 text-lg text-slate-400">Pick the one that sounds like you.</p>
        </div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[5fr_7fr]">
          <div className="flex flex-col gap-2" role="tablist" aria-label="Problems">
            {PROBLEMS.map((q, i) => (
              <button
                key={q.ask}
                type="button"
                role="tab"
                aria-selected={i === sel}
                onClick={() => setSel(i)}
                className={`flex items-center justify-between gap-3 rounded-xl border px-5 py-4 text-left transition-all ${
                  i === sel ? 'border-sky-400 bg-sky-500/15 text-white lg:translate-x-2' : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-white/25'
                }`}
              >
                {q.ask}
                <ArrowRight size={16} className={i === sel ? 'text-sky-300' : 'text-slate-600'} />
              </button>
            ))}
          </div>

          <div role="tabpanel" className="panel-workshop rounded-2xl border border-white/10 p-7 md:p-9">
            <div key={sel} className="reveal-in">
              <p className="text-sm text-slate-500">What I would build</p>
              <h3 className="mt-1 text-2xl font-semibold text-white md:text-3xl">{p.fix}</h3>
              <ol className="mt-6 space-y-3">
                {p.steps.map((s, i) => (
                  <li key={s} className="reveal-in flex items-start gap-3 text-slate-300" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-300">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <p className="mt-7 border-l-2 border-amber-400/60 pl-4 text-slate-400">{p.proof}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => sendProblem(`${p.ask}. Here is what happens: `)} className="btn-shine rounded-lg bg-sky-400 px-5 py-3 font-semibold text-slate-950">
                  This is me, let's talk
                </button>
                <button type="button" onClick={() => go('contact')} className="px-2 py-3 font-medium text-slate-300 underline underline-offset-4 hover:text-white">
                  Mine is different
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Problems;
