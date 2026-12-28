import { useEffect, useState } from "react";
import { AiError, aiReady, loadAi } from "../ai";
import { deepen } from "../core/coach";
import { places, type Missing } from "../core/read";
import { technique } from "../core/techniques";
import { L, QUESTIONS } from "../i18n";
import { change, put, say, useApp, type Decision, type Entry } from "../state";
import { failed } from "./AiDialog";
import { Icon } from "./kit";
import { Marked } from "./Marked";

const PAUSE = 20;
export function Reading({ entry: e }: { entry: Entry }) {
  const { en } = useApp(), r = e.reading, [on, setOn] = useState<number | null>(r.marks.length ? 0 : null), [left, setLeft] = useState(e.decision ? 0 : PAUSE), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  const count = new Map<string, number>(); r.marks.forEach((m) => count.set(m.tech, (count.get(m.tech) ?? 0) + 1));
  const mark = on === null ? undefined : r.marks[on], tech = mark && technique(mark.tech)!, missing: Record<Missing, string> = { source: L("لا رابط ولا مصدر", "No link or source"), date: L("لا تاريخ", "No date"), author: L("لا اسم للكاتب أو للشاهد", "No name of a writer or witness") };
  const closer = async () => { const ai = loadAi(); if (!aiReady(ai)) { put({ ai: true }); return; } setBusy(true); setErr(""); try { const { reading } = await deepen(ai, e.text, r, en); change(e.id, { reading, ai: true }); setOn(reading.marks.length ? 0 : null); } catch (x) { setErr(failed(x instanceof AiError ? x.kind : "bad")); } setBusy(false); };
  const decide = (d: Decision) => { change(e.id, { decision: d, seconds: Math.round((Date.now() - e.at) / 1000) }); say(d === "shared" ? L("قرارك، بعد نظرة ثانية.", "Your decision, after a second look.") : d === "check" ? L("سجلناه: ستتأكد أولا.", "Noted: you will check first.") : L("لم تنشره. سجلناه.", "Not shared. Noted.")); };
  const options: [Decision, string, string][] = [["check", L("سأتأكد أولا", "I'll check first"), "magnifying-glass"], ["kept", L("لن أنشره", "I won't share it"), "hand-palm"], ["shared", L("سأنشره", "I'll share it"), "share-fat"]];
  return (
    <main className="wrap reading">
      <button className="link back" onClick={() => put({ open: null })}><Icon n={en ? "arrow-left" : "arrow-right"} />{L("منشور آخر", "Another post")}</button>
      <h1>{r.marks.length ? L("هذه الكلمات تدفعك", "These words push you") : L("لم نجد كلمات تدفعك", "No pushing words found")}</h1>
      <div className="paper">{e.img && <img src={e.img} alt="" />}<Marked text={e.text} marks={r.marks} on={on} onPick={setOn} /></div>
      {tech && <div className="why" aria-live="polite"><span className="orb"><Icon n={tech.icon} duo /></span><div key={on}><b>{L(tech.ar, tech.en)}</b><p>{mark!.why ?? L(tech.whyAr, tech.whyEn)}</p></div></div>}
      {!r.marks.length && <p className="lead">{L("هذا لا يعني أن الخبر صحيح. انظر إلى ما يمكن التأكد منه.", "That does not make it true. Look at what can be checked.")}</p>}
      <div className="duo">
        <section className="red"><h2><Icon n="heartbeat" duo />{L("ما يريدك أن تشعر به", "What it wants you to feel")}</h2>{count.size ? <ul>{[...count].sort((a, b) => b[1] - a[1]).map(([id, n]) => { const t = technique(id)!; return <li key={id}><button onClick={() => { const all = r.marks.map((m, i) => (m.tech === id ? i : -1)).filter((i) => i >= 0); setOn(all[(all.indexOf(on ?? -1) + 1) % all.length]); }}><Icon n={t.icon} fill /><span>{L(t.ar, t.en)}</span><b>{n}</b></button></li>; })}</ul> : <p>{L("لا شيء واضح.", "Nothing obvious.")}</p>}</section>
        <section className="green"><h2><Icon n="magnifying-glass" duo />{L("ما يمكن التأكد منه", "What can be checked")}</h2>{r.claims.length ? <ul className="claims">{r.claims.map((c, i) => <li key={i}><p dir="auto">{c.quote}</p><div>{places(c.search, !en).map((p) => <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer">{p.name}<Icon n="arrow-up-right" /></a>)}</div></li>)}</ul> : <p>{L("لا توجد معلومة محددة يمكن البحث عنها. هذا بحد ذاته ملاحظة.", "There is no precise fact to look up. That is worth noticing.")}</p>}</section>
      </div>
      {r.missing.length > 0 && <section><h2>{L("ما ينقصه", "What is missing")}</h2><ul className="missing">{r.missing.map((m) => <li key={m}><Icon n={{ source: "link-break", date: "calendar-x", author: "user-minus" }[m]} />{missing[m]}</li>)}</ul></section>}
      <section><h2>{L("اسأل نفسك", "Ask yourself")}</h2>
        <div className="asks">{r.questions.map((q) => <label key={q.id}><span dir="auto">{q.text ?? L(...(QUESTIONS[q.id] ?? QUESTIONS.who))}</span><textarea rows={2} dir="auto" value={e.answers[q.id] ?? ""} onChange={(x) => change(e.id, { answers: { ...e.answers, [q.id]: x.target.value } })} aria-label={q.text ?? L(...(QUESTIONS[q.id] ?? QUESTIONS.who))} /></label>)}</div>
        {!e.ai && <div className="row"><button className="quiet" disabled={busy} onClick={closer}><Icon n="chat-teardrop-text" />{busy ? L("يقرأ منشورك", "Reading your post") : L("أسئلة عن هذا المنشور بالذات", "Questions about this very post")}</button><span className="hint">{L("بالذكاء الاصطناعي. لا يقول صحيح أو كاذب.", "With AI. It never says true or false.")}</span></div>}{err && <p className="redtext" role="alert">{err}</p>}</section>
      <section className="decide"><h2>{e.decision ? L("قرارك", "Your decision") : left > 0 ? L("خذ وقتك", "Take your time") : L("ماذا قررت؟", "What will you do?")}</h2>
        {!e.decision && left > 0 ? <div className="pause"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" pathLength="100" style={{ strokeDashoffset: (left / PAUSE) * 100 }} /></svg><b role="timer">{left}</b><p>{L("عشرون ثانية تكفي ليهدأ الشعور الأول.", "Twenty seconds let the first feeling settle.")}</p><button className="link" onClick={() => setLeft(0)}>{L("أنا جاهز", "I'm ready")}</button></div>
          : <div className="choices">{options.map(([d, name, icon]) => <button key={d} aria-pressed={e.decision === d} onClick={() => decide(d)}><Icon n={icon} fill={e.decision === d} />{name}</button>)}</div>}</section>
    </main>
  );
}
