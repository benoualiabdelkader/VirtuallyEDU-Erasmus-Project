import { useEffect, useRef, useState } from "react";
import { read } from "../core/read";
import { POSTS } from "../core/samples";
import { technique } from "../core/techniques";
import { L } from "../i18n";
import { put, useApp } from "../state";
import { Eye, Icon } from "../ui/kit";
import { Marked } from "../ui/Marked";

const REPO = "https://github.com/benoualiabdelkader/VirtuallyEDU-Erasmus-Project", APK = `${REPO}/releases/latest/download/baseera.apk`;
export function Site() {
  const { en } = useApp(), [look, setLook] = useState<[number, number]>([0, 0]), [n, setN] = useState(0), [on, setOn] = useState<number | null>(0), eye = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), post = POSTS[n], text = en ? post.en : post.ar, r = read(text), t = on === null || !r.marks[on] ? null : technique(r.marks[on].tech)!;
  useEffect(() => { document.documentElement.lang = en ? "en" : "ar"; document.documentElement.dir = en ? "ltr" : "rtl"; document.documentElement.classList.add("site-page"); }, [en]);
  /* The logo's eye follows the pointer. */
  useEffect(() => { const f = (e: PointerEvent) => { const b = eye.current?.getBoundingClientRect(); if (!b) return; const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 260); setLook([(x / d) * k, (y / d) * k]); }; addEventListener("pointermove", f, { passive: true }); return () => removeEventListener("pointermove", f); }, []);
  const swap = () => { put({ en: !en }); setTimeout(() => frame.current?.contentWindow?.location.reload(), 50); };
  const team: [string, string, string][] = [["Abdelkader", L("الجزائر", "Algeria"), L("الهندسة وقيادة الفريق", "Engineering and team lead")], ["Azatuhi", L("أرمينيا", "Armenia"), L("تحليل المشكلة", "Problem analysis")], ["Fotini", L("اليونان", "Greece"), L("استراتيجية المنتج", "Product strategy")], ["Anastasia", L("أوكرانيا", "Ukraine"), L("تجربة المستخدم والعرض", "UX and demo")], ["Milena", L("جورجيا", "Georgia"), L("الأثر والأعمال", "Impact and business")]];
  return (
    <div className="site">
      <section className="s-hero"><header><a href="./" className="brand"><Eye size={38} /><b>{L("بصيرة", "Baseera")}</b></a><nav><a href="#post">{L("كيف تقرأ", "How it reads")}</a><a href="#tools">{L("الأدوات", "Tools")}</a><a href="#team">{L("الفريق", "Team")}</a><button lang={en ? "ar" : "en"} onClick={swap}>{en ? "العربية" : "English"}</button></nav></header>
        <div className="s-in"><div className="s-text"><div ref={eye}><Eye size={132} look={look} /></div><h1>{L("انظر مرتين قبل أن تنشر.", "Look twice before you share.")}</h1><p>{L("تطبيق يريك الكلمات التي تدفعك، وما يمكن التأكد منه، وما ينقص الخبر. والقرار لك.", "An app that shows the words that push you, what can be checked, and what is missing. You decide.")}</p>
          <div className="row"><a className="light" href={APK}><Icon n="android-logo" fill />{L("نزّل لأندرويد", "Get it for Android")}</a><a className="ghost" href="./?app">{L("افتحه في المتصفح", "Open it here")}</a></div>
          <p className="prize"><Icon n="trophy" duo />{L("المرتبة الأولى، هاكاثون VirtuallyEDU الدولي، Erasmus+", "First place, VirtuallyEDU international hackathon, Erasmus+")}</p></div>
          <div className="phone"><iframe ref={frame} src="./?app" title={L("تطبيق بصيرة، يعمل هنا", "The Baseera app, running here")} /></div></div></section>
      <section className="s-read" id="post"><div><h2>{L("اضغط على كلمة ملوّنة", "Press a marked word")}</h2><div className="thumbs" role="group" aria-label={L("المنشورات", "Posts")}>{POSTS.slice(0, 5).map((p, i) => <button key={p.id} aria-pressed={i === n} aria-label={`${i + 1}`} onClick={() => { setN(i); setOn(0); }}>{p.img ? <img src={p.img} alt="" /> : i + 1}</button>)}</div></div>
        <article className="paper" key={n}>{post.img && <img src={post.img} alt="" />}<Marked text={text} marks={r.marks} on={on} onPick={setOn} /></article>
        <div className="why" aria-live="polite">{t && <><span className="orb"><Icon n={t.icon} duo /></span><div key={on}><b>{L(t.ar, t.en)}</b><p>{L(t.whyAr, t.whyEn)}</p></div></>}</div></section>
      <section className="s-tools" id="tools"><h2>{L("قبل النشر، وبعده", "Before you share, and after")}</h2><div>
        <article className="big"><img src={`./img/app-photo-${en ? "en" : "ar"}.webp`} alt={L("شاشة الصورة في التطبيق", "The app's photo screen")} loading="lazy" /><div><Icon n="camera" duo /><h3>{L("صورتك تقول أكثر مما ترى", "Your photo says more than you see")}</h3><p>{L("بصيرة تكشف المكان والوقت المخفيين في الملف، تغطي الوجوه، وتعطيك نسخة نظيفة. كل هذا على جهازك.", "Baseera shows the place and time hidden in the file, covers faces, and gives you a clean copy. All on your device.")}</p></div></article>
        <article><Icon n="target" duo /><h3>{L("درّب عينك", "Train your eye")}</h3><p>{L("ثمانية منشورات مخترعة. خمّن الحيلة ثم شاهد الكلمات.", "Eight invented posts. Guess the trick, then see the words.")}</p></article>
        <article><Icon n="hourglass-medium" duo /><h3>{L("عشرون ثانية", "Twenty seconds")}</h3><p>{L("وقت قصير ليهدأ الشعور الأول قبل القرار.", "A short wait for the first feeling to settle.")}</p></article>
        <article className="dark"><Icon n="scales" duo /><h3>{L("لا حكم ولا نقاط", "No verdict, no score")}</h3><p>{L("بصيرة لا تقول صحيح أو كاذب. والذكاء الاصطناعي لا يستطيع اختراع اقتباس: كل كلمة ملوّنة موجودة في منشورك.", "Baseera never says true or false. And its AI cannot invent a quote: every marked word is in your post.")}</p></article></div></section>
      <section className="s-team" id="team"><h2>{L("خمسة طلاب من خمسة بلدان", "Five students, five countries")}</h2><ul>{team.map(([name, where, role]) => <li key={name}>{name === "Fotini" ? <i className="face" aria-hidden="true">F</i> : <img className="face" src={`./img/team/${name.toLowerCase()}.webp`} alt="" width="112" height="112" loading="lazy" />}<b lang="en">{name}</b><span>{where}</span><small>{role}</small></li>)}</ul></section>
      <footer><Eye size={34} /><p>{L("تعليم العقول أن تشك، لا الآلات أن تقرر.", "Teaching minds to doubt, not machines to decide.")}</p><a href={REPO}><Icon n="github-logo" />{L("الكود", "Source")}</a><a href="./img/credits.txt">{L("مصادر الصور", "Photo credits")}</a></footer>
    </div>
  );
}
