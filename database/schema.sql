-- =====================================================================
-- SpendFlow: Cloudflare D1 (SQLite) schema
-- Matches the frontend transaction shape:
--   { id, title, category, amount, date: 'YYYY-MM-DD', sample }
-- Run once:  npx wrangler d1 execute spendflow-db --remote --file=./schema.sql
-- (D1 enforces foreign keys by default.)
-- =====================================================================

-- The 8 categories used by the app (ids must match src/data.js)
CREATE TABLE IF NOT EXISTS categories (
  id          TEXT PRIMARY KEY,
  label       TEXT NOT NULL,
  color       TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO categories (id, label, color, sort_order) VALUES
  ('food',          'Food',          '#f08a4b', 1),
  ('transport',     'Transport',     '#3aa0c8', 2),
  ('shopping',      'Shopping',      '#d9577a', 3),
  ('bills',         'Bills',         '#1f9d78', 4),
  ('education',     'Education',     '#5b6fd6', 5),
  ('entertainment', 'Entertainment', '#b469d1', 6),
  ('health',        'Health',        '#e5534b', 7),
  ('other',         'Other',         '#8a99a8', 8);

-- Expenses (the only money table: SpendFlow tracks spending, not budgets or income)
CREATE TABLE IF NOT EXISTS transactions (
  id          TEXT PRIMARY KEY,                                   -- frontend ids: t-..., ai-..., json-..., s-...
  title       TEXT NOT NULL CHECK (length(trim(title)) > 0),      -- "description" in the UI
  category    TEXT NOT NULL DEFAULT 'other' REFERENCES categories(id),
  amount      REAL NOT NULL CHECK (amount > 0),                   -- LKR
  date        TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),  -- 'YYYY-MM-DD'
  source      TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','ai','json','telegram')),
  sample      INTEGER NOT NULL DEFAULT 0 CHECK (sample IN (0, 1)),-- 1 = demo data (Settings > remove sample data)
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for the screens: history list, month totals, category breakdown
CREATE INDEX IF NOT EXISTS idx_tx_date          ON transactions (date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_category_date ON transactions (category, date);
CREATE INDEX IF NOT EXISTS idx_tx_sample        ON transactions (sample) WHERE sample = 1;

-- Keep updated_at fresh on edits
CREATE TRIGGER IF NOT EXISTS trg_tx_updated
AFTER UPDATE ON transactions
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE transactions SET updated_at = datetime('now') WHERE id = NEW.id;
END;
