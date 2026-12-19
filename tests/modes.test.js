import { test } from "node:test";
import assert from "node:assert/strict";
import { specs, modeFor } from "../src/modes.js";
import { extensions } from "../src/languages.js";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree } from "@codemirror/language";
for (const spec of specs)
  test("mode " + spec[0], () => {
    const [id, name, ext, mode, words] = spec;
    const code =
      {
        IHEX: ":1200AB11",
        SREC: "S123AB10",
        TEHEX: "%12FF",
        ESCSEQ: "\u001b[31mHello",
        TXT2TAGS: "= Hello =",
        MSSQL: "select top 1 a from t",
        ASN1: "DEFINITIONS ::= BEGIN",
        ASM: "mov %eax, %ebx",
        COFFEESCRIPT: "square = (x) -> x * x",
        D: "int main() {}",
        FORTH: "1 2 + .",
        FORTRAN_77: "program hello",
        CAML: "let x = 1",
        LISP: "(defun add (x y) (+ x y))",
        MATLAB: "function x=add(a,b)",
        NSIS: "Section test",
        SAS: "data work;",
        SMALLTALK: "Transcript show: 'hello'.",
        VERILOG: "module main;",
        VHDL: "entity my_test is",
      }[id] || words.split(" ")[0] + " hello = 42";
    const doc = (code + "\n").repeat(100);
    const state = EditorState.create({ doc, extensions: [modeFor(spec)()] });
    assert.equal(extensions.get(ext.split(" ")[0]), name);
    const tree = ensureSyntaxTree(state, doc.length, 2000);
    assert.ok(tree && tree.length === doc.length);
    assert.ok(tree.topNode.firstChild, id);
  });
