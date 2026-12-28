import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript
import { open } from "../supabase/dev/server.mjs";
import { handle } from "../supabase/functions/baseera-ai/handler";
import { changes, mark, take, type Bag, type Memory, type Row } from "../src/cloud/sync";
import { pack, unpack } from "../src/cloud/shelf";

type Person = { id: string }; type Db = { rpc: (who: Person | null, name: string, args?: object) => Promise<any>; as: (who: Person | null, f: (tx: any) => Promise<any>) => Promise<any>; person: (email: string | null, guest?: boolean) => Promise<Person> };
const s: Db = await open(), K = "entry";
/** A device: what it holds, what it remembers, and one meeting with the server. */
const device = (who: Person, bag: Bag = {}) => { const d = { bag, m: { user: who.id, at: 0, base: {} } as Memory, async sync(during?: () => void) { const sent = changes(d.bag, d.m), news = await s.rpc(who, "sync", { since: d.m.at, changes: sent }) as { at: number; items: Row[] }; during?.(); const t = take(d.bag, d.m, sent, news); d.bag = t.bag; d.m = t.memory; return t.changed; } }; return d; };

describe("two devices, one account", () => {
  it("end up equal, whatever each one changed", async () => {
    const me = await s.person("a@example.test"), phone = device(me, { [K + "/1"]: { t: "one", n: [1, null], z: undefined }, [K + "/2"]: { t: "two" } }), laptop = device(me, { [K + "/3"]: { t: "three" } });
    await phone.sync(); await laptop.sync(); await phone.sync(); expect(mark(phone.bag)).toBe(mark(laptop.bag)); expect(Object.keys(phone.bag)).toHaveLength(3); expect(changes(phone.bag, phone.m)).toEqual([]);
    phone.bag = { ...phone.bag, [K + "/1"]: { t: "ONE" } }; const { [K + "/2"]: _, ...rest } = laptop.bag; laptop.bag = rest; await phone.sync(); await laptop.sync(); await phone.sync(); expect(phone.bag).toEqual({ [K + "/1"]: { t: "ONE" }, [K + "/3"]: { t: "three" } }); expect(mark(laptop.bag)).toBe(mark(phone.bag));
  });
  it("keep what was typed while the answer was on its way", async () => {
    const me = await s.person("b@example.test"), a = device(me, { [K + "/1"]: "old" }), b = device(me); await a.sync(); await b.sync(); a.bag = { [K + "/1"]: "from a" }; await a.sync();
    await b.sync(() => { b.bag = { [K + "/1"]: "typed on b" }; }); expect(b.bag).toEqual({ [K + "/1"]: "typed on b" }); await b.sync(); await a.sync(); expect(a.bag).toEqual({ [K + "/1"]: "typed on b" });
  });
});
describe("the server", () => {
  it("shows nobody else's things, and has no way around", async () => {
    const me = await s.person("c@example.test"), other = await s.person("d@example.test"); await s.rpc(me, "sync", { since: 0, changes: [{ kind: K, id: "x", data: { secret: 1 } }] });
    expect(await s.rpc(other, "sync", { since: 0, changes: [] })).toEqual({ at: 0, items: [] }); expect((await s.as(other, (tx) => tx.query("select * from baseera.items"))).rows).toEqual([]);
    await s.rpc(other, "sync", { since: 0, changes: [{ kind: K, id: "x", data: { mine: 1 } }] }); expect((await s.rpc(me, "sync", { since: 0, changes: [] })).items[0].data).toEqual({ secret: 1 });
    for (const q of ["update baseera.items set data = '1'", "delete from baseera.items", `insert into baseera.items (kind, id, data, at) values ('${K}', 'y', '1', 1)`]) await expect(s.as(other, (tx) => tx.query(q)), q).rejects.toThrow("permission denied"); await expect(s.rpc(null, "sync", { since: 0, changes: [] })).rejects.toThrow("permission denied");
    await expect(s.rpc(me, "sync", { since: 0, changes: [{ kind: "other", id: "x", data: 1 }] })).rejects.toThrow("items_kind_check");
  });
  it("deletes everything on request", async () => { const me = await s.person("e@example.test"); await s.rpc(me, "sync", { since: 0, changes: [{ kind: K, id: "x", data: 1 }] }); await s.rpc(me, "erase"); expect((await s.rpc(me, "sync", { since: 0, changes: [] })).items).toEqual([]); });
  it("counts AI calls, refuses strangers, and never lets the browser choose the model", async () => {
    const p = await s.person("f@example.test"); expect(await s.rpc(await s.person(null, true), "take_ai")).toBe("signin"); let last = ""; for (let i = 0; i <= 60; i++) last = await s.rpc(p, "take_ai"); expect(last).toBe("today");
    let sent: any; const net = (left: string) => (async (u: string, o: RequestInit) => (u.startsWith("http://db") ? Response.json(left) : ((sent = JSON.parse(String(o.body))), Response.json({})))) as typeof fetch, ask = () => new Request("http://x/chat/completions", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "hi" }], model: "expensive", tools: [1] }) }), env = { SUPABASE_URL: "http://db", AI_KEY: "k" };
    expect((await handle(ask(), env, net("signin"))).status).toBe(401); expect((await handle(ask(), env, net("today"))).status).toBe(402); expect(sent).toBeUndefined(); expect((await handle(ask(), env, net("ok"))).status).toBe(200); expect([sent.model, sent.tools]).toEqual(["openai/gpt-oss-120b", [1]]);
  });
});
describe("what is saved", () => {
  it("comes back the same, newest first", () => { const e = (id: string, at: number) => ({ id, at, text: id, reading: { marks: [], claims: [] } as never, answers: {} }), now = { entries: [e("b", 2), e("a", 1)], played: { right: 3, total: 4 } }; expect(unpack(pack(now))).toEqual(now); expect(pack({ entries: [], played: { right: 0, total: 0 } })).toEqual({}); });
});
