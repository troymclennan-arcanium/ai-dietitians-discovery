import { useState } from 'react';

// The three naming studies in both palettes. The SAME letters are highlighted in both: AI in HAILO, the opening S in SIELA,
// both circles in OVELO. The highlight is a colour detail only, never the only clue, because the letters are named below.
const STUDIES = [
  { name: 'HAILO', parts: [['H', 0], ['AI', 1], ['LO', 0]], said: 'Highlight: the letters AI' },
  { name: 'SIELA', parts: [['S', 1], ['IELA', 0]], said: 'Highlight: the opening S' },
  { name: 'OVELO', parts: [['O', 1], ['VEL', 0], ['O', 1]], said: 'Highlight: both circles (the two O letters)' },
];
export default function Wordmarks({ promise }) {
  const [on, setOn] = useState('both');
  return (
    <div className="wms">
      <div className="seg" role="group" aria-label="Show palette">
        {[['both', 'Both'], ['ind', 'Independent'], ['cor', 'Corporate']].map(([v, l]) => (
          <button key={v} type="button" aria-pressed={on === v} onClick={() => setOn(v)}>{l}</button>
        ))}
      </div>
      <div className="wgrid">
        {STUDIES.map((s) => (
          <div className="wcol" key={s.name}>
            {(on === 'both' || on === 'ind') && (
              <div className="tile ind"><span className="w">{s.parts.map(([t, h], i) => (<span key={i} className={h ? 'hl' : ''}>{t}</span>))}</span><span className="sg">Dietitians in the loop. <i>Always.</i></span></div>
            )}
            {(on === 'both' || on === 'cor') && (
              <div className="tile cor"><span className="w">{s.parts.map(([t, h], i) => (<span key={i} className={h ? 'hl' : ''}>{t}</span>))}</span><span className="sg">Dietitians in the loop. <i>Always.</i></span></div>
            )}
            <p className="said"><b>{s.name}</b> {s.said}</p>
          </div>
        ))}
      </div>
      <p className="small" style={{ marginTop: 16 }}>{promise}</p>
    </div>
  );
}
