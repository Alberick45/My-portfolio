import React, { useState } from 'react';
import { ExternalLink, Github } from 'lucide-react';
import ProjectDiagram from '../motion/ProjectDiagram';
import LoosePiece from './LoosePiece';

type Kind = 'Apps' | 'Web' | 'Devices' | 'Games';
const GH = 'https://github.com/Alberick45/';

const WORK: { id: string; name: string; kind: Kind; problem: string; built: string; stack: string; live?: string; code?: string; wip?: boolean }[] = [
  {
    id: 'sanitary-hub-pro', name: 'Sanitary Hub Pro', kind: 'Devices',
    problem: 'Essential products need to be available without someone standing there selling them.',
    built: 'An ESP32 vending machine with keypad and fingerprint checks, plus a dashboard for live stock.',
    stack: 'ESP32 · Fingerprint · Dashboard',
  },
  {
    id: 'thoughtholder', name: 'ThoughtHolder', kind: 'Apps',
    problem: 'Good ideas arrive mid-walk or mid-lecture and are gone minutes later.',
    built: 'A one-tap voice and text capture app for Android and Windows that works offline.',
    stack: 'Flutter · SQLite · Encryption', live: 'https://thoughtholder.vercel.app', code: GH + 'Thoughtholder',
  },
  {
    id: 'alverri', name: 'Alverri', kind: 'Apps',
    problem: 'A pile of course PDFs and no idea what to study today.',
    built: 'A study planner that runs on your own computer and suggests a short plan each day, with a reason for each item.',
    stack: 'TypeScript · Python · Local-first', code: GH + 'Alverri',
  },
  {
    id: 'capable', name: 'CapAble', kind: 'Web', wip: true,
    problem: 'People with disabilities waste time on job listings that demand things they cannot do.',
    built: 'So far, a backend that gathers remote jobs and matches them to what each person can do. Not finished yet; I plan to continue it.',
    stack: 'Node.js · TypeScript', code: GH + 'capable',
  },
  {
    id: 'buzzchat', name: 'BuzzChat Labs', kind: 'Web',
    problem: 'Beginners want to build but have nowhere to start and nobody to build with.',
    built: 'The community’s website and a Telegram assistant for joining teams.',
    stack: 'React · Node.js · Postgres', live: 'https://buzzchatlabs-website.vercel.app', code: GH + 'buzzchatlabs-website',
  },
  {
    id: 'bugdelve', name: 'Bugdelve', kind: 'Games',
    problem: 'Practising debugging is usually dull and lonely.',
    built: 'A multiplayer 3D dungeon where every monster is a broken Python program you have to fix.',
    stack: 'Three.js · WebSockets · Python', code: GH + 'bugdelve',
  },
  {
    id: 'santas-ride', name: 'Santa’s Ride', kind: 'Games',
    problem: 'A community build weekend needed something fun that felt like home.',
    built: 'A 3D delivery game on an aboboyaa through a Ghana-style town.',
    stack: '3D web game', live: 'https://santas-ride.vercel.app', code: GH + 'Santas-ride',
  },
  {
    id: 'robocar', name: 'RoboCar Controller', kind: 'Devices',
    problem: 'A robot car needed a controller that was not a tangle of wires.',
    built: 'An Android app that drives it over Bluetooth, arm included.',
    stack: 'Kotlin · Jetpack Compose · HC-05', code: GH + 'bluetoothrccontroller',
  },
];

const KINDS: ('All' | Kind)[] = ['All', 'Apps', 'Web', 'Devices', 'Games'];

const Work: React.FC = () => {
  const [kind, setKind] = useState<'All' | Kind>('All');

  return (
    <section id="work" className="relative border-t border-white/5 px-5">
      <LoosePiece id="notice" className="right-[8%] top-[0.6rem] rotate-[17deg]" />
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            Problems I've <span className="text-sky-400">already</span> taken on
          </h2>
          <p className="mt-4 text-lg text-slate-400">Each one started as something that bothered someone.</p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
              className={`rounded-full border px-4 py-1.5 text-sm ${kind === k ? 'border-sky-400 bg-sky-400 font-semibold text-slate-950' : 'border-white/15 text-slate-300 hover:border-white/40'}`}>
              {k}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {WORK.filter((w) => kind === 'All' || w.kind === kind).map((w) => (
            <article key={w.id} className="panel-workshop flex flex-col rounded-2xl border border-white/10 p-6">
              {(w.id === 'sanitary-hub-pro' || w.id === 'thoughtholder' || w.id === 'alverri') && (
                <div className="mb-5">
                  {/* The Alverri diagram describes the earlier hardware idea, so use the generic flow. */}
                  <ProjectDiagram id={w.id === 'alverri' ? 'planner' : w.id} compact showCaption={false} />
                </div>
              )}
              <h3 className="flex flex-wrap items-center gap-2 text-xl font-semibold text-white">
                {w.name}
                {w.wip && <span className="rounded-full border border-amber-400/50 px-2.5 py-0.5 text-xs font-medium text-amber-300">Still building</span>}
              </h3>
              <p className="mt-3 text-sm text-slate-500">The problem</p>
              <p className="text-slate-300">{w.problem}</p>
              <p className="mt-3 text-sm text-slate-500">What I built</p>
              <p className="flex-1 text-slate-300">{w.built}</p>
              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-4 text-sm">
                <span className="mr-auto text-slate-500">{w.stack}</span>
                {w.live && <a href={w.live} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-sky-200">Try it <ExternalLink size={14} /></a>}
                {w.code && <a href={w.code} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"><Github size={14} /> Code</a>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Work;
