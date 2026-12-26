// Capture the built app, not an illustration. Requires Chromium and ffmpeg on PATH.
import { chromium } from "@playwright/test";
import { preview } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const server = await preview({ preview: { host: "127.0.0.1", port: 4175, strictPort: true } });
const browser = await chromium.launch({
  channel: process.env.CHROME === "1" ? "chrome" : undefined,
});
const dir = ".local/tour";
mkdirSync(dir, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  await page.goto("http://127.0.0.1:4175");
  await page.getByText("Compare 4B replay").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const frames: string[] = [];
  async function frame(seconds: number) {
    const file = frames.length + ".png";
    await page.screenshot({ path: dir + "/" + file, animations: "disabled" });
    frames.push("file '" + file + "'\nduration " + seconds);
  }
  await frame(3.2);
  await page.getByText("Compare 4B replay").click();
  await frame(2.5);
  await page.getByRole("switch").click();
  await frame(3.5);
  await page.getByRole("button", { name: "Record review" }).click();
  await frame(2.5);
  await page.getByRole("link", { name: "Evaluation", exact: true }).click();
  await page.getByText("2 agree on the wrong answer").click();
  await frame(4);
  await page.getByRole("link", { name: "Pilot case" }).click();
  await frame(4);
  await page.getByRole("button", { name: "Platform" }).click();
  await frame(3.5);
  // Keep the printable brief aligned with the README and field guide's Network scenario.
  await page.getByRole("button", { name: "Network" }).click();
  await page.getByRole("link", { name: "Briefing" }).click();
  await page.locator(".slide.current").waitFor();
  await page.pdf({ path: "docs/briefing.pdf", preferCSSPageSize: true, printBackground: true });
  const ff = process.env.FFMPEG ?? "ffmpeg";
  const encode = (count: number, name: string, args: string[]) => {
    writeFileSync(
      dir + "/frames.txt",
      frames.slice(0, count).join("\n") + "\nfile '" + (count - 1) + ".png'\n",
    );
    execFileSync(ff, [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      dir + "/frames.txt",
      ...args,
      name,
    ]);
  };
  encode(4, "docs/review.gif", [
    "-filter_complex",
    "fps=2,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
    "-loop",
    "0",
  ]);
  encode(7, dir + "/walkthrough.mp4", [
    "-an",
    "-vf",
    "fps=12,format=yuv420p",
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-movflags",
    "+faststart",
  ]);
} finally {
  await browser.close();
  await server.close();
}
