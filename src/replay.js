import { macro } from "./core.js";
export function replay(text, ops, cursor, repeat, anchor = cursor) {
  let pos = cursor,
    completed = 0;
  const until = repeat === "end";
  if (until)
    repeat = Math.min(10000, Math.floor(100000 / Math.max(1, ops.length)));
  for (let i = 0; i < repeat; i++) {
    const remaining = text.length - pos;
    if (until && remaining === 0) break;
    for (const op of ops) {
      if (op.kind === "sci") {
        const c = op.code,
          lo = Math.min(anchor, pos),
          hi = Math.max(anchor, pos);
        const start = pos ? text.lastIndexOf("\n", pos - 1) + 1 : 0;
        const endAt = (i) => {
          const n = text.indexOf("\n", i);
          return n < 0 ? text.length : n;
        };
        const end = endAt(pos);
        const left = (i) =>
          Math.max(0, i - (/[\uDC00-\uDFFF]/.test(text[i - 1]) ? 2 : 1));
        const right = (i) =>
          Math.min(text.length, i + (text.codePointAt(i) > 65535 ? 2 : 1));
        const word = (i) =>
          /[\p{L}\p{N}\p{M}_]/u.test(
            String.fromCodePoint(text.codePointAt(i) ?? 0),
          );
        function jump(dir) {
          let i = pos;
          if (dir < 0) {
            while (i && !word(left(i))) i = left(i);
            while (i && word(left(i))) i = left(i);
          } else {
            while (i < text.length && word(i)) i = right(i);
            while (i < text.length && !word(i)) i = right(i);
          }
          return i;
        }
        function edit(value, a = lo, b = hi, select = false) {
          text = text.slice(0, a) + value + text.slice(b);
          pos = a + value.length;
          anchor = select ? a : pos;
        }
        if (c === 2013) {
          anchor = 0;
          pos = text.length;
        } else if (c === 2325) anchor = pos;
        else if (c === 2331 || c === 2332) {
          const indent =
            start + text.slice(start, end).match(/^[ \t]*/)[0].length;
          pos = pos === indent ? start : indent;
          if (c === 2331) anchor = pos;
        } else if (c >= 2300 && c <= 2319) {
          const extend = c % 2 === 1;
          switch (c & ~1) {
            case 2300:
              if (end < text.length)
                pos = Math.min(endAt(end + 1), end + 1 + pos - start);
              else pos = end;
              break;
            case 2302:
              pos = start
                ? Math.min(
                    start - 1,
                    (start > 1 ? text.lastIndexOf("\n", start - 2) + 1 : 0) +
                      pos -
                      start,
                  )
                : 0;
              break;
            case 2304:
              pos = !extend && lo !== hi ? lo : left(pos);
              break;
            case 2306:
              pos = !extend && lo !== hi ? hi : right(pos);
              break;
            case 2308:
              pos = jump(-1);
              break;
            case 2310:
              pos = jump(1);
              break;
            case 2312:
              pos = start;
              break;
            case 2314:
              pos = end;
              break;
            case 2316:
              pos = 0;
              break;
            case 2318:
              pos = text.length;
              break;
          }
          if (/[\uDC00-\uDFFF]/.test(text[pos])) pos--;
          if (!extend) anchor = pos;
        } else if (c === 2170 || c === 2001) edit(op.value);
        else if (c === 2329 || c === 2327 || c === 2330)
          edit(c === 2329 ? "\n" : c === 2327 ? "\t" : "\f");
        else if (c === 2338) edit("", start, Math.min(text.length, end + 1));
        else if (c === 2404 || c === 2469) {
          if (c === 2469 && lo !== hi) edit(text.slice(lo, hi), hi, hi);
          else edit("\n" + text.slice(start, end), end, end);
        } else if (op.id || c === 2340 || c === 2341) {
          const id = op.id || (c === 2340 ? "LOWERCASE" : "UPPERCASE");
          if (lo !== hi)
            edit(
              macro(text.slice(lo, hi), [{ kind: "transform", id }]),
              lo,
              hi,
              true,
            );
          else if (op.id && !id.includes("CASE")) {
            text = macro(text, [{ kind: "transform", id }]);
            anchor = pos = Math.min(pos, text.length);
          }
        } else if (lo !== hi) edit("");
        else if (c === 2180 || c === 2336)
          edit("", pos, c === 2180 ? right(pos) : jump(1));
        else if (c === 2326 || c === 2335 || c === 2344) {
          if (c !== 2344 || pos !== start)
            edit("", c === 2335 ? jump(-1) : left(pos), pos);
        } else throw Error("알 수 없는 매크로 동작");
      } else if (op.kind === "motion") {
        const start = pos === 0 ? 0 : text.lastIndexOf("\n", pos - 1) + 1,
          col = pos - start;
        let line = start;
        for (let j = 0; j < Math.abs(op.lines); j++) {
          if (op.lines < 0)
            line = line > 1 ? text.lastIndexOf("\n", line - 2) + 1 : 0;
          else {
            const end = text.indexOf("\n", line);
            line = end < 0 ? text.length : end + 1;
          }
        }
        const end = text.indexOf("\n", line),
          limit = end < 0 ? text.length : end;
        pos =
          op.edge === "end"
            ? limit
            : op.edge === "start"
              ? line
              : Math.max(line, Math.min(limit, line + col + op.delta));
      } else if (op.kind === "menuDelete") {
        let end = pos;
        for (let n = 0; n < 2 && end < text.length; n++)
          end += text.codePointAt(end) > 65535 ? 2 : 1;
        text = text.slice(0, pos) + text.slice(end);
      } else if (op.kind === "input") {
        const from = pos + op.offset,
          to = from + op.remove;
        if (from < 0 || to > text.length)
          throw Error("커서에서 기록한 편집 범위를 벗어났습니다.");
        text = text.slice(0, from) + op.text + text.slice(to);
        pos = from + op.after;
      } else {
        text = macro(text, [op]);
        pos = Math.min(pos, text.length);
      }
      if (op.kind !== "sci") anchor = pos;
      if (text.length > 16000000) throw Error("매크로 결과가 너무 큽니다.");
    }
    completed++;
    if (until && text.length - pos >= remaining) break;
  }
  return { text, pos, anchor, completed };
}
