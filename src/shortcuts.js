import { transforms } from "./transforms.js";
import { parseSettings } from "./notepadXml.js";
const ids = {
  UPPERCASE: 42016,
  LOWERCASE: 42017,
  PROPERCASE_FORCE: 42067,
  PROPERCASE_BLEND: 42068,
  SENTENCECASE_FORCE: 42069,
  SENTENCECASE_BLEND: 42070,
  INVERTCASE: 42071,
  TRIMLINEHEAD: 42042,
  TRIMTRAILING: 42024,
  TRIM_BOTH: 42043,
  EOL2WS: 42044,
  TRIMALL: 42045,
  TAB2SW: 42046,
  SW2TAB_ALL: 42054,
  SW2TAB_LEADING: 42053,
  REMOVEEMPTYLINES: 42055,
  REMOVEEMPTYLINESWITHBLANK: 42056,
  REMOVE_ANY_DUP_LINES: 42079,
  REMOVE_CONSECUTIVE_DUP_LINES: 42077,
  SORTLINES_REVERSE_ORDER: 42083,
  SORTLINES_LEXICOGRAPHIC_ASCENDING: 42059,
  SORTLINES_LEXICOGRAPHIC_DESCENDING: 42060,
  SORTLINES_LEXICO_CASE_INSENS_ASCENDING: 42080,
  SORTLINES_LEXICO_CASE_INSENS_DESCENDING: 42081,
  SORTLINES_LOCALE_ASCENDING: 42100,
  SORTLINES_LOCALE_DESCENDING: 42101,
  SORTLINES_INTEGER_ASCENDING: 42061,
  SORTLINES_INTEGER_DESCENDING: 42062,
  SORTLINES_DECIMALCOMMA_ASCENDING: 42063,
  SORTLINES_DECIMALCOMMA_DESCENDING: 42064,
  SORTLINES_DECIMALDOT_ASCENDING: 42065,
  SORTLINES_DECIMALDOT_DESCENDING: 42066,
  SORTLINES_LENGTH_ASCENDING: 42104,
  SORTLINES_LENGTH_DESCENDING: 42105,
  DUP_LINE: 42010,
  LINE_DOWN: 42015,
  LINE_UP: 42014,
  BLANKLINEBELOWCURRENT: 42058,
  DELETE: 42006,
  UNDO: 42003,
  REDO: 42004,
  SELECTALL: 42007,
};
const commands = new Map(
  transforms.filter(([id]) => ids[id]).map(([id]) => [ids[id], id]),
);
const scalar = new Set([
  2013, 2180, 2325, 2326, 2327, 2329, 2330, 2331, 2332, 2335, 2336, 2338, 2340,
  2341, 2344, 2404, 2469,
]);
function decode(node) {
  const ops = [];
  let search = null;
  for (const a of node.children) {
    if (a.tagName !== "Action" || !a.hasAttribute("type"))
      throw Error("잘못된 동작");
    const type = Number(a.getAttribute("type")),
      code = Number(a.getAttribute("message")),
      w = Number(a.getAttribute("wParam")),
      l = Number(a.getAttribute("lParam")),
      value = (a.getAttribute("sParam") || "").replace(/\r\n?/g, "\n");
    if (type === 3) {
      if (code === 1700 && !search) search = { kind: "rx" };
      else if (!search) throw Error("검색 시작 누락");
      else if (code === 1601) search.find = value;
      else if (code === 1602) search.replace = value;
      else if (code === 1625 && [0, 1, 2].includes(l)) {
        search.rx = l === 1;
        search.ext = l === 2;
        search.boost = search.rx;
      } else if (
        code === 1702 &&
        Number.isInteger(l) &&
        l >= 0 &&
        l <= 2047 &&
        !(l & 252)
      ) {
        search.exact = !!(l & 2);
        search.whole = !!(l & 1);
        search.dot = !!(l & 1024);
      } else if (
        code === 1701 &&
        l === 1609 &&
        search.find &&
        search.replace != null &&
        search.rx != null &&
        search.exact != null
      ) {
        if (search.dot && search.rx) search.find = "(?s)" + search.find;
        ops.push(search);
        search = null;
      } else throw Error("검색 옵션 " + code);
    } else if (search) throw Error("검색 종료 누락");
    else if (
      type === 0 &&
      (scalar.has(code) ||
        (Number.isInteger(code) && code >= 2300 && code <= 2319))
    )
      ops.push({ kind: "sci", code });
    else if (type === 1 && [2170, 2001].includes(code))
      ops.push({ kind: "sci", code, value });
    else if (type === 2 && commands.has(w))
      ops.push({ kind: "sci", id: commands.get(w) });
    else if (type === 2 && [42006, 42007].includes(w))
      ops.push({ kind: "sci", code: w === 42007 ? 2013 : 2180 });
    else throw Error("지원하지 않는 명령 " + (type === 2 ? w : code));
  }
  if (search || !ops.length || ops.length > 1000)
    throw Error("동작 수 또는 검색 종료 확인");
  return ops;
}
export function readMacros(source, existing) {
  const xml = parseSettings(source),
    names = new Set(existing.map((x) => x.name)),
    items = [],
    skipped = [];
  const nodes = xml.querySelectorAll("NotepadPlus > Macros > Macro");
  if (!nodes.length || nodes.length > 100)
    throw Error("Macros에 1~100개 매크로가 필요합니다.");
  for (const n of nodes) {
    const name = n.getAttribute("name")?.trim();
    try {
      if (!name || name.length > 100 || names.has(name))
        throw Error("이름 누락·중복 또는 길이 초과");
      items.push({ name, uid: crypto.randomUUID(), ops: decode(n) });
      names.add(name);
    } catch (e) {
      skipped.push((name || "이름 없음") + " · " + e.message);
    }
  }
  return { items, skipped };
}
