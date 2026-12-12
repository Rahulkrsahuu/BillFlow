import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
export function patchHtml(html) {
  if (!/<\/head\s*>/i.test(html))
    throw Error("index.html has no closing head tag");
  const cleaned = html
    .replace(
      /<!-- BILLFLOW PWA START -->[\s\S]*?<!-- BILLFLOW PWA END -->\s*/g,
      "",
    )
    .replace(
      /<link\b[^>]*\brel\s*=\s*["'](?:manifest|apple-touch-icon|icon)["'][^>]*>\s*/gi,
      "",
    )
    .replace(/<meta\b[^>]*\bname\s*=\s*["']theme-color["'][^>]*>\s*/gi, "");
  return cleaned.replace(
    /<\/head\s*>/i,
    `<!-- BILLFLOW PWA START -->
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="icon" type="image/png" href="/billflow-icons/icon-192.png">
    <link rel="apple-touch-icon" href="/billflow-icons/apple-touch-icon.png">
    <meta name="theme-color" content="#4F46E5">
    <!-- BILLFLOW PWA END -->
  </head>`,
  );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const path = resolve(process.argv[2] || "index.html");
  const html = readFileSync(path, "utf8");
  writeFileSync(path, patchHtml(html), "utf8");
  console.log("PWA metadata installed in " + path);
}
