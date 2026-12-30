import React from 'react';
import { Terminal, Layers } from 'lucide-react';
import { ACHIEVEMENTS, PROJECTS, SKILLS } from '../config/siteContent';

const About: React.FC = () => {
  return (
    <section id="about" className="py-20 bg-blueprint-grid bg-[#121316] border-t border-sky-950/40 relative">
      <div className="absolute inset-0 bg-dot-grid opacity-30 pointer-events-none"></div>

      <div className="container mx-auto px-4 md:px-6 z-10 relative">

        {/* Section Header */}
        <div className="mb-16 border-b border-sky-950/80 pb-6 flex flex-col md:flex-row md:items-end justify-between">
          <div>
            <span className="font-mono-tech text-xs text-sky-500 uppercase tracking-widest">About me</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mt-1">
              About <span className="text-sky-400">Albert</span>
            </h2>
          </div>
          <div className="text-slate-400 text-xs font-mono-tech flex items-center gap-4 mt-4 md:mt-0">
            <span>Open to work and collaboration</span>
            <span className="text-sky-500"></span>
            <span>Tema, Ghana</span>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Col 1: Bio Column */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="panel-workshop p-6 rounded-xl border-sky-500/10 bg-slate-900/40 relative overflow-hidden flex-1 flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 rounded-full blur-3xl"></div>

              <div>
                <h3 className="font-mono-tech text-sky-400 text-sm mb-4 flex items-center">
                  <Terminal size={16} className="mr-2" />
                  Who I am
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed mb-4">
                  I love finding what is not working for someone and building the thing that fixes it, whether that is an app,
                  a website or a device.
                </p>
                <p className="text-slate-300 text-sm leading-relaxed">
                  I learn whatever the problem asks for, I use AI to move faster, and I like teaching what I learn.
                </p>
              </div>

              <div className="mt-6 pt-6 border-t border-sky-950/60">
                <h3 className="font-mono-tech text-sky-400 text-sm mb-3 flex items-center">
                  <Layers size={16} className="mr-2" />
                  Where I am
                </h3>
                <p className="text-slate-300 leading-relaxed font-sans text-xs">
                  Fourth-year Computer Science and Engineering at UMaT, Ghana. Robotics and IoT Lead at GDG on Campus,
                  and an organiser at BuzzChat Labs.
                </p>
              </div>
            </div>
          </div>


          {/* Col 2: what is being built right now */}
          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-xl border border-white/10 bg-slate-900/60 p-6">
              <h3 className="text-lg font-semibold text-white">What I'm working on</h3>
              <ul className="mt-5 space-y-5">
                {PROJECTS.filter((p) => p.status !== 'complete').map((p) => (
                  <li key={p.id}>
                    <p className="font-medium text-white">
                      {p.name}{' '}
                      <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-xs font-normal text-slate-300">
                        {{ complete: 'Finished', in_progress: 'In progress', paused: 'Paused' }[p.status]}
                      </span>
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{p.kind}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14">
          <h3 className="mb-6 text-2xl font-bold text-white">Problems solved against the clock</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ACHIEVEMENTS.slice(0, 4).map((a) => (
              <div key={a.title} className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
                <p className="font-semibold text-sky-400">{a.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{a.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14">
          <h3 className="mb-6 text-2xl font-bold text-white">Skills</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SKILLS.map((g) => (
              <div key={g.group} className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
                <h4 className="mb-3 text-sm font-semibold text-sky-400">{g.group}</h4>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((i) => (
                    <span key={i} className="rounded-md bg-white/5 px-2.5 py-1 text-sm text-slate-200">{i}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
};

export default About;