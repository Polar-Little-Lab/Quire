import { build } from "esbuild";
import fs from "node:fs";
async function bundle(file, define = {}) {
  return (
    await build({
      entryPoints: [file],
      bundle: true,
      minify: true,
      write: false,
      target: "safari16",
      define,
      legalComments: "inline",
    })
  ).outputFiles[0].text;
}
const script = await bundle("src/main.js", {
  APP_VERSION:JSON.stringify(JSON.parse(fs.readFileSync("package.json")).version),
  STREAM_SOURCE: JSON.stringify(await bundle("src/stream.js")),
  WORKER_SOURCE: JSON.stringify(await bundle("src/worker.js")),
});
fs.mkdirSync("dist", { recursive: true });
let notices = "";
for (let name of Object.keys(
  JSON.parse(fs.readFileSync("package-lock.json")).packages,
)) {
  if (!name || name.includes("esbuild") || !fs.existsSync(name)) continue;
  for (let file of fs
    .readdirSync(name)
    .filter((x) => /^(license|licence|copying)(\.|$)/i.test(x)))
    notices +=
      "\n" + name + "\n" + fs.readFileSync(name + "/" + file, "utf8") + "\n";
}
fs.writeFileSync("dist/Notices.txt", notices);
fs.writeFileSync(
  "dist/Quire.html",
  fs
    .readFileSync("src/page.html", "utf8")
    .replace("/*styles*/", () => fs.readFileSync("src/style.css", "utf8"))
    .replace("/*script*/", () => script.replaceAll("</script", "<\\/script"))
    .replace("/*notices*/", () => notices.replaceAll("--", "—")),
);
