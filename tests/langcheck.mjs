import { builtins } from "../src/languages.js";
import { specs } from "../src/modes.js";
import { EditorState } from "@codemirror/state";
import { Compartment } from "@codemirror/state";
import fs from "node:fs";
const ids = JSON.parse(fs.readFileSync("tests/lang-ids.json", "utf8"));
const names = {
  ...Object.fromEntries(
    Object.keys(builtins).map((name) => [name.toUpperCase(), name]),
  ),
  ...Object.fromEntries(specs.map((x) => [x[0], x[1]])),
  CPP: "C++",
  CS: "C#",
  OBJC: "Objective-C",
  TEXT: "일반 텍스트",
  JS: "JavaScript",
  PROPS: "Properties",
  BASH: "Shell",
  GOLANG: "Go",
};
const sample = "int answer = 42;\n// hello\n";
const mode = new Compartment();
let state = EditorState.create({ doc: sample, extensions: [mode.of([])] });
const checks = Object.entries(ids).map(([id, number]) => {
  const lang = names[id.slice(9)];
  if (!lang) throw Error(id);
  const ext = builtins[lang]();
  state = state.update({ effects: mode.reconfigure(ext) }).state;
  if (state.doc.toString() !== sample || mode.get(state) !== ext)
    throw Error(id);
  return { id, number, lang };
});
if (checks.length !== 94 || new Set(checks.map((c) => c.lang)).size !== 94)
  throw Error("language mapping");
fs.writeFileSync("languages.json", JSON.stringify({ sample, checks }));
