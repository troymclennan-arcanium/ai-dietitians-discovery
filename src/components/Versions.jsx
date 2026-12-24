import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

// The four versions. Each lights up in turn as the section comes into view. V1 is the one you are reading.
export default function Versions({ items }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 'some' });
  const reduce = useReducedMotion();
  return (
    <ol className="vers" ref={ref}>
      {items.map((v, i) => (
        <motion.li key={v.k} className={'ver' + (i === 0 ? ' on' : '')} initial={false}
          animate={reduce || seen ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ duration: 0.6, delay: reduce ? 0 : i * 0.14, ease: [0.22, 1, 0.36, 1] }}>
          <div className="vk">{v.k}</div><span className="vt">{v.t}</span><p>{v.v}</p>
        </motion.li>
      ))}
    </ol>
  );
}
