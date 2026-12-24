import { useState, useEffect, useRef, useSyncExternalStore } from 'react';

// Hearts and section notes for the client review. Every tap or saved note POSTS to a private, write-only Arcanium
// endpoint. Nothing is stored in this page or in the repository. The interface only shows "Saved" after the server
// answers success, and says so plainly when it could not save. The reviewer's name is remembered on their own device.
const ENDPOINT = 'https://nova-1b50de3f.base44.app/functions/aidReaction';
const VERSION = 'V1.3';
const KEY = 'aid-reviewer';
const MARK = 'aid-marks';
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// One small shared store so every heart and box on the page sees the same reviewer name.
const store = { name: '', subs: new Set() };
const emit = () => store.subs.forEach((f) => f());
const subscribe = (f) => { store.subs.add(f); return () => store.subs.delete(f); };
const getName = () => store.name;
function loadName() { try { store.name = localStorage.getItem(KEY) || ''; } catch (e) { /* private mode: name just is not remembered */ } emit(); }
function setName(v) { store.name = v; try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } emit(); }
function marks() { try { return JSON.parse(localStorage.getItem(MARK) || '{}'); } catch (e) { return {}; } }
function remember(id, v) { try { const m = marks(); m[id] = v; localStorage.setItem(MARK, JSON.stringify(m)); } catch (e) { /* ignore */ } }

async function send(payload) {
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, reviewer: store.name, version: VERSION }) });
    const j = await r.json().catch(() => ({}));
    return r.ok && j.success ? { ok: true } : { ok: false, error: j.error };
  } catch (e) { return { ok: false }; }
}
function useReviewer() {
  const n = useSyncExternalStore(subscribe, getName, () => '');
  useEffect(() => { if (!store.name) loadName(); }, []);
  return n;
}

const Heart = ({ filled }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6.1 5c2 0 3.4 1.1 4.1 2.3L12 9.6l1.8-2.3C14.5 6.1 15.9 5 17.9 5c3.4 0 5.2 3.4 3.7 6.8C19.5 16.4 12 21 12 21z"
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

// A single heart that sits beside one name.
export function NameHeart({ name }) {
  const id = 'name:' + slug(name);
  const [on, setOn] = useState(false);
  const [st, setSt] = useState('idle'); // idle | saving | saved | failed
  const timer = useRef(0);
  useEffect(() => { setOn(marks()[id] === 1); }, [id]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const click = async () => {
    const next = on ? 0 : 1;
    setOn(!!next); setSt('saving');
    const r = await send({ kind: 'name_heart', target: id, target_label: name, level: next });
    if (r.ok) { remember(id, next); setSt('saved'); clearTimeout(timer.current); timer.current = setTimeout(() => setSt('idle'), 2200); }
    else { setOn(!next); setSt('failed'); }
  };
  return (
    <span className={'nh' + (on ? ' on' : '')}>
      <button type="button" className="nh-b" aria-pressed={on} aria-label={(on ? 'Remove your heart from ' : 'Heart ') + name} onClick={click} disabled={st === 'saving'}>
        <Heart filled={on} /><span className="nh-t">{on ? 'Hearted' : 'Heart'}</span>
      </button>
      <span className="nh-s" role="status" aria-live="polite">{st === 'saved' ? 'Saved' : st === 'failed' ? 'Not saved. Try again.' : ''}</span>
    </span>
  );
}

// The bar at the end of each working section: Love this, Really love this, and a note on that section.
export function SectionFeedback({ id, label }) {
  const target = 'section:' + id;
  const reviewer = useReviewer();
  const [lvl, setLvl] = useState(0);
  const [hs, setHs] = useState('idle');
  const [text, setText] = useState('');
  const [cs, setCs] = useState('idle');   // idle | saving | saved | failed
  const [err, setErr] = useState('');
  useEffect(() => { setLvl(marks()[target] || 0); }, [target]);
  const pick = async (n) => {
    const next = lvl === n ? 0 : n; const prev = lvl;
    setLvl(next); setHs('saving');
    const r = await send({ kind: 'section_heart', target, target_label: label, level: next });
    if (r.ok) { remember(target, next); setHs('saved'); setTimeout(() => setHs('idle'), 2200); } else { setLvl(prev); setHs('failed'); }
  };
  const save = async () => {
    if (!text.trim()) { setErr('Please write a note first.'); setCs('failed'); return; }
    setErr(''); setCs('saving');
    const r = await send({ kind: 'section_comment', target, target_label: label, comment: text });
    if (r.ok) { setCs('saved'); setText(''); } else { setErr(r.error || 'Your note was not saved. Please try again.'); setCs('failed'); }
  };
  return (
    <aside className="fb" aria-label={'Your feedback on ' + label}>
      <div className="fb-top">
        <span className="fb-q">How does this section feel?</span>
        <div className="fb-hearts" role="group" aria-label={'Heart ' + label}>
          <button type="button" className={'fb-h' + (lvl === 1 ? ' on' : '')} aria-pressed={lvl === 1} onClick={() => pick(1)} disabled={hs === 'saving'}><Heart filled={lvl >= 1} /><span>Love this</span></button>
          <button type="button" className={'fb-h' + (lvl === 2 ? ' on' : '')} aria-pressed={lvl === 2} onClick={() => pick(2)} disabled={hs === 'saving'}><Heart filled={lvl === 2} /><Heart filled={lvl === 2} /><span>Really love this</span></button>
        </div>
        <span className="fb-st" role="status" aria-live="polite">{hs === 'saved' ? 'Saved' : hs === 'failed' ? 'Not saved. Try again.' : ''}</span>
      </div>
      <div className="fb-who">
        <label htmlFor={'fb-n-' + id}>Your name</label>
        <input id={'fb-n-' + id} type="text" autoComplete="name" maxLength="120" value={reviewer} onChange={(e) => setName(e.target.value)} placeholder="So we know whose notes these are" />
      </div>
      <label className="fb-lab" htmlFor={'fb-c-' + id}>Your notes on {label.toLowerCase()}</label>
      <textarea id={'fb-c-' + id} rows="3" maxLength="2000" value={text} onChange={(e) => { setText(e.target.value); if (cs !== 'idle') setCs('idle'); }} placeholder="Anything you want us to keep, change or think about further" />
      <div className="fb-row">
        <button type="button" className="fb-save" onClick={save} disabled={cs === 'saving'}>{cs === 'saving' ? 'Saving' : 'Save note'}</button>
        <span className={'fb-msg' + (cs === 'failed' ? ' bad' : '')} role={cs === 'failed' ? 'alert' : 'status'} aria-live="polite">{cs === 'saved' ? 'Saved. You can add another note any time.' : cs === 'failed' ? err : ''}</span>
      </div>
    </aside>
  );
}
