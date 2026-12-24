import { useColour } from './Feedback.jsx';

// The colour review: three choices and a comment for each part. These answers join the same draft as every heart and
// note on the page, and are sent together when the reviewer presses "Send my feedback" at the end of the page.
// Nothing is sent from here, so there is no Send button in this chapter.
export default function ReviewForm({ c }) {
  const { colour, set } = useColour();
  return (
    <div className="rv">
      {c.parts.map((p) => (
        <fieldset key={p.k} className="rv-part">
          <legend><b>{p.t}</b><span>{p.s}</span></legend>
          <div className="rv-opts" role="radiogroup" aria-label={p.t}>
            {c.options.map((o) => (
              <label key={o.v} className={'rv-opt' + (colour[p.k].verdict === o.v ? ' on' : '')}>
                <input type="radio" name={'v-' + p.k} value={o.v} checked={colour[p.k].verdict === o.v} onChange={() => set(p.k, { verdict: o.v })} />
                <span>{o.t}</span>
              </label>
            ))}
          </div>
          <label className="rv-lab" htmlFor={'c-' + p.k}>Comments on the {p.t.toLowerCase()} (optional)</label>
          <textarea id={'c-' + p.k} rows="3" maxLength="2000" value={colour[p.k].comment} onChange={(e) => set(p.k, { comment: e.target.value })} />
        </fieldset>
      ))}
      <p className="rv-scope">{c.scope}</p>
      <p className="rv-priv">Your choices here are kept on this device and sent with the rest of your feedback when you press Send my feedback at the end of the page.</p>
    </div>
  );
}
