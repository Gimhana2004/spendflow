// 1. CORS Middleware helper (Frontend eken requests allow karanna)
const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // Passse mekata oyaage pages.dev URL eka witharak danna
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // 2. Preflight OPTIONS request handle karanna (CORS walata oni)
    if (method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // 3. Health Check Endpoint
      if (path === "/api/health" && method === "GET") {
        return jsonResponse({ status: "ok", message: "SpendFlow API is live!" });
      }

      // 4. GET /api/expenses — D1 database eken okkoma transactions ganna
      if (path === "/api/expenses" && method === "GET") {
        const category = url.searchParams.get("category");
        const from = url.searchParams.get("from");
        const to = url.searchParams.get("to");

        // Parameterized Query (SQL Injection protection!)
        let query = "SELECT id, title, category, amount, date, sample FROM transactions WHERE 1=1";
        const params = [];

        if (category && category !== "all") {
          query += " AND category = ?";
          params.push(category);
        }
        if (from) {
          query += " AND date >= ?";
          params.push(from);
        }
        if (to) {
          query += " AND date <= ?";
          params.push(to);
        }

        query += " ORDER BY date DESC, id DESC";

        const { results } = await env.DB.prepare(query).bind(...params).all();
        return jsonResponse({ expenses: results });
      }

      // 5. POST /api/expenses — Aluth wiyadamak save karanna (Input Validation ekka)
      if (path === "/api/expenses" && method === "POST") {
        const body = await request.json();
        const { title, category = "other", amount, date } = body;

        // Backend Input Validation
        if (!title || typeof title !== "string" || title.trim().length === 0) {
          return jsonResponse({ error: "Invalid title" }, 400);
        }
        if (typeof amount !== "number" || amount <= 0) {
          return jsonResponse({ error: "Amount must be a positive number" }, 400);
        }
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          return jsonResponse({ error: "Date must be YYYY-MM-DD" }, 400);
        }

        const id = `t-${crypto.randomUUID()}`;
        await env.DB.prepare(
          "INSERT INTO transactions (id, title, category, amount, date, source) VALUES (?, ?, ?, ?, ?, 'manual')"
        )
          .bind(id, title.trim(), category.toLowerCase(), amount, date)
          .run();

        return jsonResponse({ success: true, id }, 201);
      }

      // 6. DELETE /api/expenses/:id — Transaction ekak delete karanna
      if (path.startsWith("/api/expenses/") && method === "DELETE") {
        const id = path.split("/").pop();
        if (!id) return jsonResponse({ error: "Missing ID" }, 400);

        await env.DB.prepare("DELETE FROM transactions WHERE id = ?").bind(id).run();
        return jsonResponse({ success: true, deletedId: id });
      }

      return jsonResponse({ error: "Route not found" }, 404);
    } catch (err) {
      // Global Error Handling Middleware wage
      return jsonResponse({ error: "Server error", details: err.message }, 500);
    }
  },
};
