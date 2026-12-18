import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "*";
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTH_RE = /^\d{4}-\d{2}$/;
const GEMINI_MODEL = "gemini-2.5-flash";

function json(status: number, payload: Record<string, unknown>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
  });
}

function money(n: number, currency: string) {
  const sym = currency === "USD" ? "$" : currency === "EUR" ? "€" : "₹";
  const rounded = Math.round(Number(n) || 0);
  return `${rounded < 0 ? "-" : ""}${sym}${Math.abs(rounded).toLocaleString(currency === "INR" ? "en-IN" : "en-US")}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return json(401, { error: "Missing authorization token" });
  }

  let body: { message?: unknown; sessionId?: unknown; sessionTitle?: unknown; selectedMonth?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON request body" });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return json(400, { error: "Message is required" });
  if (message.length > 2000) return json(400, { error: "Message exceeds 2000 character limit" });

  const sessionId =
    typeof body.sessionId === "string" && UUID_RE.test(body.sessionId)
      ? body.sessionId
      : crypto.randomUUID();

  const rawTitle = typeof body.sessionTitle === "string" ? body.sessionTitle.trim() : "";
  const sessionTitle = (rawTitle && rawTitle !== "New conversation" ? rawTitle : message).slice(0, 48);

  const selectedMonth =
    typeof body.selectedMonth === "string" && MONTH_RE.test(body.selectedMonth)
      ? body.selectedMonth
      : new Date().toISOString().slice(0, 7);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !supabaseAnonKey) {
    return json(500, { error: "Supabase environment is not configured" });
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr || !authData?.user) {
    return json(401, { error: "Unauthorized or expired session" });
  }
  const userId = authData.user.id;

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (!geminiKey) {
    return json(503, {
      error: "AI service is not configured yet. Please add the GEMINI_API_KEY Edge Function secret in your Supabase project.",
      code: "GEMINI_NOT_CONFIGURED"
    });
  }

  // SQL-side aggregation handles unlimited transaction history under RLS
  const [summaryRes, budgetRes, goalsRes, contribRes, histRes] = await Promise.all([
    supabase.rpc("get_financial_summary", { p_month: selectedMonth }),
    supabase.from("budgets").select("name, category, amount, period, start_date, end_date"),
    supabase.from("savings_goals").select("id, name, target_amount, target_date, category"),
    supabase.from("savings_contributions").select("goal_id, amount"),
    supabase
      .from("ai_chat_history")
      .select("role, message")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(12)
  ]);

  if (summaryRes.error || budgetRes.error || goalsRes.error || contribRes.error) {
    return json(500, { error: "Failed to load user financial context" });
  }

  const summary = (summaryRes.data || {}) as Record<string, unknown>;
  const currency = String(summary.currency || "INR");
  const initialBalance = Number(summary.initial_balance || 0);
  const totalIncome = Number(summary.total_income || 0);
  const totalExpenses = Number(summary.total_expenses || 0);
  const netBalance = Number(summary.net_balance || 0);
  const totalSavings = Number(summary.total_savings || 0);
  const monthIncome = Number(summary.month_income || 0);
  const monthExpenses = Number(summary.month_expenses || 0);
  const monthNet = Number(summary.month_net || 0);
  const txCount = Number(summary.transaction_count || 0);
  const monthCategories = (summary.month_categories || {}) as Record<string, number>;

  const budgets = budgetRes.data || [];
  const goals = goalsRes.data || [];
  const contribs = contribRes.data || [];

  // Exact per-budget spend summed via DB range filter (handles >500 rows)
  const budgetSummary = await Promise.all(
    budgets.map(async (b) => {
      const { data: rows } = await supabase
        .from("transactions")
        .select("amount")
        .eq("type", "expense")
        .ilike("category", b.category)
        .gte("transaction_date", b.start_date)
        .lte("transaction_date", b.end_date);
      const spent = (rows || []).reduce((s, r) => s + (Number(r.amount) || 0), 0);
      const limit = Number(b.amount) || 0;
      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      return `${b.name} (${b.category}, ${b.period}, ${b.start_date} to ${b.end_date}): ${money(spent, currency)} spent of ${money(limit, currency)} (${pct}%)`;
    })
  );

  const savedByGoal: Record<string, number> = {};
  for (const c of contribs) {
    savedByGoal[c.goal_id] = (savedByGoal[c.goal_id] || 0) + (Number(c.amount) || 0);
  }

  const goalsSummary = goals.map((g) => {
    const saved = savedByGoal[g.id] || 0;
    const target = Number(g.target_amount) || 0;
    const pct = target > 0 ? Math.round((saved / target) * 100) : 0;
    return `${g.name}: ${money(saved, currency)} saved of ${money(target, currency)} (${pct}%)${g.target_date ? `, target ${g.target_date}` : ""}`;
  });

  const catSummary = Object.entries(monthCategories)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .map(([k, v]) => `${k}: ${money(Number(v), currency)}`)
    .join(", ");

  const financialContext = [
    `Currency: ${currency}`,
    `Active Month: ${selectedMonth}`,
    `Initial Balance: ${money(initialBalance, currency)}`,
    `All-Time Total Income: ${money(totalIncome, currency)}`,
    `All-Time Total Expenses: ${money(totalExpenses, currency)}`,
    `Net Balance (Initial + Income - Expenses): ${money(netBalance, currency)}`,
    `Total Savings (Sum of Goal Contributions): ${money(totalSavings, currency)}`,
    `${selectedMonth} Income: ${money(monthIncome, currency)}`,
    `${selectedMonth} Expenses: ${money(monthExpenses, currency)}`,
    `${selectedMonth} Net Cashflow: ${money(monthNet, currency)}`,
    `${selectedMonth} Expense Breakdown: ${catSummary || "No expenses recorded"}`,
    `Total Transactions: ${txCount}`,
    `Budgets:\n${budgetSummary.length ? budgetSummary.map((x) => `- ${x}`).join("\n") : "- None"}`,
    `Savings Goals:\n${goalsSummary.length ? goalsSummary.map((x) => `- ${x}`).join("\n") : "- None"}`
  ].join("\n");

  const priorTurns = (histRes.data || []).reverse().map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.message }]
  }));

  const systemInstruction = {
    parts: [
      {
        text: [
          "You are Finora AI, a concise personal finance assistant.",
          "Strict rules:",
          "1. Use ONLY the verified user financial summary provided below. Never invent numbers, transactions, or balances.",
          "2. If data is empty or missing for a question, explicitly say so.",
          "3. Keep answers clear, practical, concise, and formatted in plain readable text (avoid markdown walls).",
          "4. End with a brief reminder that insights are informational and not professional financial advice.",
          "",
          "USER FINANCIAL DATA:",
          financialContext
        ].join("\n")
      }
    ]
  };

  let geminiReply = "";
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction,
          contents: [...priorTurns, { role: "user", parts: [{ text: message }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 600
          }
        })
      }
    );

    if (resp.status === 429) {
      return json(429, { error: "AI rate limit reached. Please try again in a moment." });
    }
    if (!resp.ok) {
      return json(502, { error: `Gemini API request failed (${resp.status}).` });
    }
    const data = await resp.json();
    geminiReply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || "")
        .join("")
        .trim() || "";
    if (!geminiReply) {
      return json(502, { error: "Gemini returned an empty response. Please try again." });
    }
  } catch {
    return json(502, { error: "Unable to reach Gemini API right now." });
  }

  const { error: insertErr } = await supabase.from("ai_chat_history").insert([
    {
      user_id: userId,
      session_id: sessionId,
      session_title: sessionTitle,
      role: "user",
      message
    },
    {
      user_id: userId,
      session_id: sessionId,
      session_title: sessionTitle,
      role: "assistant",
      message: geminiReply
    }
  ]);

  if (insertErr) {
    return json(500, { error: "Generated reply but failed to save chat history." });
  }

  return json(200, {
    sessionId,
    sessionTitle,
    reply: geminiReply,
    model: GEMINI_MODEL,
    disclaimer: "AI-generated insights are informational only, not professional financial advice."
  });
});
