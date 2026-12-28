import type { Mark } from "../core/read";
import { technique } from "../core/techniques";
import { L } from "../i18n";

/** The post, with the marked words underlined. */
export function Marked({ text, marks, on, onPick }: { text: string; marks: Mark[]; on?: number | null; onPick?: (i: number) => void }) {
  const out = []; let at = 0;
  marks.forEach((m, i) => { const t = technique(m.tech)!, words = text.slice(m.from, m.to); out.push(text.slice(at, m.from)); out.push(onPick ? <button key={i} type="button" className="mark" aria-pressed={on === i} title={L(t.ar, t.en)} onClick={() => onPick(i)}>{words}</button> : <mark key={i} title={L(t.ar, t.en)}>{words}</mark>); at = m.to; }); out.push(text.slice(at));
  return <p className="post" dir="auto">{out}</p>;
}
