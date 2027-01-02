import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, useGSAP } from '../gsap.js';
import { formatLKR } from '../data.js';
import { reducedMotion } from './ui.jsx';

/* measure the container so SVG text keeps a readable size on phones */
function useWidth(ref, fallback) {
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const set = () => setW(Math.round(el.getBoundingClientRect().width) || fallback);
    set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect();
  }, [ref, fallback]);
  return w;
}
const compact = (v) => (v >= 100000 ? `${(v / 1000).toFixed(0)}k` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)));

/* Donut: segments draw in (GSAP) when scrolled into view */
export function Donut({ cats, total }) {
  const root = useRef(null);
  const R = 70, C = 2 * Math.PI * R;
  let acc = 0;
  const segs = cats.filter((c) => c.v > 0).map((c) => { const len = (c.v / total) * C, vis = Math.max(1, len - Math.min(3, len * 0.2)); const s = { c, len: vis, off: -acc }; acc += len; return s; });
  useGSAP(() => {
    if (reducedMotion()) return;
    root.current.querySelectorAll('.seg').forEach((el, i) => {
      gsap.fromTo(el, { attr: { 'stroke-dasharray': `0 ${C}` } }, { attr: { 'stroke-dasharray': `${el.dataset.len} ${C - el.dataset.len}` }, duration: 1.1, delay: i * 0.07, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 92%', once: true } });
    });
  }, { scope: root, dependencies: [total, cats.map((c) => c.v).join()], revertOnUpdate: true });
  return (
    <svg ref={root} className="donut" viewBox="0 0 180 180" role="img" aria-label={`Spending by category, total ${formatLKR(total)}`}>
      <circle cx="90" cy="90" r={R} fill="none" stroke="var(--track)" strokeWidth="22" />
      <g transform="rotate(-90 90 90)">
        {segs.map((s) => <circle key={s.c.id} className="seg" data-len={s.len} cx="90" cy="90" r={R} fill="none" stroke={s.c.color} strokeWidth="22" strokeDasharray={`${s.len} ${C - s.len}`} strokeDashoffset={s.off} />)}
      </g>
      <text x="90" y="86" textAnchor="middle" fill="var(--mut)" fontSize="11" fontFamily="Sora, system-ui, sans-serif">Total spent</text>
      <text x="90" y="106" textAnchor="middle" fill="var(--fg)" fontSize="17" fontWeight="600" fontFamily="Sora, system-ui, sans-serif">{compact(total)}</text>
    </svg>
  );
}

/* Daily bars for one month: grow in (GSAP), tooltip on hover/tap, dashed average line */
export function DailyBars({ days, avg, monthShort }) {
  const wrap = useRef(null);
  const [act, setAct] = useState(-1);
  const W = useWidth(wrap, 680), H = 210, PL = 6, PR = 6, PT = 16, PB = 28, n = days.length, ch = H - PT - PB;
  const max = Math.max(...days.map((d) => d.v), 1), bw = (W - PL - PR) / n, gap = Math.min(7, bw * 0.28);
  const total = days.reduce((a, d) => a + d.v, 0), hi = days.reduce((b, d) => (d.v > b.v ? d : b), days[0]);
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.fromTo(wrap.current.querySelectorAll('.dbar'), { scaleY: 0 }, { scaleY: 1, duration: 0.9, stagger: 0.018, ease: 'power3.out', scrollTrigger: { trigger: wrap.current, start: 'top 92%', once: true } });
  }, { scope: wrap, dependencies: [days.map((d) => d.v).join()], revertOnUpdate: true });
  const pick = (e) => {
    const r = wrap.current.getBoundingClientRect(); if (!r.width) return;
    const x = ((e.clientX - r.left) / r.width) * W;
    setAct(Math.min(n - 1, Math.max(0, Math.floor((x - PL) / bw))));
  };
  const a = act >= 0 ? days[act] : null;
  const ay = PT + ch * (1 - Math.min(avg, max) / max);
  return (
    <div className="tw" ref={wrap} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAct(-1)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Daily spending in ${monthShort}, total ${formatLKR(total)}. Highest day: ${monthShort} ${hi.day}, ${formatLKR(hi.v)}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {avg > 0 && <g><line x1={PL} x2={W - PR} y1={ay} y2={ay} stroke="var(--mut)" strokeOpacity=".5" strokeDasharray="4 5" /><text x={W - PR} y={ay - 5} textAnchor="end" fontSize="11" fill="var(--mut)" fontFamily="Sora, system-ui, sans-serif">avg {compact(avg)}/day</text></g>}
        {days.map((d, i) => {
          const h = d.v > 0 ? Math.max(4, (d.v / max) * ch) : 3, x = PL + i * bw + gap / 2;
          return <rect key={d.date} className="dbar" x={x} y={PT + ch - h} width={bw - gap} height={h} rx={Math.min(7, (bw - gap) / 2)} style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
            fill={act === i ? 'var(--navy)' : d.v === 0 ? 'var(--track)' : d.v === max ? 'var(--acc)' : 'var(--mint2)'} />;
        })}
        {days.map((d, i) => (d.day === 1 || d.day % 5 === 0) && <text key={`l${d.day}`} x={PL + (i + 0.5) * bw} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--mut)" fontFamily="Sora, system-ui, sans-serif">{d.day}</text>)}
      </svg>
      {a && <div className="tip" style={{ left: `clamp(70px, ${((PL + (act + 0.5) * bw) / W) * 100}%, calc(100% - 70px))` }}>{monthShort} {a.day} · {formatLKR(a.v)}</div>}
    </div>
  );
}

/* Monthly bars: newest month highlighted; scrolls horizontally when there are many months */
export function MonthBars({ items }) {
  const wrap = useRef(null);
  const [act, setAct] = useState(-1);
  const n = items.length, W = useWidth(wrap, 600), H = 230, PT = 28, PB = 32, ch = H - PT - PB;
  const max = Math.max(...items.map((m) => m.total), 1), bw = (W - 16) / n, barW = Math.min(n <= 3 ? 72 : n <= 6 ? 56 : 40, bw * 0.58);
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.fromTo(wrap.current.querySelectorAll('.mbar'), { scaleY: 0 }, { scaleY: 1, duration: 1, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: wrap.current, start: 'top 95%', once: true } });
  }, { scope: wrap, dependencies: [items.map((m) => m.total).join()], revertOnUpdate: true });
  const a = act >= 0 ? items[act] : null;
  const pct = a && a.change.kind === 'pct' ? `${a.change.dir === 'up' ? '▲' : a.change.dir === 'down' ? '▼' : ''} ${Math.abs(a.change.value).toFixed(1)}% vs ${a.prevLabel.split(' ')[0]}` : a ? 'No earlier month to compare' : '';
  return (
    <div className="mscroll">
      <div className="mbw tw" ref={wrap} style={{ minWidth: n > 6 ? n * 54 : undefined }} onPointerLeave={() => setAct(-1)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Monthly spending: ${items.map((m) => `${m.label} ${formatLKR(m.total)}`).join(', ')}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6fd0a8" /><stop offset="1" stopColor="#1f9d78" /></linearGradient></defs>
          {items.map((m, i) => {
            const h = m.total > 0 ? Math.max(5, (m.total / max) * ch) : 3, x = 8 + i * bw + (bw - barW) / 2, cx = x + barW / 2, last = i === n - 1;
            return (
              <g key={m.key} onPointerEnter={() => setAct(i)} onPointerDown={() => setAct(i)}>
                <rect x={8 + i * bw} y="0" width={bw} height={H} fill="transparent" />
                <rect className="mbar" x={x} y={PT + ch - h} width={barW} height={h} rx={Math.min(10, barW / 2)} style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
                  fill={act === i ? 'var(--navy)' : last ? 'url(#mg)' : 'var(--mint)'} />
                {n <= 6 && <text x={cx} y={PT + ch - h - 8} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--fg)" fontFamily="Sora, system-ui, sans-serif">{compact(m.total)}</text>}
                <text x={cx} y={H - 10} textAnchor="middle" fontSize="12" fill={last ? 'var(--fg)' : 'var(--mut)'} fontWeight={last ? 600 : 400} fontFamily="Sora, system-ui, sans-serif">{m.short}</text>
              </g>
            );
          })}
        </svg>
        {a && <div className="tip multi" style={{ left: `clamp(80px, ${((8 + (act + 0.5) * bw) / W) * 100}%, calc(100% - 80px))` }}><b>{a.label} · {formatLKR(a.total)}</b><span>{pct}</span></div>}
      </div>
    </div>
  );
}
