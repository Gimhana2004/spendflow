export default {
  async fetch(request, env, ctx) {
    return new Response(
      JSON.stringify({ status: "ok", message: "SpendFlow API is live!" }),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  },
};
