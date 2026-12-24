import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

// The Greek word, written out letter by letter as it comes into view. The full word is in the HTML for anyone without JavaScript.
export default function Origin({ greek, word, say, mean }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 'some' });
  const reduce = useReducedMotion();
  const letters = Array.from(greek);
  return (
    <div ref={ref}>
      <span className="lab">The root</span>
      <div className="gk" lang="el" aria-label={greek}>
        {letters.map((c, i) => (
          <motion.span key={i} aria-hidden="true" style={{ display: 'inline-block' }} initial={false}
            animate={reduce || seen ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }} transition={{ duration: 0.6, delay: reduce ? 0 : 0.08 * i, ease: [0.22, 1, 0.36, 1] }}>{c}</motion.span>
        ))}
      </div>
      <div className="rm">{word}</div>
      <div className="pr">{say}</div>
      <div className="mn">{mean}</div>
    </div>
  );
}
