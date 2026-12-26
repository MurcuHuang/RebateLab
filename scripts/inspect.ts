import { readFileSync, statSync } from "node:fs";
import { matchPacket } from "../src/domain/packet.ts";
import { baseline } from "../src/domain/triage.ts";
import { infer, models } from "../server/provider.ts";

const [path, provider = "keywords"] = process.argv.slice(2);
if (!path || !statSync(path).isFile() || statSync(path).size > 128000)
  throw Error("Supply a JSON file under 128 KB");
const result = matchPacket(JSON.parse(readFileSync(path, "utf8")));
if (
  provider !== "keywords" &&
  provider !== "ollama" &&
  provider !== "challenger" &&
  provider !== "kimi"
)
  throw Error("Unknown provider");
// Only the shipped synthetic packet can be sent to a metered provider.
if (
  provider === "kimi" &&
  (path !== "data/close.json" ||
    !process.argv.includes("--allow-paid") ||
    !process.env.MOONSHOT_API_KEY)
)
  throw Error("Kimi requires the demo path, --allow-paid and MOONSHOT_API_KEY");
const { note } = result.data;
const triage =
  provider === "keywords"
    ? { prediction: baseline(note) }
    : await infer(provider, note, process.env.MOONSHOT_API_KEY);
console.log(
  JSON.stringify(
    {
      model: provider === "keywords" ? provider : models[provider],
      ...triage,
      routeConflict: !!result.candidate && triage.prediction.topic !== "invoice",
      checks: result.checks,
      policy: result.policy.id,
      original: result.original,
      proposed: result.proposed,
      reason: result.reason,
      paymentInitiated: false,
    },
    null,
    2,
  ),
);
