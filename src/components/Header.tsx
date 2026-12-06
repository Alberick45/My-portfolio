import React, { useState, useEffect } from 'react';
import { Menu, X, Terminal, Cpu, Lock } from 'lucide-react';
import ModeSwitch, { type Mode } from './ModeSwitch';

interface HeaderProps {
  onOpenTerminal: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onSwitchMode?: (m: Mode) => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenTerminal, onNavigateSection, onSwitchMode }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    return localStorage.getItem('isAdminLoggedIn') === 'true';
  });

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    const handleStorageChange = () => {
      setIsAdminLoggedIn(localStorage.getItem('isAdminLoggedIn') === 'true');
    };

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const handleNavClick = (sectionId: string, e: React.MouseEvent) => {
    if (onNavigateSection) {
      e.preventDefault();
      onNavigateSection(sectionId);
    }
    setIsMenuOpen(false);
  };

  const handleGoToJournalPage = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsMenuOpen(false);
    window.history.pushState({}, '', '/journal');
    window.dispatchEvent(new Event('pushstate-changed'));
  };

  return (
    <header className={`fixed w-full z-50 transition-all duration-300 font-mono-tech ${
      isScrolled 
        ? 'bg-slate-950/80 backdrop-blur-md border-b border-sky-950 py-2' 
        : 'bg-transparent py-4'
    }`}>
      <div className="container mx-auto px-4 md:px-6">
        <nav className="flex justify-between items-center bg-slate-900/60 border border-sky-950/50 rounded-xl px-4 py-2.5 shadow-lg backdrop-blur-sm">
          <a
            href="/#"
            onClick={(e) => handleNavClick('home', e)}
            className="flex items-center space-x-2 text-lg font-bold text-sky-400 tracking-wider"
          >
            <Cpu size={18} className="text-sky-400 animate-pulse" />
            <span>ALBERT<span className="text-amber-400">.DEV</span></span>
            <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-normal uppercase tracking-normal hidden sm:inline-block">Classic</span>
          </a>
          
          {/* Mobile menu button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden text-sky-400 hover:text-white"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          
          {/* Desktop menu */}
          <div className="hidden md:flex items-center space-x-6">
            <a href="/#" onClick={(e) => handleNavClick('home', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Home</a>
            <a href="/#about" onClick={(e) => handleNavClick('about', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">About</a>
            <a href="/#workshop" onClick={(e) => handleNavClick('workshop', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Workshop</a>
            <a href="/#journal" onClick={(e) => handleNavClick('journal', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Journal</a>
            <a href="/#roadmap" onClick={(e) => handleNavClick('roadmap', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Roadmap</a>
            <a href="/#contact" onClick={(e) => handleNavClick('contact', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Contact</a>
            <a href="/#cv" onClick={(e) => handleNavClick('cv', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Résumé</a>
            <a href="/arena" onClick={(e) => { e.preventDefault(); window.history.pushState({}, '', '/arena'); window.dispatchEvent(new Event('pushstate-changed')); setIsMenuOpen(false); }} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Arena</a>
            
            {isAdminLoggedIn && (
              <a
                href="/journal"
                onClick={handleGoToJournalPage}
                className="bg-amber-500/10 border border-amber-500/40 text-amber-400 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide flex items-center transition-all shadow-[0_0_10px_rgba(245,158,11,0.2)]"
              >
                <Lock size={12} className="mr-1.5 text-amber-400 animate-pulse" />
                Admin Journal
              </a>
            )}

            {onSwitchMode && <ModeSwitch mode="classic" onChange={onSwitchMode} />}
            <button 
              onClick={() => {
                if (onNavigateSection) onNavigateSection('contact');
                onOpenTerminal();
              }}
              className="border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 px-3.5 py-1.5 rounded-lg text-xs uppercase tracking-wide flex items-center transition-all"
            >
              <Terminal size={12} className="mr-1.5" />
              Terminal.exe
            </button>
          </div>
        </nav>
        
        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden mt-2 bg-slate-900 border border-sky-950/80 rounded-xl p-4 flex flex-col space-y-3.5 shadow-2xl">
            <a href="/#" onClick={(e) => handleNavClick('home', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Home</a>
            <a href="/#about" onClick={(e) => handleNavClick('about', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">About</a>
            <a href="/#workshop" onClick={(e) => handleNavClick('workshop', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Workshop</a>
            <a href="/#journal" onClick={(e) => handleNavClick('journal', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Journal</a>
            <a href="/#roadmap" onClick={(e) => handleNavClick('roadmap', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Roadmap</a>
            <a href="/#contact" onClick={(e) => handleNavClick('contact', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Contact</a>
            <a href="/#cv" onClick={(e) => handleNavClick('cv', e)} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Résumé</a>
            <a href="/arena" onClick={(e) => { e.preventDefault(); window.history.pushState({}, '', '/arena'); window.dispatchEvent(new Event('pushstate-changed')); setIsMenuOpen(false); }} className="text-slate-300 hover:text-sky-400 transition-colors text-sm uppercase tracking-wide">Arena</a>
            {onSwitchMode && <ModeSwitch mode="classic" onChange={(m) => { setIsMenuOpen(false); onSwitchMode(m); }} />}
            <button 
              onClick={() => {
                if (onNavigateSection) onNavigateSection('contact');
                onOpenTerminal();
                setIsMenuOpen(false);
              }}
              className="border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 px-4 py-2 rounded-lg text-sm uppercase tracking-wide flex items-center justify-center transition-all w-full"
            >
              <Terminal size={14} className="mr-2" />
              Terminal.exe
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;