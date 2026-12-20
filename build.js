import { build } from "esbuild";
import fs from "node:fs";
const audit=process.argv.includes("--audit");
async function bundle(file, define = {}) {
  return (
    await build({
      ...(audit&&file==="src/main.js"?{stdin:{contents:fs.readFileSync(file,"utf8")+"\n;"+fs.readFileSync("tests/audit.js","utf8"),resolveDir:"src",loader:"js"}}:{entryPoints:[file]}),
      bundle: true,
      minify: true,
      write: false,
      target: "safari16",
      define,
      legalComments: "inline",
    })
  ).outputFiles[0].text;
}

const matrix = fs
  .readFileSync("docs/coverage.csv", "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const fields = Array.from(
      (line + ",").matchAll(/(?:"((?:[^"]|"")*)"|([^,]*)),/g),
      (m) => m[1]?.replaceAll('""', '"') ?? m[2],
    );
    if (fields.length !== 13)
      throw Error("Malformed coverage row " + fields[0]);
    return [0, 1, 3, 6, 9, 11, 12, 4, 2, 10].map((i) => fields[i]);
  });
if (
  matrix.length !== 496 ||
  new Set(matrix.map((r) => r[0] + r[1])).size !== 496
)
  throw Error("Unexpected coverage matrix");
const script = await bundle("src/main.js", {

  APP_BUILD: JSON.stringify(fs.readFileSync("mac/Info.plist","utf8").match(/<key>CFBundleVersion<\/key>\s*<string>(\d+)<\/string>/)[1]),
  APP_ICON: JSON.stringify(fs.readFileSync("mac/Quire.svg","utf8")),
  APP_VERSION: JSON.stringify(
    JSON.parse(fs.readFileSync("package.json")).version,
  ),
  STREAM_SOURCE: JSON.stringify(await bundle("src/stream.js")),
  WORKER_SOURCE: JSON.stringify(await bundle("src/worker.js")),
});
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/Formatter.js",await bundle("src/formatterWorker.js"));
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
  audit?"dist/audit.html":"dist/Quire.html",
  fs
    .readFileSync("src/page.html", "utf8")
    .replace("/*styles*/", () => fs.readFileSync("src/style.css", "utf8"))
    .replace("/*script*/", () => script.replaceAll("</script", "<\\/script"))
    .replace("/*notices*/", () => notices.replaceAll("--", "—")),
);
