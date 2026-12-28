import { useMemo, useState } from "react";
import { read } from "../core/read";
import { POSTS } from "../core/samples";
import { TECHNIQUES, technique, type TechId } from "../core/techniques";
import { L } from "../i18n";
import { get, put, useApp } from "../state";
import { Marked } from "./Marked";
import { Icon } from "./kit";

const mix = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export function Practice() {
  const { en, played } = useApp(), [round, setRound] = useState(0), order = useMemo(() => mix(POSTS), [round]), [i, setI] = useState(0), [pick, setPick] = useState<TechId | null>(null), [right, setRight] = useState(0), p = order[i];
  const options = useMemo(() => (p ? mix([p.main, ...mix(TECHNIQUES.map((t) => t.id).filter((t) => t !== p.main && !p.others.includes(t))).slice(0, 3)]) : []), [p]);
  const answer = (t: TechId) => { if (pick) return; setPick(t); const ok = t === p.main; if (ok) setRight(right + 1); put({ played: { right: get().played.right + (ok ? 1 : 0), total: get().played.total + 1 } }); };
  if (!p) return <main className="wrap practice result"><span className="orb"><Icon n={right > order.length / 2 ? "medal" : "eye"} duo /></span><h1>{L(`${right} من ${order.length}`, `${right} of ${order.length}`)}</h1><p className="lead">{right === order.length ? L("عينك مدرّبة. جرّبها على منشور حقيقي.", "Your eye is trained. Try it on a real post.") : L("العب مرة ثانية: الترتيب يتغير.", "Play again: the order changes.")}</p><div className="row"><button className="act" onClick={() => { setRound(round + 1); setI(0); setRight(0); setPick(null); }}>{L("مرة ثانية", "Play again")}</button><button className="quiet" onClick={() => put({ tab: "check" })}>{L("اقرأ منشورا", "Read a post")}</button></div></main>;
  const text = en ? p.en : p.ar, t = technique(p.main)!;
  return (
    <main className="wrap practice"><h1>{L("بماذا يدفعك هذا المنشور؟", "How does this post push you?")}</h1>
      <div className="progress" role="img" aria-label={`${i + 1} / ${order.length}`}>{order.map((_, k) => <span key={k} className={k < i ? "done" : k === i ? "now" : ""} />)}</div>
      <div className="paper">{p.img && <img src={p.img} alt="" />}{pick ? <Marked text={text} marks={read(text).marks.filter((m) => m.tech === p.main)} /> : <p className="post" dir="auto">{text}</p>}</div>
      <div className="options">{options.map((id) => { const o = technique(id)!; return <button key={id} disabled={!!pick} className={!pick ? "" : id === p.main ? "right" : id === pick ? "wrong" : ""} onClick={() => answer(id)}><Icon n={pick && id === p.main ? "check-circle" : pick === id ? "x-circle" : o.icon} fill />{L(o.ar, o.en)}</button>; })}</div>
      {pick && <div className="after" aria-live="polite"><p><b>{pick === p.main ? L("صحيح.", "Yes.") : L(`هنا الأقوى هو: ${t.ar}.`, `The strongest here is: ${t.en}.`)}</b> {L(t.whyAr, t.whyEn)}</p><button className="act" autoFocus onClick={() => { setPick(null); setI(i + 1); }}>{i + 1 < order.length ? L("التالي", "Next") : L("النتيجة", "Result")}</button></div>}
      {!pick && played.total > 0 && <p className="hint">{L(`منذ البداية: ${played.right} صحيحة من ${played.total}`, `So far: ${played.right} right out of ${played.total}`)}</p>}
    </main>
  );
}
