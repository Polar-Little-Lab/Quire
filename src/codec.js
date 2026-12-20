import { legacyRead, legacyWrite, legacyNames } from "./legacy.js";
import mapping from "./korean.js";
let kr, rev;
function init() {
  if (kr) return;
  const table = atob(mapping);
  kr = new Map();
  rev = new Map();
  for (let i = 0; i < table.length; i += 4) {
    const n = table.charCodeAt(i) * 256 + table.charCodeAt(i + 1),
      s = String.fromCharCode(
        table.charCodeAt(i + 2) * 256 + table.charCodeAt(i + 3),
      );
    kr.set(n, s);
    rev.set(s, n);
  }
}
export const encodings = [
  "UTF-8",
  "UTF-8 BOM",
  "CP949",
  "EUC-KR",
  "UTF-16LE",
  "UTF-16BE",
  ...legacyNames,
];
export const ends = { LF: "\n", CRLF: "\r\n", CR: "\r" };
function strict(n, enc) {
  if (enc === "EUC-KR" && (n < 0xa1a1 || (n & 255) < 0xa1 || n === 0xa4d4))
    throw Error("EUC-KR 범위를 벗어납니다. CP949를 사용하세요.");
}
export function decode(bytes, force) {
  const [a, b, c] = bytes;
  let enc =
    force ||
    (a === 255 && b === 254
      ? "UTF-16LE"
      : a === 254 && b === 255
        ? "UTF-16BE"
        : a === 239 && b === 187 && c === 191
          ? "UTF-8 BOM"
          : "UTF-8");
  let s = "";
  if (enc.startsWith("UTF")) {
    try {
      s = new TextDecoder(enc.split(" ")[0], { fatal: true }).decode(bytes);
    } catch (e) {
      if (!force && enc === "UTF-8") return decode(bytes, "CP949");
      throw Error(enc + " 디코딩 실패");
    }
  } else if (legacyNames.includes(enc)) {
    s = legacyRead(bytes, enc);
  } else {
    init();
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] < 128) {
        s += String.fromCharCode(bytes[i]);
        continue;
      }
      const n = bytes[i] * 256 + bytes[++i];
      strict(n, enc);
      if (!kr.has(n)) throw Error("문자 해석 실패 · 바이트 " + i);
      s += kr.get(n);
    }
  }
  if (s.includes("\0")) throw Error("바이너리 또는 지원하지 않는 형식");
  const without = s.replaceAll("\r\n", "");
  const types = [
    s.includes("\r\n") ? "CRLF" : "",
    without.includes("\r") ? "CR" : "",
    without.includes("\n") ? "LF" : "",
  ].filter(Boolean);
  return {
    text: s.replace(/\r\n?/g, "\n"),
    enc,
    eol: types.length > 1 ? "혼합" : types[0] || "LF",
  };
}
export function encode(t, enc, eol) {
  if (!ends[eol])
    throw Error("줄바꿈 형식이 섞여 있습니다. 저장할 줄바꿈 형식을 먼저 선택하세요.");
  const s = t.replaceAll("\n", ends[eol]);
  if (enc.startsWith("UTF-8"))
    return new TextEncoder().encode((enc.endsWith("BOM") ? "\ufeff" : "") + s);
  if (enc.startsWith("UTF-16")) {
    const out = new Uint8Array(2 * s.length + 2),
      v = new DataView(out.buffer);
    for (let i = -1; i < s.length; i++)
      v.setUint16(
        (i + 1) * 2,
        i < 0 ? 0xfeff : s.charCodeAt(i),
        enc.endsWith("LE"),
      );
    return out;
  }
  if (legacyNames.includes(enc)) return legacyWrite(s, enc);
  init();
  const out = new Uint8Array(s.length * 2);
  let pos = 0,
    index = 0,
    first,
    count = 0;
  for (const c of s) {
    index++;
    if (c.charCodeAt(0) < 128) {
      out[pos++] = c.charCodeAt(0);
      continue;
    }
    const n = rev.get(c);
    try {
      if (!n) throw Error();
      strict(n, enc);
    } catch {
      first ??= index;
      count++;
      continue;
    }
    out[pos++] = n >> 8;
    out[pos++] = n & 255;
  }
  if (count)
    throw Error(
      enc + " 표현 불가 " + count + "자 · 첫 위치 " + first + "번째 문자",
    );
  return out.slice(0, pos);
}
