import React from 'react';
import { Download, ExternalLink, FileText } from 'lucide-react';
import { PROFILE } from '../config/siteContent';

const CvSection: React.FC = () => (
  <section id="cv" className="relative border-t border-sky-950/40 bg-blueprint-grid bg-[#121316] py-20">
    <div className="container mx-auto px-4 md:px-6">
      <div className="mx-auto">
        <div className="mb-6 flex items-center gap-3 font-mono-tech">
          <FileText className="text-sky-400" size={22} />
          <h2 className="text-2xl font-bold tracking-wide text-slate-100">Résumé</h2>
        </div>
        <p className="mb-5 max-w-2xl text-slate-400">
          Open to projects, internships and collaboration. One page, always the latest version.
        </p>
        <div className="mb-5 flex flex-wrap gap-3">
          <a
            href={PROFILE.cv}
            download="Albert-Baiden-Amissah-Resume.pdf"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
          >
            <Download size={15} /> Download PDF
          </a>
          <a
            href={PROFILE.cv}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-sky-500/40 px-4 py-2 text-sm text-sky-300 hover:bg-sky-500/10"
          >
            <ExternalLink size={15} /> Open in new tab
          </a>
        </div>
        <iframe
          title="Résumé preview"
          src={`${PROFILE.cv}#toolbar=0&navpanes=0`}
          className="hidden h-[80vh] w-full rounded-xl border border-sky-950 bg-white md:block"
        />
      </div>
    </div>
  </section>
);

export default CvSection;
