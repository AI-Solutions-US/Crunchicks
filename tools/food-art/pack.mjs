// Trims each render and writes WebP: node pack.mjs <pngDir> <outDir> [width]
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
const [,, input, output, width = "400"] = process.argv;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const page = await browser.newPage();
await page.goto("about:blank");
fs.mkdirSync(output, { recursive: true });
let total = 0;
for (const file of fs.readdirSync(input).filter((name) => name.endsWith(".png"))) {
  const data = await page.evaluate(async ([src, max]) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, canvas.width, canvas.height);
    let [left, top, right, bottom] = [canvas.width, canvas.height, 0, 0];
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      if (pixels[(y * canvas.width + x) * 4 + 3] > 20) {
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
    const [w, h] = [right - left + 1, bottom - top + 1];
    const scale = Math.min(1, max / Math.max(w, h));
    const out = document.createElement("canvas");
    out.width = Math.round(w * scale);
    out.height = Math.round(h * scale);
    const target = out.getContext("2d");
    target.imageSmoothingQuality = "high";
    target.drawImage(canvas, left, top, w, h, 0, 0, out.width, out.height);
    return out.toDataURL("image/webp", 0.8);
  }, [`data:image/png;base64,${fs.readFileSync(path.join(input, file), "base64")}`, Number(width)]);
  const bytes = Buffer.from(data.split(",")[1], "base64");
  total += bytes.length;
  fs.writeFileSync(path.join(output, file.replace(".png", ".webp")), bytes);
}
console.log(`${Math.round(total / 1024)} KB in total`);
await browser.close();
