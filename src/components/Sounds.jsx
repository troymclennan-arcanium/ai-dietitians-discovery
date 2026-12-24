import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { NameHeart } from './Feedback.jsx';

// The eight sounds we listened to, as a quiet scannable list. Server-rendered with every working note OPEN so it is
// fully readable with no JavaScript. Once the script loads, the notes fold away and open one at a time on tap.
export default function Sounds({ items }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(-1);
  const reduce = useReducedMotion();
  useEffect(() => setReady(true), []);
  return (
    <ol className="snd">
      {items.map((s, i) => {
        const on = !ready || open === i;
        return (
          <li key={s.k} className={'sn' + (on ? ' on' : '')}>
            <button type="button" aria-expanded={on} aria-controls={'sn-' + i} onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="sk">{s.k}</span>
              <span className="ss">{s.say}</span>
              <span className="sl">{s.line}</span>
              <span className="sa">{s.attr}</span>
              <span className="pl" aria-hidden="true" />
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div id={'sn-' + i} className="snx" key="x" initial={false} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}>
                  <p>{s.meaning}</p>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="nhw nhw-s"><NameHeart name={s.k} /></div>
          </li>
        );
      })}
    </ol>
  );
}
