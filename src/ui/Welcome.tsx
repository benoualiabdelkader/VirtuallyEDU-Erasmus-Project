import { useState } from "react";
import { L } from "../i18n";
import { put, useApp } from "../state";
import { Eye, Icon } from "./kit";

/** The first opening: the burgundy launch screen, then three short pages. */
export function Welcome() {
  const { en } = useApp(), [i, setI] = useState(-1), done = () => put({ seen: true });
  const pages = [
    { icon: "hand-palm", h: L("توقف قبل النشر", "Pause before you share"), p: L("الصق المنشور. ترى الكلمات التي تدفعك، ثم تأخذ عشرين ثانية.", "Paste a post. See which words push you, then take twenty seconds.") },
    { icon: "magnifying-glass", h: L("تأكد بنفسك", "Check it yourself"), p: L("نفصل ما يمكن التأكد منه، ونفتح لك البحث في مواقع التحقق.", "We pick out what can be checked and open the search on fact-checking sites.") },
    { icon: "lightbulb", h: L("القرار لك", "You decide"), p: L("لا نقول صحيح أو كاذب. كل شيء يبقى على جهازك.", "We never say true or false. Everything stays on your device.") },
  ];
  if (i < 0) return <main className="launch"><button className="lang" lang={en ? "ar" : "en"} onClick={() => put({ en: !en })}>{en ? "العربية" : "English"}</button><div><Eye size={104} /><h1>{L("بصيرة", "Baseera")}</h1><p>{L("مدرّبك على قراءة ما يُنشر", "Digital literacy coach")}</p></div><button className="light" onClick={() => setI(0)}>{L("ابدأ", "Start")}</button></main>;
  const p = pages[i];
  return <main className="intro"><button className="link skip" onClick={done}>{L("تخطَّ", "Skip")}</button><div key={i} className="page"><span className="orb"><Icon n={p.icon} duo /></span><h1>{p.h}</h1><p>{p.p}</p></div><div className="dots" aria-label={`${i + 1} / 3`}>{pages.map((_, k) => <span key={k} className={k === i ? "on" : ""} />)}</div><button className="act" onClick={() => (i < 2 ? setI(i + 1) : done())}>{i < 2 ? L("التالي", "Next") : L("هيا نبدأ", "Get started")}<Icon n={en ? "arrow-right" : "arrow-left"} /></button></main>;
}
