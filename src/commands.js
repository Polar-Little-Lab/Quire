import {
  copyLineDown,
  deleteLine,
  splitLine,
  moveLineUp,
  moveLineDown,
  insertBlankLine,
  indentMore,
  indentLess,
  lineComment,
  lineUncomment,
  toggleBlockComment,
  blockUncomment,
  cursorMatchingBracket,
  selectMatchingBracket,
  cursorDocStart,
  cursorDocEnd,
  selectAll,
} from "@codemirror/commands";
import { foldAll, unfoldAll, foldCode, unfoldCode } from "@codemirror/language";
import { md5, sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
export const cmds = {
  EDIT_DUP_LINE: ["행 복제", copyLineDown],
  DELETE_LINE: ["행 삭제", deleteLine],
  EDIT_SPLIT_LINES: ["커서에서 행 나누기", splitLine],
  EDIT_LINE_UP: ["행 위로 이동", moveLineUp],
  EDIT_LINE_DOWN: ["행 아래로 이동", moveLineDown],
  EDIT_BLANKLINEBELOWCURRENT: ["아래 빈 행 삽입", insertBlankLine],
  EDIT_INS_TAB: ["들여쓰기", indentMore],
  EDIT_RMV_TAB: ["내어쓰기", indentLess],
  EDIT_BLOCK_COMMENT_SET: ["행 주석 추가", lineComment],
  EDIT_BLOCK_UNCOMMENT: ["행 주석 제거", lineUncomment],
  EDIT_STREAM_COMMENT: ["블록 주석 전환", toggleBlockComment],
  EDIT_STREAM_UNCOMMENT: ["블록 주석 해제", blockUncomment],
  SEARCH_GOTOMATCHINGBRACE: ["짝 괄호로 이동", cursorMatchingBracket],
  SEARCH_SELECTMATCHINGBRACES: ["짝 괄호까지 선택", selectMatchingBracket],
  VIEW_GOTO_START: ["문서 시작으로", cursorDocStart],
  VIEW_GOTO_END: ["문서 끝으로", cursorDocEnd],
  EDIT_SELECTALL: ["모두 선택", selectAll],
  VIEW_FOLDALL: ["전체 접기", foldAll],
  VIEW_UNFOLDALL: ["전체 펼치기", unfoldAll],
  VIEW_FOLD_CURRENT: ["현재 블록 접기", foldCode],
  VIEW_UNFOLD_CURRENT: ["현재 블록 펼치기", unfoldCode],
};
export const algorithms = {
  MD5: md5,
  "SHA-1": sha1,
  "SHA-256": sha256,
  "SHA-512": sha512,
};
export async function checksum(source, name) {
  const hash = algorithms[name].create();
  if (typeof source === "string") hash.update(new TextEncoder().encode(source));
  else
    for (let i = 0; i < source.size; i += 1048576)
      hash.update(
        new Uint8Array(await source.slice(i, i + 1048576).arrayBuffer()),
      );
  return bytesToHex(hash.digest());
}
export function occurrences(text, term, matchCase, whole) {
  if (!term) return [];
  const pattern = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    whole
      ? "(?<![\\p{L}\\p{M}\\p{N}_])" + pattern + "(?![\\p{L}\\p{M}\\p{N}_])"
      : pattern,
    matchCase ? "gu" : "gui",
  );
  const hits = [];
  for (const m of text.matchAll(re)) {
    if (hits.length >= 10000) throw Error("선택 범위가 10,000개를 넘습니다.");
    hits.push({ from: m.index, to: m.index + m[0].length });
  }
  return hits;
}
