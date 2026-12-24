import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

// Top progress bar, and a left rail that tracks which chapter you are in. Arrow keys move between chapters.
export default function Chrome({ chapters = [] }) {
  const [active, setActive] = useState(chapters[0] && chapters[0].id);
  const [dark, setDark] = useState(true);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const els = chapters.map((c) => document.getElementById(c.id)).filter(Boolean);
    // The current chapter is the one the visitor is actually reading: the section that holds the line
    // 40% of the way down the screen. Short sections (like the journey tracker) are handled correctly.
    const currentIndex = () => {
      const line = innerHeight * 0.4;
      let idx = 0;
      els.forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.top <= line) idx = i; });
      return idx;
    };
    const pick = () => {
      const cur = els[currentIndex()];
      if (cur) { setActive(cur.id); setDark(cur.classList.contains('dark') || cur.classList.contains('hero')); }
    };
    pick();
    addEventListener('scroll', pick, { passive: true });
    const key = (e) => {
      if (/INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target || {}).tagName)) return;
      const down = e.key === 'ArrowDown' || e.key === 'PageDown', up = e.key === 'ArrowUp' || e.key === 'PageUp';
      if (!down && !up) return;
      e.preventDefault();
      // go to the first chapter whose top is clearly below (or above) where we are now, never the one we are already in
      const y = scrollY; let target = null;
      if (down) { target = els.find((x) => x.getBoundingClientRect().top + y > y + 24); }
      else { for (let i = els.length - 1; i >= 0; i--) { if (els[i].getBoundingClientRect().top + y < y - 24) { target = els[i]; break; } } }
      if (target) {
        const id = target.id;
        // Tall chapters fold open panels away as they wake, so the page can shrink while we scroll. Jump instantly,
        // then keep re-aiming at this chapter's live top until the layout stops moving (or 3 seconds pass).
        const html = document.documentElement; const prev = html.style.scrollBehavior; html.style.scrollBehavior = 'auto';
        const aim = () => { const t = document.getElementById(id); if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY); };
        aim();
        let steady = 0, last = document.documentElement.scrollHeight, ticks = 0;
        const iv = setInterval(() => {
          ticks += 1; const h = document.documentElement.scrollHeight;
          steady = h === last ? steady + 1 : 0; last = h; aim();
          if (steady >= 4 || ticks > 25) { clearInterval(iv); html.style.scrollBehavior = prev; }
        }, 120);
      }
    };
    addEventListener('keydown', key);
    return () => { removeEventListener('scroll', pick); removeEventListener('keydown', key); };
  }, [chapters.map((c) => c.id).join('|')]);

  return (
    <>
      <motion.div className="topbar" style={{ scaleX }} aria-hidden="true" />
      <nav className={'rail' + (dark ? ' dk' : '')} aria-label="Chapters">
        {chapters.map((c) => (
          <a key={c.id} href={'#' + c.id} className={active === c.id ? 'on' : ''} aria-current={active === c.id ? 'true' : undefined}>
            <span className="dot" /><span className="lab">{c.label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
