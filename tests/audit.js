import { foldedRanges } from "@codemirror/language";
// Included in the test bundle only. Never ship the test entry point in Quire.html.
window.audit = async () => {
  const result = {};
  let clip = "";
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: async (s) => {
        clip = s;
      },
      readText: async () => clip,
    },
  });
  const text = () => doc().toString(),
    sel = (anchor, head = anchor) =>
      v().dispatch({ selection: { anchor, head } }),
    selection = () => current.state.selection.ranges.map((x) => [x.from, x.to]);
  const open = (content, name = "example.txt") => {
    const bytes = new TextEncoder().encode(content);
    const d = make(name, content, { bytes });
    switchTo(d);
    sel(0);
    return d;
  };
  const check = async (key, op, read = text) => {
    await go(op);
    result[key] = read();
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await go("new");
  result.FILE_NEW = [doc().length, Number(current.dirty)];
  await opened([new File(["one two one"], "example.txt")]);
  result.FILE_OPEN = text();
  sel(0, 3);
  await go("copyText");
  sel(11);
  await check("EDIT_PASTE", "pasteText");
  result.EDIT_COPY = text();
  sel(0, 3);
  await check("EDIT_CUT", "cutText");
  const writes = [],
    urls = new Map(),
    createURL = URL.createObjectURL;
  URL.createObjectURL = (b) => {
    const u = createURL(b);
    urls.set(u, b);
    return u;
  };
  const orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    writes.push(urls.get(this.href).text());
  };
  await go("save");
  result.FILE_SAVE = await writes[0];
  const one = open("abc"),
    two = open("xyz", "other.txt");
  for (const d of [one, two]) {
    switchTo(d);
    sel(0, 1);
    await go("deleteText");
  }
  await go("saveAll");
  result.FILE_SAVEALL = await Promise.all(writes.slice(1));
  HTMLAnchorElement.prototype.click = orig;
  URL.createObjectURL = createURL;
  for (const [key, sample, op] of [
    ["INS_TAB", "red\nblue"],
    ["RMV_TAB", "\tred\n    blue"],
    ["SPLIT_LINES", "short words"],
    ["JOIN_LINES", "a   \n  b\nc", "joinLines"],
    ["BLANKLINEABOVECURRENT", "a\nb", "blankAbove"],
  ]) {
    open(sample);
    sel(0, op === "blankAbove" ? 0 : sample.length);
    await check("EDIT_" + key, op || "EDIT_" + key);
  }
  open("cat Cat cats cat cat");
  await go("multiSelect");
  for (const type of ["ALL", "NEXT", "UNDO", "SSKIP"]) {
    for (const flag of ["", "MATCHCASE", "WHOLEWORD", "MATCHCASEWHOLEWORD"]) {
      sel(0, 3);
      $("multiCase").checked = flag.includes("MATCHCASE");
      $("multiWord").checked = flag.includes("WHOLEWORD");
      if (["UNDO", "SSKIP"].includes(type)) await go("multi:next");
      await check(
        "EDIT_MULTISELECT" + type + flag,
        "multi:" +
          { ALL: "all", NEXT: "next", UNDO: "remove", SSKIP: "skip" }[type],
        selection,
      );
      if (["UNDO", "SSKIP"].includes(type)) break;
    }
  }
  const lockA = open("abc"),
    lockB = open("xyz");
  for (const [key, op] of [
    ["TOGGLEREADONLY", "toggleLock"],
    ["SETREADONLYFORALLDOCS", "lockAll"],
    ["CLEARREADONLYFORALLDOCS", "unlockAll"],
  ])
    await check("EDIT_" + key, op, () => [+!!lockA.lock, +!!lockB.lock]);
  open("cat dog cat dog cat");
  for (const [key, op] of [
    ["SETANDFINDNEXT", "selNext"],
    ["FINDNEXT", "next"],
    ["FINDPREV", "prev"],
    ["SETANDFINDPREV", "selPrev"],
    ["VOLATILE_FINDNEXT", "volatileNext"],
    ["VOLATILE_FINDPREV", "volatilePrev"],
  ]) {
    if (!key.startsWith("FIND")) sel(8, 11);
    await check("SEARCH_" + key, op, selection);
  }
  await go("endfind");
  open("f(a(b)c)", "a.js");
  for (const id of [
    "SEARCH_GOTOMATCHINGBRACE",
    "SEARCH_SELECTMATCHINGBRACES",
  ]) {
    sel(1);
    await check(id, id, selection);
  }
  for (const [k, name] of Object.entries({
    TAB_SPACE: "spaces",
    EOL: "eol",
    NPC: "npc",
    NPC_CCUNIEOL: "unicode",
    ALL_CHARACTERS: "all",
    INDENT_GUIDE: "indent",
    WRAP_SYMBOL: "wrapMark",
    WRAP: "wrap",
  })) {
    const actions = [!!pref[name]];
    for (let i = 0; i < 2; i++) {
      await go(name === "wrap" ? "wrap" : "flip:" + name);
      actions.push(!!pref[name]);
    }
    result["VIEW_" + k] = actions;
  }
  const base = pref.size;
  for (const [k, op] of [
    ["ZOOMIN", "zoomIn"],
    ["ZOOMOUT", "zoomOut"],
    ["ZOOMIN", "zoomIn"],
    ["ZOOMRESTORE", "zoomReset"],
  ])
    await check("VIEW_" + k, op, () => pref.size - base);
  for (const [k, name] of Object.entries({
    ANSI: "ANSI (1252)",
    AS_UTF_8: "UTF-8",
    UTF_8: "UTF-8 BOM",
    UTF_16BE: "UTF-16BE",
    UTF_16LE: "UTF-16LE",
    KOREAN_WIN: "CP949",
    EUC_KR: "EUC-KR",
  })) {
    open("ABCD");
    await go("format");
    $("enc").value = name;
    await go("setformat");
    result["FORMAT_" + k] = [current.enc === name, text()];
  }

  for (const [key, sample] of Object.entries({
    BLOCK_COMMENT: "alpha\nbeta",
    BLOCK_COMMENT_SET: "alpha\nbeta",
    BLOCK_UNCOMMENT: "// alpha\n// beta",
    STREAM_COMMENT: "alpha",
    STREAM_UNCOMMENT: "/*alpha*/",
    REDACT_SELECTION: "a b\nc\td",
  })) {
    open(sample, "example.js");
    sel(0, sample.length);
    await check(
      "EDIT_" + key,
      { BLOCK_COMMENT: "toggleComment2", REDACT_SELECTION: "maskText" }[key] ||
        "EDIT_" + key,
    );
  }
  open("abcd\nefgh\nijkl");
  for (const [key, op] of [
    ["BEGINENDSELECT", "startSelect"],
    ["BEGINENDSELECT_COLUMNMODE", "startColumn"],
  ]) {
    sel(1);
    await go(op);
    sel(13);
    await check("EDIT_" + key, op, selection);
  }
  open("cat dog cat end cat");
  await go("colorMarks");
  const marked = () => {
    const indexes = new Set();
    current.state.field(paintField).between(0, doc().length, (from, to) => {
      for (let i = from; i < to; i++) indexes.add(i);
    });
    return [...indexes].sort((a, b) => a - b);
  };
  for (let i = 1; i <= 5; i++) {
    $("colorSlot").selectedIndex = i - 1;
    sel(0, 3);
    for (const [key, op, read] of [
      ["MARKONEEXT", "one", marked],
      ["MARKALLEXT", "all", marked],
      ["GONEXTMARKER", "next", selection],
      ["GOPREVMARKER", "prev", selection],
    ])
      await check("SEARCH_" + key + i, "paint:" + op, read);
    await check(
      "SEARCH_STYLE" + i + "TOCLIP",
      "copyColor:" + (i - 1),
      () => clip,
    );
    await check("SEARCH_UNMARKALLEXT" + i, "paint:clear", marked);
  }
  sel(0, 3);
  $("colorSlot").selectedIndex = 0;
  await go("paint:all");
  sel(4, 7);
  $("colorSlot").selectedIndex = 1;
  await go("paint:all");
  await check("SEARCH_ALLSTYLESTOCLIP", "copyColor:5", () => clip);
  await check("SEARCH_CLEARALLMARKS", "paint:clearAll", marked);
  for (const [key, op] of Object.entries({
    TOGGLE_BOOKMARK: "toggle",
    NEXT_BOOKMARK: "nextmark",
    PREV_BOOKMARK: "prevBookmark",
    CLEAR_BOOKMARKS: "clear",
    INVERSEMARKS: "invertBookmarks",
    CUTMARKEDLINES: "cutMarks",
    COPYMARKEDLINES: "copymarks",
    PASTEMARKEDLINES: "pasteMarks",
    DELETEMARKEDLINES: "delmarks",
    DELETEUNMARKEDLINES: "keepBookmarks",
  })) {
    open("one\ntwo\ntri\nend");
    sel(0, 3);
    await go("copyText");
    for (const pos of [4, 12]) {
      sel(pos);
      await go("toggle");
    }
    sel(0);
    await check(
      "SEARCH_" + key,
      op,
      ["nextmark", "prevBookmark"].includes(op)
        ? selection
        : ["toggle", "clear", "invertBookmarks"].includes(op)
          ? () =>
              current.state
                .field(marks)
                .map((n) => doc().lineAt(n).number - 1)
                .sort()
          : op === "copymarks"
            ? () => clip
            : text,
    );
  }
  open("if (true) {\n".repeat(8) + "run();\n" + "}\n".repeat(8), "example.js");
  await wait(150);
  function folded() {
    const list = [];
    foldedRanges(current.state).between(0, doc().length, (a, b) =>
      list.push(doc().lineAt(a).number - 1),
    );
    return list;
  }
  for (const k of [
    "VIEW_FOLDALL",
    "VIEW_UNFOLDALL",
    "VIEW_FOLD_CURRENT",
    "VIEW_UNFOLD_CURRENT",
  ])
    await check(k, k, folded);
  for (let i = 1; i <= 8; i++) {
    await check("VIEW_FOLD_" + i, "foldDepth:" + i, folded);
    await check("VIEW_UNFOLD_" + i, "expandDepth:" + i, folded);
  }
  sel(12, 24);
  await check("VIEW_HIDELINES", "hideLines", () => {
    const hidden = [];
    foldedRanges(current.state).between(0, doc().length, (a, b) => {
      for (let i = doc().lineAt(a).number; i <= doc().lineAt(b).number; i++)
        hidden.push(i - 1);
    });
    return hidden;
  });

  function resetTabs(names) {
    clearViews();
    docs = [];
    focus = 0;
    zoomed = null;
    closeDrawer();
    for (const [i, [name, str]] of names.entries())
      make(name, str, { path: "ROOT/" + name, modified: 100 + i });
    current = docs[1] || docs[0];
    root = { id: current.id, tabs: docs.map((x) => x.id), top: 0 };
    mount();
  }
  const three = [
    ["example.txt", "a"],
    ["second.txt", "b"],
    ["third.txt", "c"],
  ];
  for (const [k, op] of Object.entries({
    BUT_CURRENT: "others",
    BUT_PINNED: "unpinned",
    TOLEFT: "left",
    TORIGHT: "right",
    UNCHANGED: "clean",
  })) {
    resetTabs(three);
    await check("FILE_CLOSEALL_" + k, "tabAction:" + op, () => docs.length);
  }
  resetTabs([
    ["example.txt", "aa"],
    ["zz.js", "z"],
    ["bb.xml", "bbb"],
  ]);
  for (const [col, id] of Object.entries({
    FN: "name",
    FP: "path",
    FT: "ext",
    FS: "size",
    FD: "date",
  })) {
    for (const [order, dir] of [
      ["ASC", "up"],
      ["DSC", "down"],
    ])
      await check(
        "WINDOW_SORT_" + col + "_" + order,
        "order:" + id + "-" + dir,
        () => docs.map((d) => d.name),
      );
  }
  resetTabs(three.slice(0, 2));
  for (const [k, op] of [
    ["FULLPATHTOCLIP", "filePath"],
    ["CURRENTDIRTOCLIP", "parentPath"],
    ["COPY_ALL_PATHS", "allPaths"],
  ])
    await check("EDIT_" + k, "nativeOp:" + op, () => clip);
  await check("EDIT_FILENAMETOCLIP", "nameCopy", () => clip);
  await check("EDIT_COPY_ALL_NAMES", "copyNames", () => clip);
  for (const [k, op] of [
    ["GOTO_ANOTHER_VIEW", "otherView"],
    ["CLONE_TO_ANOTHER_VIEW", "cloneOther"],
  ]) {
    resetTabs(three.slice(0, 2));
    await check("VIEW_" + k, op, () => leaves().map((x) => x.tabs.length));
    await check(
      "VIEW_SWITCHTO_OTHER_VIEW",
      "switchView",
      () => current.name === "example.txt",
    );
  }
  for (const [key, op, getter] of [
    ["DOC_MAP", "map", () => pref.map],
    ["DOCLIST", "side", () => pref.side],
    ["FUNC_LIST", "outline", () => drawer === "outline"],
    ["FILEBROWSER", "workspaceTree", () => drawer === "workspaceTree"],
    [
      "PROJECT_PANEL_1",
      "project1",
      () => drawer === "project" && panelIndex === 0,
    ],
    [
      "PROJECT_PANEL_2",
      "project2",
      () => drawer === "project" && panelIndex === 1,
    ],
    [
      "PROJECT_PANEL_3",
      "project3",
      () => drawer === "project" && panelIndex === 2,
    ],
    ["ZOOM_SYNC", "syncZoom", () => syncZoom],
    ["SYNSCROLLH", "syncX", () => syncX],
    ["SYNSCROLLV", "syncY", () => linked],
  ]) {
    closeDrawer();
    const out = [!!getter()];
    for (let i = 0; i < 2; i++) {
      await go(op);
      out.push(!!getter());
    }
    result["VIEW_" + key] = out;
  }
  resetTabs([["abc.txt", "abc"]]);
  await go("checksum");
  for (const [key, algorithm] of Object.entries({
    MD5: "MD5",
    SHA1: "SHA-1",
    SHA256: "SHA-256",
    SHA512: "SHA-512",
  })) {
    $("algorithm").value = algorithm;
    await go("digest");
    await check(
      "TOOL_" + key + "_GENERATEINTOCLIPBOARD",
      "hashCopy",
      () => clip,
    );
  }
  resetTabs([["example.txt", "abcdef"]]);
  sel(0, 3);
  await go("copyBinary");
  sel(6);
  await check("EDIT_PASTE_BINARY", "pasteBinary");
  result.EDIT_COPY_BINARY = text();
  sel(0, 3);
  await check("EDIT_CUT_BINARY", "cutBinary");
  await check("EDIT_CHAR_PANEL", "charPanel", () => !!$("codePoint"));
  await check("EDIT_CLIPBOARDHISTORY_PANEL", "clips", () => drawer === "clips");
  resetTabs([["example.txt", "one"]]);
  current.handle = { getFile: async () => new File(["two"], "example.txt") };
  await check("FILE_RELOAD", "reloadDisk");
  for (const [k, op] of [
    ["SHORT", "insertTime"],
    ["LONG", "stampLong"],
    ["CUSTOMIZED", "stamp"],
  ]) {
    open("");
    const prompt0 = window.prompt;
    window.prompt = () => "YYYY-MM-DD HH:mm:ss";
    await check("EDIT_INSERT_DATETIME_" + k, op, () => /\d/.test(text()));
    window.prompt = prompt0;
  }
  for (const [k, sample] of [
    ["RANDOMCASE", "aBcDeFg"],
    ["SORTLINES_RANDOMLY", "red\ngreen\nblue"],
  ]) {
    open(sample);
    await check("EDIT_" + k, "transform:" + k, () =>
      k === "RANDOMCASE" ? text().toLowerCase() : text().split("\n").sort(),
    );
  }
  resetTabs([["example.txt", "abc"]]);
  await go("record");
  await go("deleteText");
  result.MACRO_STARTRECORDINGMACRO = text();
  await check("MACRO_STOPRECORDINGMACRO", "record");
  await go("macroPlay");
  const replayCases = [text()];
  resetTabs([["example.txt", "abcdef"]]);
  await go("record");
  await go("deleteText");
  await go("record");
  await go("macroPlay");
  replayCases.push(text());
  resetTabs([["example.txt", "abc"]]);
  await go("record");
  v().dispatch({
    changes: { from: 0, insert: "x" },
    selection: { anchor: 1 },
    userEvent: "input.type",
  });
  replayCases.push(text());
  await go("record");
  await go("macroPlay");
  replayCases.push(text());
  result.MACRO_PLAYBACKRECORDEDMACRO = replayCases;
  await check("MACRO_RUNMULTIMACRODLG", "macro", () => !!$("times"));
  resetTabs([["example.txt", "abcd\nefgh\nijkl\nmnop"]]);
  for (const pos of [1, 11]) {
    sel(pos, pos + 1);
    await go("deleteText");
  }
  sel(5);
  for (const op of ["Next", "Prev"])
    await check(
      "SEARCH_CHANGED_" + op.toUpperCase(),
      "changed" + op,
      () => doc().lineAt(current.state.selection.main.head).number - 1,
    );
  await check("SEARCH_CLEAR_CHANGE_HISTORY", "changedClear", () =>
    Array.from({ length: 4 }, (_, i) =>
      Number(
        (changeList.get(current) || []).some(
          (n) => doc().lineAt(n).number === i + 1,
        ),
      ),
    ),
  );
  resetTabs([["example.txt", "cat dog cat cat"]]);
  for (const [k, op, get] of [
    [
      "SEARCH_FIND",
      "find",
      () => $("needle") && !$("findbar").hidden && $("replacebar").hidden,
    ],
    [
      "SEARCH_REPLACE",
      "replace",
      () => !!$("substitute") && !$("replacebar").hidden,
    ],
    ["SEARCH_FINDINCREMENT", "incrementalFind", () => $("incremental").checked],
    ["SEARCH_FINDINFILES", "folder", () => !!$("scope")],
    ["SEARCH_GOTOLINE", "goto", () => !!$("jumpLine")],
    ["WINDOW_WINDOWS", "tabOptions", () => !!$("tabQuery")],
    ["LANGSTYLE_CONFIG_DLG", "tokenStyle", () => !!$("styleFG")],
    ["SETTING_SHORTCUT_MAPPER", "keys", () => drawer === "keys"],
    ["VIEW_SUMMARY", "docInfo", () => drawer === "docInfo"],
    [
      "SEARCH_FINDCHARINRANGE",
      "rangeChar",
      () => !!$("rangeStart") && !!$("rangeEnd"),
    ],
  ]) {
    await check(k, op, get);
    if ($("modal").open) hide();
    closeDrawer();
  }
  await check(
    "SEARCH_MARK",
    "markSearch",
    () => drawer === "markSearch" && !$("findbar").hidden,
  );
  query.find = $("needle").value = "cat";
  await go("markDefault:all");
  await go("endfind");
  await check("SEARCH_GONEXTMARKER_DEF", "markDefault:next", selection);
  await check("SEARCH_GOPREVMARKER_DEF", "markDefault:prev", selection);
  await check("SEARCH_MARKEDTOCLIP", "copyColor:6", () => clip);

  resetTabs([["example.txt", "abc"]]);
  for (let i = 0; i <= 5; i++)
    await check(
      "VIEW_TAB_COLOUR_" + (i === 5 ? "NONE" : i + 1),
      "tabAction:color" + i,
      () => current.color,
    );
  for (const dir of ["rtl", "ltr"])
    await check(
      "EDIT_" + dir.toUpperCase(),
      "direction:" + dir,
      () => v().contentDOM.dir === "rtl",
    );
  for (const [key, data] of [
    ["HTML", "<b>test</b>"],
    ["RTF", "{\\rtf1 test}"],
  ]) {
    resetTabs([["example.txt", "x"]]);
    sel(0, 1);
    const type = "text/" + key.toLowerCase();
    navigator.clipboard.read = async () => [
      { types: [type], getType: async () => new Blob([data], { type }) },
    ];
    await check("EDIT_PASTE_AS_" + key, "paste" + key);
  }
  resetTabs([["example.txt", "alpha"]]);
  const log = current;
  log.file = new File(["alpha"], "example.txt");
  log.bytes = new TextEncoder().encode("alpha");
  await go("starttail");
  log.file = new File(["alpha\nbeta"], "example.txt");
  await pollTail(log);
  result.VIEW_MONITORING = text();
  await go("stoptail");
  resetTabs([
    ["example.txt", "one"],
    ["other.txt", "two"],
  ]);
  switchTo(docs[0]);
  switchTo(docs[1]);
  await check("WINDOW_MRU_FIRST", "recentTab", text);
  resetTabs([["example.txt", "cat dog cat cat"]]);
  await go("find");
  query.find = $("needle").value = "cat";
  await check(
    "FOCUS_ON_FOUND_RESULTS",
    "results",
    () => drawer === "results" && !!$("resultFilter"),
  );
  await check("SEARCH_GOTONEXTFOUND", "resultNextHit", selection);
  await check("SEARCH_GOTOPREVFOUND", "resultPrevHit", selection);
  await go("endfind");
  const prompt0 = window.prompt;
  for (const [k, op] of [
    ["FILE_SAVEAS", "saveas"],
    ["FILE_SAVECOPYAS", "saveCopy"],
  ]) {
    resetTabs([["example.txt", "abc"]]);
    const source = new File(["abc"], "example.txt");
    current.file = source;
    sel(0, 1);
    await go("deleteText");
    window.prompt = () => k + ".txt";
    let bytes;
    URL.createObjectURL = (b) => {
      bytes = b.text();
      return createURL(b);
    };
    HTMLAnchorElement.prototype.click = function () {};
    await go(op);
    result[k] = [await bytes, await source.text(), current.name === k + ".txt"];
    HTMLAnchorElement.prototype.click = orig;
    URL.createObjectURL = createURL;
  }
  window.prompt = prompt0;
  await check("EDIT_CHANGESEARCHENGINE", "searchSite", () => !!$("webSite"));
  await check(
    "SETTING_IMPORTSTYLETHEMES",
    "advanced",
    () => !!$("advFile") && $("advFile").accept.includes(".xml"),
  );
  await go("plugins");
  for (const [k, op, id] of [
    ["SETTING_IMPORTPLUGIN", "installPlugin", "pluginFile"],
    ["FILE_LOADSESSION", "importSession", "sessionFile"],
    ["FILE_OPENFOLDERASWORKSPACE", "tree", "pickFolder"],
  ]) {
    let activated = false;
    $(id).click = () => {
      activated = true;
    };
    await check(k, op, () => activated);
  }
  let exported;
  HTMLAnchorElement.prototype.click = function () {
    exported = this.download;
  };
  await check(
    "FILE_SAVESESSION",
    "exportSession",
    () => exported === "Quire-session.json",
  );
  HTMLAnchorElement.prototype.click = orig;
  resetTabs([["example.txt", "abc"]]);
  for (const [key, algorithm] of Object.entries({
    MD5: "MD5",
    SHA1: "SHA-1",
    SHA256: "SHA-256",
    SHA512: "SHA-512",
  })) {
    await go("checksum");
    $("algorithm").value = algorithm;
    await go("digest");
    result["TOOL_" + key + "_GENERATE"] = $("hashResult").textContent;
    Object.defineProperty($("hashInput"), "files", {
      value: [new File(["abc"], "abc.txt")],
    });
    $("hashResult").textContent = "";
    await check(
      "TOOL_" + key + "_GENERATEFROMFILE",
      "digest:file",
      () => $("hashResult").textContent,
    );
  }
  resetTabs([["example.js", "alphaExample\nalphaExtra\nalp"]]);
  sel(27);
  await go("complete");
  await wait(270);
  result.EDIT_AUTOCOMPLETE_CURRENTFILE = !!document.querySelector(
    ".cm-tooltip-autocomplete",
  );

  await go("endfind");
  closeDrawer();
  resetTabs([["example.txt", "abc"]]);
  await check(
    "LANG_USER_DLG",
    "userLang",
    () => !!$("langName") && !!$("langWords") && !!$("langExt"),
  );
  hide();
  const oldPrompt = window.prompt;
  let named = false;
  window.prompt = (label) => {
    named = label.includes("매크로");
    return "Recorded";
  };
  await go("record");
  await go("deleteText");
  await go("record");
  await check(
    "MACRO_SAVECURRENTMACRO",
    "macroSave",
    () => named && macros.some((m) => m.name === "Recorded"),
  );
  window.prompt = oldPrompt;
  resetTabs([["ROOT/exa.txt", "ROOT/exa"]]);
  sel(doc().length);
  await check(
    "EDIT_AUTOCOMPLETE_PATH",
    "pathHint",
    () => drawer === "paths" && $("drawer").paths.list.length > 0,
  );
  const apiTests = [
    ["cpp", "prin", "printf"],
    ["py", "pri", "print"],
    ["php", "strl", "strlen"],
  ];
  result.EDIT_AUTOCOMPLETE = [];
  for (const [ext, prefix, full] of apiTests) {
    resetTabs([["example." + ext, prefix]]);
    sel(prefix.length);
    await go("functionComplete");
    result.EDIT_AUTOCOMPLETE.push(
      drawer === "functions" &&
        [
          ...document.querySelectorAll("#drawer [data-op^='insertFunction:']"),
        ].some((n) => n.textContent.startsWith(full + "(")),
    );
    if (ext === "py") continue;
    resetTabs([["example." + ext, full + "("]]);
    sel(full.length + 1);
    for (const [suffix, op] of [
      ["", "callTip"],
      ["_NEXT", "hint:1"],
      ["_PREVIOUS", "hint:-1"],
    ]) {
      closeDrawer();
      await go(op);
      (result["EDIT_FUNCCALLTIP" + suffix] ??= []).push(
        drawer === "tips" && $("drawer").textContent.includes(full + "("),
      );
    }
  }
  resetTabs([["example.txt", "abc"]]);
  const messages = [];
  native = { postMessage: (m) => messages.push(m) };
  for (const [key, op] of [
    ["ALWAYSONTOP", "topmost"],
    ["POSTIT", "mini"],
    ["DISTRACTIONFREE", "focusMode"],
  ]) {
    const inspect = () =>
      key === "ALWAYSONTOP"
        ? alwaysAbove
        : [
            getComputedStyle($("nav")).display !== "none",
            getComputedStyle($("tabs0")).display !== "none",
            getComputedStyle($("status")).display !== "none",
          ];
    const states = [inspect()];
    for (let i = 0; i < 2; i++) {
      await go(op);
      states.push(inspect());
    }
    result["VIEW_" + key] = states;
  }
  current.token = "test";
  pref.side = false;
  look();
  await go("nativeOp:workspace");
  if (
    messages.at(-1)?.op === "workspace" &&
    messages.at(-1)?.token === "test"
  ) {
    macEvent({
      op: "workspace",
      root: "ROOT",
      items: [
        {
          ref: "q",
          name: "example.txt",
          path: "ROOT/example.txt",
          webkitRelativePath: "example.txt",
        },
      ],
    });
    result.FILE_CONTAININGFOLDERASWORKSPACE = !!(
      pref.side && $("files").querySelector(".treefile")
    );
  }

  for (const [key, action] of [
    ["GOTO", "instanceMove"],
    ["LOAD_IN", "instanceCopy"],
  ]) {
    resetTabs([
      ["example.txt", "left"],
      ["second.txt", "right"],
    ]);
    const active = current;
    active.token = "document";
    await go(action);
    const request = messages.at(-1);
    const ok = request?.op === "independent" && request.token === active.token;
    if (ok) macEvent({ ...request, ok: true });
    result["VIEW_" + key + "_NEW_INSTANCE"] = [ok, !docs.includes(active)];
  }
  resetTabs([["example.txt", "abc"]]);
  const states = [Number(modeOverwrite)];
  for (let i = 0; i < 2; i++) {
    await go("typeMode");
    states.push(Number(modeOverwrite));
  }
  result.E19 = [...states, text()];
  const deep = {};
  for (const [key,op,needle] of [
    ["SEARCH_FIND","find","cat"],
    ["SEARCH_REPLACE","replace","cat"],
    ["SEARCH_FINDINCREMENT","incrementalFind","dog"],
    ["SEARCH_MARK","markSearch","cat"],
  ]) {
    resetTabs([["example.txt","cat dog cat"]]);
    query = { find:"",replace:"",rx:false,exact:true,wrap:true };
    await go(op);
    $("needle").value = needle;
    $("substitute").value = "fox";
    $("needle").oninput();
    if (op === "markSearch") {
      await go("markDefault:all");
      await go("copyColor:6");
      deep[key] = messages.at(-1).text;
    } else if (op === "replace") {
      await go("all");
      deep[key] = text();
    } else {
      if (op === "find") {
        await go("next");
      } else {
        for (let i=0;i<100 && !selection()[0][1];i++) await wait(20);
      }
      deep[key] = selection();
    }
    await go("endfind");
  }
  resetTabs([["example.txt","aaa\nbbb\nccc"]]);
  await go("goto");
  $("jumpLine").value = "3";
  await go("jumpNow");
  deep.SEARCH_GOTOLINE = selection();
  resetTabs([["example.txt","A~Z"]]);
  await go("rangeChar");
  $("rangeStart").value = $("rangeEnd").value = "7E";
  await go("rangeFind");
  await go("resultJump:0");
  deep.SEARCH_FINDCHARINRANGE = selection();
  await go("endfind");
  resetTabs([["example.txt","abc\nxyz"]]);
  await go("docInfo");
  deep.VIEW_SUMMARY = $("drawer").innerText.match(/\d+/g).slice(0,4).map(Number);
  resetTabs([["example.txt","cat"],["other.txt","dog"]]);
  await go("exportSession");
  const session = JSON.parse(messages.at(-1).data);
  deep.FILE_SAVESESSION = session.docs.map(d=>d.name);
  resetTabs([["example.txt","cat"]]);
  appendSession(validateSession(session));
  deep.FILE_LOADSESSION = docs.length;
  deep.C04 = decode(new Uint8Array([239,187,191,104,101,108,108,111])).text;
  deep.P05 = current.state.tabSize;
  resetTabs([["example.txt","abcd"]]);
  await go("record");
  v().dispatch({changes:{from:0,insert:"x"},selection:{anchor:1},userEvent:"input.type"});
  await go("record");
  $("times").value = "3";
  await go("macroPlay");
  deep.MACRO_RUNMULTIMACRODLG = text();
  resetTabs([["example.txt","cat dog cat"],["other.txt","dog cat"]]);
  query = {find:"cat",replace:"fox",exact:true,rx:false};
  await go("folder");
  $("scope").selectedIndex = 0;
  await go("review");
  await go("batch");
  deep.S10 = docs.map(d=>d.state.doc.toString());
  result.deep = deep;
  return result;
};
