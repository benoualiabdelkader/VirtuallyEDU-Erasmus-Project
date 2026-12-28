import { handle } from "./handler.ts";
// @ts-ignore Deno is the server's runtime.
Deno.serve((req: Request) => handle(req, Deno.env.toObject()));
