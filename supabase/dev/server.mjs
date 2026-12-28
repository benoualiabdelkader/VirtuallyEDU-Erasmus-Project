/* A local stand-in for Supabase: real Postgres (PGlite) with the real migrations, and the real AI handler.
   Accounts live in memory. For development and tests only.   node supabase/dev/server.mjs [port] */
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { handle } from "../functions/baseera-ai/handler.ts";

const here = new URL("..", import.meta.url), SCHEMA = "baseera";
export async function open() {
  const db = await PGlite.create();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key, email text unique, is_anonymous boolean not null default false);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$; grant execute on all functions in schema auth to anon, authenticated;`);
  for (const f of readdirSync(new URL("migrations/", here)).sort()) await db.exec(readFileSync(new URL("migrations/" + f, here), "utf8"));
  const as = (who, work) => db.transaction(async (tx) => { await tx.query("select set_config('request.jwt.claims', $1, true)", [who ? JSON.stringify({ sub: who.id, is_anonymous: !!who.guest }) : ""]); await tx.exec(`set local role ${who ? "authenticated" : "anon"}`); return work(tx); });
  return {
    db, as,
    async person(email, guest = false) { const id = randomUUID(); await db.query("insert into auth.users values ($1, $2, $3)", [id, email, guest]); return { id, email, guest }; },
    rpc: (who, name, args = {}) => as(who, async (tx) => {
      if (!/^[a-z_]+$/.test(name)) throw new Error("name");
      const f = (await tx.query("select p.proargnames n, array(select format_type(t, null) from unnest(p.proargtypes) t) t from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = $1 and p.proname = $2", [SCHEMA, name])).rows[0]; if (!f) throw new Error("no function " + name);
      const keys = Object.keys(args), type = (k) => { const i = (f.n ?? []).indexOf(k); if (i < 0) throw new Error("no argument " + k); return f.t[i]; };
      return (await tx.query(`select ${SCHEMA}.${name}(${keys.map((k, i) => `${k} => $${i + 1}::text::${type(k)}`).join(", ")}) as r`, keys.map((k) => (args[k] === null || args[k] === undefined ? null : Array.isArray(args[k]) && type(k).endsWith("[]") ? `{${args[k].map((x) => JSON.stringify(String(x))).join()}}` : typeof args[k] === "object" ? JSON.stringify(args[k]) : String(args[k]))))).rows[0].r ?? null;
    }),
  };
}

export async function serve(port, { env = {}, go = fetch } = {}) {
  const s = await open(), people = new Map(), b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const session = (p) => { const t = Math.floor(Date.now() / 1000), user = { id: p.id, aud: "authenticated", role: "authenticated", email: p.email ?? "", is_anonymous: p.guest, app_metadata: {}, user_metadata: {}, identities: [], created_at: new Date().toISOString() }; return { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: p.id, exp: t + 3600, is_anonymous: p.guest, role: "authenticated" })}.${b64("local")}`, token_type: "bearer", expires_in: 3600, expires_at: t + 3600, refresh_token: p.id, user }; };
  const whoIs = (h) => { try { const c = JSON.parse(Buffer.from(h.split(" ")[1].split(".")[1], "base64url")); return [...people.values()].find((p) => p.id === c.sub) ?? null; } catch { return null; } };
  const server = createServer(async (q, r) => {
    const u = new URL(q.url, "http://x"), out = (code, x) => { r.writeHead(code, { "access-control-allow-origin": "*", "access-control-allow-headers": "*, authorization, apikey, content-type, content-profile, x-client-info, x-supabase-api-version", "access-control-allow-methods": "*", "content-type": "application/json" }); r.end(x === undefined ? "" : JSON.stringify(x)); };
    if (q.method === "OPTIONS") return out(204);
    let text = ""; for await (const c of q) text += c; const d = text ? JSON.parse(text) : {}, who = whoIs(q.headers.authorization ?? "");
    if (u.pathname === "/auth/v1/signup") { if (!d.email) { const p = { ...(await s.person(null, true)) }; people.set(p.id, p); return out(200, session(p)); } if (people.has(d.email)) return out(422, { code: "user_already_exists", error_code: "user_already_exists", msg: "exists" }); const p = { ...(await s.person(d.email)), password: d.password }; people.set(d.email, p); return out(200, session(p)); }
    if (u.pathname === "/auth/v1/token") { const p = u.searchParams.get("grant_type") === "password" ? people.get(d.email) : [...people.values()].find((x) => x.id === d.refresh_token); return p && (d.refresh_token || p.password === d.password) ? out(200, session(p)) : out(400, { code: "invalid_credentials", error_code: "invalid_credentials", msg: "wrong" }); }
    if (u.pathname === "/auth/v1/user") return who ? out(200, session(who).user) : out(401, { code: "no", msg: "no" });
    if (u.pathname === "/auth/v1/logout") return out(204);
    if (u.pathname.startsWith("/rest/v1/rpc/")) { if (q.headers["content-profile"] !== SCHEMA) return out(406, { message: "wrong schema" }); try { return out(200, await s.rpc(who, u.pathname.split("/").pop(), d)); } catch (e) { return out(who ? 400 : 401, { code: "P0001", message: e.message }); } }
    if (u.pathname.startsWith("/functions/v1/baseera-ai")) { const local = `http://127.0.0.1:${port}`, a = await handle(new Request(local + q.url, { method: q.method, headers: { authorization: q.headers.authorization ?? "", apikey: q.headers.apikey ?? "" }, body: q.method === "POST" ? text : undefined }), { SUPABASE_URL: local, ...env }, go); r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(Buffer.from(await a.arrayBuffer())); }
    out(404, { message: "not here" });
  });
  await new Promise((ok) => server.listen(port, "127.0.0.1", ok)); return { ...s, people, close: () => { server.closeAllConnections(); server.close(); } };
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("supabase/dev/server.mjs")) { const port = Number(process.argv[2]) || 54321; await serve(port, { env: process.env }); console.log(`http://127.0.0.1:${port}  (put VITE_SUPABASE_URL=http://127.0.0.1:${port} and VITE_SUPABASE_KEY=local in .env.development.local)`); }
