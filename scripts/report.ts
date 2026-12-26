import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseSamples } from "../src/domain/samples.ts";
import {
  ground,
  instructions,
  outputSchema,
  summarize,
  type RunRow,
} from "../src/domain/triage.ts";
import { models } from "../server/provider.ts";
import { economics, defaults } from "../src/domain/economics.ts";
import { z } from "zod";
const samples = parseSamples(readFileSync("data/appeals.tsv", "utf8"));
const fingerprint = createHash("sha256")
  .update(JSON.stringify({ samples, instructions, outputSchema }))
  .digest("hex");
const schema = z.object({
  model: z.enum(Object.values(models)),
  fingerprint: z.literal(fingerprint),
  rows: z.array(
    z.object({
      id: z.string(),
      prediction: z.unknown(),
      error: z.string().nullable(),
      ms: z.int().nonnegative(),
      input: z.int().nonnegative().nullable(),
      output: z.int().nonnegative().nullable(),
    }),
  ),
});
function analyze(path: string) {
  const raw = schema.parse(JSON.parse(readFileSync(path, "utf8")));
  const rows: RunRow[] = raw.rows.map((row) => {
    const s = samples.find((x) => x.id === row.id);
    if (!s) throw Error("Unknown ID");
    const prediction = row.prediction === null ? null : ground(s.note, row.prediction);
    if ((prediction === null) !== (row.error !== null)) throw Error("Missing prediction or error");
    return { ...row, prediction };
  });
  return { name: raw.model, ...summarize(samples, rows) };
}
const paths = process.argv.slice(2);
const runs = (paths.length ? paths : ["data/run.json", "data/challenger.json"]).map(analyze);
console.log(
  "# Recorded evaluation\n\nOne pass per model. Missing or invalid responses count as misses. Times include startup.\n",
);
console.log(
  "| Model | Correct | Invalid | p50 ms | p95 ms | Max ms | Input tokens¹ | Output tokens¹ |",
);
console.log("|---|---:|---:|---:|---:|---:|---:|---:|");
for (const r of runs) {
  const sum = (key: "input" | "output") => r.scored.reduce((s, x) => s + (x[key] ?? 0), 0);
  console.log(
    `| ${r.name} | ${r.correct}/${r.total} | ${r.invalid} | ${r.p50} | ${r.p95} | ${Math.max(...r.scored.map((x) => x.ms))} | ${sum("input")} | ${sum("output")} |`,
  );
}
console.log(
  "\n¹ Provider counts for validated responses only. Tokenizers differ. Invalid responses can still cost money.\n",
);
console.log("| Language | EN keywords | " + runs.map((r) => r.name).join(" | ") + " |");
console.log("|---|" + "---:|".repeat(runs.length + 1));
for (const lang of ["All", ...new Set(samples.map((s) => s.lang))]) {
  const lines = runs.map((r) => r.scored.filter((s) => lang === "All" || s.lang === lang));
  const n = lines[0]!.length;
  console.log(
    "| " +
      [
        lang,
        lines[0]!.filter((s) => s.baseCorrect).length + "/" + n,
        ...lines.map((xs) => xs.filter((x) => x.correct).length + "/" + n),
      ].join(" | ") +
      " |",
  );
}
console.log("\n## Every case with at least one miss\n");
console.log("| ID | Expected | " + runs.map((r) => r.name).join(" | ") + " |");
console.log("|---|" + "---|".repeat(runs.length + 1));
for (const [i, s] of samples.entries()) {
  const rows = runs.map((r) => r.scored[i]!);
  if (rows.every((x) => x.correct)) continue;
  console.log(
    "| " +
      [s.id, s.expected, ...rows.map((x) => x.prediction?.topic ?? "invalid")].join(" | ") +
      " |",
  );
}
const business = economics(defaults);
console.log("\n## Separate scenario, USD\n");
console.log(
  `Assuming ${defaults.monthly} appeals/month and ${defaults.input} input + ${defaults.output} output tokens per appeal, K3.1 Pro usage would be $${(business.api * 12).toFixed(2)}/year. Year-one net capacity value would be $${business.firstYear.toFixed(2)}. Break-even would require ${business.threshold} appeals/month. These are assumptions, independent of the model runs.\n`,
);
console.log(
  "See [methods and limitations](methods.md) for reproduction, scope and interpretation.",
);
