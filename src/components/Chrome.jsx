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
      if (cur) { setActive(cur.id); setDark(cur.classList.contains('dark') || cur.classList.contains('open')); }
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
      if (target) target.scrollIntoView();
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
