import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Problems from './components/home/Problems';
import Work from './components/home/Work';
import WithAI from './components/home/WithAI';
import Learn from './components/home/Learn';
import BeforeAfter from './components/home/BeforeAfter';
import LoosePieces from './components/home/LoosePieces';
import PieceNote from './components/home/PieceNote';
import About from './components/About';
import Projects from './components/Projects';
import Goals from './components/Goals';
import Blog from './components/Blog';
import Contact from './components/Contact';
import CvSection from './components/CvSection';
import TechMarquee from './components/motion/TechMarquee';
import ScrollChrome from './components/motion/ScrollChrome';
import { useScrollFX } from './components/motion/useScrollFX';
import Footer from './components/Footer';
import BuildBench from './components/fx/BuildBench';
import Builders from './components/fx/Builders';
import CommandPalette from './components/fx/CommandPalette';
import TerminalConsole from './components/TerminalConsole';
import ArenaPage from './components/arena/ArenaPage';
import { VisitorProvider } from './context/VisitorContext';

function PortfolioApp() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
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

  const route = currentPath.replace(/\/+$/, '').toLowerCase() || '/';

  // Scroll to a section, going back to the home page first if needed.
  const goTo = useCallback((id: string) => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      setCurrentPath('/');
    }
    setPendingSection(id);
  }, []);

  useEffect(() => {
    if (!pendingSection) return;
    const t = setTimeout(() => {
      document.getElementById(pendingSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setPendingSection(null);
    }, 60);
    return () => clearTimeout(t);
  }, [pendingSection]);

  // Scroll effects for the home sections and the journal page.
  useScrollFX(route === '/' || route === '/journal', route);

  const openTerminal = useCallback(() => setIsTerminalOpen(true), []);

  // Terminal and command menu follow you around.
  const extras = (
    <>
      <TerminalConsole isOpen={isTerminalOpen} onClose={() => setIsTerminalOpen(false)} onNavigate={goTo} />
      <CommandPalette onNavigate={goTo} onOpenTerminal={openTerminal} />
    </>
  );

  // The robot game is no longer linked from the portfolio; old shared links still open it.
  if (route === '/arena') {
    return (
      <div className="theme-dark">
        <ArenaPage
          onExit={() => {
            window.history.pushState({}, '', '/');
            window.dispatchEvent(new Event('pushstate-changed'));
          }}
        />
      </div>
    );
  }

  const journal = route === '/journal';

  return (
    <div className="classic-skin page-in font-sans min-h-screen bg-[#121316] text-slate-100 selection:bg-sky-500/30 selection:text-sky-200">
      <a href="#main" className="skip-link">Skip to content</a>
      <Header onNavigateSection={goTo} />
      {journal ? (
        <main key="journal" id="main" className="pt-24">
          <Blog teaser={false} />
        </main>
      ) : (
        <main key="home" id="main">
          <Hero />
          <Problems />
          <BeforeAfter />
          <Work />
          <WithAI />
          <Learn />
          <TechMarquee />
          <Projects />
          <BuildBench />
          <About />
          <Blog teaser={true} />
          <Goals />
          <Builders />
          <Contact onOpenTerminal={openTerminal} />
          <CvSection />
          <LoosePieces />
        </main>
      )}
      <Footer onNavigateSection={goTo} />
      {!journal && <ScrollChrome />}
      {!journal && <PieceNote />}
      {extras}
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
