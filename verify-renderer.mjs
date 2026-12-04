import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";

let browser;
try { browser = await chromium.launch({ headless: true, channel: "chrome", args: ["--no-proxy-server"] }); }
catch { browser = await chromium.launch({ headless: true }); }
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
try {
  await page.goto(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "index.html")).href, { waitUntil: "load" });
  const names = await page.evaluate(() => window.VowTransitions.names);
  if (names.length !== 10) throw new Error("Expected 10 transition definitions.");
  const positions = [0, 0.25, 0.5, 0.75, 1];
  let frames = 0;
  for (let transition = 0; transition < names.length; transition++) {
    await page.evaluate(async index => {
      await window.VowDemo.prepareExport({ settings: { selected: index, duration: 2.4, intensity: 60 }, images: ["./assets/portrait-a.svg", "./assets/portrait-b.svg"] });
    }, transition);
    let firstFrame;
    for (const progress of positions) {
      await page.evaluate(value => window.VowDemo.setProgress(value), progress);
      const result = await page.evaluate(() => {
        const stage = document.querySelector("#stage").getBoundingClientRect();
        const alphaA = Number.parseFloat(getComputedStyle(document.querySelector(".photo-a")).opacity);
        const alphaB = Number.parseFloat(getComputedStyle(document.querySelector(".photo-b")).opacity);
        return { width: stage.width, height: stage.height, alphaA, alphaB };
      });
      if (!result.width || !result.height || !Number.isFinite(result.alphaA) || !Number.isFinite(result.alphaB) || result.alphaA < 0 || result.alphaA > 1 || result.alphaB < 0 || result.alphaB > 1) throw new Error(names[transition] + " produced an invalid frame at progress " + progress);
      const pixels = await page.locator("#stage").screenshot();
      const hash = createHash("sha256").update(pixels).digest("hex");
      if (progress === 0) firstFrame = hash;
      if (progress === 1 && hash === firstFrame) throw new Error(names[transition] + " did not change between its start and end frames.");
      frames++;
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Chromium render check passed: " + names.length + " effects × " + positions.length + " seek positions = " + frames + " distinct frames; no browser errors.");
} finally {
  await browser.close();
}

