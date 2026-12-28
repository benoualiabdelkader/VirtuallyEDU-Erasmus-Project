import { useEffect, useRef, useState } from "react";
import { cleanCopy, readExif, type Box, type PhotoFacts } from "../core/photo";
import { L } from "../i18n";
import { say } from "../state";
import { Icon } from "./kit";

export function Photo() {
  const [img, setImg] = useState<{ bmp: ImageBitmap; url: string; name: string; facts: PhotoFacts } | null>(null), [boxes, setBoxes] = useState<Box[]>([]), [err, setErr] = useState(""), file = useRef<HTMLInputElement>(null), stage = useRef<HTMLDivElement>(null), drag = useRef<{ i: number; x: number; y: number; move?: Box } | null>(null);
  useEffect(() => () => { if (img) URL.revokeObjectURL(img.url); }, [img]);
  const load = async (f?: File | null) => { if (!f) return; setErr(""); try { const facts = readExif(await f.slice(0, 262144).arrayBuffer()), bmp = await createImageBitmap(f); setBoxes([]); setImg({ bmp, url: URL.createObjectURL(f), name: f.name, facts }); } catch { setErr(L("هذا الملف لم يُفتح كصورة. جرّب JPG أو PNG.", "This file did not open as a picture. Try a JPG or PNG.")); } };
  const at = (e: { clientX: number; clientY: number }) => { const r = stage.current!.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  const save = async () => { try { const b = await cleanCopy(img!.bmp, boxes), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = img!.name.replace(/\.\w+$/, "") + "-clean.jpg"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); say(L("نُزّلت نسخة نظيفة.", "A clean copy was downloaded.")); } catch { setErr(L("تعذّر إنشاء النسخة. قد تكون الصورة كبيرة جدا.", "The copy could not be made. The picture may be too large.")); } };
  const f = img?.facts, rows: [string, string, string][] = f ? [...(f.lat !== undefined ? [["map-pin", L("المكان", "Place"), `${f.lat.toFixed(4)}, ${f.lon!.toFixed(4)}`] as [string, string, string]] : []), ...(f.taken ? [["clock", L("الوقت", "Time"), f.taken.replace(/^(\d+):(\d+):/, "$1-$2-")] as [string, string, string]] : []), ...(f.camera ? [["camera", L("الجهاز", "Device"), f.camera] as [string, string, string]] : []), ...(f.owner ? [["user", L("الاسم", "Name"), f.owner] as [string, string, string]] : []), ...(f.software ? [["app-window", L("البرنامج", "Program"), f.software] as [string, string, string]] : [])] : [];
  return (
    <main className="wrap photo"><h1>{L("ماذا تقول صورتك عنك؟", "What does your photo say about you?")}</h1><p className="lead">{L("قد تحمل الصورة مكانك ووقتك دون أن تراهما. كل شيء يحدث على جهازك.", "A photo can carry where and when it was taken without showing it. Everything here happens on your device.")}</p>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
      {!img ? <button className="drop" onClick={() => file.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void load(e.dataTransfer.files[0]); }}><span className="orb"><Icon n="camera" duo /></span><b>{L("اختر صورة", "Choose a photo")}</b><small>{L("أو اسحبها إلى هنا", "or drop it here")}</small></button> : <div className="split">
        <div><div className="stage" ref={stage} style={{ aspectRatio: `${img.bmp.width}/${img.bmp.height}` }}
          onPointerDown={(e) => { const [x, y] = at(e); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { i: boxes.length, x, y }; setBoxes([...boxes, { x, y, w: 0, h: 0 }]); }}
          onPointerMove={(e) => { const d = drag.current; if (!d) return; const [x, y] = at(e); setBoxes((bs) => bs.map((b, i) => (i !== d.i ? b : d.move ? { ...b, x: Math.min(1 - b.w, Math.max(0, d.move.x + x - d.x)), y: Math.min(1 - b.h, Math.max(0, d.move.y + y - d.y)) } : { x: Math.min(d.x, x), y: Math.min(d.y, y), w: Math.abs(x - d.x), h: Math.abs(y - d.y) }))); }}
          onPointerUp={() => { drag.current = null; setBoxes((bs) => bs.filter((b) => b.w > 0.01 && b.h > 0.01)); }}>
          <img src={img.url} alt={L("صورتك", "Your photo")} draggable={false} />
          {boxes.map((b, i) => <button key={i} type="button" className="cover" aria-label={L(`مربع ${i + 1}. الأسهم تحركه، Delete يحذفه`, `Box ${i + 1}. Arrows move it, Delete removes it`)} style={{ left: b.x * 100 + "%", top: b.y * 100 + "%", width: b.w * 100 + "%", height: b.h * 100 + "%" }}
            onPointerDown={(e) => { e.stopPropagation(); const [x, y] = at(e); stage.current!.setPointerCapture(e.pointerId); drag.current = { i, x, y, move: b }; }}
            onKeyDown={(e) => { const s = 0.02, m: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }; if (m[e.key]) { e.preventDefault(); setBoxes(boxes.map((z, k) => (k === i ? { ...z, x: Math.min(1 - z.w, Math.max(0, z.x + m[e.key][0])), y: Math.min(1 - z.h, Math.max(0, z.y + m[e.key][1])) } : z))); } if (e.key === "Delete" || e.key === "Backspace") setBoxes(boxes.filter((_, k) => k !== i)); }} />)}
        </div><p className="hint">{L("اسحب فوق الوجوه أو العناوين أو لوحات السيارات لتغطيها.", "Drag over faces, addresses or number plates to cover them.")}</p></div>
        <aside><h2>{rows.length ? L("مخفي داخل الملف", "Hidden in the file") : L("لا توجد بيانات مخفية نعرفها", "No hidden data that we can read")}</h2>
          {rows.length > 0 && <dl>{rows.map(([icon, k, v]) => <div key={k}><Icon n={icon} fill /><dt>{k}</dt><dd dir="ltr">{v}</dd></div>)}</dl>}
          {f?.lat !== undefined && <p className="redtext">{L("من يحصل على هذا الملف يعرف أين كنت.", "Anyone with this file can tell where you were.")}</p>}
          <button className="act" onClick={save}><Icon n="download-simple" />{L("نزّل نسخة نظيفة", "Download a clean copy")}</button><button className="quiet" onClick={() => setBoxes([...boxes, { x: 0.35, y: 0.35, w: 0.3, h: 0.2 }])}><Icon n="square" fill />{L("غطِّ جزءا", "Cover a part")}</button>{boxes.length > 0 && <button className="link" onClick={() => setBoxes([])}>{L("أزل المربعات", "Remove the boxes")}</button>}<button className="link" onClick={() => file.current?.click()}>{L("صورة أخرى", "Another photo")}</button></aside></div>}
      {!img && <button className="card sample" onClick={async () => { try { const r = await fetch("./img/house.jpg"); if (!r.ok) throw 0; await load(new File([await r.blob()], "house.jpg", { type: "image/jpeg" })); } catch { setErr(L("تعذّر فتح المثال.", "The example did not open.")); } }}><img src="./img/house.jpg" alt="" /><span><b>{L("جرّب بهذه الصورة", "Try with this photo")}</b><small>{L("ثلاثة أشياء مخفية بداخلها", "Three things are hidden in it")}</small></span></button>}
      {err && <p className="redtext" role="alert">{err}</p>}
    </main>
  );
}
