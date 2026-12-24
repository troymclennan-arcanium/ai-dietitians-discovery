import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

// The names built from the promise. Each card shows the name, how it is said and its attribute, plus the expansion
// and meaning. Server-rendered with every card OPEN so the full content is visible with no JavaScript at all.
// Once the script loads, cards fold away to a tidy grid and open one at a time on tap.
export default function NameCards({ items }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(-1);
  const reduce = useReducedMotion();
  useEffect(() => setReady(true), []);
  return (
    <ul className="ncards">
      {items.map((n, i) => {
        const on = !ready || open === i;
        return (
          <li key={n.k} className={'ncard' + (on ? ' on' : '')}>
            <button type="button" aria-expanded={on} aria-controls={'nc-' + i} onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="nn">{String(i + 1).padStart(2, '0')}</span>
              <span className="nm">{n.k}</span>
              <span className="ns">{n.say}</span>
              <span className="na">{n.attr}</span>
              <span className="pl" aria-hidden="true" />
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div id={'nc-' + i} className="nx" key="x" initial={false} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}>
                  <div className="nxin">
                    <p className="ne">{n.expands}</p>
                    <p>{n.meaning}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
