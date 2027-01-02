import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Sparkles, Trash2, Check } from 'lucide-react';
import { CATEGORIES, PAYMENT_SOURCES, SAMPLE_AUDIO_JSON, normalizeJsonEntries } from '../data.js';
import { todayISO } from '../lib/analytics.js';
import { parseExpenseText, AI_STATUS } from '../services/aiExpense.js';
import { Seg, CatBadge, PAY_ICON, EASE } from './ui.jsx';

/* Add / edit a single expense */
export function ExpenseForm({ initial, onSave, onClose, submitLabel = 'Save expense' }) {
  const [f, setF] = useState({ title: initial?.title || '', amount: initial?.amount ?? '', category: initial?.category || 'food', payment: initial?.paymentSource || '', date: initial?.date || todayISO() });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const amount = Number(f.amount);
    if (!f.title.trim()) return setErr('Please enter a description.');
    if (!(amount > 0)) return setErr('Amount must be greater than 0.');
    if (!f.payment) return setErr('Please choose how you paid: Cash or Bank.');
    onSave({ ...(initial || {}), id: initial?.id || `t-${Date.now()}`, title: f.title.trim(), amount, category: f.category, paymentSource: f.payment, date: f.date });
    onClose();
  };
  return (
    <form onSubmit={submit}>
      <label className="field">Description<input className="in" autoFocus={!initial} value={f.title} onChange={set('title')} placeholder="e.g. Keells Super" /></label>
      <label className="field">Amount (LKR)<input className="in" type="number" min="1" step="any" inputMode="decimal" value={f.amount} onChange={set('amount')} /></label>
      <div className="field">Payment source
        <div className="paypick" role="radiogroup" aria-label="Payment source">
          {PAYMENT_SOURCES.map((p) => { const Icon = PAY_ICON[p.id]; return <button type="button" key={p.id} role="radio" aria-checked={f.payment === p.id} className="pp" onClick={() => setF({ ...f, payment: p.id })}><Icon size={20} aria-hidden="true" /><span>{p.label}</span></button>; })}
        </div>
      </div>
      <div className="field">Category
        <div className="catpick" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => <button type="button" key={c.id} role="radio" aria-checked={f.category === c.id} className="cp" onClick={() => setF({ ...f, category: c.id })}><CatBadge id={c.id} size={34} /><span>{c.label}</span></button>)}
        </div>
      </div>
      <label className="field">Date<input className="in" type="date" max={todayISO()} value={f.date} onChange={set('date')} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="pillbtn dark full">{submitLabel}</button>
    </form>
  );
}

export function ImportForm({ onImport, onClose }) {
  const [raw, setRaw] = useState(SAMPLE_AUDIO_JSON);
  const [err, setErr] = useState('');
  const apply = () => {
    try {
      const entries = normalizeJsonEntries(JSON.parse(raw));
      if (!entries.length) return setErr('No valid entries. Each item needs a positive "amount".');
      onImport(entries); onClose();
    } catch { setErr('Invalid JSON. Check brackets and commas.'); }
  };
  const file = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { setRaw(String(r.result)); setErr(''); }; r.readAsText(f); };
  return (
    <>
      <label className="field">Paste JSON (single object or array)<textarea className="in" value={raw} onChange={(e) => setRaw(e.target.value)} spellCheck="false" /></label>
      <label className="field">Or upload a .json file<input className="in" type="file" accept=".json,application/json" onChange={file} style={{ paddingTop: 10 }} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="pillbtn dark full" onClick={apply}>Import entries</button>
    </>
  );
}

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const EXAMPLES = ['Lunch 1,200 and bus 150', 'Pharmacy 2,400 yesterday', 'Netflix 3k, groceries 6,500'];

/* AI expense entry: speak or type -> extracted summaries -> edit -> confirm.
   Uses a local PREVIEW parser. Gemini / Telegram are not connected (see services/aiExpense.js). */
