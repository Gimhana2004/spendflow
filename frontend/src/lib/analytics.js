/* Pure analytics helpers. Everything is derived from the transaction list: no hardcoded numbers. */
import { CATEGORIES, formatLKR } from '../data.js';

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayISO = () => iso(new Date());
export const monthKeyOf = (dateStr) => dateStr.slice(0, 7);
export const currentMonthKey = () => todayISO().slice(0, 7);
export const parseMonth = (key) => { const [y, m] = key.split('-').map(Number); return { y, m }; };
export const addMonths = (key, n) => { const { y, m } = parseMonth(key); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const monthLabel = (key, style = 'long') => { const { y, m } = parseMonth(key); const d = new Date(y, m - 1, 1); return style === 'short' ? d.toLocaleDateString('en-US', { month: 'short' }) : style === 'month' ? d.toLocaleDateString('en-US', { month: 'long' }) : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); };
export const daysInMonth = (key) => { const { y, m } = parseMonth(key); return new Date(y, m, 0).getDate(); };
export const sumOf = (list) => list.reduce((a, t) => a + t.amount, 0);
export const inMonth = (tx, key) => tx.filter((t) => t.date.startsWith(key));

/* Percentage change = ((current - previous) / previous) * 100, with safe handling when previous is 0 */
export function pctChange(cur, prev) {
  if (prev === 0 && cur === 0) return { dir: 'flat', value: 0, kind: 'none' };
  if (prev === 0) return { dir: 'up', value: null, kind: 'new' }; // nothing to compare with
  const value = ((cur - prev) / prev) * 100;
  const dir = Math.abs(value) < 0.05 ? 'flat' : value > 0 ? 'up' : 'down';
  return { dir, value, kind: 'pct' };
}
export const fmtPct = (c) => (c.kind === 'pct' ? `${Math.abs(c.value).toFixed(1)}%` : c.kind === 'new' ? 'New' : '0%');

export function describeChange(c, prevLabel) {
  if (c.kind === 'none') return `No spending recorded in ${prevLabel} or this month.`;
  if (c.kind === 'new') return `No spending was recorded in ${prevLabel} to compare with.`;
  if (c.dir === 'flat') return `Spending is the same as ${prevLabel}.`;
  return `Spending ${c.dir === 'up' ? 'increased' : 'decreased'} by ${fmtPct(c)} compared with ${prevLabel}.`;
}

/* Totals for `count` consecutive months ending at endKey (oldest -> newest) */
export function monthlyTotals(tx, endKey, count) {
  return Array.from({ length: count }, (_, i) => {
    const key = addMonths(endKey, i - (count - 1));
    const list = inMonth(tx, key);
    return { key, label: monthLabel(key), short: monthLabel(key, 'short'), total: sumOf(list), count: list.length };
  });
}

/* Month list with change vs. the previous month for each entry */
export function monthlyComparison(tx, endKey, count) {
  const arr = monthlyTotals(tx, endKey, count + 1);
  return arr.slice(1).map((m, i) => ({ ...m, prevTotal: arr[i].total, prevLabel: arr[i].label, change: pctChange(m.total, arr[i].total) }));
}

export function categoryBreakdown(list) {
  const total = sumOf(list);
  return CATEGORIES.map((c) => { const v = sumOf(list.filter((t) => t.category === c.id)); return { ...c, v, share: total ? (v / total) * 100 : 0, count: list.filter((t) => t.category === c.id).length }; })
    .sort((a, b) => b.v - a.v);
}

export function dailySeries(list, key) {
  const n = daysInMonth(key);
  return Array.from({ length: n }, (_, i) => { const date = `${key}-${String(i + 1).padStart(2, '0')}`; return { date, day: i + 1, v: sumOf(list.filter((t) => t.date === date)) }; });
}

export const dayLabel = (dateStr) => {
  const t = todayISO(), y = iso(new Date(Date.now() - 864e5));
  if (dateStr === t) return 'Today';
  if (dateStr === y) return 'Yesterday';
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};
export { formatLKR };
