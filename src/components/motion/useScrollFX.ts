import { useLayoutEffect } from 'react';

// One engine for every scroll effect on the classic pages. It works on the DOM that already
// exists (so each section does not need to know about it) and cleans up after itself.
//
//   [data-reveal="up|left|right|zoom|fade"]   fade/slide in when scrolled into view
//   [data-delay="120"]                          extra delay in ms
//   [data-stagger]                              children reveal one after another
//   [data-count="111"]                          number counts up when revealed (data-suffix, data-prefix)
//   [data-parallax="0.15"]                      drifts against the scroll (desktop only)
//   .fx-card                                    cursor spotlight + lift (added automatically to panels)

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

const gridCols = (el: HTMLElement) => {
  const tpl = getComputedStyle(el).gridTemplateColumns;
  return tpl && tpl !== 'none' ? tpl.split(' ').length : 1;
};

export function useScrollFX(enabled: boolean, routeKey: string) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const wide = window.matchMedia('(min-width: 1024px)').matches;
    const root = document.querySelector('main') as HTMLElement | null;
    if (!root) return;

    // ---------- reveal + count-up ----------
    const runCount = (el: HTMLElement) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      if (reduced) { el.textContent = `${prefix}${target.toLocaleString()}${suffix}`; return; }
      const t0 = performance.now();
      const dur = 1500;
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = `${prefix}${Math.round(target * easeOutExpo(p)).toLocaleString()}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          el.classList.add('fx-in');
          el.querySelectorAll<HTMLElement>('[data-count]').forEach(runCount);
          if (el.dataset.count) runCount(el);
          io.unobserve(el);
          window.setTimeout(() => el.classList.add('fx-done'), 1100);
        }),
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );

    const seen = new WeakSet<Element>();
    const arm = (el: HTMLElement, variant: string, delay: number) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (reduced) { el.classList.add('fx-in', 'fx-done'); el.querySelectorAll<HTMLElement>('[data-count]').forEach(runCount); return; }
      el.classList.add('fx');
      el.dataset.reveal = el.dataset.reveal || variant;
      el.style.setProperty('--fx-delay', `${delay + Number(el.dataset.delay || 0)}ms`);
      io.observe(el);
    };

    const scan = () => {
      // Explicitly tagged elements.
      root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => arm(el, el.dataset.reveal || 'up', 0));
      // Children of [data-stagger] parents come in as a wave.
      root.querySelectorAll<HTMLElement>('[data-stagger]').forEach((p) =>
        Array.from(p.children).forEach((c, i) => arm(c as HTMLElement, (p.dataset.stagger as string) || 'up', Math.min(i, 8) * 80)),
      );
      // Every grid becomes a staggered wave: delay resets each row so lower rows are not slow.
      root.querySelectorAll<HTMLElement>('section .grid').forEach((g) => {
        if (g.closest('[role="dialog"], .fixed')) return;
        const cols = gridCols(g);
        Array.from(g.children).forEach((c, i) => arm(c as HTMLElement, 'up', (i % Math.max(cols, 1)) * 90));
      });
      // Headings and intro paragraphs.
      root.querySelectorAll<HTMLElement>('section h2').forEach((h) => {
        const block = (h.closest('div') as HTMLElement) || h;
        arm(block, 'up', 0);
        block.classList.add('fx-heading');
      });
      // Anything that wants a spotlight.
      root.querySelectorAll<HTMLElement>('.panel-workshop, .fx-panel').forEach((c) => {
        if (c.closest('[role="dialog"], .fixed')) return;
        const pos = getComputedStyle(c).position;
        if (pos === 'static' || pos === 'relative') c.classList.add('fx-card');
      });
    };

    scan();
    // Content that arrives later (journal posts, roadmap) is picked up too.
    let queued = 0;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = window.setTimeout(() => { queued = 0; scan(); }, 120);
    });
    mo.observe(root, { childList: true, subtree: true });

    // ---------- cursor spotlight ----------
    const onMove = (e: PointerEvent) => {
      const card = (e.target as HTMLElement | null)?.closest?.('.fx-card') as HTMLElement | null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
      // Lean at most a few degrees; wide panels lean less so text stays crisp.
      const max = Math.min(5, 1600 / r.width);
      card.style.setProperty('--rx', `${(-((e.clientY - r.top) / r.height - 0.5) * max).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * max).toFixed(2)}deg`);
    };
    if (fine && !reduced) document.addEventListener('pointermove', onMove, { passive: true });

    // ---------- parallax ----------
    let raf = 0;
    const drift = () => {
      raf = 0;
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const speed = Number(el.dataset.parallax) || 0;
        const offset = (r.top + r.height / 2 - vh / 2) * speed * -1;
        el.style.setProperty('--py', `${offset.toFixed(1)}px`);
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(drift); };
    if (wide && !reduced) {
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      drift();
    }

    return () => {
      io.disconnect();
      mo.disconnect();
      if (queued) clearTimeout(queued);
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enabled, routeKey]);
}
