import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig, animate, useReducedMotion } from 'motion/react';
import { Wallet, Plus, CheckCircle2, Sun, Moon, LayoutGrid, ReceiptText, BarChart3, Settings as SettingsIcon, Mic } from 'lucide-react';
import { gsap, useGSAP } from './gsap.js';
import Aurora from './react-bits/Backgrounds/Aurora/Aurora.jsx';
import GradientText from './react-bits/TextAnimations/GradientText/GradientText.jsx';
import { buildSampleTransactions, normalizeJsonEntries, samplePayment } from './data.js';
import { currentMonthKey } from './lib/analytics.js';
import { ThemeCtx, Modal, Mg, LOAD, EASE } from './components/ui.jsx';
import { ExpenseForm, ImportForm, AssistantSheet } from './components/Modals.jsx';
import Home from './views/Home.jsx';
import History from './views/History.jsx';
import Analytics from './views/Analytics.jsx';
import Settings from './views/Settings.jsx';

const KEY = 'spendflow_expenses_v4';
const withPayment = (list) => list.map((t) => (t.paymentSource || !t.sample ? t : { ...t, paymentSource: samplePayment(t.id, t.category) }));
const NAV = [['home', 'Home', LayoutGrid], ['history', 'History', ReceiptText], ['analytics', 'Analytics', BarChart3], ['settings', 'Settings', SettingsIcon]];
const Slash = ({ w = 26 }) => <svg width={w} height={(w * 22) / 26} viewBox="0 0 26 22" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" aria-hidden="true"><path d="M10 3 5 19M20 3 15 19" /></svg>;

/* opening loading screen */
function Loader() {
  const [p, setP] = useState(0);
  useEffect(() => { const c = animate(0, 100, { duration: LOAD - 0.35, ease: 'easeInOut', onUpdate: (v) => setP(Math.round(v)) }); return () => c.stop(); }, []);
  return (
    <motion.div className="loader" role="status" aria-label="Loading SpendFlow" exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      <div className="lg"><i className="halo" aria-hidden="true" />
        <motion.span className="logo big" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: [0.5, 1.12, 1], opacity: 1 }} transition={{ duration: 0.7 }}><Wallet size={32} aria-hidden="true" /></motion.span></div>
      <motion.p initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.25, duration: 0.6 }}><GradientText colors={['#bfebd6', '#ffffff', '#8fd9b9', '#bfebd6']} animationSpeed={5}>SpendFlow</GradientText></motion.p>
      <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>Understand where your money goes</motion.small>
      <div className="load" aria-hidden="true"><i style={{ width: `${p}%` }} /></div>
      <span className="pct" aria-hidden="true">{p}%</span>
    </motion.div>
  );
}

