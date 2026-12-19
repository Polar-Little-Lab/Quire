import { pattern } from "./regex.js";
// Exact offsets are UTF-8 bytes, independent of JS UTF-16 indices.
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
let rest = new Uint8Array(),
  base = 0,
  stored = 0,
  total = 0;
const maximum = 1_000_000;
self.onmessage = ({ data: { buffer, term, regex, final } }) => {
  try {
    const bytes = new Uint8Array(rest.length + buffer.length);
    bytes.set(rest);
    bytes.set(buffer, rest.length);
    let end = bytes.length;
    if (!final) {
      if (regex) {
        end = bytes.lastIndexOf(10) + 1;
        if (!end && bytes.length > 8388608)
          throw Error("줄 길이가 8 MiB를 넘습니다. 문자열 검색을 사용하세요.");
      } else {
        end = Math.max(
          0,
          bytes.length - new TextEncoder().encode(term).length + 1,
        );
        while (end && (bytes[end] & 192) === 128) end--;
      }
    }
    const starts = [],
      sizes = [],
      snips = [];
    function add(at, len) {
      total++;
      if (stored >= maximum) return;
      if (stored < 100)
        snips.push(
          new TextDecoder()
            .decode(
              bytes.subarray(Math.max(0, at - 12), at + Math.min(80, len) + 28),
            )
            .replace(/[\r\n]+/g, " "),
        );
      stored++;
      starts.push(base + at);
      sizes.push(len);
    }
    if (!regex) {
      const needle = new TextEncoder().encode(term);
      let i = 0;
      while (i < end) {
        i = bytes.indexOf(needle[0], i);
        if (i < 0 || i >= end) break;
        let j = 1;
        while (j < needle.length && needle[j] === bytes[i + j]) j++;
        if (j === needle.length) {
          add(i, j);
          i += j;
        } else i++;
      }
      end = Math.min(bytes.length, Math.max(i, end));
    } else {
      const text = decoder.decode(bytes.subarray(0, end));
      const re = pattern(term);
      let byte = 0;
      for (let start = 0; start < text.length;) {
        let stop = text.indexOf("\n", start);
        if (stop < 0) stop = text.length;
        const line = text.slice(
          start,
          stop - (text[stop - 1] === "\r" ? 1 : 0),
        );
        let mapped = start;
        const move = (to) => {
          while (mapped < to) {
            const c = text.codePointAt(mapped);
            mapped += c > 65535 ? 2 : 1;
            byte += c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4;
          }
        };
        for (const match of line.matchAll(re)) {
          move(start + match.index);
          const at = byte;
          move(start + match.index + match[0].length);
          add(at, byte - at);
        }
        start = Math.min(stop + 1, text.length);
        move(start);
      }
    }
    rest = bytes.slice(end);
    base += end;
    const positions = Float64Array.from(starts),
      lengths = Uint32Array.from(sizes);
    self.postMessage({ positions, lengths, snips, total }, [
      positions.buffer,
      lengths.buffer,
    ]);
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
