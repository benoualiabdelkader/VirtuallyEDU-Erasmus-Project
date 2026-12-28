/* Puts this app's server side on Supabase, or brings it up to date. Safe to run again.
   Reads: SUPABASE_REF, SUPABASE_ACCESS_TOKEN, and optionally AI_KEY, AI_URL, AI_MODEL, AI_VISION_MODEL, SITE_URL, SMTP_*.
   They come from the environment or from .env.server, a file git ignores.   npm run deploy:server [-- --check] */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
const at = (p) => new URL(p, import.meta.url), file = at("../.env.server");
if (existsSync(file)) for (const l of readFileSync(file, "utf8").split(/\r?\n/)) { const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2"); }
const E = process.env, SCHEMA = "baseera", FN = "baseera-ai", SITE = E.SITE_URL || "https://benoualiabdelkader.github.io/VirtuallyEDU-Erasmus-Project/", GUESTS = false, API = E.SUPABASE_API || "https://api.supabase.com";
const stop = (t) => { console.error("Stopped: " + t); process.exit(1); };
if (!/^[a-z0-9]{20}$/.test(E.SUPABASE_REF ?? "")) stop("SUPABASE_REF must be the 20 letters in the project's address (https://supabase.com/dashboard/project/<these letters>).");
if (!E.SUPABASE_ACCESS_TOKEN) stop("SUPABASE_ACCESS_TOKEN is missing. Make one at https://supabase.com/dashboard/account/tokens");
const api = async (method, path, body) => {
  const form = body instanceof FormData, r = await fetch(`${API}/v1/projects/${E.SUPABASE_REF}${path}`, { method, headers: { authorization: `Bearer ${E.SUPABASE_ACCESS_TOKEN}`, ...(form || !body ? {} : { "content-type": "application/json" }) }, body: form ? body : body && JSON.stringify(body) }), t = await r.text();
  if (!r.ok) stop(`Supabase answered ${r.status} to ${method} ${path}: ${t.slice(0, 400)}`); try { return JSON.parse(t); } catch { return t; }
};
const sql = (query) => api("POST", "/database/query", { query });

// 1. Never work inside a project that belongs to something else.
const ours = ["career", "hissa", "baseera", "echobreaker", "writelens"], own = ["auth", "storage", "realtime", "vault", "extensions", "graphql", "graphql_public", "pgbouncer", "supabase_functions", "supabase_migrations", "net", "cron", "pgsodium", "pgsodium_masks", "information_schema", "_realtime", "_analytics", "pgmq", "pgtle"];
const strangers = await sql(`select schemaname || '.' || tablename as t from pg_tables where schemaname !~ '^pg_' and schemaname <> all (array[${[...ours, ...own].map((x) => `'${x}'`).join()}]) limit 5`);
if (strangers.length && E.SHARE_PROJECT !== "yes") stop(`this Supabase project already holds other tables (${strangers.map((x) => x.t).join(", ")}). Create a new project for these apps.`);
if (process.argv.includes("--check")) { console.log("The keys work and the project is free to use. Nothing was changed."); process.exit(); }

// 2. Tables and rules. Each file runs once, whole or not at all.
await sql(`create schema if not exists ${SCHEMA}; create table if not exists ${SCHEMA}.done (file text primary key, at timestamptz not null default now()); alter table ${SCHEMA}.done enable row level security;`);
const done = new Set((await sql(`select file from ${SCHEMA}.done`)).map((x) => x.file));
for (const f of readdirSync(at("migrations/")).sort()) if (!done.has(f)) { await sql(`begin; ${readFileSync(at("migrations/" + f), "utf8")}; insert into ${SCHEMA}.done (file) values ('${f}'); commit;`); console.log("database:", f); }

// 3. Let the app's functions be called, and sign-in return to the app. What is already there stays.
const list = (x) => (x ?? "").split(",").map((y) => y.trim()).filter(Boolean), rest = await api("GET", "/postgrest"), open = list(rest.db_schema);
if (!open.includes(SCHEMA)) await api("PATCH", "/postgrest", { db_schema: [...open, SCHEMA].join(",") });
const auth = await api("GET", "/config/auth"), back = list(auth.uri_allow_list), smtp = !!(E.SMTP_HOST && E.SMTP_USER && E.SMTP_PASS && E.SMTP_FROM), mail = smtp || !!auth.smtp_host;
await api("PATCH", "/config/auth", { uri_allow_list: [...new Set([...back, SITE, SITE + "**"])].join(","), password_min_length: Math.max(8, auth.password_min_length ?? 0), ...(!auth.site_url || /localhost/.test(auth.site_url) ? { site_url: SITE } : {}), ...(GUESTS ? { external_anonymous_users_enabled: true, rate_limit_anonymous_users: Math.max(120, auth.rate_limit_anonymous_users ?? 0) } : {}), mailer_autoconfirm: !mail, ...(smtp ? { smtp_host: E.SMTP_HOST, smtp_port: E.SMTP_PORT || "587", smtp_user: E.SMTP_USER, smtp_pass: E.SMTP_PASS, smtp_admin_email: E.SMTP_FROM, smtp_sender_name: E.SMTP_NAME || "Baseera" } : {}) });
console.log("accounts: ready" + (mail ? ", with emails" : ", without emails (no password reset until SMTP_* is set)"));

// 4. The AI function, and its key.
const secrets = ["AI_KEY", "AI_URL", "AI_MODEL", "AI_VISION_MODEL"].filter((k) => E[k]).map((name) => ({ name, value: E[name] })); if (secrets.length) await api("POST", "/secrets", secrets);
const ai = !!E.AI_KEY || (await api("GET", "/secrets")).some((x) => x.name === "AI_KEY"), form = new FormData();
form.set("metadata", new Blob([JSON.stringify({ name: FN, entrypoint_path: "index.ts", verify_jwt: false })], { type: "application/json" })); // the function checks the person itself
for (const f of ["index.ts", "handler.ts"]) form.append("file", new Blob([readFileSync(at(`functions/${FN}/${f}`))], { type: "application/typescript" }), f);
await api("POST", `/functions/deploy?slug=${FN}`, form); console.log("AI function:", ai ? "ready" : "waiting for AI_KEY");

// 5. What the browser needs. These two values are public by design: the row rules protect the data.
const keys = await api("GET", "/api-keys?reveal=true"), pub = keys.find((k) => k.type === "publishable")?.api_key ?? keys.find((k) => k.name === "anon")?.api_key; if (!pub) stop("this project has no publishable key. Create one in Project Settings, API Keys.");
const out = at("../.env.production"), ours_ = ["VITE_SUPABASE_URL", "VITE_SUPABASE_KEY", "VITE_ACCOUNT_AI", "VITE_ACCOUNT_MAIL"], other = existsSync(out) ? readFileSync(out, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#") && !ours_.some((k) => l.startsWith(k + "="))) : [];
writeFileSync(out, `# Written by npm run deploy:server. Public values: the app sends them to every browser.\nVITE_SUPABASE_URL=https://${E.SUPABASE_REF}.supabase.co\nVITE_SUPABASE_KEY=${pub}\nVITE_ACCOUNT_AI=${ai ? 1 : 0}\nVITE_ACCOUNT_MAIL=${mail ? 1 : 0}\n${other.map((l) => l + "\n").join("")}`);
console.log("Done. .env.production is written: build and publish the site.");
