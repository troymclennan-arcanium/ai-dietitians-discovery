import { useState, useEffect, useSyncExternalStore } from 'react';

// Hearts, section notes and the colour review all write into ONE draft that lives on the reviewer's own device.
// Nothing leaves the device until they press "Send my feedback" in the panel at the end of the page. Then the whole
// draft goes to a private, write-only Arcanium endpoint in a single submission, which emails the team.
// The page only says "Sent" after the server confirms. If sending fails, the draft is kept and they can try again.
const ENDPOINT = 'https://nova-1b50de3f.base44.app/functions/aidFeedbackSubmit';
const VERSION = 'V1.4';
const LS = 'aid-draft-v1';
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const SECTIONS = {
  who: 'Who the brand is', stands: 'What it stands for', voice: 'Personality and voice', serves: 'Who it serves',
  voices: 'The voices and Alex', name: 'The name', colour: 'Colour directions',
};
const PARTS = { independent: 'Independent expression', corporate: 'Corporate expression', together: 'The two together' };
const VERDICTS = { approve: 'Approve direction', revise: 'Not approved / revise', thoughts: 'Provide thoughts / feedback' };
const EMPTY = { section_hearts: {}, name_hearts: {}, section_notes: {}, colour: { independent: { verdict: '', comment: '' }, corporate: { verdict: '', comment: '' }, together: { verdict: '', comment: '' } }, reviewer: '', overall_note: '' };

// ---- one small store shared by every island on the page ----
let draft = EMPTY; let loaded = false; let saveFailed = false; const subs = new Set();
const emit = () => subs.forEach((f) => f());
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
const snap = () => draft;
function load() {
  if (loaded) return; loaded = true;
  try {
    const j = JSON.parse(localStorage.getItem(LS) || 'null');
    if (j && typeof j === 'object') draft = { ...EMPTY, ...j, colour: { ...EMPTY.colour, ...(j.colour || {}) } };
  } catch (e) { /* unreadable draft: start clean */ }
  emit();
}
// Read the saved draft as soon as this file runs in the browser, before any control can be touched, so a late load
// can never overwrite something the reviewer has just typed.
if (typeof window !== 'undefined') load();
function persist() { try { localStorage.setItem(LS, JSON.stringify(draft)); saveFailed = false; } catch (e) { saveFailed = true; } }
function update(fn) { load(); draft = fn(draft); persist(); emit(); }
function clearDraft() { draft = EMPTY; try { localStorage.removeItem(LS); } catch (e) { /* ignore */ } emit(); }
export function useDraft() {
  const d = useSyncExternalStore(subscribe, snap, () => EMPTY);
  useEffect(() => { load(); }, []);
  return d;
}

