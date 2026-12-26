import { once } from "node:events";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { createApi } from "../server/api.ts";
import { Journal, revision, verify } from "../server/journal.ts";
import { cases } from "../src/domain/cases.ts";
import { strict as assert } from "node:assert";
const journal = new Journal(":memory:");
const server = createApi({ journal });
server.listen(0, "127.0.0.1");
await once(server, "listening");
const root = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
try {
  const target = cases[0]!;
  const version = revision(target);
  const race = await Promise.all(
    Array.from({ length: 32 }, async () => {
      const r = await fetch(root + "/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: target.id,
          evidenceConfirmed: true,
          requestId: randomUUID(),
          revision: version,
        }),
      });
      await r.text();
      return r.status;
    }),
  );
  assert.equal(race.filter((s) => s === 201).length, 1);
  assert.equal(race.filter((s) => s === 409).length, 31);
  assert.equal(journal.all().length, 1);
  assert.ok(verify(journal.all()));
  const times: number[] = [];
  const start = performance.now();
  await Promise.all(
    Array.from({ length: 16 }, async () => {
      for (let i = 0; i < 64; i++) {
        const t = performance.now();
        const r = await fetch(root + "/api/cases/" + cases[i % cases.length]!.id);
        assert.equal(r.status, 200);
        await r.json();
        times.push(performance.now() - t);
      }
    }),
  );
  const elapsed = performance.now() - start;
  times.sort((a, b) => a - b);
  console.log(
    JSON.stringify(
      {
        runtime: process.version,
        platform: process.platform,
        concurrentReaders: 16,
        requests: times.length,
        p95ms: Number(times[Math.ceil(times.length * 0.95) - 1]!.toFixed(2)),
        requestsPerSecond: Math.round((times.length * 1000) / elapsed),
        concurrentReviewAttempts: race.length,
        committed: 1,
        conflicts: 31,
      },
      null,
      2,
    ),
  );
} finally {
  server.close();
  journal.close();
}
