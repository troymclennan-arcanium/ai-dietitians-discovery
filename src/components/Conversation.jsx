import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

// Alex's example: the same moment said two ways. Toggle between the version to avoid and the version we want.
export default function Conversation({ no, yes }) {
  const [good, setGood] = useState(false);
  const reduce = useReducedMotion();
  return (
    <div className="bub">
      <div role="group" aria-label="Choose a version" style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
        {[['Avoid', false], ['Alex might say', true]].map(([l, v]) => (
          <button key={l} type="button" aria-pressed={good === v} onClick={() => setGood(v)}
            style={{ font: '600 11px Inter, sans-serif', letterSpacing: '.16em', textTransform: 'uppercase', padding: '8px 14px', border: '1px solid #fff', background: good === v ? '#fff' : 'transparent', color: good === v ? '#0B0B0C' : '#fff', cursor: 'pointer', minHeight: 36 }}>{l}</button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={good ? 'y' : 'n'} className={'b ' + (good ? 'yes' : 'no')} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
          <small>{good ? 'Collaborative' : 'Judgemental'}</small>
          {good ? yes : no}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
