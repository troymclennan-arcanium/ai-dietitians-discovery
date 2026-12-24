import { useState, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

// Six audiences as a proper tab list. Arrow keys move between them. The panel shows what they need and how the brand speaks to them.
export default function Audiences({ items, sayLabel, sayNote }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const refs = useRef([]);
  const a = items[i];
  const go = (n) => { const k = (n + items.length) % items.length; setI(k); refs.current[k] && refs.current[k].focus(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(items.length - 1); }
  };
  return (
    <div className="aud">
      <ul className="tabs" role="tablist" aria-label="Audiences" aria-orientation="vertical" onKeyDown={onKey}>
        {items.map((x, n) => (
          <li key={x.k} role="presentation">
            <button ref={(el) => (refs.current[n] = el)} type="button" role="tab" id={'aud-t' + n} aria-selected={i === n} aria-controls="aud-panel" tabIndex={i === n ? 0 : -1} onClick={() => setI(n)}>
              <span className="n">{String(n + 1).padStart(2, '0')}</span><span>{x.k}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="panel" role="tabpanel" id="aud-panel" aria-labelledby={'aud-t' + i} tabIndex={0}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <h3>{a.k}</h3>
            <p className="who">{a.who}</p>
            <dl>
              <div><dt>What they need</dt><dd>{a.need}</dd></div>
              <div><dt>What they should feel</dt><dd>{a.feel}</dd></div>
              <div><dt>What matters most</dt><dd>{a.value}</dd></div>
              <div><dt>How the brand sounds</dt><dd>{a.tone}</dd></div>
            </dl>
            <p className="quote">{a.say}<small>{sayLabel}. {sayNote}</small></p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
