import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

// Purpose, mission, vision, belief, promise. All five statements are always visible.
// A row that has a written explanation opens to show it; a row with nothing to add is a plain statement with no toggle.
// Server-rendered with every explanation OPEN, so it reads in full with no JavaScript. Once loaded, they fold away.
export default function Layers({ items }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(-1);
  const reduce = useReducedMotion();
  useEffect(() => setReady(true), []);
  return (
    <ul className="layers">
      {items.map((l, i) => {
        const has = Array.isArray(l.why) && l.why.length > 0;
        const on = has && (!ready || open === i);
        const head = (
          <>
            <span className="k">{l.k}</span>
            <span className="v">{l.v}</span>
            {has ? <span className="pl" aria-hidden="true" /> : <span className="pl none" aria-hidden="true" />}
          </>
        );
        return (
          <li key={l.k} className={'layer' + (on ? ' open' : '') + (has ? '' : ' plain')}>
            {has ? (
              <button type="button" aria-expanded={on} aria-controls={'ly-' + i} onClick={() => setOpen(open === i ? -1 : i)}>{head}</button>
            ) : (
              <div className="row">{head}</div>
            )}
            <AnimatePresence initial={false}>
              {on && (
                <motion.div id={'ly-' + i} className="why" key="w" initial={false} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}>
                  <div className="whyin">
                    <span className="q">{l.q}</span>
                    {l.why.map((t, n) => (<p key={n}>{t}</p>))}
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
