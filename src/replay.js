import { macro } from "./core.js";
export function replay(text, ops, cursor, repeat) {
  let pos = cursor,
    completed = 0;
  const until = repeat === "end";
  if (until)
    repeat = Math.min(10000, Math.floor(100000 / Math.max(1, ops.length)));
  for (let i = 0; i < repeat; i++) {
    const remaining = text.length - pos;
    if (until && remaining === 0) break;
    for (const op of ops) {
      if (op.kind === "motion") {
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
      if (text.length > 16000000) throw Error("매크로 결과가 너무 큽니다.");
    }
    completed++;
    if (until && text.length - pos >= remaining) break;
  }
  return { text, pos, completed };
}
