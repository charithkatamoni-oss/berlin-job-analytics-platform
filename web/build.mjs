import { build } from "esbuild";
import fs from "node:fs";
fs.rmSync("../build", { recursive: true, force: true });
fs.cpSync("public", "../build", { recursive: true });
await build({
  entryPoints: ["src/app.jsx"],
  bundle: true,
  splitting: true,
  format: "esm",
  minify: true,
  outdir: "../build",
  loader: { ".woff2": "file" },
  target: "es2020",
  legalComments: "eof",
});
const notices = [
  "three",
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "@fontsource-variable/inter",
].map((name) => {
  const dir = "node_modules/" + name + "/";
  return (
    name +
    "\n" +
    fs.readFileSync(
      dir + fs.readdirSync(dir).find((x) => x.startsWith("LICENSE")),
      "utf8",
    )
  );
});
fs.writeFileSync("../build/licenses.txt", notices.join("\n\n"));
