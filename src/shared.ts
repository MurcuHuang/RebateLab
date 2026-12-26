import raw from "../data/appeals.tsv?raw";
import run from "../data/run.json";
import otherRun from "../data/challenger.json";
import { parseSamples } from "./domain/samples.ts";
import { summarize, ground } from "./domain/triage.ts";
export const samples = parseSamples(raw);
export const recorded = run.rows.map((r) => ({
  ...r,
  prediction: r.prediction ? ground(samples.find((s) => s.id === r.id)!.note, r.prediction) : null,
}));
export const stats = summarize(samples, recorded);
export const otherStats = summarize(
  samples,
  otherRun.rows.map((r) => ({
    ...r,
    prediction: r.prediction
      ? ground(samples.find((s) => s.id === r.id)!.note, r.prediction)
      : null,
  })),
);
export const pairs = stats.scored.map((r) => {
  const other = otherStats.scored.find((x) => x.id === r.id)!;
  const agree = !!r.prediction && other.prediction?.topic === r.prediction.topic;
  return { id: r.id, agree, sharedMiss: agree && !r.correct };
});
export const repo = "https://github.com/MurcuHuang/RebateLab";
export const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const money = (cents: number) =>
  cents % 100 === 0
    ? usd(cents / 100)
    : (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const rate = (bps: number) => bps / 100 + "%";
export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)], {
      type: typeof data === "string" ? "text/plain" : "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
