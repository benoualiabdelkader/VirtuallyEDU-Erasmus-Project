import { TECHNIQUES, technique, type TechId } from "./techniques";

export interface Mark { from: number; to: number; tech: TechId; why?: string; ai?: boolean }
export interface Claim { quote: string; search: string }
export type Missing = "source" | "date" | "author";
export interface Reading { marks: Mark[]; claims: Claim[]; missing: Missing[]; questions: { id: string; text?: string }[] }

/** Drops marks that overlap an earlier or longer one. */
export function tidy(marks: Mark[]): Mark[] {
  const out: Mark[] = [];
  for (const m of [...marks].sort((a, b) => a.from - b.from || b.to - a.to)) if (m.to > m.from && (!out.length || m.from >= out[out.length - 1].to)) out.push(m);
  return out;
}
export function findMarks(text: string): Mark[] {
  const all: Mark[] = [];
  for (const t of TECHNIQUES) for (const re of t.re) for (const m of text.matchAll(re)) all.push({ from: m.index, to: m.index + m[0].trimEnd().length, tech: t.id });
  return tidy(all);
}
const sentences = (text: string) => text.split(/(?<=[.!?؟!。\n])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 14);
/** A sentence can be checked when it states a number, a cause or an event, and not only an opinion or an order. */
const CHECKABLE = /\d|[٠-٩]|(?<!\p{L})(?:causes?|cured?|kill(?:s|ed)?|banned|died|discovered|announced|increased?|decreased?|proven?|contains?|invented|arrested|provoque|contient|interdit|يسبب|يحتوي|اكتشف|أعلنت?|منعت?|توفي|يعالج|يشفي|ارتفع|انخفض)(?!\p{L})/iu;
/** Words worth searching: the loaded ones are left out, so the search does not repeat the post's own tone. */
export function searchWords(sentence: string): string {
  const cut = findMarks(sentence).filter((m) => ["shout", "chain", "urgency"].includes(m.tech)).reverse().reduce((s, m) => s.slice(0, m.from) + " " + s.slice(m.to), sentence);
  return cut.replace(/https?:\S+/g, " ").replace(/[^\p{L}\p{N}%\s'’-]/gu, " ").split(/\s+/).filter((w) => w.length > 2 || /\d/.test(w)).slice(0, 12).join(" ");
}
export function findClaims(text: string): Claim[] {
  return sentences(text).filter((s) => CHECKABLE.test(s)).map((quote) => ({ quote, search: searchWords(quote) })).filter((c) => c.search.split(" ").length >= 3).slice(0, 4);
}
export function findMissing(text: string): Missing[] {
  const out: Missing[] = [];
  if (!/https?:\/\/|www\.|doi|\b[a-z0-9-]+\.(?:com|org|net|gov|edu|dz|fr)\b/i.test(text)) out.push("source");
  if (!/\b(?:19|20)\d{2}\b|\d{1,2}[/.-]\d{1,2}|january|february|march|april|june|july|august|september|october|november|december|janvier|février|avril|juin|juillet|août|septembre|octobre|novembre|décembre|جانفي|فيفري|مارس|أفريل|جوان|جويلية|يناير|فبراير|أبريل|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر/i.test(text)) out.push("date");
  if (!/(?:^|\s)(?:by|par|بقلم|الدكتور|dr\.?|prof\.?|said|told)\s+\p{Lu}?\p{L}+/iu.test(text)) out.push("author");
  return out;
}
/** Questions that fit what was found. The words are in i18n so that they follow the language. */
export function pickQuestions(marks: Mark[], claims: Claim[], missing: Missing[]): { id: string }[] {
  const count = new Map<string, number>(); marks.forEach((m) => count.set(m.tech, (count.get(m.tech) ?? 0) + 1));
  const order = [...count].sort((a, b) => b[1] - a[1]).map(([id]) => id).filter((id) => id !== "shout");
  return [...new Set([...order.slice(0, 2), ...(claims.length && missing.includes("source") ? ["source"] : []), "feel", "who", "source"])].slice(0, 3).map((id) => ({ id }));
}
export function read(text: string): Reading { const marks = findMarks(text), claims = findClaims(text), missing = findMissing(text); return { marks, claims, missing, questions: pickQuestions(marks, claims, missing) }; }

const flat = (s: string) => s.replace(/[“”«»"]/g, '"').replace(/[’‘]/g, "'").toLowerCase();
/** Where a quote stands in the text, or null. The AI may only point at words that are really there. */
export function locate(text: string, quote: string): [number, number] | null { const q = quote.trim(); if (q.length < 2) return null; const i = flat(text).indexOf(flat(q)); return i < 0 ? null : [i, i + q.length]; }
export interface AiReading { marks?: { quote?: string; technique?: string; why?: string }[]; claims?: { quote?: string; search?: string }[]; questions?: string[] }
/** Adds the AI's reading to ours. Quotes that are not in the text are thrown away; `dropped` counts them. */
export function merge(text: string, base: Reading, ai: AiReading): { reading: Reading; dropped: number } {
  let dropped = 0; const marks: Mark[] = [], claims: Claim[] = [];
  for (const m of ai.marks ?? []) { const at = locate(text, String(m.quote ?? "")); if (!at || !technique(String(m.technique)) || at[1] - at[0] > 160) { dropped++; continue; } marks.push({ from: at[0], to: at[1], tech: m.technique as TechId, why: String(m.why ?? "").slice(0, 220) || undefined, ai: true }); }
  for (const c of ai.claims ?? []) { if (!locate(text, String(c.quote ?? ""))) { dropped++; continue; } claims.push({ quote: String(c.quote).trim(), search: String(c.search || searchWords(String(c.quote))).slice(0, 120) }); }
  const questions = (ai.questions ?? []).map((q) => String(q).trim()).filter((q) => q.length > 8 && q.length < 260).slice(0, 3).map((text, i) => ({ id: "ai" + i, text }));
  /* Our own marks stay unless the AI marked the same words with an explanation. */
  const free = base.marks.filter((b) => !marks.some((m) => m.from < b.to && b.from < m.to));
  return { reading: { ...base, marks: tidy([...marks, ...free]), claims: (claims.length ? claims : base.claims).slice(0, 4), questions: questions.length ? questions : base.questions }, dropped };
}

/** Real searches on public sites. Nothing is claimed about what they will find. */
export function places(search: string, ar: boolean): { name: string; url: string }[] {
  const q = encodeURIComponent, g = (s: string) => `https://www.google.com/search?q=${q(s)}`;
  return [
    { name: "Fact Check Explorer", url: `https://toolbox.google.com/factcheck/explorer/search/${q(search)};hl=${ar ? "ar" : "en"}` },
    ar ? { name: "مسبار، فتبيّنوا", url: g(`${search} (site:misbar.com OR site:fatabyyano.net)`) } : { name: "Reuters, AP, Snopes", url: g(`${search} (site:reuters.com OR site:apnews.com OR site:snopes.com)`) },
    { name: ar ? "بحث عام" : "Web search", url: g(search) },
  ];
}
