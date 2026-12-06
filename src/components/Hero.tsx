import React from 'react';
import { ArrowRight, Download, Gamepad2 } from 'lucide-react';
import { PROFILE } from '../config/siteContent';

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const FACTS: [string, string][] = [
  ['Studying', 'B.Sc. Computer Science & Engineering, UMaT (Level 400)'],
  ['Previously', 'IoT Head at Aaenics'],
  ['Recent', '1st at the UMaT Hackathon, Best Notebook at the Ghana Robotics Competition 2025'],
  ['Looking for', 'An internship in embedded web, software or IoT'],
];

const Hero: React.FC = () => (
  <section id="home" className="relative flex min-h-[88vh] items-center overflow-hidden px-4 pb-16 pt-32">
    <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.25fr_1fr]">
      <div className="reveal-in">
        <p className="mb-5 inline-flex items-center gap-2 text-sm text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> Open to internships
        </p>
        <h1 className="text-5xl font-bold leading-[1.05] tracking-tight text-white md:text-7xl">
          {PROFILE.short}
          <br />
          <span className="text-sky-400">builds things</span>
          <br />
          that blink, sense and ship.
        </h1>
        <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-300">
          I'm {PROFILE.name}, a fourth-year Computer Science and Engineering student in Ghana. I work on embedded firmware, web
          dashboards and mobile apps, and I like taking an idea all the way from a sketch to something people can use.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <button
            onClick={() => go('workshop')}
            className="inline-flex items-center gap-2 rounded-md bg-sky-400 px-5 py-3 font-semibold text-slate-950 transition-transform hover:-translate-y-0.5"
          >
            See my projects <ArrowRight size={17} />
          </button>
          <a
            href={PROFILE.cv}
            className="inline-flex items-center gap-2 rounded-md border border-slate-600 px-5 py-3 font-medium text-slate-100 transition-colors hover:border-slate-300"
          >
            <Download size={17} /> Résumé
          </a>
          <a
            href="/arena"
            onClick={(e) => {
              e.preventDefault();
              window.history.pushState({}, '', '/arena');
              window.dispatchEvent(new Event('pushstate-changed'));
            }}
            className="inline-flex items-center gap-2 px-2 py-3 font-medium text-slate-300 underline-offset-4 hover:text-white hover:underline"
          >
            <Gamepad2 size={17} /> Try to beat my robot
          </a>
        </div>
      </div>

      <dl className="reveal-in space-y-5 border-l border-slate-700 pl-7 [animation-delay:120ms]">
        {FACTS.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-slate-500">{k}</dt>
            <dd className="mt-0.5 text-slate-100">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default Hero;
