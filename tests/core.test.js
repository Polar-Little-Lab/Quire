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
      const text = "가나다\n주문 1024\n";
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
