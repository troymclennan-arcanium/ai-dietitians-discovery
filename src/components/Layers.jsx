import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

// Purpose, mission, vision, belief, promise. All five statements are always visible. Tapping one reveals the question it answers.
export default function Layers({ items }) {
  const [open, setOpen] = useState(0);
  const reduce = useReducedMotion();
  return (
    <ul className="layers">
      {items.map((l, i) => {
        const on = open === i;
        return (
          <li key={l.k} className={'layer' + (on ? ' open' : '')}>
            <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
              <span className="k">{l.k}</span>
              <span className="v">{l.v}</span>
              <span className="pl" aria-hidden="true" />
              <AnimatePresence initial={false}>
                {on && (
                  <motion.span className="q" key="q" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                    <span style={{ display: 'block', paddingTop: 12 }}>{l.q}</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
