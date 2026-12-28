/* Optional AI: the server's own (for people with an account), or any OpenAI-compatible service with a key that stays in this browser. */
import { aiHeaders, hostedAi } from "./cloud/client";
export interface AiSettings { provider: string; key: string; model: string; vision?: string }
const HOSTED = hostedAi, KEY = "baseera.ai";
export const PROVIDERS = [
  ...(HOSTED ? [{ id: "hosted", name: "Baseera (no key needed)", base: HOSTED, keyless: true }] : []),
  { id: "groq", name: "Groq", base: "https://api.groq.com/openai/v1", keyless: false },
  { id: "gemini", name: "Google Gemini", base: "https://generativelanguage.googleapis.com/v1beta/openai", keyless: false },
  { id: "openrouter", name: "OpenRouter", base: "https://openrouter.ai/api/v1", keyless: false },
];
export const loadAi = (): AiSettings => { try { return { provider: HOSTED ? "hosted" : "groq", key: "", model: "", ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return { provider: "groq", key: "", model: "" }; } };
export const saveAi = (s: AiSettings) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is off */ } };
export const aiReady = (s: AiSettings) => { const p = PROVIDERS.find((x) => x.id === s.provider); return !!p && (p.keyless || !!(s.key && s.model)); };
export type AiFail = "refused" | "signin" | "today" | "busy" | "offline" | "bad" | "stopped";
export class AiError extends Error { constructor(public kind: AiFail, public wait = 0) { super(kind); } }
async function call(s: AiSettings, path: string, body?: unknown, stop?: AbortSignal) {
  const p = PROVIDERS.find((x) => x.id === s.provider); if (!p) throw new AiError("bad");
  const own = p.keyless ? await aiHeaders() : null; if (p.keyless && body && !own) throw new AiError("signin");
  let r: Response;
  try { r = await fetch(p.base + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", ...(own ?? (!p.keyless && s.key ? { authorization: `Bearer ${s.key.trim()}` } : {})) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.any([AbortSignal.timeout(60000), ...(stop ? [stop] : [])]) }); } catch { throw new AiError(stop?.aborted ? "stopped" : "offline"); }
  if (p.keyless && (r.status === 401 || r.status === 402)) throw new AiError(r.status === 401 ? "signin" : "today");
  if (r.status === 401 || r.status === 403) throw new AiError("refused");
  if (r.status === 429 || r.status === 413) { const t = await r.text(); throw new AiError("busy", Number(r.headers.get("retry-after")) || Number(/try again in ([\d.]+)s/.exec(t)?.[1]) || 20); }
  if (!r.ok) throw new AiError(!body && r.status === 400 ? "refused" : "bad");
  return r.json();
}
export async function models(s: AiSettings): Promise<string[]> {
  const d = await call(s, "/models"), rank = (i: string) => [/gpt-oss-120b/, /gemini.*flash/, /qwen/, /gpt-oss/, /llama.*70b/, /gpt|claude|mistral|gemini|llama/].findIndex((x) => x.test(i)), at = (i: string) => (rank(i) < 0 ? 99 : rank(i));
  return (d.data ?? []).map((m: { id: string }) => m.id.replace(/^models\//, "")).filter((i: string) => !/whisper|tts|embed|guard|image|audio|moderation|veo|imagen|orpheus|allam/i.test(i)).sort((a: string, b: string) => at(a) - at(b) || a.localeCompare(b));
}
type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
/** Asks for JSON and reads it. `image` is a data URL. */
export async function askJson<T>(s: AiSettings, system: string, user: string, image?: string): Promise<T> {
  const content: string | Part[] = image ? [{ type: "text", text: user }, { type: "image_url", image_url: { url: image } }] : user, model = (image && s.vision) || s.model || "default";
  const d = await call(s, "/chat/completions", { model, temperature: 0.2, max_tokens: 1800, response_format: { type: "json_object" }, ...(/gpt-oss/.test(model) ? { reasoning_effort: "low" } : {}), messages: [{ role: "system", content: system }, { role: "user", content }] });
  const t = String(d.choices?.[0]?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, ""), a = t.indexOf("{"), b = t.lastIndexOf("}"); try { return JSON.parse(t.slice(a, b + 1)) as T; } catch { throw new AiError("bad"); }
}
