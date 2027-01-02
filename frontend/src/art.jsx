import { useId } from 'react';

/* Inline SVG illustrations (self-contained, no image files needed) */

// Glossy coin-flower for the hero banner
export function CoinBloom({ className }) {
  const id = useId().replace(/:/g, '');
  const petals = Array.from({ length: 10 }, (_, i) => i * 36);
  return (
    <svg className={className} viewBox="0 0 220 220" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6fffb" /><stop offset="1" stopColor="#7fd3ad" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a6e8c9" /><stop offset="1" stopColor="#1f9d78" /></linearGradient>
        <radialGradient id={`${id}c`} cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#fff7cf" /><stop offset=".6" stopColor="#f7d977" /><stop offset="1" stopColor="#dfa532" /></radialGradient>
      </defs>
      <g className="bloom">
        {petals.map((r) => <ellipse key={r} cx="110" cy="58" rx="24" ry="50" transform={`rotate(${r} 110 110)`} fill={`url(#${id}a)`} stroke="#fff" strokeOpacity=".75" strokeWidth="1.2" />)}
        {petals.map((r) => <ellipse key={`b${r}`} cx="110" cy="72" rx="16" ry="34" transform={`rotate(${r + 18} 110 110)`} fill={`url(#${id}b)`} opacity=".92" stroke="#fff" strokeOpacity=".5" />)}
      </g>
      <circle cx="110" cy="110" r="28" fill={`url(#${id}c)`} stroke="#fff" strokeOpacity=".85" strokeWidth="2" />
      <circle cx="110" cy="110" r="20" fill="none" stroke="#b9791a" strokeOpacity=".4" strokeWidth="1.5" />
      <text x="110" y="116" textAnchor="middle" fontFamily="Sora, system-ui, sans-serif" fontWeight="700" fontSize="16" fill="#7a5410">Rs</text>
      <ellipse cx="98" cy="97" rx="8" ry="4" fill="#fff" opacity=".7" transform="rotate(-30 98 97)" />
    </svg>
  );
}

// Stack of glossy coins for the promo card
export function CoinCoil({ className }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} viewBox="0 0 190 200" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7ed6b0" /><stop offset=".55" stopColor="#35b185" /><stop offset="1" stopColor="#1a8a68" /></linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2fff9" /><stop offset="1" stopColor="#93dcbf" /></linearGradient>
      </defs>
      <ellipse cx="96" cy="184" rx="62" ry="9" fill="#0e1512" opacity=".1" />
      {[0, 1, 2, 3, 4].map((i) => {
        const y = 150 - i * 24, x = 92 + (i % 2 ? 8 : -6) + i * 2;
        return (
          <g key={i} transform={`rotate(${-6 + i * 3} ${x} ${y})`}>
            <rect x={x - 56} y={y} width="112" height="16" fill={`url(#${id}s)`} />
            <ellipse cx={x} cy={y + 16} rx="56" ry="20" fill={`url(#${id}s)`} />
            <ellipse cx={x} cy={y} rx="56" ry="20" fill={`url(#${id}t)`} stroke="#fff" strokeOpacity=".85" />
            <ellipse cx={x} cy={y} rx="40" ry="13" fill="none" stroke="#1f9d78" strokeOpacity=".28" />
            {i === 4 && <text x={x} y={y + 5} textAnchor="middle" fontFamily="Sora, system-ui, sans-serif" fontWeight="700" fontSize="14" fill="#1a8a68">Rs</text>}
          </g>
        );
      })}
      <path d="M160 26l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#f7d977" />
      <path d="M30 58l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffb994" />
    </svg>
  );
}

// Glossy pebble used as an insight thumbnail
export function Gem({ tone = 'mint', className }) {
  const id = useId().replace(/:/g, '');
  const T = { mint: ['#eafff6', '#6fd0a8', '#1f9d78'], peach: ['#fff2ea', '#ffb994', '#e8743f'], butter: ['#fffbe2', '#f5db6b', '#d4a21e'] }[tone] || ['#fff', '#ccc', '#888'];
  return (
    <svg className={className} viewBox="0 0 120 100" aria-hidden="true">
      <defs><radialGradient id={id} cx=".3" cy=".25" r=".95"><stop offset="0" stopColor={T[0]} /><stop offset=".55" stopColor={T[1]} /><stop offset="1" stopColor={T[2]} /></radialGradient></defs>
      <ellipse cx="60" cy="90" rx="34" ry="6" fill="#0e1512" opacity=".12" />
      <path d="M20 52c0-22 18-38 40-38s42 14 42 36-16 36-42 36S20 72 20 52z" fill={`url(#${id})`} />
      <path d="M34 40c6-12 18-18 30-16" stroke="#fff" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" fill="none" />
      <ellipse cx="84" cy="66" rx="12" ry="6" fill="#fff" opacity=".18" transform="rotate(-20 84 66)" />
    </svg>
  );
}
