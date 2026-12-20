import fs from "node:fs";
const byteFixtures = JSON.parse(
  fs.readFileSync(new URL("./bytes.json", import.meta.url)),
);
import test from "node:test";
import assert from "node:assert/strict";
import { scan, apply, macro, formatJSON } from "../src/core.js";
import { lessons } from "../src/guide.js";
import { decode, encode, encodings } from "../src/codec.js";
const examples = [
  "완료",
  "2048",
  "order_id=2048",
  "14:12 INFO",
  "KR / 서울",
  "server.txt",
  "'2048',",
];
lessons.forEach(([name, find, replace, rx, text], i) =>
  test(name, () => {
    const out = apply(text, scan({ text, find, replace, rx }));
    assert(out.includes(examples[i]));
    if (i === 3) assert(!out.includes("ERROR"));
  }),
);
for (const enc of encodings)
  for (const eol of ["LF", "CRLF", "CR"])
    test(enc + " " + eol, () => {
      if (byteFixtures[enc]) {
        const [sample, hex] = byteFixtures[enc];
        assert.equal(
          Buffer.from(encode(sample, enc, eol)).toString("hex"),
          hex,
        );
        assert.equal(decode(Buffer.from(hex, "hex"), enc).text, sample);
        assert.throws(() => encode("😀", enc, eol));
      }
      const text = byteFixtures[enc]
        ? byteFixtures[enc][0] + "\nABC\n"
        : "가나다\n주문 1024\n";
      const b = encode(text, enc, eol);
      const actual = decode(b, enc);
      assert.equal(actual.text, text);
      assert.equal(actual.eol, eol);
      assert.deepEqual(encode(actual.text, actual.enc, actual.eol), b);
    });
test("CP949 known bytes", () => {
  assert.deepEqual([...encode("가", "CP949", "LF")], [176, 161]);
  assert.equal(decode(new Uint8Array([176, 161])).text, "가");
});
test("reject incompatible output", () => {
  assert.throws(() => encode("😀", "CP949", "LF"));
  assert.throws(() => encode("힣", "EUC-KR", "LF"));
  assert.throws(() => encode("x", "UTF-8", "혼합"));
  assert.equal(decode(new TextEncoder().encode("a\r\nb\n")).eol, "혼합");
});
test("literal special characters", () => {
  const s = ".*$[]{}?+\\";
  assert.equal(scan({ text: s, find: s })[0].to, s.length);
});
test("invalid expression and missing group", () => {
  assert.throws(() => scan({ text: "a", find: "[", rx: true }));
  assert.throws(() => scan({ text: "a", find: "a", rx: true, replace: "$1" }));
});
test("zero width Unicode", () =>
  assert.deepEqual(
    scan({ text: "😎a", find: "(?=.)", rx: true }).map((m) => m.from),
    [0, 2],
  ));
test("replacement syntax", () =>
  assert.equal(
    scan({ text: "x", find: "(x)", rx: true, replace: "$$-$1-$&" })[0].insert,
    "$-x-x",
  ));
test("limit", () =>
  assert.throws(() => scan({ text: "123", find: ".", rx: true, limit: 2 })));
test("macro", () =>
  assert.equal(
    macro("b\na \nb", [
      { kind: "trim" },
      { kind: "unique" },
      { kind: "sort" },
      { kind: "col", mode: "앞에 추가", value: "KR-" },
    ]),
    "KR-a\nKR-b",
  ));
test("preserve JSON keys and numbers", () => {
  const s = '{"a":123456789123456789,"a":"\\\\\\"","k":[]}';
  assert.equal(formatJSON(formatJSON(s, false), true), s);
});

import { transforms } from "../src/transforms.js";
const transform = Object.fromEntries(
  transforms.map(([id, , run]) => [id, run]),
);
for (const [k, inp, out] of [
  ["INVERTCASE", "This 한글", "tHIS 한글"],
  ["REMOVEEMPTYLINES", "a\n\n\nb\n", "a\nb\n"],
  ["REMOVEEMPTYLINESWITHBLANK", "a\n  \n\nb\n", "a\nb\n"],
  ["REMOVE_CONSECUTIVE_DUP_LINES", "a\na\nb\na\n", "a\nb\na\n"],
  ["TRIM_BOTH", "  a \n b ", "a\nb"],
  ["SORTLINES_INTEGER_ASCENDING", "10\n-5\n2\n", "-5\n2\n10\n"],
  [
    "SORTLINES_INTEGER_DESCENDING",
    "9007199254740992\n9007199254740993",
    "9007199254740993\n9007199254740992",
  ],
  ["SORTLINES_DECIMALCOMMA_ASCENDING", "0,12\n0,1", "0,1\n0,12"],
  ["SORTLINES_LENGTH_DESCENDING", "가\nAB\n", "AB\n가\n"],
])
  test(k, () => assert.equal(transform[k](inp), out));
test("all transformations have unique ids and accept text", () => {
  assert.equal(Object.keys(transform).length, 36);
  for (const run of Object.values(transform))
    assert.equal(typeof run("1\n2\n"), "string");
});
test("invalid numeric input fails before replacing anything", () =>
  assert.throws(() => transform.SORTLINES_INTEGER_ASCENDING("12\nabc\n")));

import { numberLabel } from "../src/core.js";
import { replay } from "../src/replay.js";
for (const [find, replace, text, expected] of [
  [String.raw`(?i)tx=\K\d+`, "X", "TX=200", "TX=X"],
  [String.raw`\h+\R`, "/", "a   \nb", "a/b"],
  [String.raw`(?s)a.*b`, "ok", "a\nb", "ok"],
  [String.raw`\Qa.b\E`, "x", "a.b axb", "x axb"],
  ["(?<name>abc)", "\\U${name}\\E\\n\\1", "abc", "ABC\nabc"],
])
  test(find, () =>
    assert.equal(
      apply(text, scan({ text, find, replace, rx: true })),
      expected,
    ),
  );
