/** Build a single-file, offline copy of the snapshot dashboard. */
import { build } from "esbuild";
import fs from "node:fs";

const assets = {};
for (const [file, type] of Object.entries({
  "day.webp": "image/webp",
  "night.webp": "image/webp",
  "skills.csv": "text/csv",
  "pulse.svg": "image/svg+xml",
})) {
  assets[file] =
    "data:" +
    type +
    ";base64," +
    fs.readFileSync("public/" + file).toString("base64");
}
const bundle = await build({
  entryPoints: ["src/app.jsx"],
  outfile: "offline.js",
  write: false,
  bundle: true,
  format: "iife",
  minify: true,
  target: "es2020",
  legalComments: "eof",
  loader: { ".woff2": "dataurl" },
  define: { __OFFLINE__: "true" },
});
const output = (ext) =>
  bundle.outputFiles.find((x) => x.path.endsWith(ext)).text;
const snapshot = JSON.parse(fs.readFileSync("../api/berlin.json", "utf8"));
const inline = (x) => JSON.stringify(x).replaceAll("<", "\\u003c");
const init =
  "window.pulseSnapshot=" +
  inline(snapshot) +
  ";window.pulseAssets=" +
  inline(assets) +
  ";";
const script = output(".js").replace(/<\/script/gi, "<\\/script");
const licenses = fs
  .readFileSync("../build/licenses.txt", "utf8")
  .replaceAll("--", "–");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">
<title>Berlin Tech Pulse · Offline preview</title>
<link rel="icon" href="${assets["pulse.svg"]}"><style>${output(".css")}</style></head>
<body><div id="root"></div><noscript>Enable JavaScript to view this dashboard.</noscript>
<script>${init}${script}</script>
<!-- Third-party notices
${licenses}
-->
</body></html>`;
fs.mkdirSync("../docs", { recursive: true });
fs.writeFileSync("../docs/Berlin-Tech-Pulse.html", html);
