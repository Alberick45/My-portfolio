import React from 'react';
import ShareButton from './ShareButton';
import { PROFILE } from '../config/siteContent';
import { siteUrl, PORTFOLIO_TEXT } from '../lib/share';

const Footer: React.FC<{ onNavigateSection: (id: string) => void }> = ({ onNavigateSection }) => (
  <footer className="border-t border-white/10 px-5 py-10 text-sm text-slate-500">
    <div className="mx-auto flex max-w-6xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between lg:px-8">
      <p>
        © {new Date().getFullYear()} {PROFILE.name}. Software, apps and IoT from Ghana.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <a href="/#contact" onClick={(e) => { e.preventDefault(); onNavigateSection('contact'); }} className="text-slate-300 hover:text-sky-400">Bring a problem</a>
        <a href={PROFILE.cv} className="text-slate-300 hover:text-sky-400">Résumé</a>
        <ShareButton variant="outline" label="Share" url={siteUrl()} text={PORTFOLIO_TEXT} />
      </div>
    </div>
  </footer>
);

export default Footer;
