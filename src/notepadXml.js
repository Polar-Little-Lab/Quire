// Read a data-only subset of Notepad++ XML. Never execute macros or shell commands from imports.
export function parseSettings(source) {
  if (source.length > 1048576 || /<!DOCTYPE|<!ENTITY/i.test(source))
    throw Error("외부 정의 또는 너무 큰 파일입니다.");
  const xml = new DOMParser().parseFromString(source, "application/xml");
  if (
    xml.querySelector("parsererror") ||
    xml.documentElement.tagName !== "NotepadPlus"
  )
    throw Error("Notepad++ XML 형식을 확인하세요.");
  return xml;
}
export function readLanguage(xml) {
  const users = xml.querySelectorAll("UserLang");
  if (users.length !== 1)
    throw Error("한 파일에 사용자 언어를 하나만 넣어 주세요.");
  const el = users[0],
    lists = new Map(
      [...el.querySelectorAll("Keywords")].map((n) => [
        n.getAttribute("name"),
        n.textContent.trim(),
      ]),
    );
  const group = (k) => lists.get(k) || "";
  const part = (s, i) =>
    s.match(
      new RegExp("(?:^|\\s)" + String(i).padStart(2, "0") + "([^\\s]*)"),
    )?.[1] || "";
  const delimiters = group("Delimiters");
  const pairs = Array.from({ length: 8 }, (_, i) => [
    part(delimiters, i * 3),
    part(delimiters, i * 3 + 2),
    part(delimiters, i * 3 + 1),
  ]).filter(([a, b]) => a && b);
  const warnings = [];

  if (
    [...lists].some(
      ([k, v]) =>
        v &&
        /^(Folders in comment|Numbers, (?!prefix[12]$|suffix[12]$))/.test(k),
    )
  )
    warnings.push("주석 안의 접기 또는 추가 숫자 규칙");
  const styles = Array.from({ length: 8 }, () => ({}));
  const prefix = el.querySelector("Prefix");
  for (const node of el.querySelectorAll("WordsStyle")) {
    const m = /^KEYWORDS([1-8])$/i.exec(node.getAttribute("name"));
    if (!m) {
      if (!warnings.includes("키워드 외 스타일"))
        warnings.push("키워드 외 스타일");
      continue;
    }
    const style = styles[+m[1] - 1];
    for (const k of ["fgColor", "bgColor"]) {
      const color = node.getAttribute(k);
      if (/^[a-f\d]{6}$/i.test(color)) style[k] = color;
    }
    style.fontStyle = Number(node.getAttribute("fontStyle")) & 7;
  }
  return {
    warnings,
    item: {
      name: el.getAttribute("name") || "",
      ext: el.getAttribute("ext") || "",
      words: group("Keywords1"),
      groups: Array.from({ length: 7 }, (_, i) => group("Keywords" + (i + 2))),
      styles,
      prefixes: styles.map(
        (_, i) => prefix?.getAttribute("Keywords" + (i + 1)) === "yes",
      ),
      escapes: pairs.map((x) => x[2]),
      continuation: part(group("Comments"), 1),
      commentEnd: part(group("Comments"), 2),
      fold2: ["open", "middle", "close"].map((k) =>
        group("Folders in code2, " + k),
      ),
      numbers: Object.fromEntries(
        ["prefix1", "prefix2", "suffix1", "suffix2"].map((k) => [
          k,
          group("Numbers, " + k),
        ]),
      ),
      foldMiddle: group("Folders in code1, middle"),
      comment: part(group("Comments"), 0),
      blockOpen: part(group("Comments"), 3),
      blockClose: part(group("Comments"), 4),
      extraPairs: pairs
        .slice(1)
        .map((x) => x.slice(0, 2).join(" "))
        .join("\n"),
      operators: [group("Operators1"), group("Operators2")].join(" ").trim(),
      open: pairs[0]?.[0] || "",
      close: pairs[0]?.[1] || "",
      foldOpen: group("Folders in code1, open"),
      foldClose: group("Folders in code1, close"),
      insensitive:
        el.querySelector("Global")?.getAttribute("caseIgnored") === "yes",
    },
  };
}
export function writeLanguage(item) {
  const doc = document.implementation.createDocument(null, "NotepadPlus");
  function child(parent, tag, attrs = {}, text = "") {
    const el = doc.createElement(tag);
    for (const [key, value] of Object.entries(attrs))
      el.setAttribute(key, value || "");
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }
  const u = child(doc.documentElement, "UserLang", {
    name: item.name,
    ext: item.ext,
    udlVersion: "2.1",
  });
  child(child(u, "Settings"), "Global", {
    caseIgnored: item.insensitive ? "yes" : "no",
  });
  const numbered = (fn) =>
    Object.fromEntries(
      Array.from({ length: 8 }, (_, i) => ["Keywords" + (i + 1), fn(i)]),
    );
  child(
    u.querySelector("Settings"),
    "Prefix",
    numbered((i) => (item.prefixes?.[i] ? "yes" : "no")),
  );
  const lists = child(u, "KeywordLists");
  const delimiters = [
    [item.open, item.close],
    ...parseExtraPairs(item.extraPairs),
  ];
  for (const [name, text] of Object.entries({
    Comments:
      "00" +
      (item.comment || "") +
      " 01" +
      (item.continuation || "") +
      " 02" +
      (item.commentEnd || "") +
      " 03" +
      (item.blockOpen || "") +
      " 04" +
      (item.blockClose || ""),
    ...numbered((i) => (i ? item.groups?.[i - 1] : item.words)),
    ...Object.fromEntries(
      ["open", "middle", "close"].map((k, i) => [
        "Folders in code2, " + k,
        item.fold2?.[i],
      ]),
    ),
    ...Object.fromEntries(
      Object.entries(item.numbers || {}).map(([k, v]) => ["Numbers, " + k, v]),
    ),
    "Folders in code1, middle": item.foldMiddle,
    Operators1: item.operators,
    "Folders in code1, open": item.foldOpen,
    "Folders in code1, close": item.foldClose,
    Delimiters: Array.from(
      { length: 24 },
      (_, i) =>
        String(i).padStart(2, "0") +
        (i % 3 === 1
          ? item.escapes?.[Math.floor(i / 3)] || ""
          : delimiters[Math.floor(i / 3)]?.[i % 3 === 0 ? 0 : 1] || ""),
    ).join(" "),
  }))
    child(lists, "Keywords", { name }, text || "");
  const styles = child(u, "Styles");
  item.styles?.forEach((style, i) =>
    child(styles, "WordsStyle", {
      ...style,
      name: "KEYWORDS" + (i + 1),
      fontStyle: String(style.fontStyle || 0),
    }),
  );
  return new XMLSerializer().serializeToString(doc);
}
export function readStyles(xml, langs, options) {
  const tokens = structuredClone(options.tokens || {}),
    alias = {
      javascriptjs: "JavaScript",
      js: "JavaScript",
      cpp: "C++",
      cs: "C#",
      py: "Python",
      ts: "TypeScript",
    };
  let count = 0,
    skipped = 0;
  const resolve = (v, fallback) => {
    if (!v || v === "FFFFFFFF") return fallback;
    if (!/^[\da-f]{6}$/i.test(v)) throw Error("테마 색상 코드를 확인하세요.");
    return "#" + v;
  };
  const defaultStyle = xml.querySelector('WidgetStyle[name="Default Style"]');
  const background = resolve(defaultStyle?.getAttribute("bgColor"), "#ffffff");
  for (const lex of xml.querySelectorAll("LexerType")) {
    const key = lex.getAttribute("name")?.toLowerCase(),
      lang =
        Object.keys(langs).find((l) => l.toLowerCase() === key) || alias[key];
    if (!lang || !Object.hasOwn(langs, lang)) {
      skipped++;
      continue;
    }
    const seen = new Set();
    for (const rule of lex.querySelectorAll("WordsStyle")) {
      const label = rule.getAttribute("name") || "";
      const kind = /keyword|instruction word|reserved/i.test(label)
        ? "kw"
        : /string|character/i.test(label)
          ? "str"
          : /number/i.test(label)
            ? "num"
            : null;
      const fg = resolve(rule.getAttribute("fgColor")),
        bg = resolve(rule.getAttribute("bgColor"), background);
      if (!kind || seen.has(kind) || !fg) {
        skipped++;
        continue;
      }
      const bits = Number(rule.getAttribute("fontStyle"));
      (tokens[lang] ??= {})[kind] = {
        fg,
        bg,
        font: bits & 1 ? "굵게" : bits & 2 ? "기울임" : "기본",
      };
      seen.add(kind);
      count++;
    }
  }
  if (!count) throw Error("적용할 키워드·문자열·숫자 스타일이 없습니다.");
  return { tokens, count, skipped };
}

