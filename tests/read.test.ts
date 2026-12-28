import { describe, expect, it } from "vitest";
import { findMissing, locate, merge, read } from "../src/core/read";
import { readExif } from "../src/core/photo";
import { POSTS } from "../src/core/samples";

describe("reading a post", () => {
  for (const p of POSTS) for (const lang of ["en", "ar"] as const) it(`finds the main technique: ${p.id}, ${lang}`, () => { const r = read(p[lang]); expect(r.marks.map((m) => m.tech)).toContain(p.main); });
  it("leaves a calm, sourced notice alone", () => { for (const t of ["The library is closed on Monday 4 May 2026 for repairs. Details: https://library.example.org", "المكتبة مغلقة يوم الاثنين 4 مايو 2026 للصيانة. التفاصيل على www.example.org", "La bibliothèque sera fermée le lundi 4 mai 2026."]) expect(read(t).marks).toEqual([]); });
  it("never overlaps two marks and keeps them inside the text", () => { for (const p of POSTS) { let end = 0; for (const m of read(p.en).marks) { expect(m.from).toBeGreaterThanOrEqual(end); end = m.to; } expect(end).toBeLessThanOrEqual(p.en.length); } });
  it("finds a claim to check and drops the shouting from the search", () => { const c = read(POSTS[0].en).claims[0]; expect(c.quote).toContain("14 cities"); expect(c.search).not.toContain("URGENT"); });
  it("sees what is missing", () => { expect(findMissing(POSTS[4].en)).toEqual(["source", "date", "author"]); expect(findMissing("Said Karim Belaid on 3/4/2026, https://a.org")).toEqual([]); });
  it("asks three questions, always", () => { expect(read("Hello there, this is a normal text.").questions).toHaveLength(3); });
});
describe("the AI's reading", () => {
  const text = POSTS[2].en, base = read(text);
  it("keeps only words that are in the post", () => { const { reading, dropped } = merge(text, base, { marks: [{ quote: "My neighbour stopped", technique: "authority", why: "One person is not a study." }, { quote: "the president said", technique: "authority" }, { quote: "Garlic", technique: "lie" }], claims: [{ quote: "cures diabetes in 7 days" }, { quote: "invented" }], questions: ["Who measured this?"] }); expect(dropped).toBe(3); expect(reading.marks.filter((m) => m.ai)).toHaveLength(1); expect(reading.claims).toHaveLength(1); expect(reading.questions).toHaveLength(1); });
  it("matches other quote marks and letter case", () => { expect(locate("He said “It’s Over” today", "\"it's over\"")).toEqual([8, 19]); });
  it("survives an empty answer", () => { expect(merge(text, base, {}).reading).toEqual(base); });
});
describe("photo data", () => {
  /* A tiny JPEG header with a GPS block, built by hand: 36°45'36" N, 3°3'0" E, camera "ACME X1". */
  const jpeg = () => { const t = new DataView(new ArrayBuffer(220)), w = (o: number, ...v: [number, number][]) => v.forEach(([n, x]) => { if (n === 2) t.setUint16(o, x, true); else t.setUint32(o, x, true); o += n; }), s = (o: number, x: string) => [...x].forEach((c, i) => t.setUint8(o + i, c.charCodeAt(0)));
    s(0, "II"); w(2, [2, 42], [4, 8], [2, 2], [2, 0x110], [2, 2], [4, 8], [4, 60], [2, 0x8825], [2, 4], [4, 1], [4, 70], [4, 0]); s(60, "ACME X1");
    w(70, [2, 4], [2, 1], [2, 2], [4, 2], [4, 0x4e], [2, 2], [2, 5], [4, 3], [4, 130], [2, 3], [2, 2], [4, 2], [4, 0x45], [2, 4], [2, 5], [4, 3], [4, 160]); w(130, [4, 36], [4, 1], [4, 45], [4, 1], [4, 36], [4, 1]); w(160, [4, 3], [4, 1], [4, 3], [4, 1], [4, 0], [4, 1]);
    const out = new Uint8Array(12 + 220); out.set([0xff, 0xd8, 0xff, 0xe1, 0, 228, 0x45, 0x78, 0x69, 0x66, 0, 0]); out.set(new Uint8Array(t.buffer), 12); return out.buffer; };
  it("reads where it was taken and with what", () => { const f = readExif(jpeg()); expect(f.camera).toBe("ACME X1"); expect(f.lat).toBeCloseTo(36.76, 3); expect(f.lon).toBeCloseTo(3.05, 3); });
  it("says nothing about files without data", () => { expect(readExif(new ArrayBuffer(4))).toEqual({}); expect(readExif(new Uint8Array([0xff, 0xd8, 0xff, 0xd9, 0, 0, 0, 0, 0, 0, 0, 0, 0]).buffer)).toEqual({}); });
});
