import React, { useEffect, useState } from 'react';
import { Menu, X, Lock } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const LINKS = [
  ['problems', 'Your problem'],
  ['work', 'Work'],
  ['ai', 'How I use AI'],
  ['learn', 'Learn'],
  ['about', 'About'],
  ['journal', 'Journal'],
];

const Header: React.FC<{ onNavigateSection: (id: string) => void }> = ({ onNavigateSection }) => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const admin = localStorage.getItem('isAdminLoggedIn') === 'true';

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const nav = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    onNavigateSection(id);
  };

  const links = (
    <>
      {LINKS.map(([id, label]) => (
        <a key={id} href={`/#${id}`} onClick={nav(id)} className="text-sm text-slate-300 hover:text-sky-400">{label}</a>
      ))}
      {admin && (
        <a href="/journal" onClick={(e) => { e.preventDefault(); window.history.pushState({}, '', '/journal'); window.dispatchEvent(new Event('pushstate-changed')); setOpen(false); }} className="inline-flex items-center gap-1.5 text-sm text-amber-400">
          <Lock size={12} /> Admin journal
        </a>
      )}
      <a href="/#contact" onClick={nav('contact')} className="rounded-lg bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950">Bring a problem</a>
    </>
  );

  return (
    <header className={`fixed z-50 w-full transition-all ${scrolled || open ? 'border-b border-white/5 bg-[#121316]/90 py-3 backdrop-blur-md' : 'py-5'}`}>
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <nav className="flex items-center justify-between">
          <a href="/#" onClick={nav('home')} className="text-lg font-bold tracking-tight text-white">
            Albert<span className="text-sky-400">.</span>
          </a>
          <div className="flex items-center gap-4 lg:gap-6">
            <div className="hidden items-center gap-6 lg:flex">{links}</div>
            <ThemeToggle />
            <button type="button" onClick={() => setOpen(!open)} className="text-slate-200 lg:hidden" aria-label="Toggle menu" aria-expanded={open}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </nav>
        {open && <div className="reveal-in flex flex-col items-start gap-4 pb-3 pt-5 lg:hidden">{links}</div>}
      </div>
    </header>
  );
};

export default Header;
