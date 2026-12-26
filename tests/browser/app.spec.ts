import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
test("raw evidence replay handles a one-cent cliff and invalid inputs", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Evidence lab" }).click();
  const lab = page.getByRole("dialog");
  await expect(lab).toContainText("Eligible for human review");
  await lab.getByText("Below tier").click();
  await expect(lab).toContainText("Claim does not match");
  await expect(lab).toContainText("2%");
  await lab.getByText("Next quarter").click();
  await expect(lab).toContainText("Outside quarter");
  await lab.getByText("Already booked").click();
  await expect(lab).toContainText("Need exactly one late invoice");
  await lab.getByText("Expired certificate").click();
  await expect(lab).toContainText("Certificate expired");
  await lab.getByLabel("Evidence JSON").fill("invalid");
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".totals strong")).toHaveText("$7,920");
});
test("reconcile, inspect evidence, export and reset", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Cobalt Media" })).toBeVisible();
  await expect(page.locator(".totals strong")).toHaveText("$7,920");
  await expect(page.getByText("Model conflicts with records")).toBeVisible();
  await page.getByText("Compare 4B replay").click();
  await expect(page.getByText("Missing invoice", { exact: true })).toBeVisible();
  await expect(page.locator(".totals strong")).toHaveText("$7,920");
  await page.getByText("Compare 2B replay").click();
  const log = page.getByRole("button", { name: "Record review" });
  await expect(log).toBeDisabled();
  await page.getByRole("switch").click();
  await expect(page.locator(".totals strong")).toHaveText("$12,240");
  await expect(page.locator("tfoot")).toContainText("$408,000");
  await page.getByRole("button", { name: "Policy", exact: true }).click();
  await expect(page.locator(".detail")).toContainText("AP-26.2");
  await page.getByRole("button", { name: "Decision trace" }).click();
  await expect(page.locator(".detail")).toContainText("$408,000 × 3%");
  const downloaded = page.waitForEvent("download");
  await page.getByText("Export case").click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe("RL-1042.json");
  const stream = await file.createReadStream();
  let body = "";
  for await (const chunk of stream) body += chunk;
  expect(JSON.parse(body)).toMatchObject({
    ready: true,
    eligible: 1224000,
    paymentInitiated: false,
  });
  await log.click();
  await expect(page.getByText("5 open")).toBeVisible();
  await page.getByText("Reset demo").click();
  await expect(page.locator(".totals strong")).toHaveText("$7,920");
  expect(errors).toEqual([]);
});
test("all decisions and failure review", async ({ page }) => {
  await page.goto("./");
  for (let i = 0; i < 5; i++) {
    await page.locator(".case").nth(i).click();
    await page.getByRole("switch").click();
    await expect(page.getByRole("button", { name: "Record review" })).toBeEnabled();
  }
  await page.locator(".case").nth(5).click();
  await expect(page.getByRole("switch")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Record review" })).toBeDisabled();
  await page.getByRole("link", { name: "Evaluation", exact: true }).click();
  await expect(page.locator(".pred:not(.labels)")).toHaveCount(6);
  await page.getByText("7 predictions differ").click();
  await expect(page.locator(".pred:not(.labels)")).toHaveCount(7);
  await page.getByText("2 agree on the wrong answer").click();
  await expect(page.locator(".pred:not(.labels)")).toHaveCount(2);
  await page.getByRole("button", { name: /Qwen3.5 4B/ }).click();
  await page.getByLabel("Result filter").selectOption("all");
  await expect(page.locator(".pred:not(.labels)")).toHaveCount(48);
  await page.getByLabel("Language", { exact: true }).selectOption("EN");
  await expect(page.locator(".pred:not(.labels)")).toHaveCount(20);
});
test("commercial sensitivity changes the decision and briefing", async ({ page }) => {
  await page.goto("./#pilot");
  await page.getByRole("button", { name: "Agency" }).click();
  await expect(page.locator(".hero")).toContainText("Hold");
  await page.getByRole("button", { name: "Platform" }).click();
  await expect(page.locator(".pilot-results")).toContainText("Qualify for enterprise");
  await page.getByLabel("Assisted share (%)").fill("0");
  await expect(page.locator(".hero")).toContainText("Hold");
  await page.getByText("Present this scenario").click();
  await expect(page.locator(".controls")).toContainText("1 / 6");
  for (let i = 2; i <= 5; i++) {
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".controls")).toContainText(i + " / 6");
  }
  await expect(page.locator(".slide.current")).toContainText("buyer should wait");
});
for (const width of [1440, 1024, 768, 390, 320]) {
  test("layout " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width > 900 ? 960 : 844 });
    for (const view of ["desk", "evaluation", "pilot", "briefing"]) {
      await page.goto("./#" + view);
      await page.waitForSelector(
        {
          desk: ".desk",
          evaluation: ".findings",
          pilot: ".pilot-layout",
          briefing: ".slide.current",
        }[view]!,
      );
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        view,
      ).toBeLessThanOrEqual(width);
      if (process.env.CAPTURE && [1440, 390].includes(width)) {
        mkdirSync(".local/capture", { recursive: true });
        await page.screenshot({ path: ".local/capture/" + view + width + ".png", fullPage: true });
        if (view === "briefing" && width === 1440)
          await page.pdf({
            path: ".local/capture/briefing.pdf",
            preferCSSPageSize: true,
            printBackground: true,
          });
      }
    }
  });
}
