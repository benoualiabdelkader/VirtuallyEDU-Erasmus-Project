import { technique } from "../core/techniques";
import { online, useMe } from "../cloud/client";
import { useSaving } from "../cloud/sync";
import { L } from "../i18n";
import { put, say, useApp } from "../state";
import { Icon } from "./kit";

/** Where the record lives, in one line, and the way to change it. */
function Kept() { const me = useMe(), saving = useSaving(); if (!online) return null; return <div className="kept"><Icon n={me ? "cloud-check" : "device-mobile"} duo /><p>{!me ? L("سجلّك على هذا الجهاز وحده.", "Your record is on this device only.") : saving === "saved" ? L("محفوظ في حسابك.", "Saved in your account.") : saving === "saving" ? L("نحفظ", "Saving") : L("لم يُحفظ كله بعد.", "Not all saved yet.")}</p><button className="link" onClick={() => put({ account: true })}>{me ? L("حسابي", "My account") : L("احفظه في حساب", "Keep it in an account")}</button></div>; }
export function Journal() {
  const { en, entries, played } = useApp(), week = entries.filter((e) => e.at > Date.now() - 7 * 864e5), done = entries.filter((e) => e.decision), held = done.filter((e) => e.decision !== "shared").length;
  const seen = new Map<string, number>(); entries.forEach((e) => new Set(e.reading.marks.map((m) => m.tech)).forEach((t) => seen.set(t, (seen.get(t) ?? 0) + 1))); const top = [...seen].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const when = new Intl.DateTimeFormat(en ? "en-GB" : "ar-DZ", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), word = { shared: L("نشرته", "Shared"), check: L("للتأكد", "To check"), kept: L("لم تنشره", "Not shared") };
  if (!entries.length) return <main className="wrap journal"><h1>{L("سجلّك", "Your record")}</h1><p className="lead">{L("هنا تجد ما قرأته وما قررته، على هذا الجهاز أو في حسابك.", "What you read and decided appears here.")}</p><Kept /><button className="act" onClick={() => put({ tab: "check" })}>{L("اقرأ منشورا", "Read a post")}</button></main>;
  return (
    <main className="wrap journal"><h1>{L("سجلّك", "Your record")}</h1><Kept />
      <dl className="stats"><div><dt>{L("هذا الأسبوع", "This week")}</dt><dd>{week.length}</dd></div><div><dt>{L("لم تنشرها فورا", "Not shared at once")}</dt><dd>{held}<small> {L("من", "of")} {done.length}</small></dd></div><div><dt>{L("إجابات صحيحة في التدريب", "Right answers in practice")}</dt><dd>{played.right}<small> {L("من", "of")} {played.total}</small></dd></div></dl>
      {top.length > 0 && <section><h2>{L("ما يصادفك أكثر", "What you meet most")}</h2><ul className="bars">{top.map(([id, n]) => { const t = technique(id)!; return <li key={id}><span>{L(t.ar, t.en)}</span><i style={{ width: `${(n / top[0][1]) * 100}%` }} /><b>{n}</b></li>; })}</ul></section>}
      <section><h2>{L("ما قرأته", "What you read")}</h2><ul className="log">{entries.map((e) => <li key={e.id}><button className="open" onClick={() => put({ tab: "check", open: e.id })}><span dir="auto">{e.text}</span><small>{when.format(e.at)}{e.decision && <b className={e.decision}>{word[e.decision]}</b>}</small></button><button className="ico" aria-label={L("احذف", "Delete")} onClick={() => { const old = entries; put({ entries: entries.filter((x) => x.id !== e.id) }); say(L("حُذف.", "Deleted."), () => put({ entries: old, msg: null })); }}><Icon n="trash" /></button></li>)}</ul></section>
      <button className="link" onClick={() => { const old = entries; put({ entries: [] }); say(L("مُسح السجل.", "Record cleared."), () => put({ entries: old, msg: null })); }}>{L("امسح السجل كله", "Clear the whole record")}</button>
    </main>
  );
}
