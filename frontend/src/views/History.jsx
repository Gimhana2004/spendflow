import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Pencil, Trash2, X } from 'lucide-react';
import { CATEGORIES, formatLKR, getCategoryMeta, getPaymentLabel } from '../data.js';
import { dayLabel, sumOf } from '../lib/analytics.js';
import { BlurText, Card, CatBadge, Seg, page, rise, useReady, EASE } from '../components/ui.jsx';

export default function History({ tx, onEdit, onDelete, onAssist }) {
  const ready = useReady();
  const [q, setQ] = useState(''), [cat, setCat] = useState('all'), [from, setFrom] = useState(''), [to, setTo] = useState(''), [sort, setSort] = useState('new'), [pay, setPay] = useState('all');
  const list = useMemo(() => {
    const l = tx.filter((t) => (cat === 'all' || t.category === cat) && (pay === 'all' || t.paymentSource === pay) && (!from || t.date >= from) && (!to || t.date <= to) && t.title.toLowerCase().includes(q.trim().toLowerCase()));
    return l.sort((a, b) => (sort === 'new' ? b.date.localeCompare(a.date) || b.id.localeCompare(a.id) : a.date.localeCompare(b.date) || a.id.localeCompare(b.id)));
  }, [tx, q, cat, pay, from, to, sort]);
  const groups = useMemo(() => { const m = new Map(); list.forEach((t) => { if (!m.has(t.date)) m.set(t.date, []); m.get(t.date).push(t); }); return [...m.entries()]; }, [list]);
  const filtered = q || cat !== 'all' || pay !== 'all' || from || to;
  return (
    <motion.div variants={page} initial="initial" animate="animate" exit="exit" className="narrow">
      <BlurText parts={[['Transaction ', false], ['history', true]]} />
      <Card ready={ready} className="hist" style={{ marginTop: 18 }}>
        <label className="search"><Search size={18} aria-hidden="true" /><span className="srt">Search transactions</span>
          <input className="in" type="search" placeholder="Search transactions" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button type="button" className="clr" aria-label="Clear search" onClick={() => setQ('')}><X size={16} /></button>}</label>
        <div className="filters" role="group" aria-label="Filter by category">
          {[{ id: 'all', label: 'All' }, ...CATEGORIES].map((c) => <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
        </div>
        <div className="field paywrap">Payment source<Seg label="Filter by payment source" value={pay} onChange={setPay} options={[['all', 'All'], ['cash', 'Cash'], ['bank', 'Bank']]} /></div>
        <div className="frow">
          <label className="field">From<input className="in" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="field">To<input className="in" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          <div className="field">Sort<Seg label="Sort order" value={sort} onChange={setSort} options={[['new', 'Newest'], ['old', 'Oldest']]} /></div>
        </div>
        <div className="hsum"><span>{list.length} {list.length === 1 ? 'transaction' : 'transactions'}{filtered ? ' (filtered)' : ''}</span><b>{formatLKR(sumOf(list))}</b>
          {(filtered) && <button className="linkbtn" onClick={() => { setQ(''); setCat('all'); setPay('all'); setFrom(''); setTo(''); }}>Clear filters</button>}</div>

        {groups.map(([date, rows]) => (
          <section key={date} className="dgrp">
            <header><b>{dayLabel(date)}</b><span>{formatLKR(sumOf(rows))}</span></header>
            <AnimatePresence initial={false}>
              {rows.map((t, i) => (
                <motion.div key={t.id} layout className="hrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40, height: 0, marginBottom: 0 }} transition={{ duration: 0.35, delay: Math.min(i, 6) * 0.03, ease: EASE }}>
                  <CatBadge id={t.category} size={44} />
                  <div className="hmid"><b>{t.title}</b><small>{getCategoryMeta(t.category).label}{t.paymentSource ? ` · ${getPaymentLabel(t.paymentSource)}` : ''}{t.sample ? ' · sample' : ''}</small></div>
                  <span className="hamt">{formatLKR(t.amount)}</span>
                  <div className="hact"><button aria-label={`Edit ${t.title}`} onClick={() => onEdit(t)}><Pencil size={16} /></button><button className="d" aria-label={`Delete ${t.title}`} onClick={() => onDelete(t)}><Trash2 size={16} /></button></div>
                </motion.div>
              ))}
            </AnimatePresence>
          </section>
        ))}
        {!list.length && <div className="emptyst"><p className="empty">No transactions match your filters.</p><button className="pillbtn mint" onClick={onAssist}>Add an expense</button></div>}
      </Card>
    </motion.div>
  );
}
