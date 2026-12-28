import { useRef, useState } from "react";
import { AiError, aiReady, loadAi } from "../ai";
import { readImage } from "../core/coach";
import { read } from "../core/read";
import { POSTS } from "../core/samples";
import { L } from "../i18n";
import { get, put, useApp } from "../state";
import { failed } from "./AiDialog";
import { Eye, Icon } from "./kit";

export const start = (text: string, img?: string) => { const id = Date.now().toString(36); put({ entries: [{ id, at: Date.now(), text: text.trim(), img, reading: read(text.trim()), answers: {} }, ...get().entries], open: id, tab: "check" }); };
/** Shrinks a screenshot so that it stays inside the free limits. */
const small = async (f: File) => { const b = await createImageBitmap(f), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = b.width * k; c.height = b.height * k; c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.85); };
export function Check() {
  const { en, entries, played } = useApp(), [text, setText] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), file = useRef<HTMLInputElement>(null), only = /^\s*https?:\/\/\S+\s*$/.test(text), week = entries.filter((e) => e.at > Date.now() - 7 * 864e5), held = week.filter((e) => e.decision && e.decision !== "shared").length;
  /* The eye reads along: it looks further to the side as the text grows. */
  const line = text.length % 42, look: [number, number] = text ? [(line / 21 - 1) * (en ? 1 : -1), 0.6] : [0, 0];
  const picture = async (f?: File | null) => { if (!f) return; setErr(""); const ai = loadAi(); if (!aiReady(ai)) { put({ ai: true }); return; } setBusy(true); try { const t = await readImage(ai, await small(f)); if (!t) setErr(L("لا توجد كلمات في هذه الصورة. اكتب ما تقوله، أو افتح «صورة».", "There are no words in this picture. Type what it says, or open “Photo”.")); else setText(t); } catch (e) { setErr(e instanceof AiError ? failed(e.kind) : L("هذا الملف لم يُفتح كصورة.", "This file did not open as a picture.")); } setBusy(false); };
  const paste = async () => { try { const t = await navigator.clipboard.readText(); if (t.trim()) setText(t); else throw 0; } catch { document.getElementById("post")?.focus(); setErr(L("المتصفح لم يسمح باللصق التلقائي. اضغط مطولا داخل المربع ثم «لصق».", "The browser did not allow pasting. Press and hold in the box, then choose Paste.")); } };
  return (
    <main className="wrap home">
      <form className="hero" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !only) start(text); }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void picture(e.dataTransfer.files[0]); }}>
        <div className="hero-top"><h1>{L("ماذا يريدك هذا المنشور أن تشعر؟", "What does this post want you to feel?")}</h1><Eye size={72} look={look} /></div>
        <textarea id="post" aria-label={L("الصق المنشور", "Paste the post")} placeholder={L("الصق المنشور قبل أن تنشره", "Paste the post before you share it")} dir={text ? "auto" : undefined} rows={4} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} onPaste={(e) => { const f = e.clipboardData.files[0]; if (f) { e.preventDefault(); void picture(f); } }} />
        {only && <p>{L("هذا رابط فقط. انسخ نص المنشور نفسه.", "This is only a link. Copy the words of the post itself.")}</p>}{err && <p role="alert">{err}</p>}
        <div className="row"><button className="light" disabled={!text.trim() || only}><Icon n="eye" fill />{L("انظر مرة ثانية", "Look twice")}</button><button type="button" className="ghost" onClick={paste}><Icon n="clipboard-text" />{L("الصق", "Paste")}</button><button type="button" className="ghost" disabled={busy} onClick={() => file.current?.click()}><Icon n={busy ? "circle-notch" : "image"} />{busy ? L("نقرأ الصورة", "Reading") : L("لقطة شاشة", "Screenshot")}</button><input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void picture(e.target.files?.[0]); e.target.value = ""; }} /></div>
      </form>
      <section className="week"><div><Icon n="eyeglasses" duo /><b>{week.length}</b><span>{L("قرأتها هذا الأسبوع", "read this week")}</span></div><div><Icon n="hand-palm" duo /><b>{held}</b><span>{L("توقفت قبل نشرها", "not shared at once")}</span></div><div><Icon n="target" duo /><b>{played.total ? Math.round((played.right / played.total) * 100) + "%" : "–"}</b><span>{L("في التدريب", "in practice")}</span></div></section>
      <section><h2>{L("جرّب واحدا من هذه", "Try one of these")}</h2><p className="hint">{L("منشورات مخترعة للتدريب.", "Invented posts, for practice.")}</p>
        <div className="feed">{POSTS.slice(0, 4).map((p) => <button key={p.id} className="card" onClick={() => start(en ? p.en : p.ar, p.img)}>{p.img && <img src={p.img} alt="" loading="lazy" />}<span>{en ? p.en : p.ar}</span></button>)}</div></section>
      <section className="tools"><button className="card" onClick={() => put({ tab: "photo" })}><span className="orb"><Icon n="camera" duo /></span><b>{L("قبل نشر صورة", "Before a photo")}</b><small>{L("أزل المكان والوجوه", "Remove places and faces")}</small></button><button className="card" onClick={() => put({ tab: "practice" })}><span className="orb"><Icon n="target" duo /></span><b>{L("درّب عينك", "Train your eye")}</b><small>{L("ثمانية منشورات", "Eight posts")}</small></button></section>
    </main>
  );
}
