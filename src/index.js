const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const VALID_CATEGORIES = new Set([
  "food", "transport", "shopping", "bills",
  "education", "entertainment", "health", "other",
]);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}

function normalizePaymentSource(value) {
  if (value === null || value === undefined || value === "") return null;
  const v = String(value).toLowerCase().trim();
  if (v === "cash" || v === "hand") return "cash";
  if (v === "bank" || v === "card" || v === "debit" || v === "transfer") return "bank";
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // 1. CORS Preflight
    if (method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // 2. Health check
      if (path === "/api/health" && method === "GET") {
        return jsonResponse({ status: "ok", message: "SpendFlow API is live!" });
      }

      // 3. GET /api/expenses — ඔක්කොම transactions ගන්න
      if (path === "/api/expenses" && method === "GET") {
        const { results } = await env.DB.prepare(
          `SELECT id, title, amount, category_id AS category, date, payment_source AS paymentSource
           FROM transactions
           ORDER BY date DESC, id DESC`
        ).all();

        return jsonResponse({ expenses: results || [] });
      }

      // 4. POST /api/expenses — අලුත් transaction එකක් add කරන්න
      if (path === "/api/expenses" && method === "POST") {
        const body = await request.json();
        const title = String(body.title || "").trim();
        const amount = Number(body.amount);
        const rawCategory = String(body.category || "other").toLowerCase();
        const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "other";
        const date = String(body.date || "");
        const paymentSource = normalizePaymentSource(body.paymentSource ?? body.payment_source);

        if (!title) {
          return jsonResponse({ error: "title is required" }, 400);
        }
        if (!Number.isFinite(amount) || amount <= 0) {
          return jsonResponse({ error: "amount must be a positive number" }, 400);
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          return jsonResponse({ error: "date must be in YYYY-MM-DD format" }, 400);
        }

        const id = body.id ? String(body.id) : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        await env.DB.prepare(
          `INSERT INTO transactions (id, title, amount, category_id, date, payment_source)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(id, title, amount, category, date, paymentSource)
          .run();

        return jsonResponse(
          { expense: { id, title, amount, category, date, paymentSource } },
          201
        );
      }

      // 5. DELETE /api/expenses/:id — transaction එකක් delete කරන්න
      const deleteMatch = path.match(/^\/api\/expenses\/([^/]+)$/);
      if (deleteMatch && method === "DELETE") {
        const id = decodeURIComponent(deleteMatch[1]);
        const result = await env.DB.prepare(`DELETE FROM transactions WHERE id = ?`)
          .bind(id)
          .run();

        if (!result.meta || result.meta.changes === 0) {
          return jsonResponse({ error: "Expense not found" }, 404);
        }
        return jsonResponse({ deleted: true, id });
      }

      return jsonResponse({ error: "Not Found" }, 404);
    } catch (err) {
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  },
};
