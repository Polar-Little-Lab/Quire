import {parseExtraPairs} from "./notepadXml.js";
import { specs, modeFor } from "./modes.js";
import { StreamLanguage, foldService } from "@codemirror/language";
import { cpp } from "@codemirror/lang-cpp";
import { go } from "@codemirror/lang-go";
import { rust } from "@codemirror/lang-rust";
import { sass } from "@codemirror/lang-sass";
import { php } from "@codemirror/lang-php";
import { yaml } from "@codemirror/lang-yaml";
import { vue } from "@codemirror/lang-vue";
import {
  c,
  csharp,
  scala,
  kotlin,
  objectiveC,
  objectiveCpp,
  shader,
} from "@codemirror/legacy-modes/mode/clike";
import { shell } from "@codemirror/legacy-modes/mode/shell";
import { powerShell } from "@codemirror/legacy-modes/mode/powershell";
import { dockerFile } from "@codemirror/legacy-modes/mode/dockerfile";
import { vbScript } from "@codemirror/legacy-modes/mode/vbscript";
import { properties } from "@codemirror/legacy-modes/mode/properties";
import { stex } from "@codemirror/legacy-modes/mode/stex";

import { lua } from "@codemirror/legacy-modes/mode/lua";
import { ruby } from "@codemirror/legacy-modes/mode/ruby";
import { perl } from "@codemirror/legacy-modes/mode/perl";
import { swift } from "@codemirror/legacy-modes/mode/swift";
import { diff } from "@codemirror/legacy-modes/mode/diff";
import { toml } from "@codemirror/legacy-modes/mode/toml";
import { nginx } from "@codemirror/legacy-modes/mode/nginx";
import { groovy } from "@codemirror/legacy-modes/mode/groovy";
import { pascal } from "@codemirror/legacy-modes/mode/pascal";
import { vb } from "@codemirror/legacy-modes/mode/vb";
import { r } from "@codemirror/legacy-modes/mode/r";
import { octave } from "@codemirror/legacy-modes/mode/octave";
import { haskell } from "@codemirror/legacy-modes/mode/haskell";
import { fortran } from "@codemirror/legacy-modes/mode/fortran";
import { erlang } from "@codemirror/legacy-modes/mode/erlang";
import { cobol } from "@codemirror/legacy-modes/mode/cobol";
import { cmake } from "@codemirror/legacy-modes/mode/cmake";
import { scheme } from "@codemirror/legacy-modes/mode/scheme";
import { clojure } from "@codemirror/legacy-modes/mode/clojure";
import { elm } from "@codemirror/legacy-modes/mode/elm";
import { tcl } from "@codemirror/legacy-modes/mode/tcl";

