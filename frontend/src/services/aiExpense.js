/* ======================================================================
   AI expense entry service.

   STATUS: Gemini AI and Telegram are NOT connected yet.
   - parseExpenseText() is a small local rule-based preview parser so the UI flow
     (extract -> review -> edit -> confirm) can be used today.
   - extractWithGemini() is the placeholder for the real integration. When the
     backend exists, call it there: never put API keys in frontend code.
   ====================================================================== */
import { CATEGORIES } from '../data.js';
import { iso } from '../lib/analytics.js';

export const AI_STATUS = { gemini: false, telegram: false };

const KEYWORDS = {
  food: ['lunch', 'dinner', 'breakfast', 'coffee', 'tea', 'rice', 'kottu', 'groceries', 'grocery', 'keells', 'cargills', 'restaurant', 'meal', 'snack', 'pizza', 'burger', 'food', 'cafe'],
  transport: ['bus', 'train', 'uber', 'pickme', 'tuk', 'taxi', 'petrol', 'fuel', 'diesel', 'ride', 'parking', 'toll', 'transport'],
  shopping: ['shirt', 'clothes', 'shoes', 'daraz', 'odel', 'mall', 'bought', 'shopping', 'dress', 'bag'],
  bills: ['electricity', 'water bill', 'internet', 'dialog', 'mobile bill', 'rent', 'bill', 'ceb', 'slt', 'broadband', 'recharge'],
  education: ['course', 'class', 'tuition', 'book', 'books', 'exam', 'fees', 'university', 'school', 'stationery'],
  entertainment: ['movie', 'cinema', 'netflix', 'spotify', 'game', 'concert', 'party', 'subscription'],
  health: ['pharmacy', 'medicine', 'doctor', 'clinic', 'hospital', 'dental', 'dentist', 'tablets', 'health'],
};

function detectCategory(text) {
  const t = text.toLowerCase();
  for (const [cat, words] of Object.entries(KEYWORDS)) if (words.some((w) => new RegExp(`\\b${w}\\b`).test(t))) return cat;
  return 'other';
}

function detectDate(text) {
  const t = text.toLowerCase(), d = new Date();
  if (/day before yesterday/.test(t)) d.setDate(d.getDate() - 2);
  else if (/yesterday/.test(t)) d.setDate(d.getDate() - 1);
  return iso(d);
}

/* Cash or Bank from phrases like "in cash", "from my hand", "from my bank account", "debit card", "bank transfer".
   Returns null when it is not mentioned or when both are mentioned (then the user is asked to choose). */
function detectPayment(text) {
  const t = text.toLowerCase().replace(/\bez\s*cash\b/g, ' '); // "eZ Cash" wallet is ambiguous
  const cash = /\b(?:cash|from my hand|in hand|by hand)\b/.test(t);
  const bank = /\b(?:bank|debit|credit card|card|bank transfer|online banking|internet banking)\b/.test(t);
  return cash === bank ? null : cash ? 'cash' : 'bank';
}

function detectAmount(text) {
  const m = text.match(/(?:rs\.?|lkr|rupees?)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand)?/i);
  if (!m) return null;
  let n = parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  if (m[2]) n *= 1000;
  return n > 0 ? n : null;
}

/* Description = the phrase without the amount, currency words, date words and payment phrase */
const PAY_PHRASE = /\b(?:(?:from|with|using|via|by|in|through|on)\s+)?(?:my\s+)?(?:ez\s*cash|bank\s+account|bank\s+transfer|internet\s+banking|online\s+banking|debit\s+card|credit\s+card|bank|card|cash|hand)\b/gi;
const LEAD = /^(?:for|on|at|my|the|a|to|from|with|using|via|by|in|through)\s+/i, TRAIL = /\s+(?:for|on|at|my|the|a|to|from|with|using|via|by|in|through)$/i;
function cleanTitle(seg) {
  let t = seg.replace(/(?:rs\.?|lkr|rupees?)?\s*\d[\d,]*(?:\.\d+)?\s*(?:k|thousand)?/gi, ' ')
    .replace(PAY_PHRASE, ' ')
    .replace(/\b(?:rupees?|rs|lkr|yesterday|today|day before yesterday|spent|paid|pay|i)\b/gi, ' ')
    .replace(/[.!?;:,]+/g, ' ').replace(/\s+/g, ' ').trim();
  for (let n = 0; n < 3; n++) t = t.replace(LEAD, '').replace(TRAIL, '').trim();
  return t;
}

export function parseExpenseText(text) {
  const clean = text.replace(/(\d),(?=\d{3}\b)/g, '$1'); // 1,200 -> 1200 so thousands separators are not treated as list commas
  const segments = clean.split(/\s*(?:,|;|\band\b|\bthen\b|\balso\b|\n)\s*/i).map((s) => s.trim()).filter(Boolean);
  const date = detectDate(clean);
  return segments.map((seg, i) => {
    const amount = detectAmount(seg);
    const title = cleanTitle(seg);
    return { id: `ai-${Date.now()}-${i}`, title: (title || 'Expense').replace(/^./, (c) => c.toUpperCase()), amount, category: detectCategory(seg), date, paymentSource: detectPayment(seg), unclear: amount === null };
  });
}

export async function extractWithGemini() {
  throw new Error('Gemini AI is not connected yet. Use the preview parser, or connect the backend integration.');
}

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);
