/* ---------------- Categories ---------------- */
export const CATEGORIES = [
  { id: 'food', label: 'Food', color: '#f08a4b' },
  { id: 'transport', label: 'Transport', color: '#3aa0c8' },
  { id: 'shopping', label: 'Shopping', color: '#d9577a' },
  { id: 'bills', label: 'Bills', color: '#1f9d78' },
  { id: 'education', label: 'Education', color: '#5b6fd6' },
  { id: 'entertainment', label: 'Entertainment', color: '#b469d1' },
  { id: 'health', label: 'Health', color: '#e5534b' },
  { id: 'other', label: 'Other', color: '#8a99a8' },
];

/* ---------------- Payment source (NOT a category): how the money was paid ---------------- */
export const PAYMENT_SOURCES = [{ id: 'cash', label: 'Cash' }, { id: 'bank', label: 'Bank' }];
export const getPaymentLabel = (id) => PAYMENT_SOURCES.find((p) => p.id === id)?.label || '';
export const parsePaymentSource = (v) => {
  const t = String(v ?? '').toLowerCase().replace(/\bez\s*cash\b/g, ' ');
  const cash = /\bcash\b/.test(t), bank = /\b(bank|card|debit|transfer)\b/.test(t);
  return cash === bank ? null : cash ? 'cash' : 'bank';
};
/* Only used for generated SAMPLE data (stable pseudo-random). Real entries are never guessed. */
export function samplePayment(id, category) {
  if (['bills', 'education', 'entertainment'].includes(category)) return 'bank';
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h) % 2 ? 'bank' : 'cash';
}

export const getCategoryMeta = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

export const formatLKR = (val, decimals = 0) =>
  `Rs. ${new Intl.NumberFormat('en-LK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(val)}`;

const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------------- JSON import (Audio-to-JSON pipeline) ---------------- */
export function normalizeJsonEntries(payload) {
  const list = Array.isArray(payload) ? payload : [payload];
  const valid = new Set(CATEGORIES.map((c) => c.id));
  const today = isoLocal(new Date());
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const amount = Number(item.amount);
      if (!Number.isFinite(amount) || amount <= 0) return null;
      const raw = String(item.category || 'other').toLowerCase();
      return {
        id: item.id || `json-${Date.now()}-${idx}`,
        title: String(item.title || item.merchant || 'Expense').trim(),
        amount,
        category: valid.has(raw) ? raw : 'other',
        date: typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : today,
        paymentSource: parsePaymentSource(item.paymentSource ?? item.payment_source ?? item.payment),
      };
    })
    .filter(Boolean);
}

export const SAMPLE_AUDIO_JSON = `[
  { "title": "Lunch at Cinnamon", "amount": 2850, "category": "food", "paymentSource": "cash", "date": "${isoLocal(new Date())}" },
  { "title": "Uber Home", "amount": 950, "category": "transport", "paymentSource": "bank", "date": "${isoLocal(new Date())}" }
]`;

/* ======================================================================
   SAMPLE DATA  (clearly flagged with sample: true)
   Generated deterministically for the last 12 months so the analytics have
   something real to calculate. Replace with backend data later: the app only
   needs an array of { id, title, category, amount, date: 'YYYY-MM-DD' }.
   ====================================================================== */
const MERCHANTS = {
  food: [['Keells Super', 3500, 9500], ['Cafe Kumbuk Lunch', 1800, 4200], ['Dinner with Friends', 3500, 7800], ['Cargills Food City', 2500, 7000], ['Pizza Hut Delivery', 2800, 5200]],
  transport: [['PickMe Ride', 700, 2200], ['Petrol Refill (Lanka IOC)', 4000, 7500], ['Uber Trip', 900, 2600]],
  shopping: [['Odel / Fashion Bug', 4000, 12500], ['Daraz Accessories', 1800, 6500]],
  bills: [['CEB Electricity Bill', 4500, 8200], ['Dialog Broadband & Mobile', 3200, 5200], ['Water Board', 900, 1800]],
  education: [['Online Course', 3200, 9000], ['Stationery & Books', 1200, 4200]],
  entertainment: [['Netflix & Spotify', 2500, 3400], ['Cinema Tickets', 1400, 3200]],
  health: [['Pharmacy & Essentials', 1600, 4800], ['Clinic Visit', 3000, 7500]],
  other: [['Gifts & Donations', 1500, 6000], ['Laundry & Misc', 800, 2400]],
};
const WEIGHTS = [['food', 30], ['transport', 15], ['shopping', 13], ['bills', 15], ['education', 5], ['entertainment', 8], ['health', 6], ['other', 8]];

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSampleTransactions(now = new Date()) {
  const rand = mulberry32(2026);
  const out = [];
  for (let back = 11; back >= 0; back--) {
    const first = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const lastDay = back === 0 ? now.getDate() : dim;
    const factor = 0.6 + (11 - back) * 0.036; // sample spending drifts upward over the year
    const count = back === 0 ? Math.max(4, Math.round((13 * lastDay) / dim)) : 11 + Math.floor(rand() * 5);
    for (let i = 0; i < count; i++) {
      let r = rand() * 100, cat = 'food';
      for (const [id, w] of WEIGHTS) { if ((r -= w) < 0) { cat = id; break; } }
      const list = MERCHANTS[cat], [title, lo, hi] = list[Math.floor(rand() * list.length)];
      const amount = Math.max(300, Math.round(((lo + (hi - lo) * rand()) * factor) / 50) * 50);
      const day = 1 + Math.floor(rand() * lastDay);
      const id = `s-${first.getFullYear()}${first.getMonth()}-${i}`;
      out.push({ id, title, category: cat, amount, date: isoLocal(new Date(first.getFullYear(), first.getMonth(), day)), paymentSource: samplePayment(id, cat), sample: true });
    }
  }
  return out;
}
