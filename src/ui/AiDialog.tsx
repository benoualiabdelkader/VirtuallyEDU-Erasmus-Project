import { useState } from "react";
import { AiError, aiReady, loadAi, models, PROVIDERS, saveAi, type AiFail } from "../ai";
import { L } from "../i18n";
import { put, say } from "../state";
import { Dialog } from "./kit";

export const failed = (k: AiFail) => ({ refused: L("المزوّد رفض المفتاح. انسخه من جديد من حسابك.", "The provider refused this key. Copy it again from your account."), busy: L("بلغت الحد المسموح الآن. انتظر دقيقة ثم أعد.", "The limit is reached for now. Wait a minute, then try again."), offline: L("لا يوجد رد. تحقق من الاتصال ثم أعد.", "No answer. Check your connection, then try again."), bad: L("لم نفهم رد الذكاء الاصطناعي. أعد المحاولة.", "The AI's answer could not be read. Try again."), signin: L("ادخل إلى حسابك لاستعمال الذكاء الاصطناعي دون مفتاح.", "Sign in to use the AI without a key."), today: L("استعملت حصة اليوم. تعود غدا، أو استعمل مفتاحك.", "You have used today's AI. It comes back tomorrow, or use your own key."), stopped: L("أوقفته.", "Stopped.") })[k];
export function AiDialog() {
  const [ai, setAi] = useState(loadAi), [list, setList] = useState<string[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState(""), p = PROVIDERS.find((x) => x.id === ai.provider), close = () => put({ ai: false }), keep = (x: Partial<typeof ai>) => { const n = { ...ai, ...x }; setAi(n); saveAi(n); };
  const link = async () => { setBusy(true); setErr(""); try { const m = await models(ai); if (!m.length) throw new AiError("bad"); setList(m); keep({ model: m.includes(ai.model) ? ai.model : m[0], vision: m.find((x) => /qwen3\.8|gemini|scout|maverick|vision|vl|gpt-4o|gpt-5|claude/i.test(x)) }); } catch (e) { setErr(failed(e instanceof AiError ? e.kind : "bad")); } setBusy(false); };
  const ready = aiReady(ai) && (list.length > 0 || p?.keyless);
  return <Dialog title={L("قراءة أعمق بالذكاء الاصطناعي", "A closer reading with AI")} onClose={close}>
    <p>{L("اختياري. يشرح الكلمات ويسأل أسئلة عن منشورك بالذات. لا يقول أبدا إن الخبر صحيح أو كاذب. المفتاح يبقى في هذا المتصفح، والنص يُرسل إلى المزوّد الذي تختاره.", "Optional. It explains the words and asks questions about your own post. It never says true or false. The key stays in this browser, and the text goes to the provider you choose.")}</p>
    <form onSubmit={(e) => { e.preventDefault(); if (ready) { say(L("الذكاء الاصطناعي جاهز.", "The AI is ready.")); close(); } else link(); }}>
      <label>{L("المزوّد", "Provider")}<select value={ai.provider} onChange={(e) => { keep({ provider: e.target.value, key: "", model: "" }); setList([]); }}>{PROVIDERS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      {!p?.keyless && <label>{L("المفتاح", "Key")}<input type="password" autoComplete="off" value={ai.key} onChange={(e) => { keep({ key: e.target.value, model: "" }); setList([]); }} /></label>}
      {ai.model && <label>{L("النموذج", "Model")}<select value={ai.model} onChange={(e) => keep({ model: e.target.value })}>{(list.length ? list : [ai.model]).map((m) => <option key={m}>{m}</option>)}</select></label>}
      {err && <p className="redtext" role="alert">{err}</p>}
      <div className="ends">{ai.key && <button type="button" className="link" onClick={() => { keep({ key: "", model: "" }); setList([]); }}>{L("احذف المفتاح", "Remove the key")}</button>}<button type="button" className="quiet" onClick={close}>{L("ليس الآن", "Not now")}</button><button className="act" disabled={busy || (!p?.keyless && !ai.key)}>{busy ? L("نتحقق", "Checking") : ready ? L("ابدأ", "Start") : L("اربط", "Connect")}</button></div>
    </form></Dialog>;
}
