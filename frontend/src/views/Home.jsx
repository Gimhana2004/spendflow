import { useMemo, useRef, useContext } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Banknote, Landmark, Wallet, CalendarDays, Gauge, ReceiptText, Mic, TrendingUp, Trophy } from 'lucide-react';
import { gsap, useGSAP } from '../gsap.js';
import { CoinBloom, CoinCoil } from '../art.jsx';
import { formatLKR } from '../data.js';
import { addMonths, currentMonthKey, daysInMonth, dailySeries, categoryBreakdown, inMonth, monthLabel, pctChange, sumOf, todayISO, dayLabel } from '../lib/analytics.js';
import { Card, BlurText, Odometer, CatBadge, ThemeCtx, page, rise, useReady, reducedMotion, EASE } from '../components/ui.jsx';
import { Donut, DailyBars } from '../components/charts.jsx';
import { ChangePill, MonthlyComparison } from '../components/Compare.jsx';
import { getCategoryMeta } from '../data.js';

export function MonthPicker({ mk, setMk, className = '', ...rest }) {
  const cur = currentMonthKey();
  return (
    <div className={`msel ${className}`} {...rest}>
      <button aria-label="Previous month" onClick={() => setMk(addMonths(mk, -1))}><ChevronLeft size={18} aria-hidden="true" /></button>
      <span aria-live="polite">{monthLabel(mk)}</span>
      <button aria-label="Next month" disabled={mk >= cur} onClick={() => setMk(addMonths(mk, 1))}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
  );
}

