import { useState } from 'react';

// The client review. It POSTS to a private, write-only Arcanium endpoint. Nothing is saved in this page or in the repository.
// The button never claims success unless the server answered success. Failure says so plainly.
const ENDPOINT = 'https://nova-1b50de3f.base44.app/functions/aidColourReview';
export default function ReviewForm({ c }) {
  const empty = { name: '', role: '', website: '' };
  const [f, setF] = useState(empty);
  const [v, setV] = useState({ independent: '', corporate: '', together: '' });
  const [t, setT] = useState({ independent: '', corporate: '', together: '' });
  const [state, setState] = useState('idle');   // idle | sending | sent | failed
  const [err, setErr] = useState('');
  const said = Object.values(v).some(Boolean) || Object.values(t).some((x) => x.trim());
  const submit = async (e) => {
    e.preventDefault();
    if (!said) { setErr('Please choose an option or add a comment for at least one part.'); return; }
    setErr(''); setState('sending');
    try {
      const body = { name: f.name, role: f.role, website: f.website, version: 'V1.1',
        independent_verdict: v.independent, independent_comment: t.independent,
        corporate_verdict: v.corporate, corporate_comment: t.corporate,
        together_verdict: v.together, together_comment: t.together };
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.success) { setState('sent'); } else { setErr(j.error || c.fail); setState('failed'); }
    } catch (x) { setErr(c.fail); setState('failed'); }
  };
  if (state === 'sent') return (<div className="rv-done" role="status"><h3>{c.thanks}</h3><p>{c.scope}</p></div>);
  return (
    <form className="rv" onSubmit={submit} noValidate>
      {c.parts.map((p) => (
        <fieldset key={p.k} className="rv-part">
          <legend><b>{p.t}</b><span>{p.s}</span></legend>
          <div className="rv-opts" role="radiogroup" aria-label={p.t}>
            {c.options.map((o) => (
              <label key={o.v} className={'rv-opt' + (v[p.k] === o.v ? ' on' : '')}>
                <input type="radio" name={'v-' + p.k} value={o.v} checked={v[p.k] === o.v} onChange={() => setV({ ...v, [p.k]: o.v })} />
                <span>{o.t}</span>
              </label>
            ))}
          </div>
          <label className="rv-lab" htmlFor={'c-' + p.k}>Comments on the {p.t.toLowerCase()} (optional)</label>
          <textarea id={'c-' + p.k} rows="3" maxLength="2000" value={t[p.k]} onChange={(e) => setT({ ...t, [p.k]: e.target.value })} />
        </fieldset>
      ))}
      <div className="rv-who">
        <label><span>{c.name}</span><input type="text" autoComplete="name" maxLength="120" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label><span>{c.role}</span><input type="text" autoComplete="organization-title" maxLength="120" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></label>
      </div>
      <div className="rv-trap" aria-hidden="true"><label>Leave this empty<input type="text" tabIndex="-1" autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label></div>
      <p className="rv-scope">{c.scope}</p>
      <p className="rv-priv">{c.privacy}</p>
      {err && <p className="rv-err" role="alert">{err}</p>}
      <button type="submit" className="rv-send" disabled={state === 'sending'}>{state === 'sending' ? c.sending : c.send}</button>
    </form>
  );
}
