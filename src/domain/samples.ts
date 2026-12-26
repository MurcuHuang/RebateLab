import { z } from "zod";
import { topics } from "./triage.ts";
const sample = z.tuple([
  z.string().min(1),
  z.string().length(2),
  z.enum(topics),
  z.string().min(1).max(500),
]);
export function parseSamples(tsv: string) {
  const rows = tsv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [id, lang, expected, note] = sample.parse(line.split("\t"));
      return { id, lang, expected, note };
    });
  if (!rows.length || new Set(rows.map((r) => r.id)).size !== rows.length)
    throw Error("Check sample ids");
  return rows;
}
