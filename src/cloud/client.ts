/* The only file that knows where the server is. Without its two settings the app runs as before, on this device alone. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

const URL_ = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, ""), KEY = import.meta.env.VITE_SUPABASE_KEY as string | undefined;
export const online = !!(URL_ && KEY);
/** Set when the server can send emails: only then can a password be reset. */
export const mail = import.meta.env.VITE_ACCOUNT_MAIL === "1";
export const hostedAi = online && import.meta.env.VITE_ACCOUNT_AI === "1" ? `${URL_}/functions/v1/baseera-ai` : "";

export interface Me { id: string; email: string; guest: boolean }
let me: Me | null | undefined = online ? undefined : null, reset = false;
const subs = new Set<() => void>(), tell = () => subs.forEach((f) => f());
export const watchMe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** undefined while the saved session is being read. */
export const getMe = () => me;
export const useMe = () => useSyncExternalStore(watchMe, getMe);
export const useReset = () => useSyncExternalStore(watchMe, () => reset);

let made: Promise<SupabaseClient> | null = null;
const cloud = () => (made ??= import("@supabase/supabase-js").then(({ createClient }) => {
  const c = createClient(URL_!, KEY!, { auth: { storageKey: "baseera.session", flowType: "pkce" } });
  c.auth.onAuthStateChange((event, s) => {
    const next = s ? { id: s.user.id, email: s.user.email ?? "", guest: !!s.user.is_anonymous } : null; if (event === "PASSWORD_RECOVERY") reset = true;
    if (me === undefined || next?.id !== me?.id || next?.email !== me?.email || reset) { me = next; tell(); }
  });
  return c as unknown as SupabaseClient;
}).catch((e) => { made = null; me = null; tell(); throw e; }));
if (online) cloud().catch(() => {});

export type Trouble = "offline" | "wrong" | "taken" | "weak" | "often" | "signin" | "confirm" | (string & {});
export class CloudError extends Error { constructor(public kind: Trouble) { super(kind); } }
const authTrouble = (e: { code?: string; status?: number; name?: string }): Trouble => e.name === "AuthRetryableFetchError" ? "offline" : e.code === "invalid_credentials" ? "wrong" : e.code === "user_already_exists" || e.code === "email_exists" ? "taken" : e.code === "weak_password" ? "weak" : e.code === "email_not_confirmed" ? "confirm" : e.status === 429 ? "often" : "bad";
const must = <T extends { error: unknown }>(r: T): T => { if (r.error) throw new CloudError(authTrouble(r.error as object)); return r; };

export const signIn = async (email: string, password: string) => { must(await (await cloud()).auth.signInWithPassword({ email, password })); };
/** Returns false when the person must first open an email. */
export const signUp = async (email: string, password: string) => { const r = must(await (await cloud()).auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })); return !!r.data.session; };
export const enterAsGuest = async () => { if (!me) must(await (await cloud()).auth.signInAnonymously()); };
export const signOut = async () => { await (await cloud()).auth.signOut({ scope: "local" }); };
export const askReset = async (email: string) => { must(await (await cloud()).auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); };
export const setPassword = async (password: string) => { must(await (await cloud()).auth.updateUser({ password })); reset = false; tell(); };
/** Headers for the AI function, or null when nobody is signed in. */
export const aiHeaders = async () => { const t = online && !me?.guest ? (await (await cloud()).auth.getSession()).data.session?.access_token : null; return t ? { authorization: `Bearer ${t}`, apikey: KEY! } : null; };

/** Calls one of the functions in supabase/migrations. */
export async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  let r; try { r = await (await cloud()).schema("baseera").rpc(name, args); } catch { throw new CloudError("offline"); }
  if (!r.error) return r.data as T;
  if (!r.status || r.status >= 500) throw new CloudError("offline"); if (r.status === 401) throw new CloudError("signin");
  throw new CloudError(/^[a-z_]+$/.test(r.error.message) ? r.error.message : "bad");
}
