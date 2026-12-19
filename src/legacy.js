import { tables } from "./codepages.js";
export const legacyNames = Object.keys(tables);
const cache = new Map();
function table(name) {
  if (!Object.hasOwn(tables, name)) throw Error("인코딩을 확인하세요.");
  if (cache.has(name)) return cache.get(name);
  const src = tables[name],
    multi = !!src.data,
    raw = multi ? atob(src.data) : src;
  const unpack = (i) =>
    multi
      ? raw.charCodeAt(i * 2) * 256 + raw.charCodeAt(i * 2 + 1)
      : raw.charCodeAt(i);
  const encode = new Map(),
    decode = new Map();
  for (let i = 0; i < (multi ? 32896 : 128); i++) {
    const code = unpack(i);
    if (code === 65535) continue;
    const byte = i < 128 ? i + 128 : i - 128 + 32768;
    encode.set(String.fromCharCode(code), byte);
    decode.set(byte, String.fromCharCode(code));
  }
  const value = { encode, decode, multi };
  cache.set(name, value);
  return value;
}
export function legacyRead(bytes, name) {
  const { decode, multi } = table(name);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    let n = bytes[i];
    if (n < 128) {
      out += String.fromCharCode(n);
      continue;
    }
    if (!decode.has(n) && multi && i + 1 < bytes.length)
      n = n * 256 + bytes[++i];
    if (!decode.has(n))
      throw Error(name + " 해석 불가 · " + (i + 1) + "번째 바이트");
    out += decode.get(n);
  }
  return out;
}
export function legacyWrite(s, name) {
  const { encode, multi } = table(name);
  const bytes = new Uint8Array(s.length * (multi ? 2 : 1));
  let count = 0,
    pos = 0,
    first,
    index = 0;
  for (const ch of s) {
    index++;
    const n = ch.charCodeAt(0) < 128 ? ch.charCodeAt(0) : encode.get(ch);
    if (n === undefined) {
      count++;
      first ??= index;
      continue;
    }
    if (n > 255) bytes[pos++] = n >> 8;
    bytes[pos++] = n & 255;
  }
  if (count)
    throw Error(
      name + " 표현 불가 " + count + "자 · 첫 위치 " + first + "번째 문자",
    );
  return bytes.slice(0, pos);
}