export const extensions = new Map();
export const extra = {
  Rust: rust,
  "C++": cpp,
  Go: go,
  Sass: sass,
  PHP: php,
  YAML: yaml,
  Vue: vue,
};
for (const [name, parser] of Object.entries({
  C: c,
  "C#": csharp,
  Scala: scala,
  Kotlin: kotlin,
  "Objective-C": objectiveC,
  "Objective-C++": objectiveCpp,
  GLSL: shader,
  Shell: shell,
  PowerShell: powerShell,
  Dockerfile: dockerFile,
  VBScript: vbScript,
  INI: properties,
  LaTeX: stex,
  Lua: lua,
  Ruby: ruby,
  Perl: perl,
  Swift: swift,
  Diff: diff,
  TOML: toml,
  Nginx: nginx,
  Groovy: groovy,
  Pascal: pascal,
  VB: vb,
  R: r,
  Octave: octave,
  Haskell: haskell,
  Fortran: fortran,
  Erlang: erlang,
  COBOL: cobol,
  CMake: cmake,
  Scheme: scheme,
  Clojure: clojure,
  Elm: elm,
  Tcl: tcl,
})) {
  const lang = StreamLanguage.define(parser);
  extra[name] = () => lang;
}
for (const [name, ext] of Object.entries({
  Rust: "rs",
  "C++": "cpp cxx cc hpp hh",
  Go: "go",
  Sass: "scss sass",
  PHP: "php phtml",
  YAML: "yml yaml",
  Vue: "vue",
  C: "c h",
  "C#": "cs",
  Scala: "scala",
  Kotlin: "kt kts",
  "Objective-C": "m",
  "Objective-C++": "mm",
  GLSL: "glsl frag vert",
  Shell: "sh zsh bash",
  PowerShell: "ps1 psm1",
  Dockerfile: "dockerfile",
  VBScript: "vbs",
  INI: "ini cfg properties env",
  LaTeX: "tex",
  Lua: "lua",
  Ruby: "rb",
  Perl: "pl pm",
  Swift: "swift",
  Diff: "diff patch",
  TOML: "toml",
  Nginx: "nginx",
  Groovy: "groovy gradle",
  Pascal: "pas",
  VB: "vb",
  R: "r",
  Octave: "oct",
  Haskell: "hs",
  Fortran: "f f90",
  Erlang: "erl",
  COBOL: "cob",
  CMake: "cmake",
  Scheme: "scm",
  Clojure: "clj",
  Elm: "elm",
  Tcl: "tcl",
  JavaScript: "mjs cjs jsx",
  TypeScript: "tsx",
  Markdown: "markdown",
  XML: "xsd svg",
})) {
  for (const x of ext.split(" ")) extensions.set(x, name);
}
export function customLanguage({
  words,
  comment, blockOpen, blockClose, extraPairs,
  operators = "",
  open,
  close,
  foldOpen,
  foldClose,
  insensitive,
}) {
  const norm = (w) => (insensitive ? w.toLowerCase() : w);
  const ops = operators
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  const keywords = new Set(words.split(/[\s,]+/).map(norm));
  const quotes = [...(open && close ? [[open,close]] : []), ...parseExtraPairs(extraPairs)]
    .sort((a,b)=>b[0].length-a[0].length);
  const mode = StreamLanguage.define({
    startState:()=>({block:false}),
    token(s,state) {
      if (!state.block && s.eatSpace()) return null;
      if (state.block || (blockOpen && blockClose && s.match(blockOpen))) {
        state.block=true;
        while(!s.eol()) {
          if(s.match(blockClose)){state.block=false;break;}
          s.next();
        }
        return "comment";
      }
      if (comment && s.match(comment)) {
        s.skipToEnd();
        return "comment";
      }
      const quote=quotes.find(([start])=>s.match(start));
      if (quote) {
        while (!s.eol() && !s.match(quote[1])) {
          if (s.next() === "\\" && !s.eol()) s.next();
        }
        return "string";
      }
      if (ops.some((op) => s.match(op))) return "operator";
      if (s.match(/^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/)) return "string";
      if (s.match(/^\d+(?:\.\d+)?/)) return "number";
      const word = s.match(/^[\p{L}_$][\p{L}\p{N}_$]*/u);
      if (word) return keywords.has(norm(word[0])) ? "keyword" : null;
      s.next();
      return null;
    },
  });
  if (!foldOpen || !foldClose) return () => mode;
  const starts = new Set(norm(foldOpen).split(/\s+/)),
    ends = new Set(norm(foldClose).split(/\s+/));
  const token = (line) => norm(line.text.trimStart().split(/\s+/, 1)[0]);
  return () => [
    mode,
    foldService.of((state, from, to) => {
      const first = state.doc.lineAt(from);
      if (!starts.has(token(first))) return null;
      let depth = 1;
      for (let n = first.number + 1; n <= state.doc.lines; n++) {
        const word = token(state.doc.line(n));
        if (starts.has(word)) depth++;
        else if (ends.has(word) && !--depth)
          return { from: to, to: state.doc.line(n).to };
      }
      return null;
    }),
  ];
}
export function outline(doc) {
  const results = [];
  for (let i = 1; i <= doc.lines && results.length < 4000; i++) {
    const line = doc.line(i).text.slice(0, 400).trim();
    const match = line.match(
      /^(?:export\s+|default\s+|public\s+|private\s+|protected\s+|static\s+|async\s+|override\s+|final\s+|abstract\s+|open\s+|pub\s+)*(?:(?:function\*?|def|class|interface|fun|fn|struct|enum|func|trait|object|record|module)\s+(?:\([^)]*\)\s*)?([\p{L}\d_$.]+)|(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function|\([^)]*\)\s*=>)|(?:[\w<>?,\[\].]+\s+)*([\w$]+)\s*\([^;{}]*\)\s*(?:throws[^{]+)?\s*\{|(#{1,6}\s+.+)|(?:create\s+(?:or\s+replace\s+)?(?:function|procedure|view|table))\s+([\w.]+))/iu,
    );
    if (match && !/^(if|for|while|switch|catch|return|else|try)\b/.test(line))
      results.push({ line: i, label: match.slice(1).find(Boolean) });
  }
  return results;
}
for (const spec of specs) {
  extra[spec[1]] = modeFor(spec);
  for (const key of spec[2].split(" ")) extensions.set(key, spec[1]);
}
import { javascript } from "@codemirror/lang-javascript";
import { java } from "@codemirror/lang-java";
import { python } from "@codemirror/lang-python";
import { json } from "@codemirror/lang-json";
import { sql } from "@codemirror/lang-sql";
import { html } from "@codemirror/lang-html";
import { xml } from "@codemirror/lang-xml";
import { css } from "@codemirror/lang-css";
import { markdown } from "@codemirror/lang-markdown";
extensions.set("properties", "Properties");
extensions.set("plaintex", "TeX");
export const builtins = {
  ...extra,
  Properties: () => StreamLanguage.define(properties),
  TeX: () => StreamLanguage.define(stex),
  "일반 텍스트": () => [],
  SQL: sql,
  JSON: json,
  Java: java,
  JavaScript: javascript,
  TypeScript: () => javascript({ typescript: true }),
  HTML: html,
  XML: xml,
  CSS: css,
  Python: python,
  Markdown: markdown,
};
