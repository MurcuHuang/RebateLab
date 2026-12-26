import test from "node:test";
import { once } from "node:events";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseSamples } from "../src/domain/samples.ts";
import { ground, instructions, outputSchema, summarize } from "../src/domain/triage.ts";
import { infer, requestFor } from "../server/provider.ts";
import run from "../data/run.json" with { type: "json" };
import challenger from "../data/challenger.json" with { type: "json" };
import file from "../data/close.json" with { type: "json" };

test("both frozen runs bind the same inputs and verbatim quotes", () => {
  const samples = parseSamples(readFileSync("data/appeals.tsv", "utf8"));
  assert.equal(samples.length, 48);
  assert.equal(samples[0]!.note, file.note);
  const fingerprint = createHash("sha256")
    .update(JSON.stringify({ samples, instructions, outputSchema }))
    .digest("hex");
  for (const data of [run, challenger]) {
    assert.equal(data.fingerprint, fingerprint);
    const rows = data.rows.map((r) => ({
      ...r,
      prediction: ground(samples.find((s) => s.id === r.id)!.note, r.prediction),
    }));
    assert.equal(summarize(samples, rows).correct, 42);
    assert.equal(summarize(samples, rows).baseCorrect, 16);
    assert.throws(() => summarize(samples, rows.slice(1)));
  }
});
test("unknown keys, fabricated quotes, and empty quotes rejected", () => {
  for (const value of [
    { topic: "pay", quote: "yes" },
    { topic: "invoice", quote: "no" },
    { topic: "invoice", quote: " " },
    { topic: "invoice", quote: "yes", cents: 123 },
  ])
    assert.throws(() => ground("yes please", value));
});
test("Kimi request uses strict structured output, no private ledger or ground truth", async () => {
  const note = "credit me";
  const request = requestFor("kimi", note, "synthetic");
  assert.equal(request.url, "https://api.moonshot.ai/v1/chat/completions");
  assert.throws(() => requestFor("kimi", note));
  const body = JSON.parse(JSON.stringify(request.body));
  assert.equal(body.model, "kimi-k3.1-pro");
  assert.equal(body.reasoning_effort, "low");
  assert.deepEqual(body.response_format.json_schema.schema, outputSchema);
  assert.equal(body.response_format.json_schema.strict, true);
  assert.deepEqual(JSON.parse(body.messages[1].content), { appeal: note });
  const fake = async () =>
    Response.json({
      choices: [
        {
          finish_reason: "stop",
          message: {
            content: JSON.stringify({ topic: "credit", quote: "credit" }),
            reasoning_content: "ignored",
          },
        },
      ],
      usage: { prompt_tokens: 128, completion_tokens: 71 },
    });
  assert.deepEqual(await infer("kimi", note, "synthetic", fake), {
    prediction: { topic: "credit", quote: "credit" },
    input: 128,
    output: 71,
  });
});
test("Kimi adapter uses a real HTTP round trip against a loopback contract double", async () => {
  const { createServer } = await import("node:http");
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const valid =
      req.url === "/v1/chat/completions" &&
      req.headers.authorization === "Bearer fake" &&
      JSON.parse(body).response_format.type === "json_schema";
    res.writeHead(valid ? 200 : 400);
    res.end(
      JSON.stringify({
        choices: [
          { finish_reason: "stop", message: { content: '{"topic":"rate","quote":"tier"}' } },
        ],
        usage: { prompt_tokens: 90, completion_tokens: 23 },
      }),
    );
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const addr = server.address();
    if (!addr || typeof addr === "string") throw Error("Missing port");
    const value = await infer("kimi", "tier", "fake", (url, init) =>
      fetch("http://127.0.0.1:" + addr.port + new URL(String(url)).pathname, init),
    );
    assert.equal(value.prediction.topic, "rate");
  } finally {
    server.close();
  }
});
test("HTTP errors, truncation and malformed output never become successful predictions", async () => {
  await assert.rejects(
    infer("kimi", "x", "key", async () => new Response(null, { status: 429 })),
    /429/,
  );
  for (const finish_reason of ["length", "stop"]) {
    await assert.rejects(
      infer("kimi", "x", "key", async () =>
        Response.json({
          choices: [{ finish_reason, message: { content: "oops" } }],
          usage: { prompt_tokens: 1, completion_tokens: 2 },
        }),
      ),
    );
  }
  await assert.rejects(
    infer("ollama", "invoice", undefined, async () =>
      Response.json({
        done: true,
        done_reason: "length",
        message: { content: '{"topic":"invoice","quote":"invoice"}' },
        prompt_eval_count: 1,
        eval_count: 2,
      }),
    ),
  );
});