test("hex columns", () =>
  assert.equal(
    numberLabel({ value: "14", step: 2, width: 4, radix: 16, repeat: 2 }, 2),
    "0010 ",
  ));
test("replay", () =>
  assert.equal(
    replay(
      "ab",
      [
        { kind: "input", offset: 0, remove: 0, text: "X", after: 1 },
        { kind: "motion", lines: 0, delta: 1 },
      ],
      0,
      2,
    ).text,
    "XaXb",
  ));

import { validatePlugin, newer, sample } from "../src/plugins.js";
test("plugin checks", () => {
  assert.deepEqual(validatePlugin(sample), sample);
  assert.throws(() => validatePlugin({ ...sample, format: 2 }));
  assert.throws(() => validatePlugin({ ...sample, steps: [{ kind: "exec" }] }));
  assert.equal(newer("1.10.0", "1.9.9"), true);
  assert.equal(newer("1.9.0", "1.9.1"), false);
});

import { catalog, rows as catalogRows } from "../src/catalog.js";
test("extension catalog executes the six advertised transformations", () => {
  const cases = [
    ["a  \n\na\nb", "a\nb"], ["b\na\nb", "a\nb"], ["  a  ", "  a"],
    ["x\ty", "x    y"], ["A\nB", "> A\n> B"], ["a, b,c", "a\nb\nc"],
  ];
  assert.equal(new Set(catalog.map(x => x.item.id)).size, cases.length);
  catalog.forEach(({item}, i) => assert.equal(macro(cases[i][0], item.steps), cases[i][1]));
});
test("extension search and author/version checks", () => {
  const item = catalog[0].item;
  const old = {...item, version:"0.9.0", disabled:true};
  assert.equal(catalogRows([], "browse", "MARKDOWN").length, 1);
  assert.equal(catalogRows([old], "installed", "로그")[0].local.disabled, true);
  assert.equal(catalogRows([old], "updates", "").length, 1);
  for (const local of [item, {...old, author:"other"}, {...item, version:"2.0.0"}])
    assert.equal(catalogRows([local], "updates", "").length, 0);
});

test("Boost-style names, POSIX classes, hex escapes and literal regions",()=>{
  const rx=find=>scan({text:"가가 AB 12",find,rx:true}).length;
  assert.equal(rx(String.raw`(?'word'[[:alpha:]])\k'word'`),1);
  assert.equal(rx("[[:upper:][:digit:]]+"),2);
  assert.equal(rx(String.raw`\x{AC00}`),2);
  assert.equal(rx(String.raw`\Q[[:digit:]]\E`),0);
  assert.equal(rx("[^[:digit:]]+"),1);
});
test("JSON macro keeps large numbers and duplicate keys",()=>{
  const text='{"a":9007199254740993,"a":2}';
  assert.equal(macro(text,[{kind:"pretty"},{kind:"compact"}]),text);
});

test("Scintilla macro selection, surrogate pairs and line edits",()=>{
  const sci=code=>({kind:"sci",code})
  const r=replay("😀hello\nworld",[2306,2315,2341,2314,2329].map(sci),0,1)
  assert.equal(r.text,"😀HELLO\n\nworld")
  assert.equal(replay("한😀글",[sci(2326)],3,1).text,"한글")
  assert.equal(replay("ab",[{kind:"sci",code:2170,value:"X"}],2,1,0).text,"X")
})

import {releaseStatus} from "../src/releases.js";
test("Release candidates compare numerically, stable builds ignore previews",()=>{
  const build=v=>({tag_name:"v"+v,draft:false,prerelease:v.includes("-rc."),assets:[{state:"uploaded",name:"Quire-v"+v+"-macOS.zip"}]});
  const releases=["1.0.0-rc.10","1.0.0-rc.9","0.9.0"].map(build);
  assert.deepEqual(releaseStatus("1.0.0-rc.9",releases),{version:"1.0.0-rc.10",order:1});
  assert.equal(releaseStatus("0.9.0",releases).order,0);
  releases.push(build("1.0.0"), {...build("3.0.0"),draft:true},{...build("2.0.0"),assets:[]},build("1.0.0/invalid"));
  assert.deepEqual(releaseStatus("1.0.0-rc.13",releases),{version:"1.0.0",order:1});
  assert.equal(releaseStatus("1.1.0",releases).order,-1);
  assert.equal(releaseStatus("1.0.0",[]),null);
});

import {isSpaceReducer,spaceSteps} from "../src/plugins.js";
test("horizontal spaces, indentation and blank lines remain independent",()=>{
  const item={steps:[{kind:"rx",find:" {2,}",replace:" ",rx:true,exact:true}]};
  assert.ok(isSpaceReducer(item));
  assert.ok(!isSpaceReducer({steps:[...item.steps,{kind:"trim"}]}));
  const input="테스트\n\n\t동해\n \t\n\n  오늘   날씨\n오늘\t날씨\n";
  const run=opts=>macro(input,spaceSteps(item,opts));
  assert.equal(run({}),"테스트\n\n\t동해\n \t\n\n 오늘 날씨\n오늘\t날씨\n");
  assert.equal(run({blank:true}),"테스트\n\t동해\n 오늘 날씨\n오늘\t날씨\n");
  assert.equal(run({tabs:true,indent:true,blank:true}),"테스트\n동해\n오늘 날씨\n오늘 날씨\n");
  assert.equal(item.steps.length,1);
});
