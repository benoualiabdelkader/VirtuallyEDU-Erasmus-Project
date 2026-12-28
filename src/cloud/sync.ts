/* Keeps this device and the account equal. Works offline: changes wait here and leave when the connection is back. */
import { useSyncExternalStore } from "react";
import { call, CloudError, getMe, online, signOut, watchMe } from "./client";

export type Bag = Record<string, unknown>; // "kind/id" to the thing itself
export interface Memory { user: string; at: number; base: Record<string, string> }
export interface Row { kind: string; id: string; data: unknown }
/** Same text for the same content: the database gives keys back in another order. */
const text = (x: unknown): string => Array.isArray(x) ? `[${x.map((v) => text(v ?? null)).join()}]` : x && typeof x === "object" ? `{${Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => JSON.stringify(k) + ":" + text(v)).join()}}` : JSON.stringify(x) ?? "null";
export function mark(x: unknown) { const t = text(x); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36); }
const row = (key: string, data: unknown): Row => { const i = key.indexOf("/"); return { kind: key.slice(0, i), id: key.slice(i + 1), data }; };
/** What this device has to tell the account. Deleted things leave as null. */
export const changes = (bag: Bag, m: Memory): Row[] => [...Object.keys(bag).filter((k) => mark(bag[k]) !== m.base[k]).map((k) => row(k, bag[k])), ...Object.keys(m.base).filter((k) => !(k in bag)).map((k) => row(k, null))];
/** Takes the account's news in. Something edited here since the question was asked is left alone, and leaves next time. */
export function take(bag: Bag, m: Memory, sent: Row[], news: { at: number; items: Row[] }): { bag: Bag; memory: Memory; changed: boolean } {
  const base = { ...m.base }, out = { ...bag }; let changed = false;
  for (const s of sent) { const k = `${s.kind}/${s.id}`; if (s.data === null) delete base[k]; else base[k] = mark(s.data); }
  for (const n of news.items) {
    const k = `${n.kind}/${n.id}`, touched = k in bag ? mark(bag[k]) !== m.base[k] : k in m.base; if (touched) continue;
    if (n.data === null) { if (k in out) { delete out[k]; changed = true; } delete base[k]; } else { if (!(k in out) || mark(out[k]) !== mark(n.data)) { out[k] = n.data; changed = true; } base[k] = mark(n.data); }
  }
  return { bag: out, memory: { ...m, at: Math.max(m.at, news.at), base }, changed };
}

export interface Shelf { /** what this device holds now */ read: () => Bag; /** replaces it */ write: (b: Bag) => void; /** calls back on every change */ watch: (f: () => void) => void }
export type Saving = "off" | "saving" | "saved" | "offline" | "full" | "bad";
const KEY = "baseera.sync"; let shelf: Shelf | null = null, saving: Saving = "off", timer = 0, running: Promise<boolean> | null = null, writing = false; const subs = new Set<() => void>();
const show = (s: Saving) => { if (s !== saving) { saving = s; subs.forEach((f) => f()); } };
export const useSaving = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => saving);
const recall = (user: string): Memory => { try { const m = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (m?.user === user) return m; if (m?.user && shelf) put({}); } catch { /* start again */ } return { user, at: 0, base: {} }; };
const keep = (m: Memory) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* the next sync asks again */ } };
const put = (b: Bag) => { writing = true; try { shelf!.write(b); } finally { writing = false; } };

async function round(): Promise<boolean> {
  const me = getMe(); if (!me || me.guest || !shelf) return false; show("saving");
  try {
    let m = recall(me.id); for (let i = 0; i < 50; i++) {
      const all = changes(shelf.read(), m), sent: Row[] = []; let size = 0; for (const c of all) { size += JSON.stringify(c).length; if (sent.length && (size > 2e6 || sent.length >= 100)) break; sent.push(c); }
      const news = await call<{ at: number; items: Row[] }>("sync", { since: m.at, changes: sent }); if (getMe()?.id !== me.id) return false;
      const t = take(shelf.read(), m, sent, news); if (t.changed) put(t.bag); keep((m = t.memory)); if (all.length === sent.length) break;
    }
    show("saved"); return !changes(shelf.read(), m).length;
  } catch (e) { const k = e instanceof CloudError ? e.kind : "bad"; if (!(e instanceof CloudError)) console.error(e); show(k === "offline" ? "offline" : k === "full" ? "full" : "bad"); return false; }
}
export const syncNow = (): Promise<boolean> => (running ??= round().finally(() => { running = null; }));
const soon = (ms = 1200) => { clearTimeout(timer); timer = window.setTimeout(() => { if (running) soon(400); else void syncNow(); }, ms); };
export function startSync(s: Shelf) {
  if (!online || shelf) return; shelf = s; let last = ""; const who = () => { const m = getMe(), id = m && !m.guest ? m.id : ""; if (id !== last) { last = id; if (id) soon(0); else show("off"); } };
  s.watch(() => { if (!writing && last) soon(); }); watchMe(who); who();
  addEventListener("online", () => last && soon(0)); document.addEventListener("visibilitychange", () => last && soon(0)); setInterval(() => last && document.visibilityState === "visible" && soon(0), 45000);
}
/** Signs out and empties this device. Refuses while something here is not in the account yet. */
export async function leave(): Promise<boolean> { if (running) await running; if (!(await syncNow())) return false; put({}); localStorage.removeItem(KEY); await signOut(); return true; }
/** Deletes everything in the account and on this device. */
export async function eraseAll() { if (running) await running; await call("erase"); put({}); localStorage.removeItem(KEY); await signOut(); }
