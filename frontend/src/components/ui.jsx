import { useEffect, useState, useRef, useId, createContext, useContext } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, Utensils, Bus, ShoppingBag, Receipt, GraduationCap, Clapperboard, HeartPulse, Sparkles, Banknote, Landmark } from 'lucide-react';
import SpotlightCard from '../react-bits/Components/SpotlightCard/SpotlightCard.jsx';
import Magnet from '../react-bits/Animations/Magnet/Magnet.jsx';
import { getCategoryMeta, formatLKR } from '../data.js';

export const EASE = [0.22, 1, 0.36, 1];
export const LOAD = 1.8; // seconds the opening loading screen stays
const START = performance.now();
export const since = () => (performance.now() - START) / 1000;
export const ThemeCtx = createContext('light');
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const page = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } } };
export const rise = { initial: { opacity: 0, y: 20, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: EASE } } };

/* Ghost cards first, then content hydrates (first load waits for the intro) */
export function useReady() {
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(!!reduce);
  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setReady(true), Math.max(600, (LOAD + 1.9 - since()) * 1000));
    return () => clearTimeout(t);
  }, [reduce]);
  return ready;
}

export function Card({ ready = true, children, min = 0, className = '', style, spot = false, ...p }) {
  const theme = useContext(ThemeCtx), dark = theme === 'dark';
  return (
    <motion.div variants={rise} className={`card${spot ? ' spc' : ''} ${className}`} style={{ minHeight: min, ...style }} {...p}>
      <AnimatePresence mode="wait" initial={false}>
        {ready
          ? <motion.div key="c" className="cin" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
              {spot
                ? <SpotlightCard theme={theme} spotlightColor={dark ? '#3ddba8' : '#1f9d78'} intensity={dark ? 0.16 : 0.4} spotlightSize={260}
                    style={{ '--spotlight-card-surface': 'transparent', '--spotlight-card-shadow': 'none', '--spotlight-card-border': 'transparent', padding: 22, borderRadius: 21, flex: 1 }}>{children}</SpotlightCard>
                : children}
            </motion.div>
          : <motion.div key="g" className="ghost" aria-hidden="true" exit={{ opacity: 0 }} transition={{ duration: 0.2 }}><i /><i /><i /></motion.div>}
      </AnimatePresence>
    </motion.div>
  );
}

/* Heading: letters blur into focus one by one */
export function BlurText({ parts, className }) {
  const reduce = useReducedMotion();
  const base = reduce ? 0.05 : Math.max(0.1, LOAD + 1.1 - since());
  let k = 0;
  return (
    <h1 className={className} aria-label={parts.map((p) => p[0]).join('')}>
      {parts.map(([text, em], pi) => {
        const words = text.split(' ').filter(Boolean).map((w, wi) => (
          <span key={wi} aria-hidden="true" style={{ display: 'inline-block', whiteSpace: 'nowrap', marginRight: '0.26em' }}>
            {[...w].map((ch) => (
              <motion.span key={k} style={{ display: 'inline-block' }} initial={{ opacity: 0, filter: 'blur(8px)', y: 6 }} animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                transition={{ delay: base + k++ * 0.03, duration: 0.45 }}>{ch}</motion.span>
            ))}
          </span>
        ));
        return em ? <em key={pi}>{words}</em> : <span key={pi}>{words}</span>;
      })}
    </h1>
  );
}

/* Odometer: every digit rolls up from 0 */
function Digit({ d, i }) {
  return (
    <span className="dg"><motion.span className="rl" initial={{ y: '0%' }} animate={{ y: `${-d * 10}%` }} transition={{ duration: 1.2, delay: 0.05 + i * 0.06, ease: EASE }}>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n}>{n}</span>)}</motion.span></span>
  );
}
export function Odometer({ value, money }) {
  const s = money ? formatLKR(Math.round(value)) : Math.round(value).toLocaleString('en-US');
  return (
    <span className="odo" role="img" aria-label={s}>
      {[...s].map((ch, i) => (/\d/.test(ch) ? <Digit key={s.length - i} d={+ch} i={i} /> : <span key={s.length - i} aria-hidden="true">{ch}</span>))}
    </span>
  );
}

export function Seg({ value, onChange, options, label }) {
  const id = useId();
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} className="sg" aria-pressed={value === v} onClick={() => onChange(v)}>
          {value === v && <motion.span layoutId={`sg${id}`} className="sgp" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}<span>{l}</span></button>
      ))}
    </div>
  );
}

export const CAT_ICON = { food: Utensils, transport: Bus, shopping: ShoppingBag, bills: Receipt, education: GraduationCap, entertainment: Clapperboard, health: HeartPulse, other: Sparkles };
export const PAY_ICON = { cash: Banknote, bank: Landmark };
export function CatBadge({ id, size = 44 }) {
  const m = getCategoryMeta(id), Icon = CAT_ICON[id] || Sparkles;
  return <span className="cb" style={{ width: size, height: size, background: `${m.color}24`, color: m.color }}><Icon size={Math.round(size * 0.46)} aria-hidden="true" /></span>;
}

export const Mg = ({ children }) => <Magnet padding={36} magnetStrength={3.5} maxOffset={10} wrapperClassName="mg">{children}</Magnet>;

/* Modal: centred dialog on desktop, bottom sheet on phones (see CSS) */
export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <motion.div className="ovl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }}>
        <span className="grab" aria-hidden="true" />
        <div className="mh"><h2 style={{ fontSize: 20 }}>{title}</h2><button className="del" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        {children}
      </motion.div>
    </motion.div>
  );
}