export function AssistantSheet({ onSave, onClose }) {
  const [mode, setMode] = useState('ai');
  const [text, setText] = useState('');
  const [items, setItems] = useState(null);
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState('');
  const rec = useRef(null);
  useEffect(() => () => rec.current?.stop?.(), []);

  const listen = () => {
    if (listening) { rec.current?.stop(); return; }
    setErr('');
    try {
      const r = new SR(); r.lang = 'en-US'; r.interimResults = true; r.continuous = false;
      r.onresult = (e) => setText(Array.from(e.results).map((x) => x[0].transcript).join(' '));
      r.onend = () => setListening(false);
      r.onerror = (e) => { setListening(false); setErr(e.error === 'not-allowed' ? 'Microphone permission was denied. You can type instead.' : 'Voice input stopped. You can type instead.'); };
      rec.current = r; r.start(); setListening(true);
    } catch { setErr('Voice input is not available here. Please type instead.'); }
  };
  const extract = () => { if (!text.trim()) return setErr('Say or type an expense first.'); setErr(''); setItems(parseExpenseText(text)); };
  const upd = (id, patch) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...patch, unclear: patch.amount !== undefined ? !(Number(patch.amount) > 0) : i.unclear } : i)));
  const confirm = () => {
    if (items.some((i) => !(Number(i.amount) > 0) || !i.paymentSource)) return setErr('Please enter an amount and choose Cash or Bank for the highlighted items.');
    onSave(items.map((i) => ({ id: `ai-${i.id}`, title: i.title, amount: Number(i.amount), category: i.category, paymentSource: i.paymentSource, date: i.date }))); onClose();
  };

  return (
    <>
      <div className="aihead"><Seg label="Entry mode" value={mode} onChange={setMode} options={[['ai', 'AI assistant'], ['manual', 'Manual']]} /></div>
      {mode === 'manual' ? <ExpenseForm onSave={(t) => onSave([t])} onClose={onClose} /> : (
        <>
          <p className="aibadge"><Sparkles size={14} aria-hidden="true" />Preview mode · {AI_STATUS.gemini ? 'Gemini connected' : 'Gemini AI is not connected yet'}</p>
          <div className="microw">
            <button type="button" className={`mic${listening ? ' on' : ''}`} onClick={listen} disabled={!SR} aria-label={listening ? 'Stop listening' : 'Start voice input'}><Mic size={26} aria-hidden="true" /></button>
            <p>{!SR ? 'Voice input is not supported in this browser. Type your expense instead.' : listening ? 'Listening… tap to stop' : 'Tap the mic and say your expense'}</p>
          </div>
          <label className="field">Or type it<textarea className="in ai" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Lunch 1,200 and bus 150 yesterday" /></label>
          <div className="exs">{EXAMPLES.map((x) => <button type="button" key={x} className="chip" onClick={() => setText(x)}>{x}</button>)}</div>
          <button className="pillbtn mint full" onClick={extract}><Sparkles size={16} aria-hidden="true" />Extract expenses</button>
          {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
          <AnimatePresence>
            {items && (
              <motion.div className="aires" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                <p className="lbl" style={{ margin: '16px 0 8px' }}>Review before saving ({items.length})</p>
                {items.map((i) => (
                  <div key={i.id} className={`aitem${i.unclear || !i.paymentSource ? ' warn' : ''}`}>
                    <div className="aitop"><CatBadge id={i.category} size={34} /><input className="in sm" aria-label="Description" value={i.title} onChange={(e) => upd(i.id, { title: e.target.value })} />
                      <button type="button" className="del" aria-label="Remove" onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))}><Trash2 size={16} /></button></div>
                    <div className="airow">
                      <label>Amount<input className="in sm" inputMode="decimal" type="number" min="1" step="any" placeholder="Enter amount" value={i.amount ?? ''} onChange={(e) => upd(i.id, { amount: e.target.value })} /></label>
                      <label>Category<select className="in sm" value={i.category} onChange={(e) => upd(i.id, { category: e.target.value })}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
                    </div>
                    <div className="paysel" role="group" aria-label="Payment source"><span>Paid with</span>
                      {PAYMENT_SOURCES.map((p) => { const Icon = PAY_ICON[p.id]; return <button type="button" key={p.id} className="pp sm" aria-pressed={i.paymentSource === p.id} onClick={() => upd(i.id, { paymentSource: p.id })}><Icon size={15} aria-hidden="true" />{p.label}</button>; })}</div>
                    {i.unclear && <small className="wn">Amount unclear. Please enter it.</small>}
                    {!i.paymentSource && <small className="wn">Payment source not mentioned. Select Cash or Bank.</small>}
                  </div>
                ))}
                {!items.length && <p className="empty">Nothing to save.</p>}
                <div className="aiact"><button type="button" className="btn" onClick={onClose}>Cancel</button><button type="button" className="pillbtn dark" disabled={!items.length} onClick={confirm}><Check size={16} aria-hidden="true" />Confirm & save</button></div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </>
  );
}
