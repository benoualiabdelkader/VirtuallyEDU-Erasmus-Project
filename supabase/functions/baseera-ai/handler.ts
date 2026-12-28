/* The AI key stays here, on the server. A signed-in person gets a fixed number of calls a day.
   The browser never chooses the address, and sends only the fields listed below. */
export interface Env { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; AI_KEY?: string; AI_URL?: string; AI_MODEL?: string; AI_VISION_MODEL?: string }
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type, x-client-info", "access-control-allow-methods": "GET, POST, OPTIONS" };
const PASS = ["messages", "temperature", "response_format", "tools", "tool_choice"] as const, MAX_BODY = 4_000_000, MAX_TOKENS = 4000;
const say = (status: number, body: unknown, more: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json", ...more } });

export async function handle(req: Request, env: Env, go: typeof fetch = fetch): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const model = env.AI_MODEL || "openai/gpt-oss-120b", base = (env.AI_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
  if (!env.AI_KEY) return say(503, { error: "no_key" });
  if (new URL(req.url).pathname.endsWith("/models")) return say(200, { data: [{ id: model }] });
  if (req.method !== "POST") return say(405, { error: "method" });

  const who = req.headers.get("authorization") ?? "", raw = await req.text(); let ask: Record<string, unknown>;
  if (raw.length > MAX_BODY) return say(413, { error: "too_long" });
  try { ask = JSON.parse(raw); } catch { return say(400, { error: "json" }); }
  if (!Array.isArray(ask?.messages) || !ask.messages.length || ask.messages.length > 200) return say(400, { error: "messages" });

  const r = await go(`${env.SUPABASE_URL}/rest/v1/rpc/take_ai`, { method: "POST", headers: { authorization: who, apikey: req.headers.get("apikey") || env.SUPABASE_ANON_KEY || "", "content-type": "application/json", "content-profile": "baseera" }, body: "{}" });
  if (r.status === 401 || r.status === 403) return say(401, { error: "signin" });
  if (!r.ok) return say(503, { error: "count" });
  const left = await r.json(); if (left === "signin") return say(401, { error: "signin" }); if (left !== "ok") return say(402, { error: "today" });

  const image = raw.includes('"image_url"'), send: Record<string, unknown> = { model: image ? env.AI_VISION_MODEL || model : model, max_tokens: Math.min(Number(ask.max_tokens) || 1500, MAX_TOKENS) };
  for (const k of PASS) if (ask[k] !== undefined) send[k] = ask[k];
  if (/gpt-oss/.test(String(send.model))) send.reasoning_effort = "low";
  try {
    const a = await go(`${base}/chat/completions`, { method: "POST", headers: { authorization: `Bearer ${env.AI_KEY}`, "content-type": "application/json" }, body: JSON.stringify(send), signal: AbortSignal.timeout(60000) });
    if (a.status === 429 || a.status === 413) return say(429, { error: "busy" }, { "retry-after": a.headers.get("retry-after") ?? "20", "access-control-expose-headers": "retry-after" });
    if (!a.ok) { console.error("provider", a.status, (await a.text()).slice(0, 300)); return say(502, { error: "provider" }); }
    return new Response(a.body, { headers: { ...CORS, "content-type": "application/json" } });
  } catch { return say(504, { error: "slow" }); }
}
