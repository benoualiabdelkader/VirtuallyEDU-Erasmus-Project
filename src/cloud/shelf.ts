/* What Baseera saves to the account: the posts read, with their decisions, and the practice count. */
import { get, put, watch, type Entry } from "../state";
import type { Bag, Shelf } from "./sync";
type Played = { right: number; total: number };
export const pack = (s: { entries: Entry[]; played: Played }): Bag => ({ ...Object.fromEntries(s.entries.map((e) => ["entry/" + e.id, e])), ...(s.played.total ? { "practice/me": s.played } : {}) });
export const unpack = (b: Bag): { entries: Entry[]; played: Played } => ({ entries: Object.entries(b).filter(([k]) => k.startsWith("entry/")).map(([, v]) => v as Entry).sort((x, y) => y.at - x.at), played: (b["practice/me"] as Played | undefined) ?? { right: 0, total: 0 } });
export const shelf: Shelf = { read: () => pack(get()), write: (b) => put(unpack(b)), watch: (f) => watch(f) };