export function parseExtraPairs(text = "") {
  const pairs = text.trim()
    ? text
        .trim()
        .split(/\r?\n/)
        .map((line) => line.trim().split(/\s+/))
    : [];
  if (
    pairs.length > 7 ||
    pairs.some(
      (pair) => pair.length !== 2 || pair.some((x) => !x || x.length > 32),
    )
  )
    throw Error(
      "추가 문자열 경계는 한 줄에 시작과 끝을 공백으로 구분해 최대 7쌍 입력하세요.",
    );
  return pairs;
}

// Notepad++ autoCompletion/*.xml. Store text only, keyed by the chosen Quire language.
export function readApi(source) {
  const doc = parseSettings(source),
    names = new Set(),
    signatures = new Set();
  const auto = doc.querySelector("NotepadPlus > AutoComplete");
  if (!auto) throw Error("AutoComplete 요소가 없습니다.");
  for (const keyword of auto.querySelectorAll(":scope > KeyWord")) {
    const name = keyword.getAttribute("name")?.trim();
    if (!name || name.length > 160) continue;
    names.add(name);
    const overloads = keyword.querySelectorAll(":scope > Overload");
    if (!overloads.length && keyword.getAttribute("func") === "yes")
      signatures.add(name + "()");
    for (const item of overloads) {
      const params = [...item.querySelectorAll(":scope > Param")].map(
        (x) => x.getAttribute("name") || "",
      );
      const ret = item.getAttribute("retVal");
      const sig =
        name + "(" + params.join(", ") + ")" + (ret ? " → " + ret : "");
      if (sig.length > 2048) throw Error("함수 설명이 2,048자를 넘습니다.");
      signatures.add(sig);
    }
    if (names.size > 10000 || signatures.size > 10000)
      throw Error("항목이 1만 개를 넘습니다.");
  }
  if (!names.size) throw Error("자동 완성 목록이 비어 있습니다.");
  return { names: [...names], signatures: [...signatures] };
}
