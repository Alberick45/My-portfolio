import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Mail, Check, AlertTriangle } from 'lucide-react';
import { fetchAlerts, sendTestEmail, type AlertsData } from '../../lib/game';
import type { Mode } from '../../lib/share';

const SEEN_KEY = 'arena_alerts_seen';

const ago = (t: number) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};

// Admin-only. Shows who has beaten your records, whether email is working, and lets you test it.
const AdminAlerts: React.FC<{ onOpenLevel: (id: string, mode: Mode) => void }> = ({ onOpenLevel }) => {
  const [data, setData] = useState<AlertsData | null>(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => Number(localStorage.getItem(SEEN_KEY) || 0));
  const [test, setTest] = useState<{ busy: boolean; msg: string; ok: boolean } | null>(null);
  const baseTitle = useRef(document.title);

  const load = useCallback(async () => setData(await fetchAlerts()), []);
  useEffect(() => {
    load();
    const id = window.setInterval(load, 60000);
    return () => clearInterval(id);
  }, [load]);

  const unread = data ? data.alerts.filter((a) => a.t > seen).length : 0;

  // A count in the tab title, so you notice from another tab.
  useEffect(() => {
    document.title = unread ? `(${unread}) ${baseTitle.current}` : baseTitle.current;
    return () => { document.title = baseTitle.current; };
  }, [unread]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && data?.alerts.length) {
      const latest = Math.max(...data.alerts.map((a) => a.t));
      localStorage.setItem(SEEN_KEY, String(latest));
      setSeen(latest);
    }
  };

  const runTest = async () => {
    setTest({ busy: true, msg: '', ok: false });
    const r = await sendTestEmail();
    setTest({ busy: false, ok: r.ok, msg: r.ok ? `Sent to ${data?.email.toMasked || 'your inbox'}. Check it, and the spam folder.` : r.error || 'Failed.' });
  };

  const emailReady = !!data && data.email.key && data.email.to;

  return (
    <div className="rounded-xl border border-[#ff6a2b]/30 bg-[#17181b]">
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <Bell size={16} className="text-[#ffb08a]" />
        <span className="flex-1 text-sm font-medium">Record alerts</span>
        {unread > 0 && <span className="rounded-full bg-[#ff6a2b] px-2 py-0.5 text-xs font-bold text-[#121316]">{unread} new</span>}
        {data && !emailReady && <span className="text-xs text-amber-300">Email not set up</span>}
        <span className="text-xs text-[#ece8df]/50">{open ? 'Hide' : 'Show'}</span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-white/10 px-4 py-4 text-sm">
          {!data ? (
            <p className="text-[#ece8df]/60">Could not load alerts. Are you still logged in?</p>
          ) : (
            <>
              <ul className="space-y-1.5 text-[#ece8df]/80">
                <li className="flex items-start gap-2">
                  {data.storage ? <Check size={15} className="mt-0.5 text-emerald-400" /> : <AlertTriangle size={15} className="mt-0.5 text-amber-300" />}
                  Leaderboard storage: {data.storage ? 'on' : 'off (Upstash is not connected, so nothing is saved or alerted)'}
                </li>
                <li className="flex items-start gap-2">
                  {emailReady ? <Check size={15} className="mt-0.5 text-emerald-400" /> : <AlertTriangle size={15} className="mt-0.5 text-amber-300" />}
                  <span>
                    Email alerts:{' '}
                    {emailReady
                      ? `ready, sending to ${data.email.toMasked}`
                      : `not set up. In Vercel add ${[!data.email.key && 'RESEND_API_KEY', !data.email.to && 'ALERT_EMAIL'].filter(Boolean).join(' and ')}, then redeploy.`}
                  </span>
                </li>
              </ul>

              <div>
                <button onClick={runTest} disabled={test?.busy} className="inline-flex items-center gap-2 rounded-md border border-white/20 px-3 py-1.5 text-xs hover:bg-white/5 disabled:opacity-50">
                  <Mail size={14} /> {test?.busy ? 'Sending…' : 'Send test email'}
                </button>
                {test && !test.busy && <p className={`mt-2 text-xs ${test.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{test.msg}</p>}
              </div>

              <div>
                <p className="mb-2 text-xs uppercase tracking-wide text-[#ece8df]/40">Recent record breaks</p>
                {data.alerts.length === 0 ? (
                  <p className="text-[#ece8df]/55">None yet. When someone beats a record it appears here, even if email is off.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.alerts.slice(0, 10).map((a, i) => (
                      <li key={i} className="rounded-lg border border-white/10 bg-[#121316] px-3 py-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span>
                            <b className="text-white">{a.nick}</b> beat {a.par ? 'par' : 'your record'} on{' '}
                            <button onClick={() => onOpenLevel(a.level, a.mode || 'easy')} className="text-[#ffb08a] underline underline-offset-2">{a.name}</button>{a.mode && a.mode !== 'easy' && <span className="ml-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-[#ece8df]/70">{a.mode}</span>}
                          </span>
                          <span className="text-xs text-[#ece8df]/45">{ago(a.t)}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#ece8df]/65">
                          {(a.score / 10).toFixed(1)} vs {(a.record / 10).toFixed(1)} ·{' '}
                          {a.emailed ? <span className="text-emerald-300">email sent</span> : <span className="text-amber-300">email not sent{a.error ? `: ${a.error}` : ''}</span>}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminAlerts;
