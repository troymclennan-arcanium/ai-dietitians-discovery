import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

// The whole brand journey as a tracker. The line draws to the current step. Complete content renders on the server.
export default function Journey({ steps }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 'some' });
  const reduce = useReducedMotion();
  const lastDone = Math.max(0, steps.map((s) => s.s).lastIndexOf('now'));
  const pct = (lastDone / (steps.length - 1)) * 100;
  return (
    <ol className="steps" ref={ref}>
      <motion.span className="fill" aria-hidden="true" initial={false} animate={{ width: seen || reduce ? pct + '%' : '0%' }} transition={{ duration: reduce ? 0 : 1.4, ease: [0.22, 1, 0.36, 1] }} />
      {steps.map((s, i) => (
        <li key={s.k} className={'step ' + s.s}>
          <span className="pt" aria-hidden="true" />
          <span className="st">{s.s === 'done' ? 'Done' : s.s === 'now' ? 'In progress' : 'Ahead'}</span>
          <b>{s.t}</b>
          <p>{s.note}</p>
        </li>
      ))}
    </ol>
  );
}
