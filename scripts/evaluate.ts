import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { infer, models } from "../server/provider.ts";
import { summarize, instructions, outputSchema, type RunRow } from "../src/domain/triage.ts";
import { parseSamples } from "../src/domain/samples.ts";

const args = process.argv.slice(2);
const provider = args[0];
if (provider !== "ollama" && provider !== "kimi" && provider !== "challenger")
  throw Error("Choose ollama, challenger or kimi");
const samples = parseSamples(readFileSync("data/appeals.tsv", "utf8"));
if (provider === "kimi" && (!process.env.MOONSHOT_API_KEY || !args.includes("--allow-paid")))
  throw Error("Paid run requires --allow-paid and MOONSHOT_API_KEY");
const started = new Date().toISOString();
const rows: RunRow[] = [];
for (const { id, note } of samples) {
  const t = performance.now();
  try {
    const result = await infer(provider, note, process.env.MOONSHOT_API_KEY);
    rows.push({ id, ...result, error: null, ms: Math.round(performance.now() - t) });
  } catch (e) {
    const reason =
      e instanceof Error && /^HTTP \d{3}$/.test(e.message)
        ? e.message
        : "invalid response or transport";
    rows.push({
      id,
      ms: Math.round(performance.now() - t),
      error: reason,
      prediction: null,
      input: null,
      output: null,
    });
    if (rows.length >= 3 && rows.slice(-3).every((r) => r.error))
      throw Error("Stopped after three consecutive failures: " + reason);
  }
  console.log(id, rows.at(-1)?.prediction?.topic ?? "failed", rows.at(-1)?.ms);
}
const { scored: _, ...metrics } = summarize(samples, rows);
const fingerprint = createHash("sha256")
  .update(JSON.stringify({ samples, instructions, outputSchema }))
  .digest("hex");
mkdirSync(".local", { recursive: true });
writeFileSync(
  ".local/" + provider + ".json",
  JSON.stringify(
    {
      provider,
      model: models[provider],
      started,
      finished: new Date().toISOString(),
      fingerprint,
      rows,
    },
    null,
    2,
  ) + "\n",
);
console.log(metrics);
