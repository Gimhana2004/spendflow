-- =====================================================================
-- SpendFlow queries for D1. Call these from a Worker with prepared statements:
--   env.DB.prepare(SQL).bind(...params).all()   (never build SQL by string concatenation)
-- Month params: ?1 = first day of the month 'YYYY-MM-01', ?2 = first day of the NEXT month.
-- Amounts and dates are exactly what the frontend sends/receives.
-- =====================================================================

-- 1. HOME: total spent + number of transactions in the selected month
SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
FROM transactions
WHERE date >= ?1 AND date < ?2;

-- 2. HOME: spent today                           (?1 = 'YYYY-MM-DD')
SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE date = ?1;

-- 3. HOME: category breakdown (always returns all 8 categories, zeros included)
SELECT c.id, c.label, c.color,
       COALESCE(SUM(t.amount), 0) AS total,
       COUNT(t.id)                AS count
FROM categories c
LEFT JOIN transactions t
       ON t.category = c.id AND t.date >= ?1 AND t.date < ?2
GROUP BY c.id
ORDER BY total DESC, c.sort_order;

-- 4. HOME: daily spending for the month (days with no spending are filled in by the frontend)
SELECT date, SUM(amount) AS total
FROM transactions
WHERE date >= ?1 AND date < ?2
GROUP BY date
ORDER BY date;

-- 5. HOME: highest spending day
SELECT date, SUM(amount) AS total
FROM transactions
WHERE date >= ?1 AND date < ?2
GROUP BY date
ORDER BY total DESC
LIMIT 1;

-- 6. MONTHLY COMPARISON: last N months ending at the selected month, zero months included
--    ?1 = selected month start ('2026-12-01'),  ?2 = N - 1  (2 -> 3 months, 5 -> 6 months, 11 -> 12 months)
--    The frontend computes the % change:  ((current - previous) / previous) * 100  (guarding previous = 0)
WITH RECURSIVE months(m) AS (
  SELECT date(?1, '-' || ?2 || ' months')
  UNION ALL
  SELECT date(m, '+1 month') FROM months WHERE m < date(?1)
)
SELECT substr(months.m, 1, 7)       AS month,
       COALESCE(SUM(t.amount), 0)   AS total,
       COUNT(t.id)                  AS count
FROM months
LEFT JOIN transactions t
       ON t.date >= months.m AND t.date < date(months.m, '+1 month')
GROUP BY months.m
ORDER BY months.m;

-- 7. HISTORY: search + category + date range + sort (pass NULL to skip a filter; sort direction chosen in the Worker)
SELECT id, title, category, amount, date, sample
FROM transactions
WHERE (?1 IS NULL OR title LIKE '%' || ?1 || '%')
  AND (?2 IS NULL OR category = ?2)
  AND (?3 IS NULL OR date >= ?3)
  AND (?4 IS NULL OR date <= ?4)
ORDER BY date DESC, id DESC;          -- Newest.  For Oldest use: ORDER BY date ASC, id ASC

-- 8. ADD an expense (manual, AI-confirmed, JSON import)   ?1..?6 = id, title, category, amount, date, source
INSERT INTO transactions (id, title, category, amount, date, source) VALUES (?1, ?2, ?3, ?4, ?5, ?6);

-- 9. EDIT an expense                                       ?1..?5 = title, category, amount, date, id
UPDATE transactions SET title = ?1, category = ?2, amount = ?3, date = ?4 WHERE id = ?5;

-- 10. DELETE an expense  (the UI offers Undo: re-insert the same row with query 8)
DELETE FROM transactions WHERE id = ?1;

-- 11. SETTINGS
DELETE FROM transactions WHERE sample = 1;   -- remove sample data
DELETE FROM transactions;                    -- delete all data
SELECT id, title, category, amount, date, sample FROM transactions ORDER BY date, id;   -- export
