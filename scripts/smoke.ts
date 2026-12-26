import { chromium } from "@playwright/test";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { strict as assert } from "node:assert";
import { createApi } from "../server/api.ts";
import { Journal, verify } from "../server/journal.ts";
const journal = new Journal(":memory:");
const api = createApi({
  journal,
  root: "dist-local",
  provider: process.argv.includes("--ollama") ? "ollama" : undefined,
});
api.listen(0, "127.0.0.1");
await once(api, "listening");
const port = (api.address() as AddressInfo).port;
try {
  const browser = await chromium.launch({
    channel: process.env.CHROME === "1" ? "chrome" : undefined,
  });
  try {
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:" + port);
    await page.getByText("Reset view").waitFor();
    if (process.argv.includes("--ollama")) {
      await page.getByText("Run Ollama").click();
      await page.getByText("Qwen3.5 2B · Live").waitFor();
    }
    await page.getByRole("switch").click();
    await page.getByRole("button", { name: "Record review" }).click();
    await page.getByText("5 open").waitFor();
    await page.reload();
    await page.getByText("5 open").waitFor();
    assert.equal(journal.all().length, 1);
    assert.ok(verify(journal.all()));
    assert.equal(
      (await page.request.get("http://127.0.0.1:" + port + "/package.json")).status(),
      404,
    );
    console.log(
      "Connected flow passed, one persisted review. Ollama live:",
      process.argv.includes("--ollama"),
    );
  } finally {
    await browser.close();
  }
} finally {
  api.close();
  journal.close();
}
