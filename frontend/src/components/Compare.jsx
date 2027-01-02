import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatLKR } from '../data.js';
import { monthlyComparison, fmtPct, describeChange, monthLabel, addMonths, inMonth, categoryBreakdown, pctChange } from '../lib/analytics.js';
import { Card, Seg, CatBadge, EASE } from './ui.jsx';
import { MonthBars } from './charts.jsx';

/* Increase / decrease indicator with a plain-language sentence */
export function ChangePill({ change, prevLabel, prevTotal, partialDays = 0, className = '', ...rest }) {
  const Icon = change.dir === 'up' ? TrendingUp : change.dir === 'down' ? TrendingDown : Minus;
  const sign = change.kind === 'pct' ? (change.dir === 'up' ? '+' : change.dir === 'down' ? '−' : '') : '';
  return (
    <div className={`chg ${change.dir} ${className}`} {...rest}>
      <span className="chgi"><Icon size={18} aria-hidden="true" /></span>
      <span className="chgt"><b>{sign}{fmtPct(change)}</b><span>{describeChange(change, prevLabel)}</span><small>{prevLabel}: {formatLKR(prevTotal)}{partialDays ? ` · this month so far (${partialDays} ${partialDays === 1 ? 'day' : 'days'})` : ''}</small></span>
    </div>
  );
}

export function ChangeChip({ change }) {
  if (change.kind === 'none') return <span className="cchip flat">—</span>;
  const Icon = change.dir === 'up' ? TrendingUp : change.dir === 'down' ? TrendingDown : Minus;
  return <span className={`cchip ${change.dir}`}><Icon size={13} aria-hidden="true" />{change.kind === 'new' ? 'New' : `${change.dir === 'up' ? '+' : change.dir === 'down' ? '−' : ''}${fmtPct(change)}`}</span>;
}

/* Monthly spending comparison: current vs previous, 3, 6 and 12 months. All figures come from the transactions. */
export function MonthlyComparison({ tx, mk, compact = false, ready = true }) {
  const [range, setRange] = useState(6);
  const items = useMemo(() => monthlyComparison(tx, mk, range), [tx, mk, range]);
  const cur = items[items.length - 1], diff = cur.total - cur.prevTotal;
  return (
    <Card ready={ready} spot className="c-month">
      <div className="ch"><h3>Monthly comparison</h3>
        <Seg label="Comparison range" value={range} onChange={setRange} options={[[2, 'vs Prev'], [3, '3M'], [6, '6M'], [12, '12M']]} /></div>
      <div className="cmpsum">
        <div><span className="lbl">{monthLabel(mk)}</span><b>{formatLKR(cur.total)}</b></div>
        <div><span className="lbl">{cur.prevLabel}</span><b>{formatLKR(cur.prevTotal)}</b></div>
        <div><span className="lbl">Difference</span><b className={`dif ${cur.change.dir}`}>{diff > 0 ? '+' : diff < 0 ? '−' : ''}{formatLKR(Math.abs(diff))}</b><ChangeChip change={cur.change} /></div>
      </div>
      <p className="cmpnote">{describeChange(cur.change, cur.prevLabel.split(' ')[0])}</p>
      <MonthBars items={items} />
      {!compact && (
        <ul className="mlist">
          {[...items].reverse().map((m, i) => (
            <motion.li key={m.key} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(i, 6) * 0.04, duration: 0.4, ease: EASE }}>
              <span className="mlb"><b>{m.label}</b><small>{m.count} {m.count === 1 ? 'transaction' : 'transactions'}</small></span>
              <b className="num">{formatLKR(m.total)}</b><ChangeChip change={m.change} />
            </motion.li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* Category by category: selected month vs previous month */
export function CategoryCompare({ tx, mk, ready = true }) {
  const rows = useMemo(() => {
    const cur = categoryBreakdown(inMonth(tx, mk)), prev = Object.fromEntries(categoryBreakdown(inMonth(tx, addMonths(mk, -1))).map((c) => [c.id, c.v]));
    const max = Math.max(...cur.map((c) => c.v), ...Object.values(prev), 1);
    return cur.map((c) => ({ ...c, prev: prev[c.id] || 0, change: pctChange(c.v, prev[c.id] || 0), max }));
  }, [tx, mk]);
  return (
    <Card ready={ready} spot className="c-catcmp">
      <div className="ch"><h3>Categories: {monthLabel(mk, 'month')} vs {monthLabel(addMonths(mk, -1), 'month')}</h3></div>
      <div className="legend"><span><i style={{ background: 'var(--acc)' }} />This month</span><span><i style={{ background: 'var(--track)' }} />Previous</span></div>
      {rows.map((c, i) => (
        <div key={c.id} className="ccrow">
          <CatBadge id={c.id} size={36} />
          <div className="ccmid"><div className="cl"><b>{c.label}</b><span>{formatLKR(c.v)} <small>vs {formatLKR(c.prev)}</small></span></div>
            <div className="bar"><motion.i style={{ background: c.color }} initial={{ width: 0 }} whileInView={{ width: `${(c.v / c.max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.05, ease: EASE }} /></div>
            <div className="bar thin"><motion.i style={{ background: 'var(--mut)', opacity: 0.35 }} initial={{ width: 0 }} whileInView={{ width: `${(c.prev / c.max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.05 + 0.1, ease: EASE }} /></div></div>
          <ChangeChip change={c.change} />
        </div>
      ))}
    </Card>
  );
}
