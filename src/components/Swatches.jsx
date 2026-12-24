import { useState, useEffect } from 'react';

// One expression's palette as real swatches. Name, HEX and the guide's usage line are always in the HTML.
// The swatch itself is a real colour. A button copies the HEX. Status is always said in words.
export default function Swatches({ colours, expression }) {
  const [copied, setCopied] = useState('');
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(''), 1800); return () => clearTimeout(t); }, [copied]);
  const copy = (hex) => { try { navigator.clipboard.writeText(hex).then(() => setCopied(hex)); } catch (e) { setCopied(hex); } };
  // Label colour for a swatch: whichever of ivory or charcoal has the higher real contrast against it.
  const lum = (hex) => {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const ink = (hex) => (ratio(hex, '#F6F1E7') >= ratio(hex, '#252629') ? '#F6F1E7' : '#252629');
  return (
    <ul className={'sw sw-' + expression}>
      {colours.map((c, i) => (
        <li key={c.k + i} className="swi">
          <div className="chip" style={{ background: c.hex, color: ink(c.hex) }}>
            <span className="hx">{c.hex}</span>
          </div>
          <div className="meta">
            <span className="rl">{c.role}</span>
            <h4>{c.k}</h4>
            <p className="codes"><span>{c.hex}</span><span>RGB {c.rgb}</span></p>
            <p className="use">{c.use}</p>
            <button type="button" className="cp" onClick={() => copy(c.hex)} aria-label={'Copy ' + c.k + ' ' + c.hex}>{copied === c.hex ? 'Copied' : 'Copy HEX'}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
