import test from "node:test";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { createApi } from "../server/api.ts";
import { Journal, verify, revision, Conflict } from "../server/journal.ts";
import { cases } from "../src/domain/cases.ts";

test("file-backed log survives reopening, detects modification and rejects replay across cases", () => {
  const dir = mkdtempSync(join(tmpdir(), "rebatelab-"));
  try {
    const path = join(dir, "journal.db");
    const j = new Journal(path);
    const requestId = randomUUID();
    const c = cases[0]!,
      other = cases[1]!;
    const first = j.record(c.id, requestId, revision(c));
    assert.equal(first.replayed, false);
    assert.throws(() => j.record(other.id, requestId, revision(other)), Conflict);
    j.record(other.id, randomUUID(), revision(other));
    j.close();
    const reopened = new Journal(path);
    try {
      assert.equal(reopened.record(c.id, requestId, revision(c)).event.hash, first.event.hash);
      const events = reopened.all();
      assert.equal(events.length, 2);
      assert.ok(verify(events));
      assert.equal(events[1]!.previous, events[0]!.hash);
      events[0]!.payload = "edited";
      assert.ok(!verify(events));
      reopened.db.exec("UPDATE reviews SET payload='tampered' WHERE seq=1");
      assert.throws(() => reopened.record(c.id, requestId, revision(c)), /integrity/);
    } finally {
      reopened.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
async function withApi(
  options: Omit<Parameters<typeof createApi>[0], "journal">,
  run: (base: string, journal: Journal) => Promise<void>,
) {
  const journal = new Journal(":memory:");
  const api = createApi({ ...options, journal });
  api.listen(0, "127.0.0.1");
  await once(api, "listening");
  try {
    await run("http://127.0.0.1:" + (api.address() as AddressInfo).port + "/api/", journal);
  } finally {
    api.close();
    journal.close();
  }
}
const post = (url: string, body: object, origin?: string) =>
  fetch(url, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", ...(origin ? { origin } : {}) },
  });
test("per-case compare and set, no client amounts, unknown and blocked cases stay read-only", async () => {
  await withApi({}, async (base, journal) => {
    const c = cases[0]!,
      blocked = cases.at(-1)!;
    const input = {
      id: c.id,
      revision: revision(c),
      evidenceConfirmed: true,
      requestId: randomUUID(),
    };
    const url = base + "reviews";
    assert.equal((await post(url, { ...input, amount: 0 })).status, 400);
    assert.equal((await post(url, { ...input, evidenceConfirmed: false })).status, 400);
    assert.equal((await post(url, { ...input, revision: "a".repeat(64) })).status, 409);
    assert.equal(
      (await post(url, { ...input, id: blocked.id, revision: revision(blocked) })).status,
      409,
    );
    assert.equal((await post(url, input, "https://other.invalid")).status, 403);
    assert.equal((await post(base + "triage", { id: c.id })).status, 403);
    assert.equal((await fetch(base + "cases/" + c.id)).status, 200);
    assert.equal((await fetch(base + "other")).status, 404);
    assert.equal(journal.all().length, 0);
    assert.equal((await post(url, input)).status, 201);
    assert.equal((await post(url, input)).status, 200);
    assert.equal((await post(url, { ...input, requestId: randomUUID() })).status, 409);
    assert.equal(journal.all().length, 1);
    assert.equal(JSON.parse(journal.all()[0]!.payload).paymentInitiated, false);
  });
});
test("inference is bounded, accepts only fixture IDs and never writes", async () => {
  const transport: typeof fetch = async () =>
    Response.json({
      done: true,
      done_reason: "stop",
      message: { content: JSON.stringify({ topic: "invoice", quote: "INV-8841" }) },
      prompt_eval_count: 1,
      eval_count: 1,
    });
  await withApi({ provider: "ollama", transport, maxCalls: 1 }, async (base, journal) => {
    const url = base + "triage",
      id = cases[0]!.id;
    assert.equal((await post(url, { id, note: "unexpected" })).status, 400);
    assert.equal((await post(url, { id: "does-not-exist" })).status, 400);
    const res = await post(url, { id });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).route.conflict, false);
    assert.equal((await post(url, { id })).status, 429);
    assert.equal(journal.all().length, 0);
  });
});
test("provider timeout releases slot and leaves human review available", async () => {
  const transport: typeof fetch = async (_url, init) =>
    new Promise((_, reject) =>
      init?.signal?.addEventListener("abort", () => reject(Error("timeout"))),
    );
  await withApi({ provider: "ollama", timeout: 50, transport }, async (base, journal) => {
    const id = cases[0]!.id;
    const responses = await Promise.all([
      post(base + "triage", { id }),
      post(base + "triage", { id }),
    ]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [429, 502]);
    assert.equal((await post(base + "triage", { id })).status, 502);
    assert.equal((await (await fetch(base + "health")).json()).modelFailures, 2);
    assert.equal(journal.all().length, 0);
  });
});
