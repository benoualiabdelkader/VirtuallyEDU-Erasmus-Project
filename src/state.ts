import { useSyncExternalStore } from "react";
import type { Reading } from "./core/read";
export type Decision = "shared" | "check" | "kept";
export interface Entry { id: string; img?: string; at: number; text: string; reading: Reading; answers: Record<string, string>; decision?: Decision; seconds?: number; ai?: boolean }
export type Tab = "check" | "photo" | "practice" | "journal";
interface State { en: boolean; seen: boolean; tab: Tab; open: string | null; entries: Entry[]; played: { right: number; total: number }; ai: boolean; account: boolean; msg: { text: string; undo?: () => void } | null }
const KEY = "baseera.v2", saved = (): Partial<State> => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } }, old = saved();
let state: State = { en: old.en ?? !/^ar/.test(navigator.language), seen: old.seen ?? false, tab: "check", open: null, entries: old.entries ?? [], played: old.played ?? { right: 0, total: 0 }, ai: false, account: false, msg: null };
const subs = new Set<() => void>(); export const get = () => state;
export function put(p: Partial<State>) { state = { ...state, ...p }; if (state.entries.length > 900) state.entries = state.entries.slice(0, 900); if (p.entries || p.en !== undefined || p.played || p.seen !== undefined) try { const { en, seen, entries, played } = state; localStorage.setItem(KEY, JSON.stringify({ en, seen, entries, played })); } catch { /* storage is off: the app still works */ } subs.forEach((f) => f()); }
export const watch = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useApp = () => useSyncExternalStore(watch, get);
export const change = (id: string, p: Partial<Entry>) => put({ entries: state.entries.map((e) => (e.id === id ? { ...e, ...p } : e)) });
let timer = 0; export function say(text: string, undo?: () => void) { clearTimeout(timer); put({ msg: { text, undo } }); timer = window.setTimeout(() => put({ msg: null }), 6000); }