const Heart = ({ filled }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6.1 5c2 0 3.4 1.1 4.1 2.3L12 9.6l1.8-2.3C14.5 6.1 15.9 5 17.9 5c3.4 0 5.2 3.4 3.7 6.8C19.5 16.4 12 21 12 21z"
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

// A single heart beside one name. It only changes the draft. Nothing is sent from here.
export function NameHeart({ name }) {
  const d = useDraft(); const id = slug(name); const on = !!d.name_hearts[id];
  return (
    <span className={'nh' + (on ? ' on' : '')}>
      <button type="button" className="nh-b" aria-pressed={on} aria-label={(on ? 'Remove your heart from ' : 'Heart ') + name}
        onClick={() => update((s) => { const h = { ...s.name_hearts }; if (h[id]) delete h[id]; else h[id] = name; return { ...s, name_hearts: h }; })}>
        <Heart filled={on} /><span className="nh-t">{on ? 'Hearted' : 'Heart'}</span>
      </button>
    </span>
  );
}

// The bar at the end of each working section: Love this, Really love this, and a note on that section.
export function SectionFeedback({ id, label }) {
  const d = useDraft(); const lvl = d.section_hearts[id] || 0; const note = d.section_notes[id] || '';
  const pick = (n) => update((s) => { const h = { ...s.section_hearts }; if (h[id] === n) delete h[id]; else h[id] = n; return { ...s, section_hearts: h }; });
  const setNote = (t) => update((s) => { const n = { ...s.section_notes }; if (t) n[id] = t; else delete n[id]; return { ...s, section_notes: n }; });
  return (
    <aside className="fb" aria-label={'Your feedback on ' + label}>
      <div className="fb-top">
        <span className="fb-q">How does this section feel?</span>
        <div className="fb-hearts" role="group" aria-label={'Heart ' + label}>
          <button type="button" className={'fb-h' + (lvl === 1 ? ' on' : '')} aria-pressed={lvl === 1} onClick={() => pick(1)}><Heart filled={lvl >= 1} /><span>Love this</span></button>
          <button type="button" className={'fb-h' + (lvl === 2 ? ' on' : '')} aria-pressed={lvl === 2} onClick={() => pick(2)}><Heart filled={lvl === 2} /><Heart filled={lvl === 2} /><span>Really love this</span></button>
        </div>
      </div>
      <label className="fb-lab" htmlFor={'fb-c-' + id}>Your notes on {label.toLowerCase()}</label>
      <textarea id={'fb-c-' + id} rows="3" maxLength="2000" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything you want us to keep, change or think about further" />
      <p className="fb-keep" aria-live="polite">{note || lvl ? 'Kept on this device. It is sent when you press Send my feedback at the end of the page.' : 'Whatever you write is kept on this device as you go. You send it all at the end of the page.'}</p>
    </aside>
  );
}

// The panel at the very end. One summary, one optional name, one Send button.
export function SendFeedback() {
  const d = useDraft();
  const [st, setSt] = useState('idle'); // idle | sending | sent | failed
  const [err, setErr] = useState(''); const [trap, setTrap] = useState(''); const [mailed, setMailed] = useState(true);
  const hearts = Object.entries(d.section_hearts); const names = Object.values(d.name_hearts);
  const notes = Object.entries(d.section_notes).filter(([, t]) => t.trim());
  const col = Object.entries(d.colour).filter(([, v]) => v.verdict || v.comment.trim());
  const total = hearts.length + names.length + notes.length + col.length + (d.overall_note.trim() ? 1 : 0);
  const send = async () => {
    if (!total) { setErr('There is nothing to send yet. Add a heart, a choice or a note above first.'); setSt('failed'); return; }
    setErr(''); setSt('sending');
    try {
      const body = { website: trap, version: VERSION, reviewer: d.reviewer, overall_note: d.overall_note, section_hearts: d.section_hearts, name_hearts: Object.keys(d.name_hearts), section_notes: d.section_notes, colour_verdicts: d.colour };
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.success) { setMailed(j.emailed !== false); clearDraft(); setSt('sent'); }
      else { setErr(j.error || 'We could not send that just now. Your notes are still saved on this device. Please try again.'); setSt('failed'); }
    } catch (e) { setErr('We could not send that just now. Your notes are still saved on this device. Please try again.'); setSt('failed'); }
  };
  if (st === 'sent') return (
    <div className="sf sf-done" role="status">
      <h3>Thank you. Your feedback has been sent to Arcanium Business Solutions.</h3>
      <p>{mailed ? 'The team has it and will come back to you.' : 'We have it safely. The email alert to the team was delayed, so we will pick it up from our records.'}</p>
      <p className="sf-scope">This is feedback on working material only. It is not an approval of a name or a logo, a change to the scope of work, or sign-off on a second package.</p>
    </div>
  );
  return (
    <div className="sf">
      <h3 className="sf-h">Send us your feedback.</h3>
      <p className="sf-lead">Everything you have hearted, chosen or written on this page is kept on this device as you go. When you are ready, send it to us in one go. You can leave and come back, and it will all still be here.</p>
      <div className="sf-sum" aria-live="polite">
        <div><b>{hearts.length}</b><span>section {hearts.length === 1 ? 'heart' : 'hearts'}</span></div>
        <div><b>{names.length}</b><span>{names.length === 1 ? 'name' : 'names'} hearted</span></div>
        <div><b>{notes.length}</b><span>section {notes.length === 1 ? 'note' : 'notes'}</span></div>
        <div><b>{col.length}</b><span>colour {col.length === 1 ? 'answer' : 'answers'}</span></div>
      </div>
      {names.length > 0 && <p className="sf-names"><b>Names you hearted:</b> {names.join(', ')}</p>}
      <label className="sf-lab" htmlFor="sf-all">Anything else you would like to add (optional)</label>
      <textarea id="sf-all" rows="3" maxLength="2000" value={d.overall_note} onChange={(e) => update((s) => ({ ...s, overall_note: e.target.value }))} />
      <label className="sf-lab" htmlFor="sf-name">Your name (optional)</label>
      <input id="sf-name" type="text" autoComplete="name" maxLength="120" value={d.reviewer} onChange={(e) => update((s) => ({ ...s, reviewer: e.target.value }))} placeholder="You can leave this blank" />
      <div className="rv-trap" aria-hidden="true"><label>Leave this empty<input type="text" tabIndex="-1" autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label></div>
      <p className="sf-scope">This is feedback on working material only. It is not an approval of a name or a logo, a change to the scope of work, or sign-off on a second package. Your answers are sent to Arcanium Business Solutions and stored privately. They are not shown on this page and are not stored in the public repository.</p>
      {saveFailed && <p className="sf-warn" role="status">This browser would not keep a copy of your notes. Please send before you close the page.</p>}
      {err && <p className="sf-err" role="alert">{err}</p>}
      <button type="button" className="sf-send" onClick={send} disabled={st === 'sending'}>{st === 'sending' ? 'Sending' : 'Send my feedback'}</button>
    </div>
  );
}

// The colour review keeps its three choices and comments where they are, but they feed the same draft.
export function useColour() {
  const d = useDraft();
  return { colour: d.colour, set: (k, patch) => update((s) => ({ ...s, colour: { ...s.colour, [k]: { ...s.colour[k], ...patch } } })) };
}
export { PARTS, VERDICTS };
