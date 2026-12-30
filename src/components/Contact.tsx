import React, { useEffect, useRef, useState } from 'react';
import { Mail, Linkedin, Github, MessageSquare, Phone, Send, Loader2, Terminal } from 'lucide-react';
import { PROFILE } from '../config/siteContent';

const PHONE = '+233 20 850 6317';
const WHATSAPP = '233208506317';

const field = 'w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-600 focus:border-sky-400 focus:outline-none';

const Contact: React.FC<{ onOpenTerminal?: () => void }> = ({ onOpenTerminal }) => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'mail'>('idle');
  const message = useRef<HTMLTextAreaElement>(null);
  const trap = useRef<HTMLInputElement>(null);

  // Other sections can pre-fill the problem.
  useEffect(() => {
    const on = (e: Event) => {
      setForm((f) => ({ ...f, message: (e as CustomEvent<string>).detail }));
      window.setTimeout(() => message.current?.focus({ preventScroll: true }), 700);
    };
    window.addEventListener('problem:pick', on);
    return () => window.removeEventListener('problem:pick', on);
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const body = () => `Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`;
  const byMail = () => {
    window.location.href = `mailto:${PROFILE.email}?subject=${encodeURIComponent('I have a problem for you')}&body=${encodeURIComponent(body())}`;
    setStatus('mail');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    try {
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, website: trap.current?.value }),
      });
      if (!(await r.json()).success) throw new Error('failed');
      setStatus('sent');
      setForm({ name: '', email: '', message: '' });
    } catch {
      byMail();
    }
  };

  return (
    <section id="contact" className="relative border-t border-white/5 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            Bring me your <span className="text-sky-400">problem</span>
          </h2>
          <p className="mt-4 text-lg text-slate-400">Write it the way you would tell a friend. No technical words needed.</p>
          <p className="mt-2 text-sm text-slate-400">What happens next: I read it, ask you a few questions, and tell you honestly whether I can help.</p>
        </div>

        <div className="mt-10 flex flex-col gap-6 lg:flex-row">
          <form onSubmit={submit} className="panel-workshop flex-[3] space-y-4 rounded-2xl border border-white/10 p-6 md:p-8">
            <label className="block text-sm text-slate-300">What is going wrong, or what do you wish existed?
              <textarea ref={message} required rows={5} value={form.message} onChange={set('message')} placeholder="Every Friday I spend three hours adding up sales by hand…" className={`${field} mt-2`} />
            </label>
            <div className="flex flex-col gap-4 sm:flex-row">
              <label className="flex-1 text-sm text-slate-300">Your name
                <input required value={form.name} onChange={set('name')} autoComplete="name" className={`${field} mt-2`} />
              </label>
              <label className="flex-1 text-sm text-slate-300">Your email
                <input required type="email" value={form.email} onChange={set('email')} autoComplete="email" className={`${field} mt-2`} />
              </label>
            </div>
            <input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={status === 'sending'} className="btn-shine inline-flex items-center gap-2 rounded-lg bg-sky-400 px-6 py-3.5 font-semibold text-slate-950 disabled:opacity-60">
                {status === 'sending' ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send it to me
              </button>
              <p role="status" className="text-sm text-emerald-300">
                {status === 'sent' && 'Sent. I will reply by email.'}
                {status === 'mail' && 'Your email app should open with the message ready. Press send there.'}
              </p>
            </div>
          </form>

          <div className="flex flex-[2] flex-col gap-3">
            {[
              { href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hi Albert, I have a problem: ')}`, icon: MessageSquare, label: 'WhatsApp me', sub: 'Quickest way' },
              { href: `tel:${PHONE.replace(/ /g, '')}`, icon: Phone, label: PHONE, sub: 'Call' },
              { href: `mailto:${PROFILE.email}`, icon: Mail, label: PROFILE.email, sub: 'Email' },
              { href: PROFILE.linkedin, icon: Linkedin, label: 'LinkedIn', sub: 'Work history' },
              { href: PROFILE.github, icon: Github, label: 'GitHub', sub: 'See the code' },
            ].map(({ href, icon: Icon, label, sub }) => (
              <a key={sub} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="fx-panel flex items-center gap-4 rounded-xl border border-white/10 bg-slate-900/60 p-4 hover:border-sky-400/50">
                <Icon size={18} className="shrink-0 text-sky-400" />
                <span className="min-w-0 flex-1 break-words text-slate-100">{label}</span>
                <span className="text-xs text-slate-500">{sub}</span>
              </a>
            ))}
            {onOpenTerminal && (
              <button type="button" onClick={onOpenTerminal} className="inline-flex items-center justify-center gap-2 py-2 text-sm text-slate-400 hover:text-white">
                <Terminal size={14} /> Prefer a terminal?
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
