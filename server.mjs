import { createServer } from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const contentTypes = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json" };
async function launchBrowser() {
  try { return await chromium.launch({ headless: true, channel: "chrome", args: ["--no-proxy-server"] }); }
  catch { return chromium.launch({ headless: true }); }
}

function readBody(req, limit = 100 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", chunk => { size += chunk.length; if (size > limit) { reject(new Error("Export request is too large (limit 100 MB).")); req.destroy(); } else chunks.push(chunk); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch { reject(new Error("Invalid export settings.")); } });
    req.on("error", reject);
  });
}
function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
    let err = ""; child.stderr.on("data", chunk => { err += chunk.toString(); if (err.length > 12000) err = err.slice(-12000); });
    child.on("error", error => reject(new Error("FFmpeg could not start. Install FFmpeg and make sure it is on PATH. " + error.message)));
    child.on("close", code => code === 0 ? resolve() : reject(new Error("MP4 encoding failed. " + err.slice(-1800))));
  });
}
async function exportMp4(req, res) {
  let temp;
  try {
    const data = await readBody(req);
    const duration = Math.max(1, Math.min(5, Number.isFinite(Number(data.settings?.duration)) ? Number(data.settings.duration) : 2.4));
    const selected = Math.max(0, Math.min(9, Number.isFinite(Number(data.settings?.selected)) ? Number(data.settings.selected) : 0));
    const intensity = Math.max(0, Math.min(100, Number.isFinite(Number(data.settings?.intensity)) ? Number(data.settings.intensity) : 60));
    if (!Array.isArray(data.images) || data.images.length !== 2 || data.images.some(src => typeof src !== "string" || (!src.startsWith("data:image/") && !src.startsWith("./assets/")))) throw new Error("Choose two valid portrait images before exporting.");
    const browser = await launchBrowser();
    temp = await mkdtemp(path.join(tmpdir(), "vow-render-"));
    try {
      const page = await browser.newPage({ viewport: { width: 1980, height: 1320 }, deviceScaleFactor: 1 });
      await page.goto("http://127.0.0.1:" + port + "/", { waitUntil: "load" });
      await page.addStyleTag({ content: ".shell{width:1980px;max-width:none;padding:0}.studio{display:block}.preview-panel{width:1920px;height:1080px;padding:0;border:0}.stage{width:1920px;height:1080px;aspect-ratio:auto}.toolbar,.asset-controls,.export-status{display:none!important}" });
      await page.evaluate(payload => window.VowDemo.prepareExport(payload), { settings: { duration, selected, intensity }, images: data.images });
      const stage = page.locator("#stage");
      const frames = Math.ceil(duration * 30) + 1;
      for (let i = 0; i < frames; i++) {
        await page.evaluate(progress => window.VowDemo.setProgress(progress), i / (frames - 1));
        await stage.screenshot({ path: path.join(temp, "frame-" + String(i).padStart(5, "0") + ".png"), animations: "allow" });
      }
      const out = path.join(temp, "vow-transition.mp4");
      await runFfmpeg(["-y", "-hide_banner", "-loglevel", "error", "-framerate", "30", "-i", path.join(temp, "frame-%05d.png"), "-frames:v", String(frames), "-vf", "scale=1920:1080:flags=lanczos,setsar=1", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]);
      const video = await readFile(out);
      res.writeHead(200, { "content-type": "video/mp4", "content-length": video.length, "content-disposition": 'attachment; filename="vow-transition.mp4"', "cache-control": "no-store" });
      res.end(video);
    } finally { await browser.close(); }
  } catch (error) {
    if (!res.headersSent) { res.writeHead(500, { "content-type": "application/json; charset=utf-8" }); res.end(JSON.stringify({ error: error.message || "MP4 export failed." })); }
  } finally { if (temp) await rm(temp, { recursive: true, force: true }); }
}
const server = createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/export") return void exportMp4(req, res);
  const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = path.resolve(root, requested);
  if (!file.startsWith(root + path.sep) || !existsSync(file)) { res.writeHead(404); res.end("Not found"); return; }
  const ext = path.extname(file);
  res.writeHead(200, { "content-type": contentTypes[ext] || "application/octet-stream", "cache-control": "no-cache" });
  createReadStream(file).pipe(res);
});
server.listen(port, "127.0.0.1", () => console.log("Vow Transition Studio: http://127.0.0.1:" + port));

