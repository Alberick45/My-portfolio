import React from 'react';

// Small, dependency-free, XSS-safe markdown renderer for journal posts.
// Everything is rendered through React elements (never innerHTML), and URLs are allow-listed.

export const wordCount = (text: string): number => (text.trim().match(/\S+/g) || []).length;

export const readingMinutes = (text: string): number => Math.max(1, Math.round(wordCount(text) / 200));

export const readTimeLabel = (text: string): string => `${readingMinutes(text)} min read`;

const safeUrl = (url: string): string | null => {
  const u = url.trim();
  if (/^(https?:|mailto:|\/|#)/i.test(u)) return u;
  return null;
};
const safeMediaUrl = (url: string): string | null => {
  const u = url.trim();
  if (/^(https?:\/\/|\/|data:(image|video)\/)/i.test(u)) return u;
  return null;
};

const INLINE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)\s]+\))/g;

function inline(text: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  INLINE.lastIndex = 0;
  while ((m = INLINE.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyBase}-${i++}`;
    if (tok.startsWith('`')) {
      out.push(
        <code key={k} className="rounded bg-slate-800 px-1 py-0.5 font-mono-tech text-[0.85em] text-amber-300">
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith('**')) {
      out.push(<strong key={k} className="font-bold text-white">{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('*')) {
      out.push(<em key={k} className="italic text-sky-200">{tok.slice(1, -1)}</em>);
    } else {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      const href = lm ? safeUrl(lm[2]) : null;
      out.push(
        href ? (
          <a key={k} href={href} target="_blank" rel="noopener noreferrer" className="text-sky-400 underline underline-offset-2 hover:text-sky-300">
            {lm![1]}
          </a>
        ) : (
          tok
        )
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const isVideoUrl = (alt: string, url: string) => alt.toLowerCase() === 'video' || /\.(mp4|webm|ogg|mov)$/i.test(url) || /^data:video\//i.test(url);

export const Markdown: React.FC<{ source: string }> = ({ source }) => {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();

    if (t === '' || t === '#') { i++; continue; }

    // Fenced code
    if (t.startsWith('```')) {
      const lang = t.slice(3).trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) buf.push(lines[i++]);
      i++;
      blocks.push(
        <figure key={key++} className="my-5 overflow-hidden rounded-lg border border-sky-950 bg-slate-950">
          {lang && <figcaption className="border-b border-sky-950 px-3 py-1 font-mono-tech text-[10px] uppercase tracking-widest text-sky-500">{lang}</figcaption>}
          <pre className="overflow-x-auto p-3 font-mono-tech text-[12px] leading-relaxed text-emerald-300"><code>{buf.join('\n')}</code></pre>
        </figure>
      );
      continue;
    }

    // Image / video on its own line
    const media = t.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (media) {
      const alt = media[1];
      const url = safeMediaUrl(media[2]);
      i++;
      if (!url) continue;
      blocks.push(
        <figure key={key++} className="my-6 overflow-hidden rounded-xl border border-sky-500/20 bg-slate-950 p-2">
          {isVideoUrl(alt, url) ? (
            <video src={url} controls className="max-h-[420px] w-full rounded-lg bg-black object-contain" />
          ) : (
            <img src={url} alt={alt} loading="lazy" className="mx-auto max-h-[520px] w-full rounded-lg bg-slate-900 object-contain" />
          )}
          {alt && alt.toLowerCase() !== 'video' && (
            <figcaption className="mt-2 text-center font-mono-tech text-[10px] text-slate-500">{alt}</figcaption>
          )}
        </figure>
      );
      continue;
    }

    // Headings
    const h = t.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const cls = [
        'mt-9 mb-3 border-b border-sky-950/60 pb-2 text-xl font-bold text-white',
        'mt-8 mb-2 text-lg font-bold text-white',
        'mt-6 mb-2 font-mono-tech text-xs font-bold uppercase tracking-widest text-sky-400',
      ][level - 1];
      const Tag = (['h2', 'h3', 'h4'] as const)[level - 1];
      blocks.push(<Tag key={key++} className={cls}>{inline(h[2], `h${key}`)}</Tag>);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) {
      blocks.push(<hr key={key++} className="my-8 border-sky-950" />);
      i++;
      continue;
    }

    // Blockquote
    if (t.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) buf.push(lines[i++].trim().replace(/^>\s?/, ''));
      blocks.push(
        <blockquote key={key++} className="my-5 border-l-2 border-sky-500/50 pl-4 italic text-slate-400">
          {inline(buf.join(' '), `q${key}`)}
        </blockquote>
      );
      continue;
    }

    // Lists
    if (/^[-*]\s+/.test(t) || /^\d+\.\s+/.test(t)) {
      const ordered = /^\d+\.\s+/.test(t);
      const items: string[] = [];
      while (i < lines.length) {
        const lt = lines[i].trim();
        const re = ordered ? /^\d+\.\s+(.*)$/ : /^[-*]\s+(.*)$/;
        const mm = lt.match(re);
        if (!mm) break;
        items.push(mm[1]);
        i++;
      }
      const Tag = ordered ? 'ol' : 'ul';
      blocks.push(
        <Tag key={key++} className={`my-4 space-y-1.5 pl-6 text-slate-300 ${ordered ? 'list-decimal' : 'list-disc marker:text-sky-500'}`}>
          {items.map((it, n) => <li key={n}>{inline(it, `li${key}-${n}`)}</li>)}
        </Tag>
      );
      continue;
    }

    // Paragraph: consecutive plain lines
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s|```|>|[-*]\s|\d+\.\s|!\[.*\]\(.*\)$)/.test(lines[i].trim())
    ) {
      buf.push(lines[i++].trim());
    }
    if (buf.length === 0) { i++; continue; }
    blocks.push(<p key={key++} className="my-4 text-slate-300">{inline(buf.join(' '), `p${key}`)}</p>);
  }

  return <div className="leading-[1.8]">{blocks}</div>;
};
