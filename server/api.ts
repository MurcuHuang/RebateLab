import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { Conflict, Journal, revision, verify } from "./journal.ts";
import { cases } from "../src/domain/cases.ts";
import { parseSamples } from "../src/domain/samples.ts";
import { route, receipt } from "../src/domain/reconcile.ts";
import { infer, type Provider } from "./provider.ts";
import { assets } from "./static.ts";
const samples = parseSamples(readFileSync(new URL("../data/appeals.tsv", import.meta.url), "utf8"));
const recordSchema = z.strictObject({
  id: z.string(),
  revision: z.string().length(64),
  evidenceConfirmed: z.literal(true),
  requestId: z.uuid(),
});
const inferenceSchema = z.strictObject({ id: z.string() });
async function body(req: IncomingMessage) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 4096) throw Error("Large body");
  }
  return JSON.parse(text);
}
type Options = {
  journal: Journal;
  provider?: Provider;
  key?: string;
  transport?: typeof fetch;
  maxCalls?: number;
  timeout?: number;
  root?: string;
};
export function createApi(opts: Options) {
  const { journal, provider } = opts;
  const serve = assets(opts.root);
  let busy = false,
    calls = 0;
  const counters = { requests: 0, conflicts: 0, modelFailures: 0 };
  const server = createServer(async (req, res) => {
    const send = (status: number, value: unknown) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(value));
    };
    counters.requests++;
    const { port } = server.address() as AddressInfo;
    const hosts = ["127.0.0.1:" + port, "localhost:" + port, "127.0.0.1:5173", "localhost:5173"];
    if (
      !hosts.includes(req.headers.host ?? "") ||
      (req.headers.origin && !hosts.includes(req.headers.origin.replace(/^http:\/\//, "")))
    )
      return send(403, { error: "Local clients only" });
    try {
      if (req.method === "GET") {
        if (serve(req.url ?? "", res)) return;
        if (req.url === "/api/health")
          return send(200, {
            ok: verify(journal.all()),
            provider: provider ?? "replay",
            ...counters,
            calls,
          });
        if (req.url === "/api/cases") {
          const events = journal.all();
          return send(200, {
            provider: provider ?? "replay",
            cases: cases.map((c) => ({
              id: c.id,
              revision: revision(c),
              hash: events.find((e) => e.caseId === c.id)?.hash ?? null,
            })),
          });
        }
        if (req.url === "/api/journal") return send(200, { events: journal.all() });
        const c = cases.find((x) => req.url === "/api/cases/" + x.id);
        if (c) return send(200, { current: receipt(c, false), proposed: receipt(c, true) });
      }
      if (req.method === "POST") {
        if (req.headers["content-type"]?.split(";")[0] !== "application/json")
          return send(415, { error: "Use JSON" });
        const data = await body(req).catch(() => null);
        if (req.url === "/api/reviews") {
          const parsed = recordSchema.safeParse(data);
          if (!parsed.success) return send(400, { error: "Expected a review confirmation" });
          const { id, requestId, revision } = parsed.data;
          const result = journal.record(id, requestId, revision);
          return send(result.replayed ? 200 : 201, result);
        }
        if (req.url === "/api/triage") {
          if (!provider) return send(403, { error: "Live provider disabled" });
          const parsed = inferenceSchema.safeParse(data);
          const c = parsed.success && cases.find((x) => x.id === parsed.data.id);
          if (!c) return send(400, { error: "Unknown fixture" });
          if (busy || calls >= (opts.maxCalls ?? 24))
            return send(429, { error: "Busy or run limit reached" });
          busy = true;
          calls++;
          try {
            const note = samples.find((s) => s.id === c.id)!.note;
            const result = await infer(
              provider,
              note,
              opts.key,
              opts.transport,
              opts.timeout ?? 15000,
            );
            return send(200, { provider, ...result, route: route(c, result.prediction.topic) });
          } catch {
            counters.modelFailures++;
            return send(502, { error: "Inference unavailable. Review evidence manually." });
          } finally {
            busy = false;
          }
        }
      }
      return send(404, { error: "Unknown endpoint" });
    } catch (e) {
      if (e instanceof Conflict) {
        counters.conflicts++;
        return send(409, { error: e.message });
      }
      return send(500, { error: "Operation failed" });
    }
  });
  server.requestTimeout = 10000;
  return server;
}
