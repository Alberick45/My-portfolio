import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Share2, Link2, Check, Mail, MessageCircle, Linkedin, Send } from 'lucide-react';

interface Props {
  url: string;
  text: string;
  title?: string;
  label?: string;
  /** visual style of the trigger */
  variant?: 'solid' | 'outline' | 'ghost' | 'icon';
  align?: 'left' | 'right';
  className?: string;
}

const XIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
    <path d="M18.244 2H21.5l-7.5 8.57L22.5 22h-6.9l-5.4-7.07L3.95 22H.7l8.02-9.17L.5 2h7.07l4.88 6.45L18.244 2zm-1.2 18h1.84L6.04 3.9H4.06L17.044 20z" />
  </svg>
);

const styles: Record<NonNullable<Props['variant']>, string> = {
  solid: 'bg-sky-400 px-5 py-3 font-semibold text-slate-950 hover:bg-sky-300 rounded-lg',
  outline: 'border border-slate-600 px-4 py-3 font-medium text-slate-100 hover:border-slate-300 hover:bg-white/5 rounded-lg',
  ghost: 'px-2 py-2 font-medium text-slate-300 hover:text-white',
  icon: 'h-9 w-9 justify-center rounded-full border border-[#c9a24b]/40 text-[#c9a24b]/90 hover:bg-[#c9a24b]/10',
};

// One button, every way to send a link: the phone's own share sheet when there is one,
// otherwise WhatsApp, X, LinkedIn, Telegram, email or a plain copy.
const ShareButton: React.FC<Props> = ({ url, text, title = "Albert's portfolio", label = 'Share', variant = 'outline', align = 'left', className = '' }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Open below the button, or above it when there is no room, and keep it on screen.
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const place = () => {
      const b = box.current?.getBoundingClientRect();
      const m = menu.current;
      if (!b || !m) return;
      const below = b.bottom + 8;
      const top = below + m.offsetHeight <= window.innerHeight - 8 ? below : Math.max(8, b.top - m.offsetHeight - 8);
      const left = align === 'right' ? b.right - m.offsetWidth : b.left;
      setPos({ top, left: Math.max(8, Math.min(left, window.innerWidth - m.offsetWidth - 8)) });
    };
    place();
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place); window.removeEventListener('resize', place); };
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !menu.current?.contains(t)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', off);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc); };
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const t = document.createElement('textarea');
      t.value = url;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const full = `${text} ${url}`;
  const enc = encodeURIComponent;
  const items: { name: string; href: string; icon: React.ReactNode }[] = [
    { name: 'WhatsApp', href: `https://wa.me/?text=${enc(full)}`, icon: <MessageCircle size={16} /> },
    { name: 'X', href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`, icon: <XIcon /> },
    { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`, icon: <Linkedin size={16} /> },
    { name: 'Telegram', href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`, icon: <Send size={16} /> },
    { name: 'Email', href: `mailto:?subject=${enc(title)}&body=${enc(full)}`, icon: <Mail size={16} /> },
  ];

  const trigger = async () => {
    if (canNative && window.matchMedia('(max-width: 768px)').matches) {
      try { await navigator.share({ title, text, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    setOpen((o) => !o);
  };

  return (
    <div ref={box} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={variant === 'icon' ? label : undefined}
        title={label}
        className={`inline-flex items-center gap-2 transition-all ${styles[variant]}`}
      >
        <Share2 size={variant === 'icon' ? 15 : 17} />
        {variant !== 'icon' && label}
      </button>
      {open && createPortal(
        <div
          ref={menu}
          role="menu"
          className={`fixed z-[80] max-h-[calc(100vh-16px)] w-60 overflow-y-auto rounded-xl border border-white/10 bg-[#1b1c20] p-1.5 text-sm text-slate-200 shadow-[0_20px_50px_rgba(0,0,0,.6)]`}
          style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden' }}
        >
          <p className="px-3 pb-1.5 pt-2 text-xs text-slate-500">Send this link</p>
          {canNative && (
            <button role="menuitem" onClick={async () => { try { await navigator.share({ title, text, url }); setOpen(false); } catch { /* cancelled */ } }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-white/5">
              <Share2 size={16} /> Share…
            </button>
          )}
          {items.map((i) => (
            <a key={i.name} role="menuitem" href={i.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5">
              {i.icon} {i.name}
            </a>
          ))}
          <button role="menuitem" onClick={copy} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-white/5">
            {copied ? <Check size={16} className="text-emerald-400" /> : <Link2 size={16} />} {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>,
        document.body,
      )}
    </div>
  );
};

export default ShareButton;
