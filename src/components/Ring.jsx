import { motion, useReducedMotion } from 'motion/react';

// Decorative only. Concentric open loops that draw themselves slowly. It is NOT a logo and says so nowhere,
// because it is just atmosphere on a page that has no logo yet. Hidden from assistive tech.
export default function Ring() {
  const reduce = useReducedMotion();
  const rings = [{ r: 46, w: 0.5, d: 0 }, { r: 38, w: 0.5, d: 0.25 }, { r: 30, w: 0.5, d: 0.5 }, { r: 22, w: 0.5, d: 0.75 }, { r: 14, w: 0.5, d: 1 }];
  return (
    <svg className="ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#fff" strokeLinecap="round" opacity=".55">
        {rings.map((c, i) => {
          const gap = 38 + i * 6;                       // each loop stays open by a different amount
          const a0 = (-90 + gap / 2) * Math.PI / 180, a1 = (270 - gap / 2) * Math.PI / 180;
          const x0 = 50 + c.r * Math.cos(a0), y0 = 50 + c.r * Math.sin(a0), x1 = 50 + c.r * Math.cos(a1), y1 = 50 + c.r * Math.sin(a1);
          return (
            <motion.path key={i} d={`M${x0.toFixed(2)} ${y0.toFixed(2)} A${c.r} ${c.r} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`} strokeWidth={c.w}
              initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: 0.3 + c.d, ease: [0.22, 1, 0.36, 1] }} />
          );
        })}
      </g>
      <motion.g animate={reduce ? {} : { rotate: 360 }} transition={{ duration: 80, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: '50px 50px' }}>
        <circle cx="50" cy="4" r="1.1" fill="#fff" opacity=".8" />
      </motion.g>
    </svg>
  );
}