function CategoryList({ cats }) {
  return (
    <div className="clist">
      {cats.map((c, i) => (
        <div key={c.id} className={`crow${c.v === 0 ? ' zero' : ''}`}>
          <CatBadge id={c.id} size={36} />
          <div className="cmid"><div className="cl"><b>{c.label}</b><span>{formatLKR(c.v)}</span></div>
            <div className="bar"><motion.i style={{ background: c.color }} initial={{ width: 0 }} whileInView={{ width: `${c.share}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.06, ease: EASE }} /></div></div>
          <em>{Math.round(c.share)}%</em>
        </div>
      ))}
    </div>
  );
}

export default function Home({ tx, mk, setMk, onAssist, goTab }) {
  const ready = useReady();
  const heroRef = useRef(null);
  const cur = currentMonthKey(), isCur = mk === cur;
  const d = useMemo(() => {
    const list = inMonth(tx, mk), total = sumOf(list), prevKey = addMonths(mk, -1), prevTotal = sumOf(inMonth(tx, prevKey));
    const elapsed = isCur ? new Date().getDate() : daysInMonth(mk), days = dailySeries(list, mk);
    const cash = sumOf(list.filter((t) => t.paymentSource === 'cash')), bank = sumOf(list.filter((t) => t.paymentSource === 'bank'));
    return { list, total, prevKey, prevTotal, change: pctChange(total, prevTotal), todayTotal: sumOf(tx.filter((t) => t.date === todayISO())), elapsed, avg: total / elapsed, count: list.length, cash, bank,
      cats: categoryBreakdown(list), days, hi: days.reduce((b, x) => (x.v > b.v ? x : b), days[0]) };
  }, [tx, mk, isCur]);
  const recent = tx.slice(0, 5);
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.to('.bloom', { rotation: 360, svgOrigin: '110 110', duration: 70, repeat: -1, ease: 'none' });
    gsap.to('.hero-art', { y: -8, duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }, { scope: heroRef });
  const topCat = d.cats[0];
  const stats = [
    { Icon: Wallet, l: 'Total spent', v: d.total, m: true, s: monthLabel(mk, 'month') },
    { Icon: CalendarDays, l: 'Spent today', v: d.todayTotal, m: true, s: new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) },
    { Icon: Gauge, l: 'Average daily', v: d.avg, m: true, s: `over ${d.elapsed} ${d.elapsed === 1 ? 'day' : 'days'}` },
    { Icon: ReceiptText, l: 'Transactions', v: d.count, m: false, s: 'expenses logged' },
  ];
  return (
    <motion.div variants={page} initial="initial" animate="animate" exit="exit" className="bento">
      <div className="mcol">
        <motion.section variants={rise} className="hero" ref={heroRef}>
          <div className="hero-t">
            <MonthPicker mk={mk} setMk={setMk} />
            <p className="herolbl">Total spent</p>
            <div className="herotot"><Odometer key={mk} value={d.total} money /></div>
            <ChangePill change={d.change} prevLabel={monthLabel(d.prevKey, 'month')} prevTotal={d.prevTotal} partialDays={isCur ? d.elapsed : 0} />
            <BlurText className="slogan" parts={[['Understand where your money ', false], ['goes.', true]]} />
          </div>
          <CoinBloom className="hero-art" />
        </motion.section>

        <div className="quad">
          {stats.map(({ Icon, l, v, m, s }) => (
            <Card key={l} ready={ready} spot className="stat">
              <span className="tic"><Icon size={20} aria-hidden="true" /></span>
              <span className="lbl">{l}</span>
              <div className="statv"><Odometer key={`${mk}${l}`} value={v} money={m} /></div>
              <small className="sub2">{s}</small>
            </Card>
          ))}
        </div>

        <Card ready={ready} spot className="c-pay">
          <div className="ch"><h3>Spending by payment source</h3><span className="lbl">{monthLabel(mk)}</span></div>
          <div className="payrow">
            {[['cash', 'Cash', Banknote, d.cash], ['bank', 'Bank', Landmark, d.bank]].map(([id, l, Icon, v]) => (
              <div key={id} className="paytile"><span className="tic"><Icon size={20} aria-hidden="true" /></span>
                <div><span className="lbl">Total {l} spending</span><div className="statv"><Odometer key={`${mk}${id}`} value={v} money /></div>
                  <small className="sub2">{d.total ? Math.round((v / d.total) * 100) : 0}% of {monthLabel(mk, 'month')}</small></div></div>
            ))}
          </div>
          {d.total > 0 && <div className="paybar" aria-hidden="true">
            <motion.i style={{ background: 'var(--acc)' }} initial={{ width: 0 }} whileInView={{ width: `${(d.cash / d.total) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE }} />
            <motion.i style={{ background: 'var(--navy)' }} initial={{ width: 0 }} whileInView={{ width: `${(d.bank / d.total) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.1, ease: EASE }} /></div>}
          {d.total - d.cash - d.bank > 0 && <p className="sub2 payunset">{formatLKR(d.total - d.cash - d.bank)} from older entries has no payment source yet (still included in the total). Edit them in History to assign one.</p>}
        </Card>

        <Card ready={ready} spot className="c-cat">
          <div className="ch"><h3>Spending by category</h3><span className="lbl">{monthLabel(mk)}</span></div>
          {d.total > 0 ? <div className="catwrap"><Donut cats={d.cats} total={d.total} /><CategoryList cats={d.cats} /></div> : <p className="empty">No spending recorded in {monthLabel(mk)}.</p>}
        </Card>

        <Card ready={ready} spot className="c-daily">
          <div className="ch"><h3>Daily spending</h3>{d.hi.v > 0 && <span className="chipx">Highest · {monthLabel(mk, 'short')} {d.hi.day} · {formatLKR(d.hi.v)}</span>}</div>
          {d.total > 0 ? <DailyBars days={d.days} avg={d.avg} monthShort={monthLabel(mk, 'short')} /> : <p className="empty">No spending recorded in {monthLabel(mk)}.</p>}
        </Card>

        <MonthlyComparison tx={tx} mk={mk} compact ready={ready} />
      </div>

      <aside className="rail">
        <motion.div variants={rise} className="card promo">
          <CoinCoil className="promo-art" />
          <div className="promo-t"><h3>AI expense entry</h3><p>Say or type an expense, review what was understood, then save. Preview mode: Gemini and Telegram are not connected yet.</p>
            <button className="pillbtn mint" onClick={onAssist}><Mic size={16} aria-hidden="true" />Add with voice</button></div>
        </motion.div>

        <Card ready={ready} className="c-ins">
          <div className="ch"><h3>Insights</h3></div>
          {d.total > 0 ? (
            <ul className="insl">
              <li><span className="tic"><Trophy size={18} aria-hidden="true" /></span><div><b>{topCat.label} is your top spend</b><small>{formatLKR(topCat.v)} · {Math.round(topCat.share)}% of {monthLabel(mk, 'month')}</small></div></li>
              <li><span className="tic"><CalendarDays size={18} aria-hidden="true" /></span><div><b>Highest spending day</b><small>{monthLabel(mk, 'short')} {d.hi.day} · {formatLKR(d.hi.v)}</small></div></li>
              <li><span className="tic"><TrendingUp size={18} aria-hidden="true" /></span><div><b>Average per transaction</b><small>{formatLKR(d.total / d.count)}</small></div></li>
            </ul>
          ) : <p className="empty">Add expenses to see insights.</p>}
        </Card>

        <Card ready={ready} className="c-rec">
          <div className="ch"><h3>Recent</h3><button className="linkbtn" onClick={() => goTab('history')}>View all</button></div>
          {recent.map((t, i) => (
            <motion.div key={t.id} className="arow" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05, duration: 0.4, ease: EASE }}>
              <CatBadge id={t.category} size={42} />
              <div className="at"><b>{t.title}</b><small>{getCategoryMeta(t.category).label} · {dayLabel(t.date)}</small></div>
              <span className="amt">{formatLKR(t.amount)}</span>
            </motion.div>
          ))}
          {!recent.length && <p className="empty">No transactions yet.</p>}
        </Card>
      </aside>
    </motion.div>
  );
}
