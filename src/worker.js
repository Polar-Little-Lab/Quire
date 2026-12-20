import { replay } from "./replay.js";
import { scan, apply, macro } from "./core.js";
self.onmessage = (e) => {
  try {
    let p = e.data;
    const result =
      p.cursor != null
        ? replay(p.text, p.ops, p.cursor, p.repeat, p.anchor)
        : p.ops
          ? macro(p.text, p.ops)
          : scan(p);
    self.postMessage({ result, output: p.demo ? apply(p.text, result) : null });
  } catch (err) {
    self.postMessage({
      error:
        err instanceof SyntaxError
          ? "정규식 오류 · 괄호가 닫혔는지, 반복 기호 앞에 찾을 문자가 있는지 확인하세요."
          : err.message,
    });
  }
};
