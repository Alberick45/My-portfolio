import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Layers } from 'lucide-react';
import { PROJECTS, SKILLS } from '../config/siteContent';

interface AboutProps {
  onOpenModal?: (title: string, content: React.ReactNode, subtitle?: string) => void;
}

const About: React.FC<AboutProps> = ({ onOpenModal }) => {
  const [mousePosPct, setMousePosPct] = useState({ x: 50, y: 50 });
  const [isHovered, setIsHovered] = useState(false);
  const [trail, setTrail] = useState<{ x: number; y: number; id: number }[]>([]);
  const [spotlightRadius, setSpotlightRadius] = useState(0);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const trailIdRef = useRef(0);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePosPct({ x, y });
    setSpotlightRadius(0.05); // narrower active area

    setTrail((prev) => {
      const next = [...prev, { x, y, id: trailIdRef.current++ }];
      if (next.length > 12) next.shift(); // keep trail points
      return next;
    });

    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    inactivityTimerRef.current = setTimeout(() => {
      setSpotlightRadius(0); // Fade off spotlight when mouse is stable
    }, 250);
  };

  useEffect(() => {
    if (!isHovered) {
      setTrail([]);
      setSpotlightRadius(0);
      return;
    }
    const interval = setInterval(() => {
      setTrail((prev) => {
        if (prev.length === 0) return prev;
        return prev.slice(1); // Gradually fade tail (slower speed)
      });
    }, 110);
    return () => clearInterval(interval);
  }, [isHovered]);

  useEffect(() => {
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate scroll progress through the viewport
      // Starts revealing when the top of the element enters the bottom 90% of screen
      // Fully revealed when the top of the element reaches the top 20% of screen
      const startReveal = windowHeight * 0.9;
      const endReveal = windowHeight * 0.2;

      const elementTop = rect.top;
      const progress = Math.min(Math.max((startReveal - elementTop) / (startReveal - endReveal), 0), 1);

      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
            <span>STATUS: ACTIVE_BUILDER</span>
            <span className="text-sky-500"></span>
            <span>LOC: GH_TEMA</span>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Col 1: Bio Column */}
          <div className="lg:col-span-4 flex flex-col justify-between space-y-6">
            <div className="panel-workshop p-6 rounded-xl border-sky-500/10 bg-slate-900/40 relative overflow-hidden flex-1 flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 rounded-full blur-3xl"></div>

              <div>
                <h3 className="font-mono-tech text-sky-400 text-sm mb-4 flex items-center">
                  <Terminal size={16} className="mr-2" />
                  IDENTITY_QUERY.sh
                </h3>
                <p className="text-slate-300 text-xs leading-relaxed mb-4">
                  I am a multidisciplinary engineer who loves building concrete physical interfaces and back-end architectures.
                  My projects focus on optimizing performance, learning from design iterations, and creating tactile digital experiences.
                </p>
                <p className="text-slate-300 text-xs leading-relaxed">
                  I believe in learning through building and documentation, creating systems that are both highly functional and visually clean.
                </p>
              </div>

              <div className="mt-6 pt-6 border-t border-sky-950/60">
                <h3 className="font-mono-tech text-sky-400 text-sm mb-3 flex items-center">
                  <Layers size={16} className="mr-2" />
                  CURRENT_FOCUS.log
                </h3>
                <p className="text-slate-300 leading-relaxed font-sans text-xs">
                  Right now, I like exploring embedded logic on ESP32 boards and building systems that bridge the gap between software services and the physical world.
                  I am currently experimenting with custom wireless communication protocols, local AI integrations, and structural CAD prototyping.
                </p>
              </div>
            </div>
          </div>

          {/* Col 2: Stylized Portrait Frame */}
          <div className="lg:col-span-4 flex">
            <div className="panel-workshop p-3 rounded-xl border-sky-500/10 relative overflow-hidden group w-full flex flex-col justify-between">
              <div className="absolute top-2 left-2 text-[8px] font-mono-tech text-sky-500/60 uppercase tracking-widest">Albert</div>

              <div
                ref={containerRef}
                onMouseMove={handleMouseMove}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className="relative overflow-hidden rounded-lg flex-1 min-h-[340px] bg-slate-950/40 cursor-crosshair group-hover:scale-[1.02] transition-transform duration-500"
              >
                {/* SVG Image masking container for fluid/acid effect */}
                <svg className="absolute inset-0 w-full h-full rounded-lg pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    {/* Acid distortion filter */}
                    <filter id="acid-distortion" x="-50%" y="-50%" width="200%" height="200%">
                      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="4" result="noise" />
                      <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.22" xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                    {/* Bounding box relative mask */}
                    {/* Soft vertical feather: colour rises from the top as you scroll, no hard edge */}
                    <linearGradient id="reveal-feather" x1="0" y1="0" x2="0" y2="1">
                      <stop offset={Math.max(0, scrollProgress * 1.35 - 0.35)} stopColor="white" />
                      <stop offset={Math.min(1, scrollProgress * 1.35)} stopColor="black" />
                    </linearGradient>
                    <mask id="liquid-mask" maskContentUnits="objectBoundingBox">
                      <rect width="1" height="1" fill="black" />

                      {/* Scroll-driven liquid reveal for touch/mobile screens */}
                      {isTouchDevice && scrollProgress > 0 && (
                        <rect x="0" y="0" width="1" height="1" fill="url(#reveal-feather)" />
                      )}

                      {/* Active fluid trail circles */}
                      {trail.map((point, idx) => {
                        const ratio = (idx + 1) / trail.length;
                        return (
                          <circle
                            key={point.id}
                            cx={point.x / 100}
                            cy={point.y / 100}
                            r={0.07 * ratio}
                            fill="white"
                            filter="url(#acid-distortion)"
                          />
                        );
                      })}
                      {/* Cursor spotlight - shrinks when mouse stops */}
                      <circle
                        cx={mousePosPct.x / 100}
                        cy={mousePosPct.y / 100}
                        r={spotlightRadius}
                        fill="white"
                        filter="url(#acid-distortion)"
                        style={{ transition: 'r 0.35s cubic-bezier(0.19, 1, 0.22, 1)' }}
                      />
                    </mask>
                  </defs>

                  {/* Base Grayscale Image */}
                  {/* Base Grayscale Image */}
                  <image
                    href="/albert-transparent.png"
                    width="100%"
                    height="100%"
                    preserveAspectRatio="xMidYMid slice"
                    className="grayscale contrast-125 brightness-90 transition-all duration-500"
                  />

                  {/* Masked Color Image - matched scale, background removed */}
                  <image
                    href="/albert2-transparent.png"
                    width="100%"
                    height="100%"
                    preserveAspectRatio="xMidYMid slice"
                    mask="url(#liquid-mask)"
                  />
                </svg>

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-60 pointer-events-none z-20"></div>
                {/* Scanner/Scanline effect */}
                <div className="absolute inset-0 bg-scanline pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity z-30"></div>
                {/* Blueprint crosshairs / corners */}
                <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-sky-500/40 z-30 pointer-events-none"></div>
                <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-sky-500/40 z-30 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-sky-500/40 z-30 pointer-events-none"></div>
                <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-sky-500/40 z-30 pointer-events-none"></div>
              </div>
            </div>
          </div>

          {/* Col 3: what is being built right now */}
          <div className="lg:col-span-4 flex">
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