export default function App() {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState('home'), [modal, setModal] = useState(null), [toast, setToast] = useState(null), [mk, setMk] = useState(currentMonthKey());
  const [revealed, setRevealed] = useState(false), [loading, setLoading] = useState(!reduce);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('sf_theme') || 'light'; } catch { return 'light'; } });
  const [tx, setTx] = useState(() => { try { const s = localStorage.getItem(KEY); return s ? withPayment(JSON.parse(s)) : buildSampleTransactions(); } catch { return buildSampleTransactions(); } });
  const wide = useMemo(() => window.innerWidth > 720, []);
  const R = useMemo(() => Math.ceil(Math.hypot(window.innerWidth, window.innerHeight)) + 80, []);
  const [cx, cy] = wide ? [50, 54] : [40, 38];
  const timer = useRef(null), auroraRef = useRef(null);

  useEffect(() => { if (!loading) return; const t = setTimeout(() => setLoading(false), LOAD * 1000); return () => clearTimeout(t); }, [loading]);
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('sf_theme', theme); } catch { /* ignore */ } }, [theme]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(tx)); } catch { /* ignore */ } }, [tx]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const note = useCallback((msg, undo) => { setToast({ msg, undo }); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), undo ? 5500 : 2600); }, []);
  const addMany = useCallback((list) => { setTx((p) => [...list, ...p]); note(`Saved ${list.length} ${list.length === 1 ? 'expense' : 'expenses'}`); }, [note]);
  const importEntries = useCallback((e) => { setTx((p) => [...e, ...p]); note(`Synced ${e.length} ${e.length === 1 ? 'entry' : 'entries'} from JSON`); }, [note]);
  const update = (t) => { setTx((p) => p.map((x) => (x.id === t.id ? t : x))); note('Expense updated'); };
  const remove = (t) => { setTx((p) => p.filter((x) => x.id !== t.id)); note(`Deleted "${t.title}"`, () => { setTx((p) => [t, ...p]); setToast(null); }); };
  useEffect(() => {
    window.applySpendJson = (payload) => { const e = normalizeJsonEntries(typeof payload === 'string' ? JSON.parse(payload) : payload); if (e.length) importEntries(e); return e.length; };
    return () => { delete window.applySpendJson; };
  }, [importEntries]);
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(tx, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `spendflow-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); note('Exported transactions');
  };
  const sorted = useMemo(() => [...tx].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [tx]);
  const sampleCount = tx.filter((t) => t.sample).length;
  const close = useCallback(() => setModal(null), []);
  const openAssist = () => setModal({ type: 'assist' });
  const toggleTheme = () => setTheme(theme === 'light' ? 'dark' : 'light');

  useGSAP(() => {
    if (reduce) return;
    if (auroraRef.current) gsap.to(auroraRef.current, { y: 170, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: '+=700', scrub: 0.6 } });
    gsap.from('.side .nb, .bnav .bn', { scale: 0.5, opacity: 0, duration: 0.5, stagger: 0.06, ease: 'back.out(2)', delay: LOAD + 1.2 });
  }, { dependencies: [reduce] });

  const view = tab === 'home' ? <Home key="h" tx={sorted} mk={mk} setMk={setMk} onAssist={openAssist} goTab={setTab} />
    : tab === 'history' ? <History key="t" tx={sorted} onEdit={(t) => setModal({ type: 'edit', tx: t })} onDelete={remove} onAssist={openAssist} />
    : tab === 'analytics' ? <Analytics key="a" tx={sorted} mk={mk} setMk={setMk} />
    : <Settings key="s" theme={theme} setTheme={setTheme} sampleCount={sampleCount} total={tx.length} onImport={() => setModal({ type: 'json' })} onExport={exportData}
        onResetSample={() => { setTx((p) => [...buildSampleTransactions(), ...p.filter((t) => !t.sample)]); note('Sample data reset'); }}
        onClearSample={() => { setTx((p) => p.filter((t) => !t.sample)); note('Sample data removed'); }} onClearAll={() => setModal({ type: 'clear' })} />;

  return (
    <ThemeCtx.Provider value={theme}><MotionConfig reducedMotion="user">
      <div className="stage" style={{ '--cx': `${cx}px`, '--cy': `${cy}px` }}>
        {!reduce && <div className="ping" aria-hidden="true" style={{ animationDelay: `${LOAD}s` }} />}
        <AnimatePresence>{loading && <Loader key="loader" />}</AnimatePresence>
        <motion.div className="app" initial={reduce ? false : { clipPath: `circle(26px at ${cx}px ${cy}px)` }}
          animate={revealed || reduce ? { clipPath: 'none', transition: { duration: 0 } } : { clipPath: `circle(${R}px at ${cx}px ${cy}px)` }}
          transition={{ duration: 1.5, delay: LOAD + 0.3, ease: [0.65, 0, 0.2, 1] }} onAnimationComplete={() => !reduce && setRevealed(true)}>
          <motion.div key={tab} className="progress" aria-hidden="true" initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: 1, opacity: 0 }} transition={{ scaleX: { duration: 0.6 }, opacity: { delay: 0.5, duration: 0.25 } }} />
          {wide && <div className="aurora" ref={auroraRef} aria-hidden="true"><Aurora colorStops={theme === 'dark' ? ['#1f9d78', '#3b82a6', '#2c7a61'] : ['#bfebd6', '#c9e6f5', '#e6f7ef']} amplitude={theme === 'dark' ? 1 : 0.9} blend={0.6} speed={0.7} time={reduce ? 0.6 : undefined} /></div>}

          {/* desktop / tablet: left sidebar */}
          <motion.aside className="side" aria-label="Sidebar" initial={reduce ? false : { x: -90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.7, delay: reduce ? 0 : LOAD + 1.0, ease: EASE }}>
            <div className="grp">
              <Mg><button className="nb logo-nb" data-tip="SpendFlow" aria-label="SpendFlow home" onClick={() => setTab('home')}><Slash /></button></Mg>
              <nav className="grp" aria-label="Main">
                {NAV.map(([id, l, Icon]) => (
                  <button key={id} className="nb" data-tip={l} aria-label={l} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                    {tab === id && <motion.span className="pill" layoutId="pill" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}<Icon size={20} aria-hidden="true" /></button>
                ))}
              </nav>
            </div>
            <div className="grp">
              <Mg><button className="nb" data-tip="Toggle theme" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button></Mg>
              <Mg><button className="nb acc" data-tip="Add expense" aria-label="Add expense" onClick={openAssist}><Plus size={21} aria-hidden="true" /></button></Mg>
            </div>
          </motion.aside>

          <div className="wrap">
            <div className="mtop"><span className="mlogo"><Slash w={20} /></span><b>SpendFlow</b>
              <button className="roundbtn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button></div>
            <main><AnimatePresence mode="wait">{view}</AnimatePresence></main>
          </div>

          {/* phones: bottom navigation, Add is the prominent centre button */}
          <nav className="bnav" aria-label="Main">
            {[NAV[0], NAV[1]].map(([id, l, Icon]) => (
              <button key={id} className="bn" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                {tab === id && <motion.span className="bnp" layoutId="bnp" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}<Icon size={22} aria-hidden="true" /><small>{l}</small></button>
            ))}
            <button className="bn add" aria-label="Add expense with voice" onClick={openAssist}><span><Mic size={24} aria-hidden="true" /></span><small>Add</small></button>
            {[NAV[2], NAV[3]].map(([id, l, Icon]) => (
              <button key={id} className="bn" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                {tab === id && <motion.span className="bnp" layoutId="bnp" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}<Icon size={22} aria-hidden="true" /><small>{l}</small></button>
            ))}
          </nav>

          <AnimatePresence>
            {modal?.type === 'assist' && <Modal key="as" title="Add expense" onClose={close}><AssistantSheet onSave={addMany} onClose={close} /></Modal>}
            {modal?.type === 'edit' && <Modal key="ed" title="Edit expense" onClose={close}><ExpenseForm initial={modal.tx} onSave={update} onClose={close} submitLabel="Save changes" /></Modal>}
            {modal?.type === 'json' && <Modal key="js" title="Import JSON" onClose={close}><ImportForm onImport={importEntries} onClose={close} /></Modal>}
            {modal?.type === 'clear' && <Modal key="cl" title="Delete all data?" onClose={close}>
              <p className="sub2">This permanently removes all {tx.length} transactions from this device. You can export them first from Settings.</p>
              <div className="aiact"><button className="btn" onClick={close}>Cancel</button><button className="pillbtn dangerbtn" onClick={() => { setTx([]); close(); note('All data deleted'); }}>Delete everything</button></div></Modal>}
          </AnimatePresence>
          <AnimatePresence>{toast && <motion.div className="toast" role="status" aria-live="polite" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}><CheckCircle2 size={16} aria-hidden="true" /><span>{toast.msg}</span>{toast.undo && <button onClick={toast.undo}>Undo</button>}</motion.div>}</AnimatePresence>
        </motion.div>
      </div>
    </MotionConfig></ThemeCtx.Provider>
  );
}
