// Validate first, then indent original lexemes. Never serialize DOM attributes or entity values.
export function prettyXML(text) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text))
    throw Error("외부 정의가 있는 XML은 정렬하지 않습니다.");
  if (text.length > 2000000) throw Error("XML 정렬은 200만 자까지 지원합니다.");
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror")) throw Error("XML 구문을 확인하세요.");
  const encodedSpace = /&#[xX]?[0-9A-Fa-f]*;/.test(text);
  const elements = doc.getElementsByTagName("*");
  const tokens =
    /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<(?:[^<>"']|"[^"]*"|'[^']*')+>|[^<]+/gy;
  let count = 0,
    offset = 0,
    out = "";
  const stack = [];
  const emit = (s) => {
    if (out.length + s.length > 8000000)
      throw Error("들여쓰기 결과가 너무 큽니다.");
    out += s;
  };
  while (offset < text.length) {
    const hit = tokens.exec(text);
    if (!hit) throw Error("XML 태그 경계를 확인하세요.");
    const token = hit[0];
    offset = tokens.lastIndex;
    const parent = stack.at(-1);
    if (token.startsWith("</")) {
      if (!stack.pop() && out) emit("\n" + "  ".repeat(stack.length));
      emit(token);
    } else if (token.startsWith("<")) {
      if (!parent && out) emit("\n" + "  ".repeat(stack.length));
      emit(token);
      if (!/^<[!?]/.test(token)) {
        const el = elements[count++];
        if (!el || stack.length > 256)
          throw Error("XML 깊이와 태그를 확인하세요.");
        if (!token.endsWith("/>")) {
          const keep =
            parent ||
            el.getAttribute("xml:space") === "preserve" ||
            [...el.childNodes].some(
              (n) =>
                n.nodeType === 4 ||
                (n.nodeType === 3 &&
                  (n.textContent.trim() ||
                    !el.children.length ||
                    encodedSpace)),
            );
          stack.push(keep);
        }
      }
    } else if (parent || token.trim()) emit(token);
  }
  if (stack.length || elements.length !== count)
    throw Error("XML 요소 수를 확인하세요.");
  return out + (text.endsWith("\n") ? "\n" : "");
}
