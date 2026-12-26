import { mkdirSync } from "node:fs";
import { createApi } from "./api.ts";
import { Journal } from "./journal.ts";

const provider = process.env.PROVIDER || undefined;
if (provider !== undefined && provider !== "ollama" && provider !== "kimi")
  throw Error("Unknown provider");
if (provider === "kimi" && (!process.env.MOONSHOT_API_KEY || process.env.ALLOW_PAID !== "yes"))
  throw Error("Kimi requires MOONSHOT_API_KEY and ALLOW_PAID=yes");
mkdirSync(".local", { recursive: true });
const journal = new Journal(".local/reviews.db");
const api = createApi({ journal, provider, key: process.env.MOONSHOT_API_KEY, root: "dist-local" });
api.listen(8787, process.env.CONTAINER === "yes" ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("RebateLab API on port 8787 · " + (provider ?? "replay")),
);
function stop() {
  api.close(() => journal.close());
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
