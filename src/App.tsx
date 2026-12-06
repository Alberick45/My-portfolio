import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Projects from './components/Projects';
import Goals from './components/Goals';
import Blog from './components/Blog';
import Contact from './components/Contact';
import CvSection from './components/CvSection';
import Footer from './components/Footer';
import TerminalConsole from './components/TerminalConsole';
import SystemBoard from './components/system/SystemBoard';
import ArenaPage from './components/arena/ArenaPage';
import type { Mode } from './components/ModeSwitch';
import { VisitorProvider } from './context/VisitorContext';

const MODE_KEY = 'portfolio_mode';

const readMode = (): Mode => {
  const fromUrl = new URLSearchParams(window.location.search).get('mode');
  if (fromUrl === 'classic' || fromUrl === 'system') return fromUrl;
  return localStorage.getItem(MODE_KEY) === 'classic' ? 'classic' : 'system';
};

function PortfolioApp() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [mode, setMode] = useState<Mode>(readMode);
  const [pendingSection, setPendingSection] = useState<string | null>(null);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('pushstate-changed', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('pushstate-changed', handleLocationChange);
    };
  }, []);

  const changeMode = useCallback((m: Mode, sectionId?: string) => {
    localStorage.setItem(MODE_KEY, m);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      setCurrentPath('/');
    }
    setMode(m);
    setPendingSection(m === 'classic' ? sectionId ?? null : null);
    if (!sectionId) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // After switching to the classic pages, scroll to the requested section once it has rendered.
  useEffect(() => {
    if (mode !== 'classic' || !pendingSection) return;
    const t = setTimeout(() => {
      document.getElementById(pendingSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setPendingSection(null);
    }, 60);
    return () => clearTimeout(t);
  }, [mode, pendingSection]);

  const scrollToSection = (sectionId: string) => {
    if (currentPath !== '/') {
      changeMode('classic', sectionId);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Fade classic sections in as they scroll into view.
  useEffect(() => {
    if (mode !== 'classic' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>('main > section:not(#home)'));
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('reveal-active'); io.unobserve(e.target); } }),
      { threshold: 0.08 },
    );
    els.forEach((el) => { el.classList.add('reveal-element'); io.observe(el); });
    return () => io.disconnect();
  }, [mode, currentPath]);

  const terminal = <TerminalConsole isOpen={isTerminalOpen} onClose={() => setIsTerminalOpen(false)} onMode={changeMode} />;

  const route = currentPath.replace(/\/+$/, '').toLowerCase() || '/';

  if (route === '/arena') {
    return (
      <>
        <ArenaPage
          onExit={() => {
            window.history.pushState({}, '', '/');
            window.dispatchEvent(new Event('pushstate-changed'));
          }}
        />
        {terminal}
      </>
    );
  }

  if (route === '/journal') {
    return (
      <div className="classic-skin page-in font-sans min-h-screen bg-[#121316] text-slate-100 flex flex-col justify-between selection:bg-sky-500/30 selection:text-sky-200">
        <div>
          <Header
            onOpenTerminal={() => setIsTerminalOpen(true)}
            onNavigateSection={scrollToSection}
            onSwitchMode={(m) => changeMode(m)}
          />
          <main className="pt-24">
            <Blog teaser={false} />
          </main>
          <Footer onNavigateSection={scrollToSection} />
        </div>
        {terminal}
      </div>
    );
  }

  if (mode === 'system') {
    return (
      <>
        <div className="page-in"><SystemBoard onMode={changeMode} onOpenTerminal={() => setIsTerminalOpen(true)} /></div>
        {terminal}
      </>
    );
  }

  return (
    <div className="classic-skin page-in font-sans min-h-screen bg-[#121316] text-slate-100 selection:bg-sky-500/30 selection:text-sky-200">
      <Header
        onOpenTerminal={() => setIsTerminalOpen(true)}
        onNavigateSection={scrollToSection}
        onSwitchMode={(m) => changeMode(m)}
      />
      <main>
        <Hero />
        <About />
        <Projects />
        <Blog teaser={true} />
        <Goals />
        <Contact />
        <CvSection />
      </main>
      <Footer onNavigateSection={scrollToSection} />
      {terminal}
    </div>
  );
}

function App() {
  return (
    <VisitorProvider>
      <PortfolioApp />
    </VisitorProvider>
  );
}

export default App;
