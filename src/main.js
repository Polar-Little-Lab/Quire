import {releaseStatus} from "./releases.js";
import {installChoices} from "./choice.js";
installChoices()
import {installTooltips} from "./tooltips.js";
installTooltips(()=>shortcuts)
import {prettyXML} from "./xmlFormat.js"
import {readApi} from "./notepadXml.js"
import {readMacros} from "./shortcuts.js"
import {parseCatalog,verifyPackage,acceptResource,requestResource} from "./market.js";
import { catalog, rows as pluginRows } from "./catalog.js";
import {checkShortcuts} from "./shortcutCheck.js";
import {functionList,callContext} from "./signatures.js";
import {parseExtraPairs,parseSettings,readStyles,readLanguage,writeLanguage} from "./notepadXml.js";
import {bytePosition,columnPosition} from "./position.js";
import {lineCommand} from "./lineCommands.js";
import { tagPairs } from "./visual.js";
import {installTabDrag} from "./tabDrag.js";
import { tabOrder } from "./tabOrder.js";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { indentUnit } from "@codemirror/language";
import { deleteCharForward, isolateHistory } from "@codemirror/commands";
import { visualMarks, revealRange, foldLevel, hideLines } from "./visual.js";
import { cmds, algorithms, checksum, occurrences } from "./commands.js";
import { highlightWhitespace } from "@codemirror/view";
import { validatePlugin, newer, isSpaceReducer, spaceSteps } from "./plugins.js";
import { builtins, extensions, groupTags, customLanguage, outline } from "./languages.js";
import {
  autocompletion,
  completeAnyWord,
  startCompletion,
  closeCompletion,
  completionStatus,
  completeFromList,
} from "@codemirror/autocomplete";
import { numberLabel } from "./core.js";
import { transforms } from "./transforms.js";
import {
  EditorState,
  EditorSelection,
  StateField,
  StateEffect,
  Compartment,
  Transaction,
} from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  drawSelection,
  rectangularSelection,
  crosshairCursor,
  gutter,
  GutterMarker,
  Decoration,
  highlightSpecialChars,
  highlightActiveLineGutter,
} from "@codemirror/view";
import {
  history,
  historyKeymap,
  defaultKeymap,
  indentWithTab,
  undo,
  redo,
  toggleComment,
  addCursorAbove,
  addCursorBelow,
} from "@codemirror/commands";
import {
  selectNextOccurrence,
  selectSelectionMatches,
  highlightSelectionMatches,
} from "@codemirror/search";
import {
  foldGutter,
  foldKeymap,
  syntaxHighlighting,
  HighlightStyle,
  bracketMatching,
  indentOnInput,
} from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { MergeView } from "@codemirror/merge";
import {
  Image as ImageIcon, ChevronRight, RefreshCw, Folder,
  ListTree, Rows2,
  FilePlus,
  FolderOpen,
  Save,
  Columns2,
  PanelLeft,
  Search,
  Settings2,
  CircleHelp,
  Columns3,
  Replace,
  Bookmark,
  Workflow,
  Activity,
  Ellipsis,
  X,
  ChevronDown,
  ChevronUp,
  Play,
  Square,
  FileText,
  BookOpen,
  Sun,
  Moon,
  Braces,
  Map as MapIcon,
  Undo2,
  Redo2,
  Files,
  Info,
  Check,
  Plus,
  SlidersHorizontal,
  FileCode,
  Command,
  PanelRight,
  Copy,
  Trash2,
} from "lucide";
import { encode, decode, encodings, ends } from "./codec.js";
import { apply, formatJSON } from "./core.js";
import { regexGuide } from "./regexGuide.js";
import { guideExamples, illustratedPath, cursorGuide, changeGuide } from "./visualGuide.js";
import { guide, shortcutGroups } from "./guide.js";
import { commandIcons } from "./commandIcons.js";
const icons = {
  ...commandIcons,
  image:ImageIcon,caret:ChevronRight,refresh:RefreshCw,folderClosed:Folder,
  below: Rows2, togglePreview:BookOpen,
  new: FilePlus,
  open: FolderOpen,
  save: Save,
  split: Columns2,
  side: ListTree,
  find: Search,
  settings: Settings2,
  help: CircleHelp,
  col: Columns3,
  replace: Replace,
  marks: Bookmark,
  macro: Workflow,
  tail: Activity,
  more: Ellipsis,
  x: X,
  down: ChevronDown,
  up: ChevronUp,
  play: Play,
  stop: Square,
  file: FileText,
  book: BookOpen,
  sun: Sun,
  moon: Moon,
  json: Braces,
  map: MapIcon,
  undo: Undo2,
  redo: Redo2,
  compare: Files,
  info: Info,
  check: Check,
  plus: Plus,
  fmt: SlidersHorizontal,
  code: FileCode,
  cmd: Command,
  panel: PanelRight,
  copy: Copy,
  del: Trash2,
};
const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (k) =>
  !icons[k]
    ? ""
    : '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      icons[k]
        .map(
          ([tag, a]) =>
            "<" +
            tag +
            " " +
            Object.entries(a)
              .map(([k, v]) => k + '="' + v + '"')
              .join(" ") +
            "/>",
        )
        .join("") +
      "</svg>";
function btn(id, text = "", ico = "", cls = "", tip = "") {
  const hint = (!text && ico) || ["case","regex","regexGuide"].includes(id) || cls === "toolCommand";
  const attr = hint ? "data-hint" : tip && tip !== text ? 'title="'+esc(tip)+'"' : "";
  return `<button type="button" data-op="${id}" class="${cls}" ${attr} aria-label="${esc(tip || text)}">${icon(ico)}${text}</button>`;
}
function select(id, opts, val) {
  const label = {colorSlot:"표시 색상",algorithm:"해시 알고리즘",backupMode:"저장 전 백업"}[id];
  return (
    '<select aria-haspopup="listbox" aria-expanded="false" ' +
    (label ? 'aria-label="' + label + '" ' : '') + 'id="' +
    id +
    '">' +
    opts
      .map(
        (x) =>
          '<option value="'+esc(x)+'" ' +
          (x === val ? "selected" : "") +
          ">" +
          esc(id==="sqlDialect"?({sql:"SQL",mysql:"MySQL",mariadb:"MariaDB",postgresql:"PostgreSQL",plsql:"PL/SQL",transactsql:"Transact-SQL",sqlite:"SQLite"})[x]:x) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
function get(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("quire." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function set(key, value) {
  try {
    localStorage.setItem("quire." + key, JSON.stringify(value));
  } catch {
    toast("설정을 이 기기에 기록할 수 없습니다.");
  }
}
const link = window.__quireLink,
  appScript = document.currentScript.textContent,
  cleanBody = document.body.innerHTML.split("<script>")[0];
let linkedDoc,
  syncing = false;
const presets = ["Minimal", "Paper", "Professional"],
  defaults = (theme) => ({
    theme,
    nums: theme !== 1,
    active: theme === 2,
    wrap: false,indent:true,unicode:true,
    tools: theme === 2,
    side: theme === 1,
    size: theme === 1 ? 17 : 15,
    map: false,
  });
let pref = {indent:true,unicode:true,...get("prefs", { ...defaults(0), mode: "시스템" })},
  native = !link && window.webkit?.messageHandlers?.quire,
  system = matchMedia("(prefers-color-scheme:dark)");
let docs = [],
  current,
  views = [],
  focus = 0,
  seq = 0,
  drawer = "",
  folderFiles = [],
  searchOpen = false,
  query = { find: "", replace: "", rx: false, exact: true },
  hits = [],
  hit = -1,
  searchVersion = 0,
  plans = [],
  batchUndo = [],
  record = false,
  ops = [],
  macros = get("macros", []),
  timer,
  merger,
  tailTimer,
  watching,
  pending = 0,
  stick = true,
  taskSerial = 0;
async function replayBoost(p){
  let text=p.text, pos=p.cursor, anchor=p.anchor, completed=0, stopped=false
  const until=p.repeat==="end", count=until?10000:p.repeat??1
  const cancel=()=>{stopped=true}
  workers.add(cancel)
  try {
    for(let i=0;i<count;i++){
      const remaining=text.length-pos
      if(until&&remaining===0)break
      for(const op of p.ops){
        macroAbort=cancel
        if(stopped)throw Error("재생 중지")
        if(i*p.ops.length>=1000)throw Error("고급 정규식이 포함된 매크로는 최대 1,000단계까지 실행할 수 있습니다.")
        if(op.rx&&op.boost){
          text=apply(text,(await run({...op,text})).result)
          if(pos!=null)anchor=pos=Math.min(pos,text.length)
        }else{
          const {result}=await run({text,ops:[op],cursor:pos,anchor,repeat:1})
          if(pos==null)text=result
          else {text=result.text;pos=result.pos;anchor=result.anchor}
        }
        if(stopped||text.length>16000000)throw Error("재생 중지 또는 결과 크기 초과")
      }
      completed++
      if(until&&text.length-pos>=remaining)break
    }
    return {result:pos==null?text:{text,pos,anchor,completed}}
  } finally {workers.delete(cancel);if(macroAbort===cancel)macroAbort=null}
}
let workers = new Set(),macroAbort=null;
function run(p) {
  if(p.rx && p.boost){
    if(!native) return Promise.reject(Error("Mac 앱의 기본 창에서 고급 정규식을 사용하세요."))
    return requestResource(native,"regex",{find:p.find,replace:p.replace??"",exact:p.exact??true,text:p.text}).then(result=>({result}))
  }
  if(p.ops?.some(o=>o.rx&&o.boost)) return replayBoost(p)

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(
      new Blob([WORKER_SOURCE], { type: "text/javascript" }),
    );
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    const done = (e, v) => {
      clearTimeout(clock);
      workers.delete(cancel);if(macroAbort===cancel)macroAbort=null;
      worker.terminate();
      e ? reject(Error(e)) : resolve(v);
    };
    const cancel = () => done("작업을 취소했습니다.");
    const clock = setTimeout(
      () => done("검색 시간이 3초를 넘었습니다. 패턴을 단순하게 바꿔 보세요."),
      3000,
    );
    workers.add(cancel);if(p.ops)macroAbort=cancel;
    worker.onmessage = (e) => done(e.data.error, e.data);
    worker.onerror = () =>
      done("검색을 시작할 수 없습니다. Quire를 다시 열어 주세요.");
    worker.postMessage(p);
  });
}
function toast(t) {
  $("toast").textContent = t;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 4000);
}
function error(e) {
  const msg = e.message || String(e);
  if ($("modal").open) {
    let el = $("dialogError");
    if (!el) {
      el = document.createElement("div");
      el.id = "dialogError";
      el.className = "inside warn";
      $("modal").prepend(el);
    }
    el.textContent = msg;
    return;
  }
  toast(msg);
}
const langs = { ...builtins };
let apiData=get("apiData",{})
let custom = get("customLang", []);
const baseExtensions = new Map(extensions);
function registerLangs() {
  extensions.clear();
  for (const [x, name] of baseExtensions) extensions.set(x, name);
  for (const item of custom) {
    langs[item.name] = customLanguage(item);
    for (const ext of item.ext.split(/\s+/)) extensions.set(ext, item.name);
  }
}
registerLangs();
const infer = (n) =>
  extensions.get(n.toLowerCase().split(".").pop()) ||
  {
    js: "JavaScript",
    ts: "TypeScript",
    java: "Java",
    sql: "SQL",
    json: "JSON",
    xml: "XML",
    html: "HTML",
    css: "CSS",
    md: "Markdown",
    markdown: "Markdown",
    py: "Python",
  }[n.toLowerCase().split(".").pop()] ||
  "일반 텍스트";
function tokenStyle(d, k) {
  const entry = options.tokens?.[d.lang]?.[k];
  if (!entry) return { color: "var(--" + k + ")" };
  return {
    color: entry.fg,
    backgroundColor: entry.bg,
    ...fontRule(entry.font),
  };
}
function fontRule(font) {
  return (
    {
      기본: {},
      굵게: { fontWeight: "bold" },
      기울임: { fontStyle: "italic" },
      고정폭: { fontFamily: "monospace" },
      명조: { fontFamily: "serif" },
    }[font] || {}
  );
}
const style = (d) =>
  HighlightStyle.define([
    ...groupTags.map((tag,i)=>{
      const st=custom.find(x=>x.name===d.lang)?.styles?.[i]||{}
      return {tag,...tokenStyle(d,"kw"),
        ...(st.fgColor?{color:"#"+st.fgColor}:{}),
        ...(st.bgColor?{backgroundColor:"#"+st.bgColor}:{}),
        ...(st.fontStyle&1?{fontWeight:"bold"}:{}),
        ...(st.fontStyle&2?{fontStyle:"italic"}:{}),
        ...(st.fontStyle&4?{textDecoration:"underline"}:{})}
    }),
    {
      tag: [t.keyword, t.modifier, t.operatorKeyword, t.controlKeyword],
      ...tokenStyle(d, "kw"),
    },
    { tag: [t.string, t.special(t.string), t.regexp], ...tokenStyle(d, "str") },
    {
      tag: [
        t.propertyName,
        t.tagName,
        t.typeName,
        t.className,
        t.function(t.variableName),
      ],
      color: "var(--blue)",
    },
    { tag: [t.number, t.bool, t.null], ...tokenStyle(d, "num") },
    { tag:t.operator,color:"var(--blue)" },
    { tag: t.comment, color: "var(--dim)", fontStyle: "italic" },
  ]);
const markChange = StateEffect.define(),
  marks = StateField.define({
    create: () => [],
    update(arr, tr) {
      if (tr.docChanged)
        arr = Array.from(
          new Set(
            arr.map((n) => tr.state.doc.lineAt(tr.changes.mapPos(n, 1)).from),
          ),
        );
      for (const e of tr.effects) if (e.is(markChange)) arr = e.value;
      return arr;
    },
  });
const marker = new (class extends GutterMarker {
  toDOM() {
    let s = document.createElement("span");
    s.className = "flag";
    s.textContent = "◆";
    return s;
  }
})();
const bookmarks = gutter({
  class: "bm",
  lineMarker: (v, l) => (v.state.field(marks).includes(l.from) ? marker : null),
  lineMarkerChange: (u) => u.startState.field(marks) !== u.state.field(marks),
  initialSpacer: () => marker,
  domEventHandlers: {
    mousedown(v, l) {
      toggleMark(v, l.from);
      return true;
    },
  },
});
const hitChange = StateEffect.define();
const highlights = StateField.define({
  create: () => Decoration.none,
  update(v, tr) {
    if (tr.docChanged) v = Decoration.none;
    for (const ef of tr.effects)
      if (ef.is(hitChange))
        v = Decoration.set(
          ef.value
            .filter((h) => h.to > h.from)
            .map((h) =>
              Decoration.mark({ class: "found" }).range(h.from, h.to),
            ),
        );
    return v;
  },
  provide: (f) => EditorView.decorations.from(f),
});
function config(d) {
  return [
    pref.wordChars?EditorState.languageData.of(()=>[{wordChars:pref.wordChars}]):[],
    pref.nums ? lineNumbers() : [],
    bookmarks,
    visualMarks(pref, d),

    options.tags && !d.large ? tagPairs : [],
    options.selection ? highlightSelectionMatches() : [],
    syntaxHighlighting(style(d)),
    options.brackets ? bracketMatching() : [],
    (options.languagePairs?.[d.lang]??options.pairs) ? [closeBrackets(), keymap.of(closeBracketsKeymap)] : [],
    EditorState.tabSize.of(options.indent[d.lang] || pref.indentSize || 4),
    options.indent[d.lang]
      ? indentUnit.of(" ".repeat(options.indent[d.lang]))
      : indentUnit.of("\t"),
    EditorView.theme({
      ".cm-content": {
        marginLeft: options.margin + "px",
        ...(options.ruler
          ? {
              backgroundImage: "linear-gradient(var(--line),var(--line))",
              backgroundPosition: "calc(" + options.ruler + "ch + 4px) 0",
              backgroundRepeat: "no-repeat",
              backgroundSize: "1px 100%",
            }
          : {}),
      },
    }),
    EditorView.inputHandler.of((view, from, to, text) => {
      if (
        view.composing ||
        view.state.readOnly ||
        from !== to ||
        view.state.selection.ranges.length > 1 ||
        (!modeOverwrite && !virtualCount) ||
        text.includes("\n")
      )
        return false;
      const end = view.state.doc.lineAt(from).to;
      const insert = " ".repeat(virtualCount) + text;
      virtualCount = 0;
      let next = from;
      if (modeOverwrite) {
        for (const ch of text)
          if (next < end)
            next +=
              view.state.doc.sliceString(next, next + 2).codePointAt(0) > 65535
                ? 2
                : 1;
      }
      view.dispatch({
        changes: { from, to: next, insert },
        selection: { anchor: from + insert.length },
        userEvent: "input.type",
      });
      return true;
    }),
    paintField,
    pref.spaces ? highlightWhitespace() : [],
    foldGutter(),
    pref.active ? [highlightActiveLine(), highlightActiveLineGutter()] : [],
    pref.wrap ? EditorView.lineWrapping : [],
    d.large
      ? []
      : [
          langs[d.lang](),
          autocompletion({ activateOnTyping: true, maxRenderedOptions: 30 }),
          EditorState.languageData.of(() => [
            { autocomplete: completeAnyWord },
            ...(apiData[d.lang]?.names?[{autocomplete:completeFromList(apiData[d.lang].names)}]:[]),
            ...custom
              .filter((x) => x.name === d.lang)
              .map((x) => ({
                autocomplete: completeFromList([x.words,...(x.groups||[])].join(" ").split(/[\s,]+/)),
              })),
          ]),
        ],
    EditorState.readOnly.of(
      !!d.lock || d === watching || (!!d.page && (!d.page.edit || d.page.busy)),
    ),
    EditorView.editable.of(
      !d.lock && d !== watching && (!d.page || (!!d.page.edit && !d.page.busy)),
    ),
    EditorView.contentAttributes.of({ dir: d.rtl ? "rtl" : "ltr" }),
    EditorView.editorAttributes.of({
      class: pref.theme === 1 && d.lang === "일반 텍스트" ? "serif" : "",
    }),
  ];
}
const savedStates=new WeakMap();
function markSaved(d,doc=d.state.doc,enc=d.enc,eol=d.eol) {
  if(!d.page)savedStates.set(d,{doc,enc,eol});
}
function dirtySinceSave(d,state=d.state){
  const last=savedStates.get(d);
  return !last||!!d.page||d.changedDuringTail||last.enc!==d.enc||last.eol!==d.eol||!last.doc.eq(state.doc);
}
function savedName(d,name){
  const detect=!d.manualLanguage&&d.lang===infer(d.name);
  d.name=name;
  if(detect&&d.lang!==infer(name)){
    d.lang=infer(name);
    if(d.lang==="SQL")d.sqlDialect??=get("sqlDialect","sql");
    if(views.some(o=>o.d===d))mount();
    if(d===current&&drawer==="extras")editingTools();
  }
}
function init(d, text) {
  d.comp = new Compartment();
  d.large = text.length > (pref.analysisLimit||4)*1000000;
  d.state = EditorState.create({
    doc: text,
    extensions: [
      history(),
      marks,
      highlights,
      d.comp.of(config(d)),

      drawSelection(),
      rectangularSelection(),
      crosshairCursor(),
      highlightSpecialChars(),
      EditorState.allowMultipleSelections.of(true),

      indentOnInput(),
      keymap.of([
        { key: "Mod-d", run: selectNextOccurrence },
        { key: "Mod-Shift-l", run: selectSelectionMatches },
        { key: "Mod-Alt-ArrowUp", run: addCursorAbove },
        { key: "Mod-Alt-ArrowDown", run: addCursorBelow },
        ...defaultKeymap,
        ...historyKeymap,
        ...foldKeymap,
        indentWithTab,
      ]),
      EditorView.updateListener.of((u) => {
        if (record && !syncing && current === d)
          for (const tr of u.transactions) {
            const event = tr.annotation(Transaction.userEvent) || "";
            const before = tr.startState.selection.main.head,
              after = tr.state.selection.main.head;
            if (
              tr.docChanged &&
              /^(input|delete)/.test(event) &&
              event !== "input.quire"
            ) {
              if (tr.startState.selection.ranges.length > 1) {
                record = false;
                toast("다중 커서 입력은 기록되지 않습니다. 열 편집을 사용하세요.");
                break;
              }
              tr.changes.iterChanges((a, b, c, e, ins) =>
                recordOp({
                  kind: "input",
                  offset: a - before,
                  remove: b - a,
                  text: ins.toString(),
                  after: after - c,
                }),
              );
            } else if (!tr.docChanged && tr.selection && before !== after) {
              const a = tr.startState.doc.lineAt(before),
                b = tr.state.doc.lineAt(after);
              recordOp({
                kind: "motion",
                lines: b.number - a.number,
                delta: after - b.from - (before - a.from),
                edge:
                  a.number === b.number
                    ? after === b.from
                      ? "start"
                      : after === b.to
                        ? "end"
                        : null
                    : null,
              });
            }
          }
        if (u.docChanged) historyEdit(d, u);
        if (u.selectionSet || u.docChanged) virtualCount = 0;
        mirror(d, u);
        if (
          u.docChanged ||
          u.selectionSet ||
          u.startState.field(marks) !== u.state.field(marks)
        )
          schedule();
        if (u.docChanged) {
          d.rev++;
          updatePreviews(d);
          const before=d.dirty;
          d.dirty=!!dirtySinceSave(d,u.state);
          if(before!==d.dirty)tabs();
          if (d === current) {
            if(searchRange?.d===d&&searchRange.rev===d.rev-1){
              searchRange.from=u.changes.mapPos(searchRange.from,-1)
              searchRange.to=u.changes.mapPos(searchRange.to,1)
              searchRange.rev=d.rev
            }
            hits = [];
            hit = -1;
            searchVersion++;
            if ($("count")) $("count").textContent = "다시 검색";
          }
        }
        if (u.docChanged || u.selectionSet) {
          status();
          if(drawer==="col" && d===current && u.view===v()){
            const active=$("columnEditor");
            queueMicrotask(()=>{if(active&&active===$("columnEditor")&&u.view===v())col(true)});
          }
        }
        if ((u.viewportChanged || u.docChanged) && pref.map)
          requestAnimationFrame(() => drawMap(d));
      }),
    ],
  });
}
function make(name, text = "", extra = {}) {
  const d = {
    id: ++seq,
    name,
    lang: infer(name),
    enc: "UTF-8",
    eol: "LF",
    dirty: false,
    rev: 0,
    scroll: 0,
    ...extra,
  };
  if(d.lang==="SQL"&&!d.sqlDialect)d.sqlDialect=get("sqlDialect","sql");
  init(d, text);
  if(!d.dirty)markSaved(d);
  docs.push(d);
  return d;
}
const v = () => views[focus]?.view,
  doc = () => current.state.doc;
let root = null,
  zoomed = null,
  linked = false,
  syncFrame = false;
const leaves = (n = root) =>
  !n ? [] : n.dir ? [...leaves(n.a), ...leaves(n.b)] : [n];
const activeLeaf = () => leaves()[focus];
const leaf = (d) => ({ tabs: [d.id], id: d.id, top: d.scroll || 0 });
const byID = (id) => docs.find((d) => d.id === id);
function replaceNode(n, target, value) {
  if (n === target) return value;
  if (n.dir) {
    n.a = replaceNode(n.a, target, value);
    n.b = replaceNode(n.b, target, value);
  }
  return n;
}
function prune(n) {
  if (!n.dir) {
    const index=n.tabs.indexOf(n.id);
    n.tabs = n.tabs.filter((id) => byID(id));
    if (!n.tabs.includes(n.id)) {
      n.id = n.tabs[Math.max(0,Math.min(index,n.tabs.length-1))];
      n.left=0;
      n.top = byID(n.id)?.scroll || 0;
      delete n.cursor;
    }
    return n.id ? n : null;
  }
  n.a = prune(n.a);
  n.b = prune(n.b);
  return n.a && n.b ? n : n.a || n.b;
}
// Keep the active tab visible when other panels change the strip width.
function fitTabs(strip) {
  if(!strip.clientWidth)return;
  const active=strip.querySelector(".chosen"),picker=strip.querySelector(".tabPicker");
  if(!active||!picker)return;
  picker.hidden=true;
  picker.hidden=strip.scrollWidth<=strip.clientWidth+1;
  const right=active.offsetLeft+active.offsetWidth-strip.clientWidth+picker.offsetWidth;
  strip.scrollLeft=Math.max(0,Math.min(active.offsetLeft,Math.max(strip.scrollLeft,right)));
}
const stripObserver=new ResizeObserver(entries=>entries.forEach(({target})=>fitTabs(target)));
function clearViews() {
  stripObserver.disconnect();
  for (const { d, node, view } of views) {
    if (node.id === d.id && view.state.doc === d.state.doc) {
      node.top = view.scrollDOM.scrollTop;
      node.left = view.scrollDOM.scrollLeft;
      node.cursor = view.state.selection.main.head;
      d.scroll = node.top;
    }
    view.destroy();
  }
  views = [];
}
function setZoom(t) {
  zoomed = t;
  document
    .querySelectorAll(".branch,.pane")
    .forEach((el) =>
      el.classList.toggle(
        "mutedPane",
        !!t && !el.contains($("pane" + leaves().indexOf(t))),
      ),
    );
  document.querySelectorAll(".divider").forEach((el) => (el.hidden = !!t));
  document
    .querySelectorAll(".branch")
    .forEach((el) => el.classList.toggle("expanded", !!t));
  views.forEach((o) => o.view.requestMeasure());
}
import { renderPreview } from "./preview.js";
const supportsPreview = d => !d.page && ["Markdown","JSON"].includes(d.lang);
const previewLimit = 200000;
function jsonErrorMessage(e,source){
  const match=e.message.match(/position (\d+)/i);
  if(!match)return "JSON 문법을 확인하세요. 따옴표와 쉼표, 괄호가 올바른지 확인하세요.";
  const before=source.slice(0,Number(match[1]));
  return "JSON 문법을 확인하세요. "+before.split("\n").length+"행 "+(before.length-before.lastIndexOf("\n"))+"열 부근의 값을 확인하세요.";
}
function refreshPreview(d, i) {
  const box = $("preview"+i);
  if (!box) return;
  const article = box.querySelector("article");
  const applyButton = box.querySelector("button[data-op=applyJSON]");
  const invalid = box.querySelector(".previewError");
  if (!supportsPreview(d) || !d.preview || d !== views[i]?.d) {
    box.remove();
    return;
  }
  if (applyButton) applyButton.disabled = true;
  try {
    if (d.state.doc.length > previewLimit) throw Error("20만 자가 넘는 문서는 원문으로 편집하세요.");
    const text = d.state.doc.toString();
    renderPreview(article,d.lang,text);
    invalid.hidden = true;
    if (applyButton) applyButton.disabled = d.lock || d===watching || article.textContent === text;
  } catch (e) {
    article.replaceChildren();
    invalid.textContent = e instanceof SyntaxError ? jsonErrorMessage(e,d.state.doc.toString()) : e.message;
    invalid.hidden = false;
  }
}
function attachPreview(d,i) {
  const host = $("host"+i);
  if (!supportsPreview(d) || !d.preview) return;
  const box = document.createElement("section");
  box.id="preview"+i;
  box.className="readPanel";
  box.innerHTML='<div class="readTools">'+icon(d.lang==="JSON"?"json":"book")+
    '<span class="previewTitle">'+(d.lang==="JSON"?"정렬 미리보기":"문서 미리보기")+'</span>'+
    (d.lang==="JSON"?btn("applyJSON","<span>본문에 적용</span>","check","","본문에 적용"):"")+
    btn("closePreview","","x","","미리보기 닫기")+
    '</div><p class="previewError" role="status" hidden></p><article tabindex="0" aria-label="문서 미리보기"></article>';
  host.parentElement.append(box);
  const grip=document.createElement("div");
  grip.className="readerGrip";
  grip.tabIndex=0;
  grip.setAttribute("role","separator");
  grip.setAttribute("aria-label","미리보기 크기 조절");
  grip.setAttribute("aria-valuemin","20");grip.setAttribute("aria-valuemax","70");
  box.prepend(grip);
  function resize(value){
    d.previewRatio=Math.round(Math.min(70,Math.max(20,value)));
    box.style.flex="0 0 "+d.previewRatio+"%";
    grip.setAttribute("aria-valuenow",d.previewRatio);
  }
  resize(d.previewRatio||42);
  grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId);
  grip.onpointermove=e=>{
    if(!grip.hasPointerCapture(e.pointerId))return;
    const parent=box.parentElement,r=parent.getBoundingClientRect();
    resize(100*(getComputedStyle(parent).flexDirection==="column"?(r.bottom-e.clientY)/r.height:(r.right-e.clientX)/r.width));
  };
  grip.ondblclick=()=>resize(42);
  grip.onkeydown=e=>{
    if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();resize(d.previewRatio+(/Up|Left/.test(e.key)?5:-5));
  };
  refreshPreview(d,i);
}
function updatePreviews(d) {
  clearTimeout(d.previewTimer);
  if (!d.preview) return;
  d.previewTimer=setTimeout(()=>views.forEach((row,i)=>{
    if (row.d===d)refreshPreview(d,i);
  }),200);
}
function mount() {
  clearViews();
  if (!root) root = leaf(current);
  const ns = leaves();
  focus = Math.min(focus, ns.length - 1);
  current = byID(ns[focus].id);
  for (const d of docs)
    if (!ns.some((n) => n.tabs.includes(d.id))) ns[focus].tabs.push(d.id);
  const render = (n) => {
    if (n.dir)
      return `<div class="branch ${n.dir}" style="--ratio:${n.r}%">${render(n.a)}<div class="divider" title="드래그로 조절 · 두 번 눌러 균등 분할"></div>${render(n.b)}</div>`;
    const i = ns.indexOf(n);
    return `<div class="pane" id="pane${i}" data-pane="${i}"><div class="tabs" id="tabs${i}"></div>${byID(n.id).page ? paging(byID(n.id)) : ""}<div class="canvas"><div class="host" id="host${i}"></div>${pref.map ? '<canvas class="minimap" id="map' + i + '"></canvas>' : ""}</div></div>`;
  };
  $("edit").innerHTML = render(root);
  const bind = (el, n) => {
    if (!n.dir) return;
    const grip = el.children[1],
      set = (r) => {
        n.r = r = Math.min(88,Math.max(12,r));
        grip.setAttribute("aria-valuenow",Math.round(r));
        el.style.setProperty("--ratio", r + "%");
        schedule();
      };
    const horizontal=n.dir==="horizontal";
    grip.tabIndex=0;
    for(const [key,val] of Object.entries({role:"separator","aria-label":"분할 영역 크기 조절","aria-orientation":horizontal?"vertical":"horizontal","aria-valuemin":12,"aria-valuemax":88,"aria-valuenow":Math.round(n.r)}))grip.setAttribute(key,val);
    grip.onkeydown=e=>{
      const keys=horizontal?["ArrowLeft","ArrowRight"]:["ArrowUp","ArrowDown"];
      if(!keys.includes(e.key)&&e.key!=="Home")return;
      e.preventDefault();e.stopPropagation();
      set(e.key==="Home"?50:n.r+(e.key===keys[0]?-5:5));
    };
    grip.ondblclick = () => set(50);
    grip.onpointerdown = (e) => {
      const rect = el.getBoundingClientRect();
      grip.setPointerCapture(e.pointerId);
      grip.onpointermove = (m) => {
        if (m.buttons)
          set(
            Math.max(
              12,
              Math.min(
                88,
                100 *
                  (n.dir === "horizontal"
                    ? (m.clientX - rect.left) / rect.width
                    : (m.clientY - rect.top) / rect.height),
              ),
            ),
          );
      };
    };
    bind(el.children[0], n.a);
    bind(el.children[2], n.b);
  };
  bind($("edit").firstElementChild, root);
  ns.forEach((node, i) => {
    const d = byID(node.id);
    let state = d.state.update({
      effects: d.comp.reconfigure(config(d)),
    }).state;
    if (node.cursor != null && node.cursor !== state.selection.main.head)
      state = state.update({
        selection: { anchor: Math.min(state.doc.length, node.cursor) },
      }).state;
    if (i === focus || !views.some((x) => x.d === d)) d.state = state;
    const view = new EditorView({ state, parent: $("host" + i) });
    if (node.size && !syncZoom)
      view.dom.style.setProperty("--size", node.size + "px");
    views.push({ d, node, view });
    attachPreview(d,i);
    const num = $("pane" + i).querySelector(".paging input");
    if (num)
      num.onchange = () => loadPage(d, Math.floor(+num.value) - 1).catch(error);
    const top = node.top || 0,
      left = node.left || 0;
    view.requestMeasure({
      read: () => null,
      write: () => {
        view.scrollDOM.scrollTop = top;
        view.scrollDOM.scrollLeft = left;
      },
    });
    view.dom.addEventListener("focusin", () => activate(i));
    view.scrollDOM.addEventListener("scroll", () => {
      if (!views.some((x) => x.view === view)) return;
      const el = view.scrollDOM;
      if (d === watching) {
        stick = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        if (stick) pending = 0;
        status();
      }
      if ((linked || syncX) && i === focus && !syncFrame) {
        syncFrame = true;
        requestAnimationFrame(() => {
          for (const o of views)
            if (o.view !== view) {
              if (linked) o.view.scrollDOM.scrollTop = el.scrollTop;
              if (syncX) o.view.scrollDOM.scrollLeft = el.scrollLeft;
            }
          syncFrame = false;
        });
      }
      schedule();
    });
    if (pref.map) {
      $("map" + i).onclick = (e) => {
        activate(i);
        gotoLine(
          Math.ceil((e.offsetY / e.target.clientHeight) * d.state.doc.lines),
        );
      };
      requestAnimationFrame(() => drawMap(d));
    }
  });
  if (zoomed && !ns.includes(zoomed)) zoomed = null;
  setZoom(zoomed);
  tabs();
  status();
}
function mirror(d, u) {
  const active = views[focus]?.view;
  if (
    u.docChanged ||
    u.view === active ||
    !views.some((o) => o.d === d && o.view === active)
  )
    d.state = u.state;
  if (u.docChanged) refreshFloat(d);
  if (!u.docChanged && u.startState.field(marks) === u.state.field(marks))
    return;
  for (const o of views)
    if (o.d === d && o.view !== u.view) {
      const pos = Math.min(
        u.state.doc.length,
        u.changes.mapPos(o.view.state.selection.main.head),
      );
      const top = o.view.scrollDOM.scrollTop;
      const state = u.state.update({ selection: { anchor: pos } }).state;
      o.view.setState(state);
      o.view.scrollDOM.scrollTop = top;
      if (o.view === active) d.state = state;
    }
}
function switchedPanel(){
  if(searchRange&&searchRange.d!==current){
    searchRange=null;
    if($("inSelection"))$("inSelection").checked=false;
  }
  if(drawer==="extras")editingTools();
  else if(drawer==="plugins")redrawMarket();
  else if(drawer!=="folder")closeDrawer();
}
function activate(i) {
  if (i === focus || !views[i]) return;
  focus = i;
  current = views[i].d;
  current.state = views[i].view.state;
  if (zoomed) setZoom(views[i].node);
  resetSearch();
  switchedPanel();
  tabs();
  status();
}
function switchTo(d, split = false) {
  if (!d) return;
  if (floating?.d===d)floating.moved=false
  if (split) return splitAt(d, activeLeaf(), "right", true);
  const node =
    leaves().find((n) => n.tabs.includes(d.id) && n === activeLeaf()) ||
    leaves().find((n) => n.tabs.includes(d.id)) ||
    activeLeaf();
  if (!node) return;
  const old = byID(node.id);
  if (
    (d.file || d.token || d.page || d.restored) &&
    old !== d &&
    old &&
    !old.dirty &&
    !old.pin &&
    !old.file &&
    !old.token &&
    !old.restored &&
    !old.state.doc.length &&
    /^제목 없음/.test(old.name) &&
    !leaves().some((x) => x !== node && x.tabs.includes(old.id)) &&
    floating?.d !== old
  ) {
    node.tabs = node.tabs.filter((id) => id !== old.id);
    docs = docs.filter((x) => x !== old);
  }
  if (old === watching && old !== d) stopTail();
  if (node.id !== d.id) {
    const prev = views.find((x) => x.node === node);
    if (prev) prev.d.scroll = prev.view.scrollDOM.scrollTop;
    node.top = d.scroll || 0;
    node.left = 0;
    delete node.cursor;
  }
  node.id = d.id;
  if (!node.tabs.includes(d.id)) node.tabs.push(d.id);
  focus = leaves().indexOf(node);
  current = d;
  zoomed = null;
  resetSearch();
  mount();
  switchedPanel();
  v().focus();
}
function splitAt(d, node, edge = "right", keep = false, origin = null) {
  if (!node || !d) return;
  if (edge !== "center" && d.page && node.id === d.id)
    throw Error("대용량 창은 복제할 수 없습니다.");
  const source = origin ||
    leaves().find((n) => n !== node && n.tabs.includes(d.id)) || node;
  if (!keep && (source !== node || (edge !== "center" && source.tabs.length > 1))) {
    source.tabs = source.tabs.filter((id) => id !== d.id);
    if (source.id === d.id) {
      source.id = source.tabs[0];
      source.top = 0;
      delete source.cursor;
    }
    root = prune(root);
  }
  const next = leaf(d),
    first = ["left", "top"].includes(edge);
  if (edge === "center") {
    if (!node.tabs.includes(d.id)) node.tabs.push(d.id);
    node.id = d.id;
    delete node.cursor;
    node.top = d.scroll || 0;
  } else
    root = replaceNode(root, node, {
      dir: ["top", "bottom"].includes(edge) ? "vertical" : "horizontal",
      r: 50,
      a: first ? next : node,
      b: first ? node : next,
    });
  zoomed = null;
  focus = leaves().indexOf(keep ? node : edge === "center" ? node : next);
  current = byID(activeLeaf().id);
  resetSearch();
  mount();
  switchedPanel();
  v().focus();
}
function mergePane(node) {
  const ns = leaves();
  if (ns.length < 2) return;
  const sibling = ns[ns.indexOf(node) === 0 ? 1 : ns.indexOf(node) - 1];
  sibling.tabs = [...new Set([...sibling.tabs, ...node.tabs])];
  node.tabs = [];
  root = prune(root);
  focus = leaves().indexOf(sibling);
  zoomed = null;
  resetSearch();
  mount();
  switchedPanel();
  v().focus();
}
function newDoc() {
  switchTo(make("제목 없음 " + (seq + 1)));
}
let closingPrompt;
function confirmClose(d) {
  return new Promise(resolve=>{
    modal("저장하지 않은 변경 사항",`<section class="detailPage">
      <strong>‘${esc(displayName(d))}’의 변경 사항을 저장할까요?</strong>
      <div>저장하지 않고 닫으면 마지막 저장 이후의 수정 내용이 사라집니다.</div>
      <div class="dialogActions">${btn("discardClose","저장 안 함","","danger")}${btn("hide","취소")}${action("saveClose","저장")}</div></section>`);
    closingPrompt=resolve;
    $("modal").querySelector('[data-op="saveClose"]').focus();
  });
}
async function closeGroup(group){
  for(const d of group)if(docs.includes(d)&&await closeDoc(d,true)===false)return;
}
async function closeDoc(d, all = false) {
  if (!d) return;
  if ([...saves.values()].some((x) => x.d === d))
    throw Error("저장 중에는 탭을 닫을 수 없습니다.");
  const group = activeLeaf();
  if (
    !all &&
    group.tabs.includes(d.id) &&
    leaves().some((n) => n !== group && n.tabs.includes(d.id))
  ) {
    group.tabs = group.tabs.filter((id) => id !== d.id);
    root = prune(root);
    resetSearch();
    mount();
    switchedPanel();
    v().focus();
    return;
  }
  if(!all&&floating?.d===d&&!floating.win.closed){
    moveToFloat(d);return
  }
  if(d.dirty&&d!==linkedDoc){
    const rev=d.rev;
    const choice=await confirmClose(d);
    if(!choice||!docs.includes(d)||d.rev!==rev)return false;
    if(choice==="saveClose"){
      if(current!==d)switchTo(d);
      if(!native||d.page?.file){await saveFormatted();return false}
      if(await saveFormatted()===false)return false;
      const request=[...saves.values()].find(x=>x.d===d&&!x.copy);
      if(!request||!await new Promise(done=>{request.finishClose=done}))return false;
      if(!docs.includes(d)||d.dirty||request.rev!==d.rev)return false;
    }
  }
  if (floating?.d === d) closeFloat();
  if (watching === d) stopTail();
  else if(!d.page&&!d.changedDuringTail&&d!==linkedDoc)rememberClosed(d);
  // Pick a neighbour in visible (pinned-first) order before pruning the tree.
  for(const pane of leaves()){
    if(pane.id!==d.id)continue;
    const order=pane.tabs.map(byID).filter(Boolean).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin));
    const index=order.indexOf(d),next=order[index+1]||order[index-1];
    if(next){
      pane.id=next.id;
      pane.top=next.scroll||0;
      pane.left=0;
      delete pane.cursor;
    }
  }
  docs = docs.filter((x) => x !== d);
  const token=d.token||d.page?.token
  if(token&&!docs.some(x=>(x.token||x.page?.token)===token))native?.postMessage({op:"releaseDocument",token})
  root = prune(root);
  if(root&&leaves().includes(group))focus=leaves().indexOf(group);
  if (!root) root = leaf(docs[0] || make("제목 없음 " + (seq + 1)));
  resetSearch();
  mount();
  switchedPanel();
  v().focus();
}
let floating = null,windowMode="",alwaysAbove=false;
function changeWindowMode(mode){
  windowMode=mode===windowMode?"":mode
  document.body.classList.toggle("quietMode",windowMode==="focusMode")
  document.body.classList.toggle("miniMode",windowMode==="mini")
  native?.postMessage({op:"displayMode",mode:windowMode,above:alwaysAbove})
  closeDrawer();v().focus()
  if(windowMode)toast("Esc 키로 이전 창으로 돌아갑니다.")
}
function moveToFloat(d){
  const f=floating
  if(!f||f.d!==d||f.win.closed)return
  if(current===d)switchTo(docs.find(x=>x!==d)||make("제목 없음 "+(seq+1)))
  f.moved=true
  tabs();f.win.focus()
}
function closeFloat() {
  const x = floating;
  floating = null;
  if (x && !x.win.closed) x.win.close();
  if(x?.moved&&views.length)tabs()
}
function refreshFloat(d) {
  if (link && linkedDoc === d && !syncing) link.write(d.state.doc.toString());
  const f = floating;
  if (!syncing && f?.d === d && !f.win.closed)
    f.win.receiveEdit?.(d.state.doc.toString(), d.name, d.dirty);
}
function syncText(d, text) {
  if (!docs.includes(d) || d === watching) return;
  const old = d.state.doc.toString();
  if (old === text) return;
  let from = 0,
    end = old.length,
    to = text.length;
  while (from < end && old[from] === text[from]) from++;
  while (end > from && to > from && old[end - 1] === text[to - 1]) {
    end--;
    to--;
  }
  const changes = { from, to: end, insert: text.slice(from, to) };
  syncing = true;
  try {
    const o = views.find((x) => x.d === d);
    if (o) o.view.dispatch({ changes });
    else {
      d.state = d.state.update({ changes }).state;
      d.rev++;
      d.dirty = true;
      tabs();
      schedule();
    }
  } finally {
    syncing = false;
  }
}
function detach() {
  if (link) return window.opener?.focus();
  if (current.lock || current.page || current === watching)
    throw Error("일반 문서에서 동기화 창을 열 수 있습니다.");
  const d = current;
  if (floating?.d === d && !floating.win.closed) return floating.win.focus();
  closeFloat();
  const w = window.open("", "_blank", "popup,width=980,height=720");
  if (!w) throw Error("팝업을 허용하세요.");
  floating = { d, win: w };
  const observer=setInterval(()=>{
    if(floating?.win!==w){clearInterval(observer);return}
    if(w.closed){
      clearInterval(observer)
      const moved=floating.moved
      floating=null
      if(moved&&docs.includes(d))switchTo(d)
      else tabs()
    }
  },350)
  w.__quireLink = {
    name: d.name,
    text: d.state.doc.toString(),
    enc: d.enc,
    eol: d.eol,
    lang: d.lang,
    write: (text) => {
      if (floating?.win === w) syncText(d, text);
    },
    save: (as, enc, eol, copy) => {
      if (floating?.win !== w || !docs.includes(d)) return;
      d.enc = enc;
      d.eol = eol;
      switchTo(d);
      go(copy ? "saveCopy" : as ? "saveas" : "save");
    },
  };
  const t = w.document;
  t.head.innerHTML = document.head.innerHTML;
  t.body.innerHTML = cleanBody;
  const script = t.createElement("script");
  script.textContent = appScript;
  t.body.append(script);
}
window.addEventListener("pagehide", closeFloat);
function searchField(id, placeholder, label = placeholder) {
  return `<label class="tabsearch">${icon("find")}<input type="search" id="${id}" placeholder="${placeholder}" aria-label="${label}"></label>`;
}
function orderedDocs(){
  const map=new Map(docs.map(d=>[d.id,d]));
  const list=[];
  for(const pane of leaves()){
    const items=pane.tabs.map(id=>map.get(id)).filter(Boolean).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin));
    for(const d of items)if(map.delete(d.id))list.push(d);
  }
  return list.concat([...map.values()]);
}
function displayName(d){
  const peers=docs.filter(x=>x.name===d.name);
  if(peers.length<2)return d.name;
  const parts=x=>(x.path||x.file?.webkitRelativePath||"").split("/").slice(0,-1);
  const dirs=parts(d);
  for(let n=1;n<=dirs.length;n++){
    const suffix=dirs.slice(-n).join("/");
    if(suffix&&!peers.some(x=>x!==d&&parts(x).slice(-n).join("/")===suffix))return d.name+" · "+suffix;
  }
  return d.name+" · 탭 "+d.id;
}
function tabLocation(d){
  const panes=leaves();
  const areas=panes.flatMap((n,i)=>n.tabs.includes(d.id)?[i+1]:[]);
  return [panes.length>1?"영역 "+areas.join(", "):"",d.dirty?"수정됨":"",d===current?"현재 탭":""].filter(Boolean).join(" · ");
}
function tabOptions(anchor) {
  modal(
    "탭 관리",
    `<div class="tabbox">
  ${searchField("tabQuery", "파일 이름 또는 경로 검색")}
  <div class="tabactions">${btn("pin", current.pin ? "고정 해제" : "현재 탭 고정", "marks")}${btn("popout", "동기화 창에서 편집", "panel")}${btn("closeClean", "저장된 다른 탭 닫기 · 고정 탭 제외", "x")}</div>
  <div class="tabcount" aria-live="polite"></div><div class="tabTip">탭 막대로 끌면 이동하고, 본문으로 끌면 화면이 나뉩니다.</div><div class="tablist">${orderedDocs().map(x=>{
    const path=x.path||x.file?.webkitRelativePath||"";
    return btn("jump:"+x.id,"<span>"+esc(displayName(x))+(path?"<small>"+esc(path)+"</small>":"")+"</span><small>"+esc(tabLocation(x))+"</small>",x.pin?"marks":"file",x===current?"selected":"",displayName(x));
  }).join("")}</div></div>`,
  );
  if(anchor) {
    const panel=$("modal"),rect=anchor.getBoundingClientRect();
    panel.classList.add("quickTabs");
    panel.setAttribute("aria-label","열린 탭 검색");
    panel.style.setProperty("--picker-right",Math.max(10,Math.min(innerWidth-390,innerWidth-rect.right))+"px");
    const above=rect.top>innerHeight/2;
    panel.classList.toggle("above",above);
    panel.style.setProperty("--picker-gap",(above?innerHeight-rect.top:rect.bottom)+5+"px");
  }
  const q = $("tabQuery"),
    rows = [...$("modal").querySelectorAll(".tablist button")];
  for(const row of rows) {
    row.draggable=true;
    row.dataset.doc=row.dataset.op.slice(5);
  }
  let filtered = rows;
  (q.oninput = () => {
    filtered = rows.filter(
      (b) =>
        !(b.hidden = !(b.title+" "+b.textContent)
          .toLowerCase()
          .includes(q.value.trim().toLowerCase())),
    );
    $("modal").querySelector(".tabcount").textContent = filtered.length
      ? "열린 문서  ·  " + filtered.length
      : "일치하는 문서가 없습니다";
  })();
  $("modal").onkeydown = (e) => {
    if (!q.isConnected) return;
    const i = filtered.indexOf(e.target);
    if(e.isComposing)return;
    if (e.key === "Enter" && e.target === q) {
      e.preventDefault();
      filtered[0]?.click();
    }
    if (
      (i >= 0 || e.target === q) &&
      ["ArrowUp", "ArrowDown"].includes(e.key)
    ) {
      e.preventDefault();
      const n = i + (e.key === "ArrowDown" ? 1 : -1);
      (filtered[n] || q).focus();
    }
  };
  q.focus();
  if(anchor)$("modal").querySelector(".tablist .selected")?.scrollIntoView({block:"nearest"});
}

function paneMenu() {
  const choices = docs
    .filter((x) => x !== current && !x.page)
    .map((d) => btn("pairSplit:" + d.id, esc(d.name), "file"))
    .join("");
  modal(
    "화면 분할",
    '<div class="inside choices">' +
      btn("addRight", "오른쪽에 새 문서", "split") +
      btn("addBelow", "아래에 새 문서", "below") +
      (!current.page
        ? btn("clone", "현재 문서 복제 · 오른쪽", "copy") +
          btn("cloneDown", "현재 문서 복제 · 아래", "copy")
        : "") +
      (views.length > 1
        ? btn("zoom", zoomed ? "전체 영역 복원" : "현재 영역 최대화", "panel") +
          btn(
            "linkScroll",
            linked ? "스크롤 동기화 끄기" : "스크롤 동기화 켜기",
            "check",
          ) +
          btn("merge", "현재 영역 합치기", "x")
        : "") +
      (choices ? "<hr><small>오른쪽에 열기</small>" + choices : "") +
      note(
        "탭 막대에 놓으면 순서가 바뀝니다. 본문에 놓으면 표시된 방향으로 분할됩니다. F6으로 영역을 옮기고 ⇧⌘Enter로 확대하세요.",
      ) +
      "</div>",
  );
}

function drawMap(d) {
  let i = views.findIndex((o) => o.d === d),
    c = $("map" + i);
  if (!c || !pref.map) return;
  let w = (c.width = 86),
    h = (c.height = c.clientHeight),
    g = c.getContext("2d"),
    t = d.state.doc,
    n = t.lines,
    span = Math.min(h / 2, n);
  g.fillStyle = getComputedStyle(document.body).getPropertyValue("--dim");
  g.globalAlpha = 0.52;
  for (let j = 0; j < span; j++) {
    let l = t.line(1 + Math.floor((j * n) / span));
    g.fillRect(5, (j * h) / span, Math.min(73, l.length * 1.4), 1);
  }
  g.globalAlpha = 0.22;
  g.fillRect(
    0,
    (h * (t.lineAt(views[i].view.viewport.from).number - 1)) / n,
    w,
    Math.max(
      4,
      ((t.lineAt(views[i].view.viewport.to).number -
        t.lineAt(views[i].view.viewport.from).number +
        1) *
        h) /
        n,
    ),
  );
}

function fileLabel(name) {
  const chars=Array.from(name)
  if(chars.length<=16)return esc(name)
  return '<span class="nameParts"><span>'+esc(chars.slice(0,-8).join(""))+'</span><span>'+esc(chars.slice(-8).join(""))+'</span></span>'
}
function tabs() {
  if (current)
    recency = [
      current.id,
      ...recency.filter((x) => x !== current.id && byID(x)),
    ];
  schedule();
  const item = (d, active, side = false) =>
    `<div draggable="true" data-doc="${d.id}" ${d.pin ? "data-pinned" : ""} class="tab ${d.color >= 0 && d.color < 5 ? "tabTone" + d.color : ""} ${active ? "chosen" : ""}">${btn("tab:" + d.id, fileLabel(displayName(d)) + (d.lock ? " · 읽기 전용" : ""), d.pin ? "marks" : side ? "file" : "", "filename", displayName(d))}${d.dirty ? '<i class="dirty"></i>' : ""}${btn("close:" + d.id, "", "x", "tiny", "닫기")}</div>`;
  views.forEach(({ d }, i) => {
    $("pane" + i).classList.toggle("focus", i === focus);
    $("tabs" + i).innerHTML =
      views[i].node.tabs
        .map(byID)
        .filter(Boolean)
        .sort((a, b) => Number(!!b.pin) - Number(!!a.pin))
        .filter(x=>x===d||!floating?.moved||x!==floating.d)
        .map((x) => item(x, x === d))
        .join("") +

      (views.length > 1 ? btn("merge", "", "x", "end", "영역 합치기") : "");
    const strip=$("tabs"+i);
    strip.insertAdjacentHTML("beforeend",btn("tabPicker","","down","tabPicker","열린 탭 검색"));
    fitTabs(strip);
    stripObserver.observe(strip);
  });
  $("files").innerHTML =
    "<h5>열린 문서　" +
    docs.length +
    "</h5>" +
    orderedDocs().filter(x=>x===current||!floating?.moved||x!==floating.d).map((d) => item(d, d === current, true)).join("") +
    "<hr>" +
    btn("tree", "폴더 열기", "open") +
    explorer() +
    btn("folder", "여러 파일 검색", "find") +
    btn("recovery", "저장 및 복구", "undo");
  $("title").textContent = displayName(current) + (current.dirty ? " •" : "");
  document.title = current.name + " — Quire";
  syncTriggers();
}
const graphemes=new Intl.Segmenter("ko",{granularity:"grapheme"});
function charCount(doc,from,to){
  if(to-from>100000)return (to-from).toLocaleString()+" UTF-16 코드 단위";
  return countGraphemes(doc.sliceString(from,to));
}
function countGraphemes(str){
  if(/^[\x00-\x7F\uac00-\ud7a3]*$/.test(str))return str.length;
  let count=0;
  for(const part of graphemes.segment(str))count++;
  return count;
}
function selectedLabel(doc,m){
  const n=charCount(doc,m.from,m.to);
  return typeof n==="number"?n+"자":n;
}
function status() {
  if($("extScope"))$("extScope").textContent="적용 대상 · "+extensionScope();
  if($("formatScope")){
    const selected=current.state.selection.ranges.filter(r=>!r.empty).length;
    $("formatScope").textContent=selected?"선택한 "+selected+"곳 정렬":"문서 전체 정렬";
  }
  if (!current) return;
  const toggle=$("previewSwitch")
  if(toggle){
    toggle.hidden=!supportsPreview(current)
    toggle.setAttribute("aria-pressed",String(!!current.preview))
  }
  const s = current.state,
    m = s.selection.main,
    l = s.doc.lineAt(m.head);
  const colIndex=charCount(s.doc,l.from,m.head);
  const ranges=s.selection.ranges;
  const selected=ranges.length>1 ? ranges.reduce((n,r)=>n+Number(!r.empty),0) : 0;
  $("status").innerHTML =
    btn(
      "recovery",
      storeError
        ? (recoveryLocked?"복구 잠김":"복구 오류")
        : !auto
          ? "자동 보관 꺼짐"
          : storedAt
            ? "복구본 " +
              new Date(storedAt).toLocaleTimeString("ko-KR", { hour12: false })
            : "자동 복구",
      "undo",
      storeError ? "warn" : "",
      storeError || "저장 및 복구",
    ) +
    (modeOverwrite || virtual
      ? btn(
          "typeMode",
          (modeOverwrite ? "덮어쓰기" : "삽입") +
            (virtual ? " +" + virtualCount : ""),
        )
      : "") +
    btn("language", current.lang, "code") +
    (current.large ? "경량 모드" : "") +
    (record ? btn("record", "기록 중 · " + ops.length, "stop", "record") : "") +
    (watching
      ? btn("tailmenu", stick ? "추적 중" : "새 행 " + pending, "tail", "pill")
      : "") +
    '<span class="end"></span>' +
    btn(
      "goto",
      ranges.length > 1
        ? [selected ? selected+"곳 선택" : "",selected<ranges.length ? "커서 "+(ranges.length-selected)+"개" : ""].filter(Boolean).join(" · ")
        : l.number +
            "행 " +
            (Number.isFinite(colIndex)?colIndex+1:m.head-l.from+1) +
            "열" +
            (m.empty ? "" : " · " + selectedLabel(s.doc,m)),
    ) +
    btn("format", current.enc) +
    btn("format", current.eol) +
    btn("wrap", pref.wrap ? "자동 줄바꿈 켬" : "자동 줄바꿈 끔");
  syncTriggers($("status"));
}
// Match the actual toolbar surface, including the dimming layer behind dialogs.
let lastChrome;
function syncWindowChrome() {
  if (!native) return;
  const style = getComputedStyle(document.body);
  const surface = getComputedStyle($("nav")).backgroundColor;
  const rgb = surface.match(/\d+/g)?.slice(0,3).map(Number);
  if (!rgb || rgb.length !== 3) return;
  if ($("modal").open) {
    const veil = style.getPropertyValue("--dialog-veil").trim();
    const alpha = parseInt(veil.slice(7,9),16) / 255;
    rgb.forEach((value,i) => {
      const overlay = parseInt(veil.slice(1+2*i,3+2*i),16);
      rgb[i] = Math.round(value * (1-alpha) + overlay * alpha);
    });
  }
  const key = [pref.mode, ...rgb].join(",");
  if (lastChrome === key) return;
  lastChrome = key;
  native.postMessage({op:"windowChrome", rgb, mode:pref.mode});
}
$("modal").addEventListener("close", syncWindowChrome);

function look() {
  const dark =
    pref.mode === "다크" || (pref.mode === "시스템" && system.matches);
  document.body.className =
    "t" +
    pref.theme +(pref.tabBelow?" bottomTabs":"")+
    (dark ? " dark" : "") +
    (pref.side ? " side" : "") +
    (pref.tools ? " full" : "")+(windowMode==="focusMode"?" quietMode":windowMode==="mini"?" miniMode":"");
  document.body.style.setProperty("--size", pref.size + "px");
  $("nav").innerHTML =
    '<div class="logo"><img alt="" width="32" height="32" src="data:image/svg+xml,' + encodeURIComponent(APP_ICON) + '">Quire</div>' +
    btn("side", "", "side", "", "문서 목록") +
    btn("tabOptions", "", "tabOptions", "", "탭 관리 · 열린 문서 검색") +
    btn("new", "", "new", "", "새 문서") +
    btn("open", "", "open", "", "열기") +
    btn("save", "", "save", "", "저장") +
    '<strong id="title"></strong><span class="end"></span>' +
    btn("find", "", "find", "", "찾기") +
    '<button id="previewSwitch" type="button" data-op="togglePreview" hidden>'+icon("book")+'미리보기</button>'+
    btn("split", "", "split", "", "화면 분할") +
    btn("help", "가이드", "help") +
    btn("plugins", "", "plugins", "", "확장 관리") +
    btn("settings", "", "settings", "", "설정") +
    btn("more", "", "more", "", "모든 명령");
  $("tools").innerHTML = [
    ["col", "열 편집"],
    ["complete", "자동 완성"],
    ["outline", "함수 목록"],
    ["language", "언어"],
    ["replace", "바꾸기"],
    ["folder", "여러 파일 검색", "find"],
    ["macro", "매크로"],
    ["marks", "북마크"],
    ["compare", "파일 비교"],
    ["extras", "편집 도구", "json"],
  ]
    .map(([id, label, ic]) => btn(id, "<span>"+esc(label)+"</span>", ic || id, "toolCommand", label))
    .join("");
  favoriteBar();
  syncWindowChrome();
  set("prefs", pref);
  mount();
}
system.onchange = look;
function gotoLine(n) {
  if (!n) return;
  const pos = doc().line(Math.max(1, Math.min(doc().lines, +n || 1))).from;
  revealRange(v(), pos);
}
const panelGuides = {
  markSearch:"파일과 검색", colorMarks:"파일과 검색", results:"파일과 검색",
  advanced:"프로젝트와 설정", systemPanel:"프로젝트와 설정", styles:"프로젝트와 설정",
  functions:"도구와 FAQ", tips:"도구와 FAQ", folds:"도구와 FAQ", apiImport:"도구와 FAQ",
  moreTabs:"세션과 분할", orderTabs:"세션과 분할", sync:"세션과 분할", workspaceTree:"세션과 분할",
  report:"파일과 검색", externalChanges:"파일과 검색",
};
function panelGrip(id,left,label) {
  const panel=$(id), handle=document.createElement("div");
  const prop="--"+id+"-width";
  const min=left?180:290;
  handle.id=id+"Grip";
  handle.tabIndex=0;
  handle.className="panelGrip";
  handle.title=label+" · 두 번 클릭 또는 Home으로 초기화";
  handle.setAttribute("role","separator");
  handle.setAttribute("aria-label",label);
  handle.setAttribute("aria-orientation","vertical");
  handle.setAttribute("aria-valuemin",min);
  panel.insertAdjacentElement(left?"afterend":"beforebegin",handle);
  const limit=()=>Math.min(left?440:620,Math.floor(innerWidth*(left ? .27 : .36)));
  function width(value){
    if(value==null)panel.style.removeProperty(prop);
    else panel.style.setProperty(prop,Math.max(min,Math.min(limit(),Math.round(value)))+"px");
  }
  width(get(id+"Width",null));
  new ResizeObserver(()=>{
    if(!panel.offsetWidth)return;
    handle.setAttribute("aria-valuenow",panel.offsetWidth);
    handle.setAttribute("aria-valuemax",Math.max(min,limit()));
  }).observe(panel);
  function reset(){width(null);set(id+"Width",null)}
  handle.ondblclick=reset;
  handle.onpointerdown=e=>{
    if(e.button!==0)return;
    const initial=panel.offsetWidth,x=e.clientX;
    handle.setPointerCapture(e.pointerId);
    handle.onpointermove=m=>{
      if(handle.hasPointerCapture(m.pointerId))width(initial+(m.clientX-x)*(left?1:-1));
    };
    handle.onlostpointercapture=()=>{
      handle.onpointermove=null;
      if(panel.offsetWidth)set(id+"Width",panel.offsetWidth);
    };
  };
  handle.onkeydown=e=>{
    if(!["ArrowLeft","ArrowRight","Home"].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==="Home")return reset();
    width(panel.offsetWidth+((e.key==="ArrowRight")===left?16:-16));
    set(id+"Width",panel.offsetWidth);
  };
}
panelGrip("files",true,"문서 목록 너비 조절");
panelGrip("drawer",false,"도구 패널 너비 조절");
function show(id, name, body, help = panelGuides[id] || "") {
  if(drawer==="folder")rememberFileQuery();
  delete $("drawer").resultAction;
  if (drawer !== id) $("drawer").scrollTop = 0;
  drawer = id;
  $("drawer").hidden = false;
  $("drawer").innerHTML =
    '<div class="dh"><h3>' +
    name +
    "</h3>" +
    btn("help:" + help, "", "help", "", "사용법") +
    btn("dismiss", "", "x", "", "닫기") +
    '</div><div class="inside">' +
    body +
    "</div>";
  syncTriggers();
}
function closeDrawer() {
  if(drawer==="folder")rememberFileQuery();
  if (drawer === "stream") {
    stopStream();
    streamed = null;
  }
  drawer = "";
  $("drawer").hidden = true;
  $("drawer").innerHTML = "";
  syncTriggers();
}
function modal(name, body, wide = false) {
  $("modal").removeAttribute("aria-label");
  $("modal").className = wide ? "wide" : "";
  const panel = $("modal");
  if (name === "가이드 및 FAQ") panel.classList.add("guide");
  if (name === "설정 · 테마 및 모양") panel.classList.add("appearance");
  $("modal").innerHTML =
    '<div class="dh"><h3>' +
    name +
    "</h3>" +
    (panel.matches(".appearance")?btn("versions","","info","","Quire 정보 및 업데이트"):"") +
    btn("hide", "", "x", "", "닫기") +
    "</div>" +
    body;
  const previewTitle=name==="변경 미리보기"&&panel.querySelector(".dh h3");
  if(previewTitle){
    previewTitle.tabIndex=-1;
    previewTitle.autofocus=true;
  }
  if (!panel.open) panel.showModal();
  if(previewTitle)previewTitle.focus({preventScroll:true});
  syncWindowChrome();
  if (panel.matches(".guide,.appearance")) {
    const target = panel.querySelector(".lesson aside .chosen, .dh h3");
    if (target.tagName === "H3") target.tabIndex = -1;
    target.focus({preventScroll:true});
    if (panel.matches(".guide")) target.scrollIntoView({block:"nearest", inline:"nearest"});
  }
}
// A drag that begins inside the dialog must not dismiss it on release.
const outsideDialog = e => {
  const panel=$("modal");
  if (!panel.open || e.target!==panel) return false;
  const r=panel.getBoundingClientRect();
  return e.clientX<r.left || e.clientX>=r.right || e.clientY<r.top || e.clientY>=r.bottom;
};
let backdropPointer;
$("modal").addEventListener("pointerdown",e=>{
  backdropPointer=e.button===0 && outsideDialog(e) ? e.pointerId : null;
});
$("modal").addEventListener("pointercancel",()=>{backdropPointer=null});
$("modal").addEventListener("pointerup",e=>{
  const close=backdropPointer===e.pointerId && outsideDialog(e);
  backdropPointer=null;
  if (close) hide();
});
function hide() {
  closingPrompt?.(null);
  closingPrompt=null;
  pluginResult=null;
  if (merger) {
    merger.destroy();
    merger = null;
  }
  const returnToHelp = $("modal").matches(".guide[open]") && $("drawer").querySelector('.dh button[data-op^="help:"]');
  $("modal").close();
  syncWindowChrome();
  $("modal").innerHTML = "";
  if (returnToHelp) return returnToHelp.focus({preventScroll:true});
  v()?.focus();
}
const field = (title, content) =>
  '<label class="form">' + title + content + "</label>";
const check = (id, name, on) =>
  `<label class="tick"><input type="checkbox" id="${id}" ${on ? "checked" : ""}>${name}</label>`;
const note = (t) => '<p class="note">' + t + "</p>";
const action = (id, text) => btn(id, text, "", "primary");
function change(changes,keepRanges=false) {
  if (current.lock) throw Error("읽기 전용입니다.");
  if (current.page && (!current.page.edit || current.page.busy))
    throw Error("읽기 전용입니다.");
  if (current === watching) throw Error("먼저 로그 추적을 중지하세요.");
  const mapped = current.state.changes(changes);
  const head = mapped.mapPos(current.state.selection.main.head, 1);
  v().dispatch({
    changes: mapped,
    selection: keepRanges ? current.state.selection.map(mapped) : { anchor: head },
    annotations:isolateHistory.of("full"),
    userEvent: "input.quire",
  });
}
function recordOp(o) {
  if (record) {
    ops.push(o);
    status();
  }
}

function normalizeShortcut(value) {
  const s=value.toLowerCase().replace(/command|cmd|커맨드/g,"⌘").replace(/option|alt|옵션/g,"⌥")
    .replace(/control|ctrl|컨트롤/g,"⌃").replace(/shift|시프트/g,"⇧").replace(/backspace/g,"⌫")
    .replace(/delete/g,"⌦").replace(/arrowup/g,"↑").replace(/arrowdown/g,"↓")
    .replace(/[+\s]/g,"");
  return [...s.matchAll(/[⌘⌥⌃⇧]/g)].map(m=>m[0]).sort().join("")+s.replace(/[⌘⌥⌃⇧]/g,"");
}
function shortcutResults(query="") {
  const ops=bindable(), user=Object.entries(shortcuts).filter(([id])=>Object.hasOwn(ops,id)).map(([id,k])=>[ops[id],k]);
  const q=normalizeShortcut(query);
  const groups=[["직접 지정",user],...shortcutGroups].map(([group,rows])=>[group,
    rows.filter(row=>[group,...row].some(v=>normalizeShortcut(v).includes(q)))
  ]).filter(([,rows])=>rows.length);
  return groups.length ? shortcutTable(groups) : note("일치하는 단축키가 없습니다.");
}
function shortcutGuide() {
  return illustratedPath("기본과 단축키")+
    '<p class="note">⌘ Command　⌥ Option　⇧ Shift　⌃ Control　⌫ 뒤로 삭제　⌦ 앞으로 삭제<br>Mac 설정에 따라 기능 키는 fn과 함께 누르세요. 시스템 단축키가 먼저 작동할 수 있어요.</p>'+
    searchField("shortcutQuery","기능 또는 단축키 검색 · 예시  다중 커서, Cmd+D")+
    '<div id="shortcutList">'+shortcutResults()+'</div>';
}
function shortcutTable(rowsByGroup) {
  const groups = rowsByGroup.map(([group, rows]) =>
    "<tbody>" + rows.map(([label, ...keys], i) =>
      "<tr>" + (i ? "" : `<th scope="rowgroup" rowspan="${rows.length}">${esc(group)}</th>`) +
      `<td>${esc(label)}</td><td>${keys.map(key=>`<kbd>${esc(key)}</kbd>`).join(" ")}</td></tr>`
    ).join("") + "</tbody>"
  );
  return '<table class="syntaxTable shortcutTable" aria-label="단축키">' +
    '<thead><tr><th scope="col">분류</th><th scope="col">기능</th><th scope="col">단축키</th></tr></thead>' +
    groups.join("") + "</table>";
}

const relatedGuides = {
  "열 편집": ["다중 커서"],
  "다중 커서": ["다중 변경", "열 편집"],
  "다중 변경": ["다중 커서", "정규식 기준"],
  "프로젝트와 설정": ["파일과 검색", "반복 작업"],
  "파일과 검색": ["정규식 기준", "대용량과 로그", "세션과 분할"],
  "반복 작업": ["열 편집"],
  "도구와 FAQ": ["확장과 실행", "프로젝트와 설정"],
  "문서 미리보기": ["도구와 FAQ"],
  "확장과 실행": ["도구와 FAQ"],
  "정규식 기준": ["대용량과 로그"],
};
function help(page="기본과 단축키", query="") {
  const first="기본과 단축키"
  if(!Object.hasOwn(guide,page))page=first
  const title=n=>n==="정규식 기준"?"정규식 가이드":n
  const links=[first,...Object.keys(guide).filter(n=>n!==first)].map(n=>
    btn("help:"+n,title(n),"book",n===page?"chosen":"")).join("")
  const body=page==="다중 커서" ? cursorGuide(btn("multiKeys","다중 커서 단축키 보기","cmd","guideJump")) + guideExamples(page) :
    page==="다중 변경" ? changeGuide(btn("changeKeys","다중 변경 단축키 보기","cmd","guideJump")) + guideExamples(page) :
    (page===first ? shortcutGuide() : illustratedPath(page)) + guideExamples(page) +
    (page==="정규식 기준" ? regexGuide() : guide[page].map(([t,b])=>"<h4>"+esc(t)+"</h4>"+note(esc(b))).join(""))
  const related=relatedGuides[page]
  const footer=related ? '<nav class="relatedGuides" aria-label="관련 가이드"><span>관련 가이드</span>'+
    related.map(n=>btn("guideJump:"+n,title(n),"","guideJump")).join("")+'</nav>' : ""
  modal("가이드 및 FAQ",'<div class="lesson"><aside>'+links+
    '</aside><div class="lessonbody" tabindex="0"><h2>'+title(page)+'</h2>'+body+footer+"</div></div>",true)
  if(page===first) {
    const input=$("shortcutQuery")
    input.oninput=()=>{ $("shortcutList").innerHTML=shortcutResults(input.value) }
    if(query){
      input.value=query
      input.oninput()
      input.focus()
      input.select()
    }
  }
  $("modal").querySelector(".lesson aside .chosen").setAttribute("aria-current","page")
}
let searchRange=null,incrementTimer
function resetSearch() {
 clearTimeout(incrementTimer)
  searchVersion++;
  hits = [];
  hit = -1;
  for (let x of views) x.view.dispatch({ effects: hitChange.of([]) });
  if ($("count")) { $("count").textContent = ""; $("count").removeAttribute("title"); }
}
function syncRegexOptions() {
  const regex = $("findbar").querySelector('[data-op="regex"]');
  regex.classList.toggle("chosen", query.rx);
  regex.setAttribute("aria-pressed", String(query.rx));
  if (!query.rx) query.boost = false;
  if (native) {
    $("boost").closest("label").hidden = !query.rx;
    $("boost").checked = !!query.boost;
  }
}
function findBar(repl = false, incremental=false) {
  const selection=current.state.selection.main;
  if(!searchOpen&&!query.rx&&!query.ext&&!selection.empty&&selection.to-selection.from<=256){
    const picked=doc().sliceString(selection.from,selection.to);
    if(!picked.includes("\n"))query.find=picked;
  }
  const previousScope=searchOpen&&$("inSelection")?.checked
  resetSearch()
  searchOpen = true;
  const el = $("findbar");
  el.hidden = false;
  el.innerHTML = `<div class="row">${btn("reveal", "", "down", "", "바꾸기 표시 전환")}<input id="needle" placeholder="찾을 내용" aria-label="찾을 내용" spellcheck="false" value="${esc(query.find)}">${btn("case", "Aa", "", query.exact ? "chosen" : "", "대소문자 구분")}${btn("regex", ".* 정규식", "", query.rx ? "chosen" : "", "정규식 사용")}<small id="count" role="status"></small>${btn("prev", "", "up", "", "이전")}${btn("next", "", "down", "", "다음")}${btn("regexGuide", "<span>정규식 가이드</span>", "book","regexGuide","정규식 가이드")}${btn("endfind", "", "x", "", "닫기")}</div>
 <div id="replacebar" class="row" ${repl ? "" : "hidden"}><textarea id="substitute" rows="1" placeholder="바꿀 내용" aria-label="바꿀 내용"></textarea>${btn("one", "한 건 바꾸기")}${action("all", "모두 바꾸기")}${btn("folder", "여러 파일 검색")}</div>`;

  el.insertAdjacentHTML("beforeend",'<div class="row search-options">'+check("inSelection","선택 영역만",previousScope)+check("findWhole","단어 단위",!!query.whole)+check("findExtended","특수 문자",!!query.ext)+check("findWrap","처음부터 다시",query.wrap!==false)+check("incremental","즉시 찾기",incremental)+(native?check("boost","고급 정규식",false):"")+'</div>')
  syncRegexOptions();
  if(native)$("boost").onchange=()=>{
    query.boost=$("boost").checked
    resetSearch()
  }
  $("substitute").value = query.replace;
  if(pref.historyCap){
   $("needle").setAttribute("list","queryLog")
   el.insertAdjacentHTML("beforeend",'<datalist id="queryLog">'+queryLog().map(q=>'<option value="'+esc(q)+'"></option>').join("")+'</datalist>')
  }
  const refreshRange=()=>{
    const m=current.state.selection.main
    if(!m.empty)searchRange={from:m.from,to:m.to,d:current,rev:current.rev}
  }
  if(!previousScope){searchRange=null;refreshRange()}
  $("inSelection").onchange=()=>{
    if($("inSelection").checked){
      if(!searchRange||searchRange.d!==current||searchRange.rev!==current.rev){searchRange=null;refreshRange()}
      if(!searchRange){$("inSelection").checked=false;toast("먼저 편집기에서 범위를 선택하세요.")}
    }else searchRange=null
    resetSearch()
  }
  for(const [id,key] of [["findWhole","whole"],["findExtended","ext"],["findWrap","wrap"]]){
    $(id).onchange=()=>{
      query[key]=$(id).checked
      if(query[key]&&["ext","whole"].includes(key)){query.rx=false;syncRegexOptions()}
      resetSearch()
    }
  }
  $("incremental").onchange=()=>{resetSearch();if($("incremental").checked&&query.find)liveFind()}
  function liveFind(){
    incrementTimer=setTimeout(async()=>{
      try{
       if(!(await search()))return
       const start=searchRange&&$("inSelection").checked?searchRange.from:current.state.selection.main.from
       hit=hits.findIndex(x=>x.from>=start)
       if(hit<0&&query.wrap===false)return
       if(hit<0)hit=0
       const r=hits[hit];v().dispatch({selection:{anchor:r.from,head:r.to},scrollIntoView:true})
       $("count").textContent=(hit+1)+" / "+hits.length
      }catch(e){if($("count"))$("count").title=e.message}
    },150)
  }
  const input = () => {
    query.find = $("needle").value;
    query.replace = $("substitute").value;
    resetSearch();if($("incremental").checked&&query.find&&!eventInComposition)liveFind();
  };
  let eventInComposition=false;$("needle").oncompositionstart=()=>{eventInComposition=true;clearTimeout(incrementTimer)};$("needle").oncompositionend=()=>{eventInComposition=false;input()};
  $("needle").oninput = input;
  $("substitute").oninput = () => {
    query.replace=$("substitute").value;
    resetSearch();
  };
  $("needle").onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing&&e.keyCode!==229){e.preventDefault();go(e.shiftKey ? "prev" : "next");}
  };
  syncTriggers();
  $("needle").focus();
  $("needle").select();
}
function endfind() {
  searchOpen = false;
  $("findbar").hidden = true;
  syncTriggers();
  resetSearch();
  v().focus();
}
async function search() {
  if (!query.find) throw Error("찾을 내용을 입력하세요.");
  let id = ++searchVersion;
  $("count").textContent = "검색 중";
  try {
    const scope=$("inSelection")?.checked?searchRange:null
    if($("inSelection")?.checked&&(!scope||scope.d!==current||scope.rev!==current.rev))throw Error("선택 범위가 바뀌었습니다. 선택 영역만을 끄고 다시 지정하세요.")
    let { result } = await run({ ...query, text: scope?doc().sliceString(scope.from,scope.to):doc().toString() });
    if(scope)result=result.map(x=>({...x,from:x.from+scope.from,to:x.to+scope.from}))
    if (id !== searchVersion) return false;
    if(!$("incremental")?.checked)logSearch();hits = result;
    hit = -1;
    v().dispatch({ effects: hitChange.of(result) });
    $("count").textContent = hits.length ? hits.length+"건" : "결과 없음";
    return hits.length > 0;
  } catch (e) {
    if(id!==searchVersion)return false;
    if ($("count")) $("count").textContent = "오류";
    throw e;
  }
}
async function nextHit(dir) {
  if (!hits.length && !(await search())) return;
  const m=current.state.selection.main
  let dest=hit>=0&&hits[hit]?.from===m.from&&hits[hit]?.to===m.to?hit+dir:
   dir>0?hits.findIndex(x=>x.from>=m.to):hits.findLastIndex(x=>x.to<=m.from)
  if(dest<0||dest>=hits.length){
   if(query.wrap===false){toast("더 이상 일치하는 항목이 없습니다.");return}
   dest=dir>0?0:hits.length-1
  }
  hit=dest
  let h = hits[hit];
  revealRange(v(), h.from, h.to);
  $("count").textContent = hit + 1 + " / " + hits.length;
}
function col(keep=false) {
  const inputs=["colmode","colvalue","step","repeatNum","widthNum","radix"];
  const draft=keep&&$("colmode")?inputs.map(id=>$(id).value):null;
  const s = current.state.selection,
    main = s.main,
    from = doc().lineAt(main.from).number,
    to = doc().lineAt(Math.max(main.from, main.to - 1)).number;
  const ranges =
    s.ranges.length > 1
      ? s.ranges
      : Array.from({ length: to - from + 1 }, (_, i) => doc().line(from + i));
  const multi=s.ranges.length>1;
  const target=multi?ranges.length+"개 위치":from===to?from+"행":from+"–"+to+"행";
  show("col","열 편집",
    '<section id="columnEditor"><div class="colActions">'+
    btn("multiUp","위에 커서 추가","up")+btn("multiDown","아래에 커서 추가","down")+
    btn("multiAll","일치 항목 모두 선택","find")+'</div>'+
    field("작업",select("colmode",["앞에 추가","뒤에 추가","번호 매기기","내용 교체"],"앞에 추가"))+
    field('<span id="colLabel"></span>','<input id="colvalue" autocomplete="off">')+
    '<div id="numOpts" hidden>'+
    field("증가량",'<input type="number" id="step" value="1">')+
    field("반복 행",'<input type="number" min="1" id="repeatNum" value="1">')+
    field("최소 자릿수",'<input type="number" min="0" max="64" id="widthNum" value="0">')+
    field("진법",select("radix",["10","16","8","2"],"10"))+'</div>'+
    '<div class="colPreview"><h4>결과 미리보기<small>'+target+(ranges.length>4?" · 처음 4개":"")+'</small></h4>'+
    '<pre id="colprev" role="status"></pre></div>'+
    action("applyCol",target+"에 적용")+
    note(multi?"각 커서 위치 또는 선택한 부분에 적용합니다.":main.empty?"커서가 있는 행 전체에 적용합니다.":"선택한 문자가 포함된 행 전체에 적용합니다.")+'</section>',"열 편집");
  if(draft)inputs.forEach((id,i)=>$(id).value=draft[i]);
  const state = current.state,
    mode = $("colmode"),
    val = $("colvalue");
  const num = () => ({
    value: val.value || "1",
    step: +$("step").value,
    repeat: +$("repeatNum").value,
    width: +$("widthNum").value,
    radix: +$("radix").value,
  });
  function edits(preview) {
    if (
      mode.value === "번호 매기기" &&
      (!Number.isSafeInteger(num().repeat) ||
        num().repeat < 1 ||
        !Number.isSafeInteger(num().step)||$("step").value==="")
    )
      throw Error("반복 행은 양의 정수, 증가량은 정수여야 합니다.");
    if(mode.value==="번호 매기기"&&(!Number.isInteger(num().width)||num().width<0||num().width>64))
      throw Error("최소 자릿수는 0~64 사이의 정수로 입력하세요.");
    let m = mode.value;
    if (m === "번호 매기기" && !Number.isSafeInteger(Number(val.value || 1)))
      throw Error("시작값에 정수를 입력하세요.");
    return (preview ? ranges.slice(0, 4) : ranges).map(({ from, to }, i) => {
      const old = state.sliceDoc(from, to),
        insert =
          m === "앞에 추가"
            ? val.value + old
            : m === "뒤에 추가"
              ? old + val.value
              : m === "번호 매기기"
                ? numberLabel(num(), i) + old
                : val.value;
      return { from, to, insert };
    });
  }
  const preview=$("colprev"),apply=$("columnEditor").querySelector(".primary");
  const update = () => {
    const numbering=mode.value==="번호 매기기",replace=mode.value==="내용 교체";
    $("numOpts").hidden=!numbering;
    $("colLabel").textContent=numbering?"시작 번호":replace?"바꿀 내용":"삽입할 값";
    val.placeholder=numbering?"기본값 1":replace?"비우면 대상 내용이 삭제됩니다":"예시  KR-";
    apply.disabled=true;
    preview.className="";
    try {
      if(state.doc!==doc()||!state.selection.eq(current.state.selection))
        throw Error("편집 범위가 바뀌었습니다. 열 편집을 다시 여세요.");
      if(!val.value&&!numbering&&!replace){
        preview.className="muted";
        preview.textContent="값을 입력하면 결과가 표시됩니다.";
        return;
      }
      const rows=edits(true);
      const deleting=replace&&!val.value;
      preview.textContent=deleting?"대상 내용을 삭제합니다.":rows.map(o=>o.insert||"빈 행").join("\n");
      apply.textContent=target+(deleting?" 내용 삭제":"에 적용");
      apply.disabled=deleting&&ranges.every(o=>o.from===o.to);
      if(apply.disabled)preview.textContent="지울 글자를 먼저 선택하세요.";
    } catch (e) {
      preview.className="warn";
      preview.textContent=e.message;
    }
  };
  mode.onchange=val.oninput=$("numOpts").oninput=update;
  update();
  if(!draft)val.focus({preventScroll:true});
  val.onkeydown=e=>{
    if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229&&!apply.disabled){e.preventDefault();apply.click()}
  };
  apply.onclick = () => {
    try {
      update();
      if(apply.disabled)return;
      if(mode.value==="내용 교체"&&!val.value&&!confirm(target+"의 내용을 지울까요?"))return;
      change(edits(false));
      recordOp({
        kind: "col",
        ...num(),
        mode: mode.value,
        value: mode.value === "번호 매기기" ? val.value || "1" : val.value,
      });
      closeDrawer();
      v().focus();
    } catch (e) {
      error(e);
    }
  };
}
function toggleMark(view, pos) {
  const arr = view.state.field(marks);
  view.dispatch({
    effects: markChange.of(
      arr.includes(pos)
        ? arr.filter((n) => n !== pos)
        : [...arr, pos].sort((a, b) => a - b),
    ),
  });
  if (drawer === "marks") markPane();
}
function markPane() {
  let a = current.state.field(marks);
  show(
    "marks",
    "북마크",
    btn("toggle", "현재 행 북마크 설정·해제", "marks") +
      btn("markall", "검색 결과로 북마크 교체", "find") +
      btn("nextmark", "다음 북마크 · F2", "down") +
      btn("copymarks", "북마크 행 복사", "copy") +
      btn("delmarks", "북마크 행 삭제", "del") +
      btn("clear", "북마크 모두 해제") +
      "<hr><small>" +
      a.length +
      "개 행</small>" +
      a
        .slice(0, 250)
        .map((n) => {
          const l = doc().lineAt(n);
          return btn(
            "line:" + l.number,
            l.number + "　" + esc(l.text.slice(0, 34)),
          );
        })
        .join(""),
    "파일과 검색",
  );
}
function macroPane() {
  show(
    "macro",
    "매크로",
    btn(
      "record",
      record ? "기록 종료" : "새 기록 시작",
      record ? "stop" : "macro",
      "primary",
    ) +
      note(
        "입력·삭제, 커서 이동, 열 편집, 모두 바꾸기, JSON 정렬·압축, 확장 적용 단계를 기록합니다. 입력값에 민감한 내용을 포함하지 마세요.",
      ) +
      btn("trim", "행 끝 공백 제거") +
      btn("sort", "행 정렬") +
      btn("unique", "중복 행 제거") +
      "<hr><h4>기록한 동작 " +
      ops.length +
      "개</h4>" +
      ops
        .map((o, i) => "<p>" + esc(i + 1 + ". " + opName(o)) + "</p>")
        .join("") +
      (ops.length
        ? field(
            "반복 횟수",
            '<input id="times" type="number" min="1" max="10000" value="1">',
          ) +
          btn("macroPlay", "재생", "play", "primary") +btn("macroEnd","문서 끝까지")+btn("macroCancel","재생 중지")+
          btn("macroSave", "이름으로 저장", "save")
        : "") +
      field("Notepad++ 매크로 가져오기",'<input type="file" id="macroXML" accept=".xml">')+
      note("shortcuts.xml에서 편집 동작만 읽습니다. 단축키는 직접 지정하세요.")+
      "<h4>저장한 매크로</h4>" +
      macros
        .map(
          (m, i) =>
            '<div class="row">' +
            btn("load:" + i, esc(m.name), "macro") +
            btn("renameMacro:"+i,"이름 변경")+btn("bindMacro:"+i,"단축키")+btn("remove:" + i, "", "del", "end", "삭제") +
            "</div>",
        )
        .join("") +
      note("검색식과 입력값이 로컬 설정에 저장됩니다."),
    "반복 작업",
  );
  $("macroXML").onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    try{
      if(file.size>1048576)throw Error("1 MiB 이하의 XML을 선택하세요.")
      const {items,skipped}=readMacros(await file.text(),macros)
      const summary=items.map(m=>m.name+" · "+m.ops.length+"단계").join("\n")+
        (skipped.length?"\n제외 "+skipped.length+"개\n"+skipped.join("\n"):"")
      if(!items.length){alert(summary);return}
      if(!confirm("매크로 "+items.length+"개를 로컬에 저장할까요? 가져온 동작은 자동 실행되지 않습니다.\n"+summary))return
      const next=macros.concat(items)
      localStorage.setItem("quire.macros",JSON.stringify(next))
      macros=next
      macroPane()
    }catch(err){toast(err.message)}
  }
}
const opName = (o) =>
  o.kind==="sci"?(o.id||"Scintilla "+o.code+(o.value?" · "+o.value:"")):o.kind==="menuDelete"?"메뉴 삭제 · 재생 시 앞쪽 2글자 삭제":o.kind==="transform"?transforms.find(x=>x[0]===o.id)?.[1]||o.id:o.kind === "input"
    ? "입력 " + o.text.length + "자 · 삭제 " + o.remove + "자"
    : o.kind === "motion"
      ? "커서 이동 " + o.lines + "행 · " + o.delta + "열"
      : o.kind === "rx"
        ? o.find + " → " + o.replace
        : o.kind === "col"
          ? o.mode + " " + o.value
          : { pretty:"JSON 정렬", compact:"JSON 압축", trim: "행 끝 정리", sort: "행 정렬", unique: "중복 제거" }[
              o.kind
            ];
async function play(list, times = 1) {
  if(current.lock||current.page||current===watching)throw Error("일반 편집 문서에서만 재생할 수 있습니다.")
  if(times==="end"){
    if(!list.some(x=>x.kind==="sci"||x.kind==="motion"||x.kind==="input"||x.kind==="menuDelete"))return play(list,1)
    const d=current,base=d.state
    const {result:r}=await run({text:base.doc.toString(),ops:list,cursor:base.selection.main.head,anchor:base.selection.main.anchor,repeat:times})
    if(d!==current||doc()!==base.doc)throw Error("문서가 바뀌었습니다.")
    if(r.text!==doc().toString())change({from:0,to:doc().length,insert:r.text})
    v().dispatch({selection:{anchor:r.anchor,head:r.pos},scrollIntoView:true})
    toast(r.completed+"회 완료 · 문서 끝, 진행 없음 또는 반복 상한에서 중단")
    return
  }
  if (
    !Number.isInteger(times) ||
    times < 1 ||
    times > 10000 ||
    times * list.length > 100000
  )
    throw Error("반복 횟수를 줄이세요. 최대 1만 회, 총 10만 동작입니다.");
  if (list.some((x) => ["sci", "motion", "input", "menuDelete"].includes(x.kind))) {
    const target = current,
      base = target.state,
      { result } = await run({
        text: base.doc.toString(),
        ops: list,
        cursor: base.selection.main.head,anchor:base.selection.main.anchor,
        repeat: times,
      });
    if (target !== current || doc() !== base.doc)
      throw Error("본문이 바뀌어 중단했습니다.");
    change({ from: 0, to: doc().length, insert: result.text });
    v().dispatch({
      selection: { anchor:result.anchor,head:result.pos },
      scrollIntoView: true,
    });
    return;
  }
  if (times > 1) list = Array(times).fill(list).flat();

  const d = current,
    s = d.state,
    m = s.selection.main,
    from = m.empty ? 0 : Math.min(m.from, m.to),
    to = m.empty ? s.doc.length : Math.max(m.from, m.to);
  const { result } = await run({ text: s.sliceDoc(from, to), ops: list });
  if (current !== d || doc() !== s.doc)
    throw Error("문서가 변경되어 취소했습니다.");
  change({ from, to, insert: result });
  toast("완료 · 실행 취소로 복원할 수 있습니다.");
}
function formatPane() {
  show(
    "format",
    "인코딩 및 줄바꿈",
    note("현재 형식　" + current.enc + " · " + current.eol) +
      field("인코딩", select("enc", encodings, current.enc)) +
      '<pre id="encodingSample" class="output"></pre>' +
      field("파일 줄바꿈 형식", select("eol", Object.keys(ends), current.eol)) +
      note(
        "문서에 적용한 뒤 저장해야 파일 형식이 바뀝니다. 표현할 수 없는 글자가 있으면 중단합니다.",
      ) +
      action("setformat", "저장 형식 적용") +
      (current.bytes
        ? "<hr>" +
          btn("reread", "선택한 인코딩으로 다시 읽기") +
          note(
            "글자가 깨졌을 때만 선택하세요. 저장하지 않은 수정은 사라집니다.",
          )
        : "") +
      '<p class="warn" id="formaterr"></p>',
    "파일과 검색",
  );
  const sample = $("encodingSample");
  $("enc").onchange = () => {
    const name = $("enc").value;
    try {
      const bytes = current.bytes;
      if (!bytes) {
        sample.textContent =
          encode(doc().toString(), name, current.eol).length +
          "바이트 · 변환 가능";
        return;
      }
      let result;
      for (let n = 0; n < 4; n++) {
        try {
          result = decode(
            bytes.subarray(0, Math.min(bytes.length, 1200 + n)),
            name,
          );
          break;
        } catch (err) {
          if (n === 3 || bytes.length <= 1200 + n) throw err;
        }
      }
      sample.textContent =
        "원본을 " + name + "로 읽으면\n" + result.text.slice(0, 150);
    } catch (e) {
      sample.textContent = e.message;
    }
  };
  $("enc").onchange();
}
function settings() {
  modal(
    "설정 · 테마 및 모양",
    `<div class="settings"><div class="cards">${presets.map((x, i) => `<button class="card c${i} ${pref.theme === i ? "sel" : ""}" aria-pressed="${pref.theme === i}" data-op="theme:${i}"><span><i></i><b></b></span>${"ABC"[i]} · ${x}</button>`).join("")}</div>
 ${note("테마를 바꾸면 글자 크기와 표시 항목에 기본값이 적용됩니다.")}
 <div class="duo displayOptions">${field("화면 모드", select("mode", ["시스템", "라이트", "다크"], pref.mode))}
 ${field(
   "본문 글자 크기",
   select(
     "size",
     Array.from({ length: 17 }, (_, i) => i + 11),
     pref.size,
   ),
 )}
 </div><div class="duo switches">${Object.entries({
   side: "문서 목록",
   tools: "도구 막대",
   nums: "행 번호",
   active: "현재 행 강조",
   wrap: "자동 줄바꿈",
   map: "문서 맵",
 })
   .map(([k, l]) => check(k, l, pref[k]))
   .join("")}</div>
 ${btn("menu:recovery","저장 및 복구","save","recoveryLink")}
 ${check("autoPreview","Markdown·JSON 파일을 열 때 미리보기 표시",get("autoPreview",true))}<div class="row">${btn("reset", "기본값 복원")}${btn("keys", "단축키 지정")}${btn("advanced", "편집 환경")}<span class="end"></span>${action("hide", "완료")}</div></div>`,
  );
  $("autoPreview").onchange = e => set("autoPreview",e.target.checked);
  for (let k of [
    "mode",
    "size",
    "side",
    "tools",
    "nums",
    "active",
    "wrap",
    "map",
  ])
    $(k).onchange = (e) => {
      pref[k] =
        k === "size"
          ? +e.target.value
          : k === "mode"
            ? e.target.value
            : e.target.checked;
      look();
    };
}

const unresolvedFiles=[]
function mediaType(bytes){
  const h=String.fromCharCode(...bytes.subarray(0,16))
  if(h.startsWith("\x89PNG\r\n\x1a\n"))return "image/png"
  if(h.startsWith("\xff\xd8\xff"))return "image/jpeg"
  if(/^GIF8[79]a/.test(h))return "image/gif"
  if(h.startsWith("RIFF")&&h.slice(8,12)==="WEBP")return "image/webp"
  if(h.slice(4,12)==="ftypavif")return "image/avif"
  if(h.startsWith("BM")&&bytes.length>26&&bytes[6]===0&&bytes[7]===0)return "image/bmp"
  if(/^%PDF-|^PK(?:\x03\x04|\x05\x06|\x07\x08)|^\x1f\x8b|^\x7fELF|^7z\xbc\xaf|^Rar!|^SQLite format 3\x00/.test(h))return "binary"
  return ""
}
function readDocumentBytes(info){
  const type=mediaType(info.bytes)
  if(!type){
    try{return {...info,...decode(info.bytes)}}catch{}
  }
  if(unresolvedFiles.reduce((n,x)=>n+x.bytes.length,0)+info.bytes.length>67108864||unresolvedFiles.length>=20){
    if(info.token)native?.postMessage({op:"releaseDocument",token:info.token})
    throw Error("미리 볼 파일이 너무 많습니다. 나눠서 열어 주세요.")
  }
  unresolvedFiles.push({...info,type})
  if(unresolvedFiles.length===1)showEncodingChoice()
  return null
}
function showEncodingChoice(){
 const item=unresolvedFiles[0]
 if(!item)return
 const panel=$("modal")
 if(panel.open){panel.addEventListener("close",showEncodingChoice,{once:true});return}
 const image=item.type.startsWith("image/")
 const file='<div class="fileIdentity">'+icon(image?"image":"file")+'<strong>'+esc(item.name)+'</strong><small>'+(item.bytes.length<1024?item.bytes.length+" B":Math.ceil(item.bytes.length/1024).toLocaleString()+" KB")+'</small></div>'
 let url
 if(item.type){
   modal(image?"이미지 미리보기":"파일 열기",'<div class="fileDialog">'+file+
     (image?'<div class="imageStage"><img id="localPreview" alt="'+esc(item.name)+'"></div><small id="imageInfo">이미지를 읽는 중…</small>':note("텍스트로 편집할 수 없는 파일입니다. 원래 앱에서 열어 주세요."))+
     '</div>',image)
   if(image){
     const img=$("localPreview"),info=$("imageInfo")
     img.onload=()=>{info.textContent=img.naturalWidth+" × "+img.naturalHeight+" px · "+item.type.slice(6).toUpperCase()+" · 읽기 전용"}
     img.onerror=()=>{img.hidden=true;info.textContent="이미지를 표시할 수 없습니다. 파일을 확인하세요."}
     url=URL.createObjectURL(new Blob([item.bytes],{type:item.type}))
     img.src=url
   }
 }else{
   modal("파일 인코딩 선택",'<div class="fileDialog">'+file+note("글자가 올바르게 보이는 인코딩을 선택하세요.")+
     field("인코딩",select("decodeChoice",encodings,"ANSI (1252)"))+
     '<div class="sampleBox"><small>미리보기</small><pre id="decodePreview" aria-live="polite"></pre></div>'+
     '<div class="dialogActions">'+btn("hide","건너뛰기")+action("decodeChosen","이 형식으로 열기")+'</div></div>')
   const submit=panel.querySelector('[data-op="decodeChosen"]')
   $("decodeChoice").onchange=()=>{
     const preview=$("decodePreview")
     try{
       const enc=$("decodeChoice").value
       const source=item.bytes
       let sample
       if(source.length<=1048576)sample=decode(source,enc)
       else for(let n=0;n<4;n++){
         try{sample=decode(source.subarray(0,1200+n),enc);break}catch(e){if(n===3)throw e}
       }
       preview.textContent=sample.text.slice(0,250)
       preview.classList.remove("failed")
       submit.disabled=false
     }catch(e){
       preview.classList.add("failed")
       preview.textContent="이 인코딩으로 읽을 수 없습니다.\n"+e.message
       submit.disabled=true
     }
   }
   $("decodeChoice").onchange()
   $("decodeChoice").focus()
 }
 panel.addEventListener("close",()=>{
  if(url)URL.revokeObjectURL(url)
  unresolvedFiles.shift()
  if(!item.accepted&&item.token)native?.postMessage({op:"releaseDocument",token:item.token})
  if(unresolvedFiles.length)showEncodingChoice()
 },{once:true})
}
async function readFile(file,interactive=false) {
  if (file.size > 33554432) throw Error(file.name + " · 32 MiB 한도 초과");
  const bytes = file.ref
    ? await refData(file.ref)
    : new Uint8Array(await file.arrayBuffer());
  if(interactive)return readDocumentBytes({name:file.name,bytes,file})
  if(mediaType(bytes))throw Error("텍스트 파일만 검색할 수 있습니다.")
  const { text, ...fmt } = decode(bytes);
  return { name: file.name, text, bytes, file, ...fmt };
}
function addFile(f) {
  const { name, text, ...rest } = f;
  const d=make(name, text, rest);
  d.preview=supportsPreview(d) && text.length<=previewLimit && get("autoPreview",true) && innerWidth>=800;
  return d;
}
async function opened(files) {
  let last,
    errs = [],
    total = 0;
  for (let file of files) {
    if (file.size > MAX_EDIT) {
      try {
        last = await largeOpen({ file, size: file.size, name: file.name });
      } catch (e) {
        errs.push(e.message?.startsWith("32 MiB")?e.message:"UTF-8 대용량 파일을 읽을 수 없습니다.");
      }
      continue;
    }
    if ((total += file.size) > 67108864) {
      errs.push("한 번에 64 MiB까지만 엽니다.");
      break;
    }
    try {
      const entry=await readFile(file,true)
      if(entry)last=addFile(entry)
    } catch (e) {
      errs.push(file.name + " · " + e.message);
    }
  }
  if (last) switchTo(last);
  if (errs.length) toast(errs.slice(0, 2).join(" / "));
}
function b64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 32768)
    s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}
function un64(s) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
const saves = new Map();
const codeLanguages = ["JavaScript","TypeScript","Java","HTML","CSS","SQL"];
const saveLanguages=[...codeLanguages,"JSON"];
const formatLanguages=[...saveLanguages,"XML"];
const manualLimit=lang=>["XML","JSON"].includes(lang)?2000000:200000;
function setDocumentLanguage(name) {
  if (!Object.hasOwn(langs,name) || current.lang===name) return;
  set("recentLanguages",[name,...get("recentLanguages",[]).filter(x=>x!==name)].slice(0,4));
  current.manualLanguage=true;
  current.lang=name;
  if(name==="SQL")current.sqlDialect??=get("sqlDialect","sql");
  mount();
}
function autoForLanguage(lang){
  const overrides=get("formatOverrides",{});
  return Object.hasOwn(overrides,lang)?overrides[lang]:get("autoFormat",false);
}
function editingTools() {
  const lang=current.lang, ready=formatLanguages.includes(lang);
  const choices=[...new Set(["일반 텍스트",...get("recentLanguages",[]).filter(x=>Object.hasOwn(langs,x)),"SQL",...formatLanguages,...Object.keys(langs).sort()])];
  const autoReady=saveLanguages.includes(lang);
  const overrides=get("formatOverrides",{});
  const defaultDialect=get("sqlDialect","sql");
  show("extras","내장 편집 도구",
    '<section id="formatTools">'+
      field("문서 언어",select("documentLanguage",choices,lang))+
      (lang==="SQL"?field("SQL 종류",select("sqlDialect",["sql","mysql","mariadb","postgresql","plsql","transactsql","sqlite"],current.sqlDialect??defaultDialect))+
        '<div class="dialectDefault">'+btn("dialectDefault","새 SQL 문서의 기본값으로 지정")+'</div>':"")+
      (ready?"":note(lang==="일반 텍스트"?"정렬할 코드의 언어를 먼저 선택하세요.":esc(lang)+" 문서는 코드 정렬을 지원하지 않습니다."))+
      (ready?'<small id="formatScope" aria-live="polite"></small>':"")+
      btn("formatCode","코드 정렬 · ⇧⌥F","code","primary")+
      (ready?note("선택한 부분을 각각 정렬합니다. 선택이 없으면 문서 전체를 정렬합니다. 합계 최대 "+(manualLimit(lang)/10000)+"만 자까지 지원합니다."):"")+
    '</section>'+
    (lang==="JSON"?btn("compact","JSON 압축","json"):"")+
    (autoReady?'<details class="formatDefaults"><summary>저장 시 코드 정렬 · '+(autoForLanguage(lang)?"켜짐":"꺼짐")+'</summary>'+
      field(lang+" 문서",select("langFormat",["기본값 사용","항상 정렬","정렬 안 함"],Object.hasOwn(overrides,lang)?(overrides[lang]?"항상 정렬":"정렬 안 함"):"기본값 사용"))+
      btn("autoFormat","전체 기본값 · "+(get("autoFormat",false)?"켜짐":"꺼짐"),"settings")+
      note("언어별 설정이 전체 기본값보다 우선합니다. 저장할 때 문서 전체를 정렬합니다.")+'</details>'+
      btn("plainSave","정렬 없이 저장","save"):"")+
    '<hr>'+btn("transforms","문자 변환 및 행 순서 정렬","code")+
    btn("compare","두 문서 비교","compare"),
    "도구와 FAQ");
  $("formatTools").querySelector('[data-op="formatCode"]').disabled=!ready;
  status();
  $("documentLanguage").onchange=e=>{
    setDocumentLanguage(e.target.value);
    editingTools();
    $("documentLanguage").focus({preventScroll:true});
  };
  if($("sqlDialect"))$("sqlDialect").onchange=e=>{current.sqlDialect=e.target.value;schedule()};
  if($("langFormat"))$("langFormat").onchange=e=>{
    if(!e.target.selectedIndex)delete overrides[lang];
    else overrides[lang]=e.target.selectedIndex===1;
    set("formatOverrides",overrides);
    $("drawer").querySelector(".formatDefaults summary").textContent="저장 시 코드 정렬 · "+(autoForLanguage(lang)?"켜짐":"꺼짐");
  };
  for(const option of $("documentLanguage").options)option.dataset.format=formatLanguages.includes(option.value)?"정렬 지원":"";

}
let formatterSource;
async function formatDocument(auto=false,compact=false) {
  const d=current, lang=compact?"JSON":d.lang, rev=d.rev;
  if(d.lock || d.page || d===watching || d===linkedDoc)throw Error("일반 편집 탭에서 정렬하세요.");
  const original=d.state.selection, dialect=d.sqlDialect, language=d.lang;
  const selections=original.ranges.filter(r=>!r.empty);
  const whole=auto||!selections.length;
  const ranges=whole?[{from:0,to:doc().length}]:selections;
  const limit=auto?200000:manualLimit(lang);
  if(ranges.reduce((n,r)=>n+r.to-r.from,0)>limit)throw Error("코드 정렬은 합계 "+limit/10000+"만 자까지 지원합니다.");
  const changes=[];
  let worker,url;
  const valid=()=>d===current&&rev===d.rev&&language===d.lang&&dialect===d.sqlDialect&&original.eq(d.state.selection);
  try {
    if(lang!=="JSON"&&lang!=="XML"){
      if(!codeLanguages.includes(lang))throw Error("편집 도구에서 문서 언어를 먼저 선택하세요.");
      formatterSource ??= await requestResource(native,"formatter");
      url=URL.createObjectURL(new Blob([formatterSource],{type:"text/javascript"}));
      worker=new Worker(url);
    }
    const deadline=performance.now()+8000;
    for(const [index,{from,to}] of ranges.entries()){
      if(!valid())throw Error("편집 위치나 문서가 변경되어 정렬을 중지했습니다.");
      const source=d.state.sliceDoc(from,to);
      try{
        const remaining=deadline-performance.now();
        if(remaining<=0)throw Error("코드 정렬 시간 초과");
        const insert=lang==="JSON"?formatJSON(source,compact):lang==="XML"?prettyXML(source):
          await new Promise((resolve,reject)=>{
            const finish=(err,text)=>{
              clearTimeout(timer);
              if(err)reject(Error(err));else resolve(text);
            };
            const timer=setTimeout(()=>finish("코드 정렬 시간 초과"),remaining);
            worker.onerror=()=>finish("포맷터를 실행하지 못했습니다.");
            worker.onmessage=({data})=>finish(data.error,data.text);
            worker.postMessage({source,lang,dialect:dialect??get("sqlDialect","sql")});
          });
        if(typeof insert!=="string"||(source.trim()&&!insert.trim()))throw Error("정렬 결과를 확인하세요.");
        if(source!==insert)changes.push({from,to,insert});
      }catch(e){
        const reason=lang==="JSON"&&e instanceof SyntaxError?jsonErrorMessage(e,source):e.message;
        if(ranges.length===1)throw Error(reason);
        throw Error((index+1)+"번째 선택 영역에서 정렬 실패 · 아무 곳도 바꾸지 않았습니다. "+reason);
      }
    }
  }finally{
    worker?.terminate();
    if(url)URL.revokeObjectURL(url);
  }
  if(!valid())throw Error("편집 위치나 문서가 변경되어 정렬을 중지했습니다.");
  if(!changes.length){
    if(!auto)toast("이미 같은 형식입니다.");
    return;
  }
  const point=target=>{
    const line=doc().lineAt(target);
    return [line.number,target-line.from];
  };
  const positions=whole?original.ranges.map(r=>[point(r.anchor),point(r.head)]):[];
  change(changes,!whole&&original.ranges.length>1);
  if(whole){
    const position=([n,col])=>{
      const line=doc().line(Math.min(n,doc().lines));
      return Math.min(line.from+col,line.to);
    };
    v().dispatch({selection:EditorSelection.create(positions.map(([a,h])=>EditorSelection.range(position(a),position(h))),original.mainIndex)});
  }
  if(lang==="JSON")recordOp({kind:compact?"compact":"pretty"});
  if(ranges.length>1)toast("선택한 "+ranges.length+"곳 중 "+changes.length+"곳을 변경했습니다.");
}
async function saveFormatted(as=false) {
  const target=current;
  if(autoForLanguage(target.lang) && saveLanguages.includes(target.lang) &&
      !target.page && !target.lock && target!==watching && target!==linkedDoc) {
    try { await formatDocument(true); }
    catch(e){throw Error("저장 중단 · "+e.message+" · 편집 도구에서 정렬 없이 저장할 수 있습니다.");}
    if(target!==current)throw Error("활성 문서가 변경되었습니다.");
  }
  return save(as);
}
function save(as = false, copy = false) {
  if (link && current === linkedDoc)
    return link.save(as, current.enc, current.eol, copy);
  if (current.page) return savePages(current, as, copy);
  if (watching === current) throw Error("추적을 중지한 뒤 저장하세요.");
  let d = current,
    name = d.name;
  const bytes = encode(doc().toString(), d.enc, d.eol);
  if (native) {
    if (bytes.length > 33554432) throw Error("32 MiB 한도를 초과합니다.");
    const id = ++taskSerial;
    if(!copy)v().dispatch({annotations:isolateHistory.of("full")});
    saves.set(id, { d, bytes, copy, rev: d.rev, doc:d.state.doc,enc:d.enc,eol:d.eol });
    native.postMessage({
      op: "save",
      backup: get("backup", "버전별 보관"),
      id,
      name,
      data: b64(bytes),
      token: as || d.changedDuringTail ? null : d.token || null,
    });
    return;
  }
  if (as || /^제목 없음/.test(name)) {
    name = prompt(
      "사본 이름",
      name.replace(/^제목 없음 (\d+)$/, "메모-$1") +
        (name.includes(".") ? "" : ".txt"),
    );
    if (!name) return false;
  }
  const url = URL.createObjectURL(
      new Blob([bytes], { type: "application/octet-stream" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  if (copy) return;
  savedName(d,name);
  markSaved(d);
  d.bytes = bytes;
  d.dirty = false;
  refreshFloat(d);
  tabs();
  toast("사본 저장 요청 · 원본은 유지됩니다.");
}
function replaceDisk(d, f) {
  if (!docs.includes(d) || d === watching || d.lock || d.page)
    throw Error("다시 읽기를 중단했습니다.");
  d.bytes = f.bytes;
  d.enc = f.enc;
  d.eol = f.eol;
  d.dirty = false;
  d.rev++;
  d.changedDuringTail = false;
  if (f.token) d.token = f.token;
  if (f.file) d.file = f.file;
  resetSearch();
  init(d, f.text);
  markSaved(d);
  mount();
  refreshFloat(d);
  tabs();
  toast("디스크에서 다시 읽었습니다.");
}
const waiting = [];
window.quireReceive = (p) => {
  if(p.op==="open"&&p.error)pendingMatch=null;
  if (p.op === "resource") return acceptResource(p);
  if (!sessionReady) {
    waiting.push(p);
    return;
  }
  try {
    if (macEvent(p)) return;
  } catch (err) {
    error(err);
    return;
  }
  if (p.op === "toolResult") {
    toolOutput = p.output;
    if ($("toolOutput")) $("toolOutput").textContent = toolOutput;
    else toast("Mac 도구에서 출력을 확인하세요.");
    return;
  }
  if (p.op === "range") {
    ranges.get(p.id)?.(p);
    return;
  }
  if((p.op==="open"||p.op==="large")&&!p.error&&p.path){
    const existing=docs.find(d=>d.path===p.path&&!d.restored);
    if(existing){
      if(p.token&&p.token!==existing.token&&p.token!==existing.page?.token)
        native?.postMessage({op:"releaseDocument",token:p.token});
      if(pendingMatch?.p.f.file.path===p.path&&drawer==="folder"){
        const {p:plan,hit}=pendingMatch;pendingMatch=null;
        revealFileHit(existing,plan,hit);
      }else switchTo(existing);
      return;
    }
  }
  if (p.op === "large") {
    largeOpen({
      token: p.token,
      size: p.size,
      name: p.name,
      path: p.path,
      modified: p.modified,
    })
      .then((d) => switchTo(d))
      .catch(error);
    return;
  }
  if (p.op === "append") {
    if (watching && watching.token === p.token)
      try {
        appendTail(watching, un64(p.data), p.offset);
      } catch (e) {
        stopTail();
        error(e);
      }
    return;
  }
  try {
    if (["cancel", "largeSaved"].includes(p.op) && saves.get(p.id)?.d.page) {
      const d = saves.get(p.id).d;
      d.page.busy = false;
      if (p.overwrite && !p.error) {
        d.dirty = false;
        d.page.edits.clear();
        d.page.size = p.size;
        d.page.count = Math.max(1, Math.ceil(p.size / PAGE));
        d.page.edit = false;
        init(d, "");
        mount();
        loadPage(d, Math.min(d.page.n, d.page.count - 1)).catch(error);
      } else mount();
    }
    if (p.op === "tail" && p.token !== watching?.token) return;
    if (p.error && p.op === "reload") throw Error(p.error);
    if (p.error) {
      queueSave = [];
      const failed = saves.get(p.id);
      saves.delete(p.id);
      if (failed) {
        failed.finishClose?.(false);
        switchTo(failed.d);
        show(
          "conflict",
          "저장하지 못했습니다",
          note(esc(p.error)) +
            btn("saveas", "다른 이름으로 저장", "save", "primary") +
            btn("open", "다른 파일 열기", "open"),
          "파일과 검색",
        );
        return;
      }
      throw Error(p.error);
    }
    if (p.op === "reload") {
      const d = byID(p.id);
      if (!d || d.rev !== p.rev || p.previous !== d.token)
        throw Error("편집 중인 문서를 유지합니다.");
      const bytes = un64(p.data);
      replaceDisk(d, { bytes, modified:p.modified,token: p.token, ...decode(bytes) });
      return;
    }
    if (p.op === "open") {
      const bytes = un64(p.data);
      const entry=readDocumentBytes({name:p.name,path:p.path,modified:p.modified,bytes,token:p.token})
      if(entry){
        if(pendingMatch&&p.path&&p.path===pendingMatch.p.f.file.path&&drawer==="folder"){
          const match=pendingMatch;
          pendingMatch=null;
          revealFileHit(addFile(entry),match.p,match.hit);
        }else switchTo(addFile(entry))
      }
    }
    if (p.op === "largeSaved") {
      const a = saves.get(p.id);
      saves.delete(p.id);
      a?.finishClose?.(true);
      if (a && !a.copy && a.d.rev === a.rev) a.d.dirty = false;
      tabs();
      if (queueSave.length) queueMicrotask(saveFollowing);
      toast(p.overwrite ? "원본을 저장했습니다." : "전체 사본을 저장했습니다.");
      return;
    }
    if (p.op === "saved") {
      const a = saves.get(p.id);
      if (a) {
        if (a.copy) {
          if(p.token&&p.token!==a.d.token)native?.postMessage({op:"releaseDocument",token:p.token})
          saves.delete(p.id);
          toast("사본을 저장했습니다.");
          return;
        }
        if (queueSave.length) queueMicrotask(saveFollowing);
        savedName(a.d,p.name);
        a.d.path = p.path;
        a.d.modified = p.modified;
        if(a.d.token&&a.d.token!==p.token)native?.postMessage({op:"releaseDocument",token:a.d.token})
        a.d.token = p.token;
        a.d.changedDuringTail = false;
        a.d.bytes = a.bytes;
        markSaved(a.d,a.doc,a.enc,a.eol);
        a.d.dirty=!!dirtySinceSave(a.d);
        saves.delete(p.id);
        a.finishClose?.(true);
        refreshFloat(a.d);
        tabs();
        toast("저장했습니다.");
      }
    }
    if (p.op === "cancel") {
      saves.get(p.id)?.finishClose?.(false);
      queueSave = [];
      saves.delete(p.id);
    }
    if (p.op === "action" && !$("modal").open) go(p.action);
    if (p.op === "tail" && watching?.token === p.token)
      updateTail(watching, un64(p.data));
  } catch (e) {
    if (p.op === "tail") stopTail();
    error(e);
  }
};
window.hasEdits = () => docs.some((d) => d.dirty);
window.addEventListener("beforeunload", (e) => {
  if (!native && docs.some((x) => x.dirty && x !== linkedDoc)) {
    e.preventDefault();
    e.returnValue = "";
  }
});
let pendingMatch,replacingFiles=false;
function clearFileResults() {
  ++batchToken;
  pendingMatch=null;
  replacingFiles=false;
  plans=[];
  planSign="";
  if ($("plans")) {
    $("plans").replaceChildren();
    $("plans").onchange=null;
    $("stopFiles").hidden=true;
  }
}
let previousFiles;
function rememberFileQuery(){
  if($("fileNeedle"))previousFiles={
    source:JSON.stringify(query),query:fileQuery(true),scope:$("scope").value,glob:$("glob").value,
    filter:$("fileFilter").open,replace:$("fileReplace").open,
    searched:!!$("plans").querySelector('[role="status"]'),root:folderFiles,
    scroll:$("drawer").scrollTop,
    expanded:new Map([...$("plans").querySelectorAll(".fileHits")].map(row=>[row.dataset.path,row.open]))
  };
  clearFileResults();
}
function folder(project=false) {
  if(drawer==="folder"&&!searchOpen&&!project){
    $("fileNeedle").focus();$("fileNeedle").select();return;
  }
  const scopes=["열린 문서","선택한 폴더",...projects.flatMap((rows,i)=>rows.length?["project"+i]:[])];
  const last=!searchOpen&&!project&&previousFiles?.source===JSON.stringify(query)&&
    scopes.includes(previousFiles.scope)?previousFiles:null;
  const fromReplace=searchOpen && !$("replacebar").hidden;
  if(searchOpen)endfind();
  clearFileResults();
  show("folder","여러 파일 검색",
    '<section id="fileSearch">'+
    '<div class="queryRow"><label for="fileNeedle">찾을 내용</label><input id="fileNeedle" type="search" placeholder="파일 본문에서 검색" spellcheck="false">'+
    action("fileSearchRun","검색")+'</div>'+
    '<div class="row fileFlags">'+check("fileCase","대소문자 구분",query.exact)+check("fileRegex","정규식",query.rx)+
    check("fileWhole","단어 단위",query.whole)+check("fileExt","특수 문자",query.ext)+
    (native?check("fileBoost","고급 정규식",query.boost):"")+'</div>'+
    field("검색 범위",select("scope",scopes,project?"project"+panelIndex:folderFiles.length?"선택한 폴더":"열린 문서"))+
    '<div class="row fileRoot"><small id="fileRoot"></small>'+btn("pick","폴더 선택","open")+'</div>'+
    '<details id="fileFilter"><summary>파일 이름으로 범위 좁히기</summary>'+
    field("파일 이름 패턴",'<input id="glob" placeholder="예: *.md;*.txt" spellcheck="false">')+'</details>'+
    '<div id="stopFiles" hidden>'+btn("cancel","검색 중지")+'</div>'+
    '<details id="fileReplace"><summary>여러 파일에서 바꾸기</summary>'+
    field("바꿀 내용",'<textarea id="fileSub" rows="1" placeholder="비우면 일치한 내용이 삭제됩니다"></textarea>')+
    btn("review","변경 미리보기","replace")+'</details></section>'+
    (batchUndo.length?btn("rollback","직전 일괄 변경 되돌리기","undo"):"")+
    '<div id="plans"></div>',"파일과 검색");
  for(const option of [...$("scope").options].slice(2)){
    const i=Number(option.value.slice(7));
    option.text=projectName(i)+" · "+projects[i].length+"개 파일";
  }
  const values=last?.query||query;
  $("fileNeedle").value=values.find;
  $("fileSub").value=values.replace;
  $("fileReplace").open=fromReplace||!!last?.replace;
  if(last){
    $("scope").value=last.scope;
    $("glob").value=last.glob;
    $("fileFilter").open=last.filter||!!last.glob;
    for(const [id,key] of [["fileCase","exact"],["fileRegex","rx"],["fileWhole","whole"],["fileExt","ext"],["fileBoost","boost"]])
      if($(id))$(id).checked=!!values[key];
  }
  function options() {
    const scope=$("scope"),i=Number(scope.value.slice(7));
    const missing=scope.selectedIndex>1?projects[i].filter(row=>!resolveProject(row)).length:0;
    $("projectNotice")?.remove();
    if(missing)scope.parentElement.insertAdjacentHTML("afterend",'<div id="projectNotice">'+
      note("파일 "+missing+"개를 다시 연결해야 검색할 수 있습니다.")+btn("project"+(i+1),"프로젝트 열기","open")+'</div>');
    if(native)$("fileBoost").parentElement.hidden=!$("fileRegex").checked;
    $("fileRoot").textContent=$("scope").selectedIndex===1?
      workspacePath||folderFiles[0]?.webkitRelativePath?.split("/")[0]||"폴더를 선택하세요":"";
    $("fileRoot").title=$("fileRoot").textContent;
    $("fileRoot").parentElement.hidden=$("scope").selectedIndex!==1;
  }
  $("fileSearch").oninput=clearFileResults;
  $("fileSub").onkeydown=e=>{
    if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)&&!e.isComposing){e.preventDefault();go("review")}
  };
  $("fileSearch").onchange=e=>{
    if(e.target.type!=="checkbox"&&e.target!==$("scope"))return;
    clearFileResults();
    if(e.target===$("fileRegex")&&e.target.checked)$("fileWhole").checked=$("fileExt").checked=false;
    if(["fileWhole","fileExt"].includes(e.target.id)&&e.target.checked)$("fileRegex").checked=false;
    options();
  };
  $("fileFilter").ontoggle=()=>{
    $("fileFilter").querySelector("summary").textContent="파일 이름으로 범위 좁히기"+(!$("fileFilter").open&&$("glob").value.trim()?" · 적용 중":"");
  };
  $("fileReplace").ontoggle=()=>{if(!$("fileReplace").open&&replacingFiles)clearFileResults()};
  for(const id of ["fileNeedle","glob"])$(id).onkeydown=e=>{
    if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();go("fileSearchRun")}
  };
  options();
  $("fileNeedle").focus();
  $("fileNeedle").select();
  if(last?.searched&&values.find&&last.root===folderFiles){
    const panel=$("plans");
    const operation=review(false),ticket=batchToken;
    operation.then(()=>{
      if(ticket!==batchToken||panel!==$("plans"))return;
      for(const row of panel.querySelectorAll(".fileHits"))
        if(last.expanded.has(row.dataset.path))row.open=last.expanded.get(row.dataset.path);
      requestAnimationFrame(()=>{
        if(ticket===batchToken&&panel===$("plans"))$("drawer").scrollTop=last.scroll;
      });
    });
  }
}
function usePickedFolder(){
  if(!$("fileNeedle"))return;
  $("scope").selectedIndex=1;
  $("scope").dispatchEvent(new Event("change",{bubbles:true}));
  $("fileNeedle").focus();
}
function fileQuery(replacing) {
  return {find:$("fileNeedle").value,replace:replacing?$("fileSub").value:"",
    exact:$("fileCase").checked,rx:$("fileRegex").checked,whole:$("fileWhole").checked,
    ext:$("fileExt").checked,boost:!!$("fileBoost")?.checked&&$("fileRegex").checked};
}
function signature() {
  return $("fileNeedle")?JSON.stringify([projects,fileQuery(true),$("scope").value,$("glob").value]):"";
}
let batchToken = 0, planSign = "";
async function review(replacing) {
  clearFileResults();
  replacingFiles=replacing;
  const pane=$("plans"),id=batchToken;
  $("stopFiles").hidden=false;
  try {
    await scanFiles(replacing,id,pane);
  } catch(e) {
    if(id===batchToken&&pane===$("plans"))pane.textContent=e.message;
  } finally {
    if(id===batchToken&&pane===$("plans"))$("stopFiles").hidden=true;
  }
}
async function scanFiles(replacing,id,pane) {
  const query=fileQuery(replacing),sig=signature();
  if(!query.find){$("fileNeedle").focus();throw Error("찾을 내용을 입력하세요.")}
  const sources =
      $("scope").selectedIndex >= 2
        ? projectSources(Number($("scope").value.slice(7)))
        : $("scope").selectedIndex
          ? folderFiles
          : docs.slice();
  const list = [
    ...new Set(
      sources.map(
        (x) =>
          docs.find((d) => d.file === x || (x.path && x.path === d.path)) || x,
      ),
    ),
  ];
  if (!list.length) throw Error("검색할 문서나 폴더를 선택하세요.");
  const pats = ($("glob").value.trim() || "*").split(";").map(
    (s) =>
      new RegExp(
        "^" +
          s
            .trim()
            .split("*")
            .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
            .join(".*") +
          "$",
        "i",
      ),
  );
  const found = [];
  let size = 0,
    failed = 0,
    total = 0;
  for (const item of list) {
    if (id !== batchToken || $("plans") !== pane || sig !== signature()) return;
    if (!pats.some((p) => p.test(item.name))) continue;
    if (item.page || (replacing && (item.lock || item === watching))) {
      failed++;
      continue;
    }
    const external = item instanceof File || !!item.ref;
    size += external ? item.size : item.state.doc.length * 2;
    if (size > 67108864)
      throw Error(
        "한 번에 64 MiB 또는 일치 파일 100개까지 검색합니다. 필터를 좁히세요.",
      );
    pane.textContent = "검사 중 · " + item.name;
    let f;
    if (external) {
      try {
        f = await readFile(item);
      } catch {
        failed++;
        continue;
      }
    }
    const text = external ? f.text : item.state.doc.toString(),
      rev = item.rev;
    if(id!==batchToken||pane!==$("plans"))return;
    const { result } = await run({ text, ...query });
    if (!result.length) continue;
    if(found.length>=100)throw Error("일치 파일이 100개를 초과했습니다. 검색 범위를 좁혀 주세요.");
    total += result.length;
    if (total > 50000)
      throw Error("총 5만 건을 초과했습니다. 범위를 좁히세요.");
    found.push({
      text,
      changes: result,
      rev,
      d: external ? null : item,
      f,
      name: external ? item.webkitRelativePath || item.path || item.name : item.path || item.file?.webkitRelativePath || displayName(item),
    });
  }
  if (id !== batchToken || pane !== $("plans") || sig !== signature()) return;
  if(!total){
    renderFileHits([],0,failed);
    return;
  }
  if(!replacing){
    renderFileHits(found,total,failed);
    const box=pane.getBoundingClientRect(),drawerBox=$("drawer").getBoundingClientRect();
    if(box.top>drawerBox.bottom-110)$("drawer").scrollTop+=box.top-drawerBox.bottom+140;
    return;
  }
  plans = found;
  planSign = sig;
  pane.innerHTML =
    "<hr><small>" +
    found.length +
    "개 파일 · " +
    total +
    "건 · 읽기 실패 또는 제외 " +
    failed +
    "</small>" +
    found
      .map(
        (p, i) =>
          check(
            "file" + i,
            esc(p.name) + " (" + p.changes.length + ")",
            p.d !== watching || !watching,
          ) + btn("diff:" + i, "변경 보기", "find"),
      )
      .join("") +
    (total ? '<hr><div id="batchlabel"></div>' : "");
  if(found.length>1)pane.querySelector("small").insertAdjacentHTML("afterend",'<div class="row">'+btn("selectPlans","전체 선택")+btn("clearPlans","선택 해제")+'</div>');
  pane.onchange = countPlans;
  countPlans();
}
function renderFileHits(found,total,failed) {
  const pane=$("plans");
  pane.innerHTML='<p role="status">' +(total?found.length+"개 파일에서 "+total+"건":"일치하는 내용이 없습니다.")+
    (failed?" · 제외 "+failed+"개":"")+"</p>";
  if(!total){
    pane.insertAdjacentHTML("beforeend",note("검색 범위와 파일 이름 필터를 확인하세요. 대소문자 구분이나 단어 단위를 끄고 다시 검색해 보세요.")+
      ($("glob").value.trim()&&$("glob").value.trim()!=="*"?btn("allFileNames","파일 이름 필터 없이 검색","find"):""));
  }
  if(found.length>1){
    pane.insertAdjacentHTML("beforeend",'<div class="row">'+btn("expandHits","모두 펼치기")+btn("collapseHits","모두 접기")+'</div>');
  }
  for(const p of found){
    const group=document.createElement("details");
    group.open=found.length<=10||p===found[0];
    group.className="fileHits";
    group.dataset.path=p.name;
    group.innerHTML='<summary>'+esc(p.name)+' · '+p.changes.length+'건</summary>';
    let offset=0,line=1,index=0;
    function nextPage(){
      const until=Math.min(index+40,p.changes.length);
      for(;index<until;index++){
        const hit=p.changes[index],{from,to}=hit;
        while(offset<from)if(p.text[offset++]==="\n")line++;
        const left=p.text.slice(Math.max(0,from-28),from).split("\n").at(-1);
        const right=p.text.slice(to,to+56).split("\n")[0];
        const match=from===to?"│":p.text.slice(from,Math.min(to,from+80)).replaceAll("\n","↵")+(to-from>80?"…":"");
        const row=document.createElement("button");
        row.type="button";
        row.innerHTML='<small>'+line+'행</small><span>'+esc(left)+'<mark>'+esc(match)+'</mark>'+esc(right)+'</span>';
        row.onclick=()=>{
          try {
            const d=p.d||docs.find(x=>x.file===p.f.file||(x.path&&x.path===p.f.file.path));
            if(!d&&p.f.file.ref){
              if(pendingMatch)return;
              pendingMatch={p,hit};
              native.postMessage({op:"refOpen",token:p.f.file.ref});
            }else revealFileHit(d||addFile(p.f),p,hit);
          }catch(e){error(e)}
        };
        group.append(row);
      }
      if(index<p.changes.length){
        const more=document.createElement("button");
        more.textContent="결과 더 보기";
        more.onclick=()=>{more.remove();nextPage()};
        group.append(more);
      }
    }
    if(group.open)nextPage();
    else group.addEventListener("toggle",()=>{if(group.open&&!index)nextPage()});
    pane.append(group);
  }
}
function revealFileHit(d,p,hit) {
  if(!docs.includes(d)||d.state.doc.toString()!==p.text) {
    if(!p.d&&docs.includes(d))switchTo(d);
    clearFileResults();
    toast("문서가 변경됐습니다. 다시 검색하세요.");
    return;
  }
  if(d!==current)switchTo(d);
  v().dispatch({selection:{anchor:hit.from,head:hit.to},effects:EditorView.scrollIntoView(hit.from,{y:"center"})});
  v().focus();
}
function changeExamples(p){
  let line=1,at=0;
  return p.changes.slice(0,200).map(c=>{
    while(at<c.from)if(p.text[at++]==="\n")line++;
    const left=esc(p.text.slice(Math.max(0,c.from-55),c.from).split("\n").at(-1));
    const right=esc(p.text.slice(c.to,c.to+55).split("\n")[0]);
    const sample=(type,label,value)=>'<pre class="'+type+'">'+label+' '+left+'<mark>'+
      (value?esc(value.slice(0,200))+(value.length>200?"…":""):"∅")+'</mark>'+right+'</pre>';
    return '<section class="diffContext"><small>'+line+'행</small>'+
      sample("minus","−",p.text.slice(c.from,c.to))+sample("plus","+",c.insert)+'</section>';
  }).join("");
}
function picked() {
  return plans.filter((p, i) => $("file" + i)?.checked);
}
function countPlans() {
  if (!$("batchlabel")) return;
  const a = picked();
  $("batchlabel").innerHTML =
    action(
      "batch",
      a.length +
        "개 파일에서 " +
        a.reduce((s, p) => s + p.changes.length, 0) +
        "건 변경",
    ) +
    (native && a.length && a.every((p) => p.f?.file?.ref)
      ? btn("saveWorkspace", "원본 백업 후 파일에 저장")
      : "");
  $("batchlabel").querySelector("button").disabled=!a.length;
  if(!a.length)$("batchlabel").insertAdjacentHTML("beforeend",note("변경할 파일을 하나 이상 선택하세요."));
}
function applyBatch() {
  if (signature() !== planSign)
    throw Error("조건이 달라졌습니다. 다시 검색하세요.");
  const a = picked();
  if (!a.length) return;
  if (
    a.some(
      (p) =>
        p.d &&
        (!docs.includes(p.d) ||
          p.d.rev !== p.rev ||
          p.d.lock ||
          p.d === watching),
    )
  )
    throw Error("변경됐거나 잠긴 문서가 있습니다. 다시 검색하세요.");
  if (
    !confirm(
      "선택한 " +
        a.length +
        "개 문서의 모든 일치 항목을 변경할까요? 저장은 따로 해야 합니다.",
    )
  )
    return;
  batchUndo = [];
  for (const p of a) {
    const d = p.d || addFile(p.f),
      view = views.find((o) => o.d === d)?.view;
    if (view) view.dispatch({ changes: p.changes, selection: { anchor: 0 } });
    else {
      d.state = d.state.update({
        changes: p.changes,
        selection: { anchor: 0 },
      }).state;
      d.dirty = true;
      d.rev++;
    }
    batchUndo.push({ d, rev: d.rev, before: p.text });
  }
  closeDrawer();
  switchTo(batchUndo[0].d);
  toast("여러 파일 검색에서 방금 적용한 변경을 되돌릴 수 있습니다.");
}
function rollback() {
  if (
    batchUndo.some(
      ({ d, rev }) =>
        !docs.includes(d) || rev !== d.rev || d.lock || d === watching,
    )
  )
    throw Error("이후 편집된 문서가 있어 일괄 취소할 수 없습니다.");
  for (let { d, before } of batchUndo) {
    let changes = { from: 0, to: d.state.doc.length, insert: before },
      view = views.find((o) => o.d === d)?.view;
    if (view) view.dispatch({ changes, selection: { anchor: 0 } });
    else {
      d.state = d.state.update({ changes, selection: { anchor: 0 } }).state;
      d.dirty = !!dirtySinceSave(d);
      d.rev++;
    }
  }
  batchUndo = [];
  closeDrawer();
  mount();
  toast("탭 내용을 복원했습니다. 이미 저장한 파일은 다시 저장하세요.");
}
function tailPane() {
  show(
    "tail",
    "로그 추적",
    note("2초마다 파일 끝에 추가된 내용을 확인합니다. 추적 중에는 읽기 전용입니다.") +
      (!native && window.showOpenFilePicker && !watching
        ? btn("liveopen", "실시간 파일 선택", "open")
        : "") +
      (watching
        ? btn("stoptail", "추적 중지", "stop") +
          btn("follow", "최신 행 따라가기", "down")
        : action("starttail", "현재 파일 추적")) +
      btn("errors", "ERROR 행에 북마크", "marks") +
      btn("copymarks", "북마크 행 복사", "copy") +
      note(
        "파일이 교체되거나 내용이 잘리면 다시 열어 주세요.",
      ),
    "대용량과 로그",
  );
}
function stopTail() {
  clearInterval(tailTimer);
  watching = null;
  pending = 0;
  mount();
}
function updateTail(d, bytes) {
  if (!d || watching !== d) return;
  if (
    bytes.length === d.bytes.length &&
    bytes.every((b, i) => d.bytes[i] === b)
  )
    return;
  const { text, eol } = decode(bytes, d.enc),
    old = d.state.doc.toString(),
    append = text.startsWith(old);
  if (!append) {
    stopTail();
    toast("파일이 교체되거나 잘렸습니다. 다시 열어 주세요.");
    return;
  }
  const o = views.find((o) => o.d === d);
  if (!o) {
    stopTail();
    return;
  }
  const diff = text.slice(old.length);
  o.view.dispatch({
    changes: { from: old.length, insert: diff },
    annotations: Transaction.addToHistory.of(false),
  });
  d.bytes = bytes;
  d.eol = eol;
  d.dirty = false;
  d.changedDuringTail = true;
  tabs();
  if (stick)
    o.view.dispatch({
      effects: EditorView.scrollIntoView(text.length, { y: "end" }),
    });
  else pending += diff.split("\n").length - 1;
  status();
}
async function startTail() {
  const d = current;
  if (floating?.d === d) closeFloat();
  if (d.dirty || !d.bytes || (!d.file && !d.token))
    throw Error("수정되지 않은 파일을 먼저 열어 주세요.");
  d.tailEnd = d.bytes.slice(-256);
  d.tailOffset = d.bytes.length;
  d.trailingCR = d.bytes.at(-1) === 13;
  d.decoder = new TextDecoder(
    d.enc === "CP949" ? "euc-kr" : d.enc.split(" ")[0],
    { fatal: true, ignoreBOM: true },
  );
  watching = d;
  if (native && d.token)
    native.postMessage({ op: "resetTail", token: d.token });
  stick = true;
  pending = 0;
  mount();
  gotoLine(doc().lines);
  tailPane();
  tailTimer = setInterval(() => pollTail(d), 2000);
}
function choosePair(compare) {
  if (docs.length < 2) {
    if (compare) throw Error("두 문서를 먼저 열어 주세요.");
    switchTo(make("제목 없음 " + (seq + 1)), true);
    return;
  }
  modal(
    compare ? "비교할 문서 선택" : "오른쪽에서 열기",
    '<div class="inside choices">' +
      docs
        .filter((x) => x !== current)
        .map((d) =>
          btn((compare ? "pair:" : "pairSplit:") + d.id, esc(d.name), "file"),
        )
        .join("") +
      "</div>",
  );
}
function compareWith(d) {
  if (
    current.lock ||
    d.lock ||
    d === watching ||
    d.page ||
    current === watching ||
    current.page
  )
    throw Error("일반 문서 두 개를 열어 병합하세요.");
  const a = current;
  if (a.state.doc.length + d.state.doc.length > 2000000)
    throw Error("비교는 두 문서 합계 200만 문자까지 지원합니다.");
  modal(
    "비교 및 병합 · 가운데 화살표로 변경 선택",
    '<div class="compareHead"><b title="'+esc(a.name)+'">' +
      fileLabel(a.name) +
      '</b><b title="'+esc(d.name)+'">' +
      fileLabel(d.name) +
      '</b></div><div id="diff"></div><div class="row inside">' +
      btn("diffprev", "이전 차이", "up") +
      btn("diffnext", "다음 차이", "down") +
      '<small id="num"></small>' +
      btn("reverseMerge", "방향 전환") +
      btn("mergeApply", "왼쪽 탭에 반영", "", "primary") +
      "</div>",
    true,
  );
  const opts = (x) => ({
    doc: x.state.doc,
    extensions: [
      EditorView.editable.of(false),
      EditorState.readOnly.of(true),
      lineNumbers(),
      langs[x.lang](),
    ],
  });
  merger = new MergeView({
    parent: $("diff"),
    a: opts(a),
    b: opts(d),
    highlightChanges: true,
    revertControls: "b-to-a",
  });
  merger.idx = -1;
  merger.target = a;
  merger.left = a;
  merger.right = d;
  merger.revisions = [a.rev, d.rev];
  $("num").textContent = merger.chunks.length + "곳 차이";
}
const clips = [],
  shortcuts = get("keys", {}),
  keyCommands = {
    outline: "함수 목록",
    clips: "클립보드 기록",
    macro: "매크로",
    transforms: "문자 변환 및 행 순서 정렬",
    complete: "자동 완성",
    compare: "파일 비교",
    tabOptions: "탭 관리",
    language: "언어",
    marks: "북마크",
    tailmenu: "로그 추적",
    split: "화면 분할",
    map: "문서 맵",
    recovery: "저장 및 복구",
    help: "가이드",
    extras: "편집 도구",
  };
function chord(e) {
  return [
    e.ctrlKey ? "Ctrl" : "",
    e.metaKey ? "⌘" : "",
    e.altKey ? "Alt" : "",
    e.shiftKey ? "Shift" : "",
    e.code.replace(/^Key|^Digit/, ""),
  ]
    .filter(Boolean)
    .join("+");
}
function bindable(){
 const all={...keyCommands,...actions,...moreOps,...Object.fromEntries(Object.entries(cmds).map(([k,v])=>[k,v[0]]))}
 for(const item of installed)all["ext_"+item.id]="확장 실행 · "+item.name
 for(const m of macros)if(m.uid)all["saved_"+m.uid]="매크로 · "+m.name
 return all
}
function keysPanel() {
  if ($("modal").open) hide();
  filteredTools(
    "keys",
    "단축키",
    note(
      "명령을 누른 뒤 ⌘, ⌥ 또는 ⌃와 함께 새 키를 누르세요. Mac에서 이미 쓰는 조합은 피하세요. Delete로 해제합니다.",
    ) +
      Object.entries(bindable())
        .map(([id, label]) =>
          btn(
            "bind:" + id,
            esc(label) +
              "<small class='end'>" +
              esc(shortcuts[id] || "설정") +
              "</small>",
            "",
            "",
            label,
          ),
        )
        .join("") +
      btn("resetKeys", "추가 단축키 모두 삭제"),
    "기본과 단축키",
  );
}
function captureKey(id) {
  modal(
    "단축키 지정",
    '<div class="inside">' +
      esc(bindable()[id]) +
      " · 키를 누르세요. Esc로 취소합니다.</div>",
  );
  const dialog = $("modal");
  dialog.onkeydown = (e) => {
    if (e.key === "Escape" || /^(Shift|Alt|Meta|Control)/.test(e.code)) return;
    e.preventDefault();
    if (e.key === "Delete" || e.key === "Backspace") delete shortcuts[id];
    else {
      if (!e.metaKey && !e.ctrlKey && !e.altKey)
        return error(Error("보조 키를 함께 누르세요."));
      const key = chord(e);
      if((e.metaKey||e.ctrlKey)&&e.shiftKey&&!e.altKey&&e.code==="KeyT")
        return error(Error("최근 닫은 탭 다시 열기와 겹칩니다."));
      if(e.altKey&&e.shiftKey&&!e.metaKey&&!e.ctrlKey&&e.code==="KeyF")
        return error(Error("코드 정렬 단축키와 겹칩니다."));
      if (Object.entries(shortcuts).some(([n, k]) => n !== id && k === key))
        return error(Error("이미 사용 중인 조합입니다."));
      if (/^(?:Ctrl|⌘)\+(?:C|X|V|A|S|Z|W|Q|N|O|F|P|R|T)$/.test(key))
        return error(Error("기본 단축키와 겹칩니다."));
      if(e.isComposing||["Space","Lang1","Lang2","Escape","Tab"].includes(e.code))return error(Error("입력기 또는 시스템 예약 키를 사용할 수 없습니다."))
      shortcuts[id] = key;
    }
    set("keys", shortcuts);
    hide();
    if(drawer==="plugins")redrawMarket();else keysPanel();
  };
  dialog.addEventListener(
    "close",
    () => {
      dialog.onkeydown = null;
    },
    { once: true },
  );
}
function userLang(name,saved = custom.find((x) => x.name === name),warnings=[]) {
  modal(
    "사용자 정의 언어",
    '<div class="inside">' +
      field(
        "이름",
        '<input id="langName" maxlength="32" value="' +
          esc(saved?.name || "") +
          '">',
      ) +
      field(
        "확장자 · 공백으로 구분",
        '<input id="langExt" placeholder="dsl conf" value="' +
          esc(saved?.ext || "") +
          '">',
      ) +
      field(
        "한 줄 주석",
        '<input id="langComment" maxlength="8" value="' +
          esc(saved?.comment || "") +
          '">',
      ) +
      field(
        "키워드",
        '<textarea id="langWords" rows="5">' +
          esc(saved?.words || "") +
          "</textarea>",
      ) +
      '<details><summary>키워드 그룹과 스타일</summary>'+
      Array.from({length:8},(_,i)=>
        (i?field("키워드 "+(i+1),'<textarea rows="2" id="group'+i+'">'+esc(saved?.groups?.[i-1]||"")+'</textarea>'):"")+
        check("prefix"+i,(i+1)+"그룹 · 접두사 일치",saved?.prefixes?.[i])+
        field("글자색 · 6자리 색상 코드",'<input id="fg'+i+'" maxlength="6" placeholder="예시 315DA4" value="'+esc(saved?.styles?.[i]?.fgColor||"")+'">')
      ).join("")+'</details>'+
      '<details><summary>문자열과 주석 옵션</summary>'+
      Array.from({length:8},(_,i)=>field((i+1)+"번 경계 · 이스케이프 문자",'<input id="escape'+i+'" maxlength="8" value="'+esc(saved?.escapes?.[i]??"\\")+'">')).join("")+
      [["continuation","주석 이어쓰기"],["commentEnd","한 줄 주석 종료"],["foldMiddle","접기 중간 단어"]].map(([k,label])=>field(label,'<input id="'+k+'" value="'+esc(saved?.[k]||"")+'">')).join("")+'</details>'+
      [["operators","연산자 · 공백으로 구분"],["blockOpen","블록 주석 시작"],["blockClose","블록 주석 끝"],["open","문자열 시작"],["close","문자열 끝"],["foldOpen","접기 시작 단어"],["foldClose","접기 끝 단어"]].map(([k,title])=>field(title,'<input id="lang'+k+'" value="'+esc(saved?.[k]||"")+'">')).join("")+
      field("추가 문자열 경계 · 한 줄에 한 쌍",'<textarea id="langExtra" rows="2" placeholder="« »">'+esc(saved?.extraPairs||"")+'</textarea>')+
      check("langInsensitive","대소문자 무시",saved?.insensitive)+
      field("Notepad++ 사용자 언어 가져오기",'<input type="file" accept=".xml" id="langXML">')+
      note("키워드 8그룹의 글자색과 접두사 규칙을 설정할 수 있습니다. 한 줄·블록 주석, 최대 8쌍의 문자열 경계와 행 첫 단어 기준 접기를 지원합니다.")+
      (warnings.length?note("제외된 규칙 · "+esc(warnings.join(", "))):"")+
      action("saveLang", "저장 및 적용") +btn("exportLang","XML 내보내기")+
      "</div>",
  );
  $("langXML")._styles=saved?.styles
  $("langXML")._rules={numbers:saved?.numbers,fold2:saved?.fold2}
  $("langXML").onchange=async e=>{
   const file=e.target.files[0];if(!file)return
   try{
    if(file.size>1048576)throw Error("1 MiB 이하 파일만 가능합니다.")
    const {item,warnings}=readLanguage(parseSettings(await file.text()))
    if(!e.target.isConnected)return
    hide();userLang(item.name,item,warnings)
   }catch(err){error(err)}
  }
}
function filteredTools(id, title, body, tip) {
  show(
    id,
    title,
    searchField("quick", "이름 검색") +
      body,
    tip,
  );
  $("quick").oninput = (e) => {
    for (const b of $("drawer").querySelectorAll(".inside button"))
      b.hidden = !matchesCommand(b,e.target.value);
  };
  $("quick").focus();
}
for (const type of ["copy", "cut"])
  document.addEventListener(
    type,
    (e) => {
      if (!e.target.closest(".cm-content") || !v()) return;
      const t = v()
        .state.selection.ranges.map((r) =>
          r.empty
            ? doc().lineAt(r.head).text
            : current.state.sliceDoc(r.from, r.to),
        )
        .join("\n");
      if (!t || t.length > 100000) return;
      const at = clips.indexOf(t);
      if (at >= 0) clips.splice(at, 1);
      clips.unshift(t);
      clips.splice(30);
      if (drawer === "clips") go("clips");
    },
    true,
  );

let installed = [],
  pluginResult,
  toolOutput = "",
  toolArgs = "",
  toolFolder = false;
for (const p of get("extensions", [])) {
  try {
    const item = { ...validatePlugin(p), disabled: p.disabled === true };
    installed.push(item);
    if(p.previous) item.previous = validatePlugin(p.previous);
  } catch {}
}
const savePlugins = () => set("extensions", installed);
function runnable(){
  return get("noPlugins",false)?[]:installed.filter(item=>!item.disabled);
}
function extensionScope(){
  const ranges=current.state.selection.ranges, selected=ranges.filter(x=>!x.empty);
  return ranges.length>1?(selected.length?selected.length+"곳 선택 · 실행 시 범위 확인":"커서 "+ranges.length+"개 · 실행 시 범위 확인"):selected.length?"선택한 텍스트":"문서 전체";
}
function favoriteBar(){
  $("pinnedExtensions")?.remove();
  const pins=get("favoriteExtensions",[]);
  const shown=runnable().filter(item=>pins.includes(item.id));
  if(shown.length)$("nav").querySelector('[data-op="plugins"]').insertAdjacentHTML("beforebegin",
    '<span id="pinnedExtensions">'+btn("pinnedMenu","","play","pinMenu","고정한 확장 실행")+shown.map(item=>btn("ext_"+item.id,"<span>"+esc(item.name)+"</span>","play","pinExt",item.name+" 실행")).join("")+'</span>');
}
let remote = [], syncingCatalog = false, marketChecked = false;
try { remote = parseCatalog(get("marketCatalog", null)); } catch {}
const listings = () => [...remote, ...catalog];
function redrawMarket() {
  favoriteBar();
  const currentTab = $("market")?.querySelector("[aria-pressed=true]");
  if (currentTab) pluginPane(currentTab.dataset.tab, $("extQuery").value);
}
async function refreshCatalog() {
  if (syncingCatalog) return;
  syncingCatalog = true;
  const button = $("refreshCatalog");
  if(button) button.textContent = "GitHub 연결 중…";
  try {
    const data = JSON.parse(await requestResource(native, "catalog"));
    remote = parseCatalog(data);
    set("marketCatalog", data);
    set("catalogDate", Date.now());
    const active = document.activeElement;
    const outside = !$("market")?.contains(active);
    redrawMarket();
    if(outside && active?.isConnected)active.focus({preventScroll:true});
    toast("GitHub 확장 " + remote.length + "개 확인");
  } finally {
    syncingCatalog = false;
    if(button) button.textContent = "GitHub 목록 새로고침";
  }
}
async function installListing(entry) {
  if (!entry.revision) return installPlugin(entry.item,"내장",entry.description);
  const {revision,item} = entry;
  toast("확장 파일 확인 중…");
  const data = await requestResource(native,"package",{id:item.id,revision});
  if(!remote.includes(entry) || !$("market")) throw Error("목록이 변경되었습니다. 다시 선택하세요.");
  const verified = await verifyPackage(entry,un64(data));
  if(remote.includes(entry) && $("market")) installPlugin(verified,"GitHub",entry.description);
}
function rollbackPlugin(i) {
  const old = installed[i], previous = validatePlugin(old.previous);
  if(old.id !== previous.id || old.author !== previous.author || !newer(old.version, previous.version))
    throw Error("이전 버전 정보가 일치하지 않습니다.");
  if(!confirm(old.name + " · " + previous.version + " 버전으로 복원할까요?"))return;
  installed[i] = {...previous,disabled:old.disabled};
  savePlugins();
  redrawMarket();
}
function pluginPane(tab = installed.length ? "installed" : "browse", query = "") {
  const paused = get("noPlugins", false);
  const tabs = [
    ["browse", "탐색"], ["installed", "설치됨 " + installed.length],
    ["updates", "업데이트 " + pluginRows(installed, "updates", "", listings()).length],
  ];
  show("plugins", "확장 관리", `
    <div id="market">
      ${searchField("extQuery", "이름, 설명, 작성자 검색", "확장 검색")}
      <div class="extTabs">${tabs.map(([key, label]) =>
        `<button aria-pressed="${tab === key}" data-tab="${key}">${label}</button>`).join("")}</div>
      ${paused ? `<section class="extPaused" role="status">
        <strong>모든 확장 실행이 일시 중지됐어요</strong>
        <span>재개한 뒤 원하는 확장의 ‘실행’을 누르세요. 꺼 둔 확장은 그대로 유지됩니다.</span>
        ${btn("safeStart","확장 실행 재개","play","extPrimary")}
      </section>` : ""}
      ${tab==="installed"&&installed.length&&!paused?'<div id="extScope">적용 대상 · '+extensionScope()+'</div>':""}
      <input hidden id="pluginFile" type="file" accept=".json">
      ${tab==="installed"?'<div id="extList" aria-live="polite"></div>':""}
      <div class="extTools">
        ${native ? '<button id="refreshCatalog" data-op="refreshCatalog">GitHub 목록 새로고침</button>' : ""}
        ${btn("installPlugin", "파일에서 설치", "open", "", "JSON 파일에서 설치 · 업데이트")}
        ${native ? btn("pluginFolder", "", "open", "", "확장 폴더 열기") : ""}
        ${!paused&&tab==="installed" ? btn("safeStart","모든 확장 일시 중지") : ""}
      </div>
      ${tab!=="installed"?'<div id="extList" aria-live="polite"></div>':""}
    </div>`, "확장과 실행");
  const search = $("extQuery");
  if(native && tab==="browse" && !syncingCatalog && Date.now()-get("catalogDate",0)>3600000 && !marketChecked) {
    marketChecked=true;
    refreshCatalog().catch(error);
  }
  search.value = query;
  for (const button of $("market").querySelectorAll("[data-tab]"))
    button.onclick = () => pluginPane(button.dataset.tab, search.value);
  function render() {
    const items = pluginRows(installed, tab, search.value, listings());
    const hint = tab === "updates" ? "내장 및 GitHub 확장을 비교합니다. 직접 받은 확장은 ‘파일에서 설치’로 업데이트하세요."
      : tab === "browse" ? ("내장 " + catalog.length + "개 · GitHub " + remote.length + "개" + (remote.length ? " · " + new Date(get("catalogDate",0)).toLocaleDateString("ko-KR") : "")) : paused||!installed.length ? "" : "‘실행’을 누르면 변경 전후를 미리 볼 수 있어요. ‘변경 적용’을 눌러야 문서가 바뀝니다.";
    $("extList").innerHTML = (hint ? `<div class="extHint">${hint}</div>` : "") +
      (items.map(({item, icon: glyph, description, local, index, update}) => {
        const actions = [];
        if (!local || update)
          actions.push(btn("catalogInstall:" + item.id,
            update ? "업데이트" : "설치", "", "extPrimary"));
        if (local && !local.disabled && !paused && !update)
          actions.push(btn("runPlugin:" + index, "실행", "play", "extPrimary", item.name+" 실행 · 변경 미리보기"));
        if (tab === "installed") {
          if(paused&&!local.disabled)
            actions.push('<button disabled class="extBlocked">'+icon("play")+'실행 중지됨</button>');
          if(!paused)
            actions.push(btn("togglePlugin:" + index, local.disabled ? "켜기" : "끄기", "", local.disabled?"extPrimary":""));
          const pinned=get("favoriteExtensions",[]).includes(item.id);
          actions.push(btn("pinPlugin:"+index,"","marks",pinned?"chosen":"",pinned?"도구 막대에서 제거":"도구 막대에 고정"),
            btn("bind:ext_"+item.id,"","keys","",shortcuts["ext_"+item.id]?"단축키 변경 · "+shortcuts["ext_"+item.id]:"단축키 지정"),btn("deletePlugin:" + index, "", "del", "", item.name+" 삭제"));
        } else if (local && !actions.length)
          actions.push(btn("managePlugins", "설치됨 · 관리"));
        if (tab === "installed" && local.previous)
          actions.push(btn("rollbackPlugin:" + index, "이전 버전 복원", "undo"));
        return `<article><span class="extIcon">${icon(glyph)}</span><div>
          <strong>${esc(item.name)}</strong>
          <small>${esc(item.author)} · ${update ? esc(local.version) + " → " : ""}${esc(item.version)}${local?.disabled ? " · 꺼짐" : ""}</small>
          <div>${esc(description || [...new Set(item.steps.map(step=>({trim:"줄 끝 공백 제거",sort:"행 정렬",unique:"중복 행 제거",rx:"찾기 및 바꾸기"})[step.kind]))].join(" · "))}</div>
          ${tab==="installed"&&shortcuts["ext_"+item.id]?'<kbd>'+esc(shortcuts["ext_"+item.id])+'</kbd>':""}
          <div class="extActions">${actions.join("")}</div></div></article>`;
      }).join("") || note(search.value.trim() ? "일치하는 확장이 없습니다." :
        tab === "updates" ? "사용 가능한 업데이트가 없습니다." : "탐색에서 확장을 설치하세요."));
  }
  search.oninput = render;
  render();
  search.focus({preventScroll:true});
  $("pluginFile").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 131072) throw Error("128 KiB 이하 JSON을 선택하세요.");
      installPlugin(JSON.parse(await f.text()));
    } catch (e) {
      error(e);
    }
  };
}
function installPlugin(raw,source="로컬 파일",description="") {
  const item = validatePlugin(raw), old = installed.find(x=>x.id===item.id);
  if (old && (!newer(item.version, old.version) || item.author !== old.author))
    throw Error("같은 작성자의 더 높은 버전을 선택하세요.");
  if (!$("market")) return;
  if ($("modal").open) throw Error("열린 창을 닫고 다시 선택하세요.");
  const label=old?"업데이트":"설치";
  modal("확장 "+label, `<section class="detailPage">
    <div class="productLine"><span class="detailIcon">${icon("plugins")}</span>
      <div><strong>${esc(item.name)}</strong><small>${source} · ${old ? old.version+" → " : ""}${item.version}</small></div></div>
    ${description ? '<div>'+esc(description)+'</div>' : ""}
    <dl class="extensionFacts">
      <dt>작성자</dt><dd><bdi>${esc(item.author)}</bdi>${source==="내장"?"":"<small>작성자 이름은 확장에 적힌 정보이며 신원을 확인하지 않았습니다.</small>"}</dd>
      <dt>적용 범위</dt><dd>선택한 부분만 바꿉니다. 선택한 부분이 없으면 문서 전체에 적용합니다.</dd>
    </dl>
    <div class="detailNote">설치 후 ‘실행’을 눌러 변경 내용을 미리 보세요. ‘변경 적용’을 누르기 전까지 문서는 그대로 유지됩니다.</div>
    <div class="dialogActions">${btn("hide","취소")}<button type="button" id="confirmExtension" class="primary">${label}</button></div>
  </section>`);
  $("confirmExtension").onclick=()=>{
    installed = installed.filter(x=>x.id!==item.id)
      .concat({...item, disabled:old?.disabled || false, previous:old && validatePlugin(old)});
    savePlugins();
    hide();
    pluginPane("installed");
    const row=$("extList").querySelector("article:last-child");
    const next=$("market").querySelector(".extPaused button")||row?.querySelector("button");
    next?.focus({preventScroll:true});
    next?.scrollIntoView({block:"nearest"});
    toast(item.name+" "+label+" 완료");
  };
}
function previewLength(value){
  const n=value.length>100000?value.length.toLocaleString()+" UTF-16 코드 단위":countGraphemes(value);
  return typeof n==="number"?n.toLocaleString()+"자":n;
}
function previewNotice(item,title,message) {
  modal("변경 미리보기",`<section class="detailPage">
    <div class="productLine"><span class="detailIcon">${icon("file")}</span>
    <div><strong>${title}</strong><small>${esc(item.name)}</small></div></div>
    <div>${message}</div>
    <div class="dialogActions">${action("hide","편집기로 돌아가기")}</div></section>`);
}
function previewSpaces(item,d,rev,m,from,to,text,selection) {
  const range=m.empty?"문서 전체":"선택한 텍스트";
  modal("변경 미리보기",`<section id="spacePreview" class="detailPage previewPage">
    <div class="productLine"><span class="detailIcon">${icon("plugins")}</span>
      <div><strong>${esc(item.name)}</strong><small>${esc(d.name)} · ${range}</small></div></div>
    <div>스페이스가 두 칸 이상 이어지면 한 칸으로 줄입니다.
      <div class="spaceOptions">${check("spaceTabs","탭도 한 칸으로",false)}
        ${check("spaceIndent","줄 앞 공백과 탭 제거",false)}
        ${check("spaceBlank","빈 줄 삭제",false)}</div>
    </div>
    <div id="spaceResult"></div>
    <div class="spaceLegend">${check("spaceMarks","공백 표시",true)}<small>· 스페이스　→ 탭　↵ 줄바꿈</small></div>
    <div class="dialogActions"><span id="spaceStatus" role="status"></span>${btn("hide","취소")}${action("commitPlugin","변경 적용")}</div>
  </section>`);
  const panel=$("spacePreview"),applyButton=panel.querySelector('[data-op="commitPlugin"]');
  let ticket=0,output=text;
  function draw(){
    let offset=0;
    if(output!==text)while(text[offset]===output[offset])offset++;
    else offset=Math.max(0,text.search(/\t|^ +|^\n/m));
    const start=Math.max(0,Math.min(offset-200,Math.max(text.length,output.length)-2000));
    const block=(title,value)=>{
      const excerpt=value.slice(start,start+2000);
      const body=$("spaceMarks").checked ? esc(excerpt).replace(/[ \t\n]/g,c=>
        '<span class="spaceMark">'+(c===" "?"·":c==="\t"?"→":"↵")+'</span>'+(c==="\n"?"\n":"")) : esc(excerpt);
      return `<section><h4>${title}<small>${previewLength(value)}</small></h4><pre class="output">${start?"…":""}${body||"내용 없음"}${start+2000<value.length?"…":""}</pre></section>`;
    };
    $("spaceResult").innerHTML='<div class="previewPair">'+block("변경 전",text)+block("변경 후",output)+'</div>'+
      (Math.max(text.length,output.length)>2000?'<small>최대 2,000자를 표시합니다. 변경은 대상 전체에 적용됩니다.</small>':"");
  }
  async function refresh(){
    const id=++ticket;
    pluginResult=null;
    applyButton.disabled=true;
    $("spaceStatus").textContent="미리보기 준비 중…";
    const steps=spaceSteps(item,{tabs:$("spaceTabs").checked,indent:$("spaceIndent").checked,blank:$("spaceBlank").checked});
    try{
      const {result}=await run({text,ops:steps});
      if(!panel.isConnected||ticket!==id)return;
      if(current!==d||d.rev!==rev||!selection.eq(d.state.selection)||!installed.includes(item)||item.disabled||get("noPlugins",false))
        throw Error("문서 또는 확장이 변경됐습니다. 다시 실행하세요.");
      output=result;
      draw();
      if(result===text){
        $("spaceStatus").textContent=steps.length>1?"선택한 조건에 맞는 공백이 없어요.":"연속된 스페이스가 없어요. 탭이나 빈 줄은 위에서 따로 선택하세요.";
        return;
      }
      $("spaceStatus").textContent=result.length?"변경할 내용을 확인하세요.":"선택한 범위의 내용이 모두 삭제됩니다.";
      pluginResult={d,rev,from,to,insert:result,steps};
      applyButton.disabled=false;
    }catch(e){
      if(panel.isConnected&&ticket===id){
        $("spaceResult").replaceChildren();
        $("spaceStatus").textContent=e.message;
      }
    }
  }
  $("spaceMarks").onchange=draw;
  panel.querySelector(".spaceOptions").onchange=refresh;
  refresh();
}
function previewError(e){
  if($("preparingPreview"))hide();
  error(e);
}
function preparingPreview(item){
  modal("변경 미리보기",'<section class="detailPage"><strong>'+esc(item.name)+'</strong><div id="preparingPreview" role="status">변경 내용을 확인하고 있어요…</div><div class="dialogActions">'+btn("hide","취소")+'</div></section>');
  return $("preparingPreview");
}
async function previewRanges(item,d,rev,selection,ranges,direct){
  if(ranges.length>100||ranges.reduce((n,r)=>n+r.to-r.from,0)>2000000)
    throw Error("한 번에 100곳, 합계 200만 자까지 선택하세요.");
  const changes=[],progress=preparingPreview(item);
  let total=0,index=0;
  for(const {from,to} of ranges){
    progress.textContent="선택 영역 확인 중 · "+(++index)+" / "+ranges.length;
    const {result}=await run({text:d.state.sliceDoc(from,to),ops:item.steps});
    if(!progress.isConnected)return;
    if(current!==d||rev!==d.rev||!selection.eq(d.state.selection)||(!direct&&drawer!=="plugins")||!runnable().includes(item))
      throw Error("문서 또는 선택이 바뀌었습니다. 다시 실행하세요.");
    if((total+=result.length)>2000000)throw Error("결과가 200만 자를 초과했습니다.");
    if(result!==d.state.sliceDoc(from,to))changes.push({from,to,insert:result});
  }
  if(!changes.length)return previewNotice(item,"변경할 내용이 없어요","선택한 영역마다 이미 같은 결과입니다.");
  modal("변경 미리보기",'<section class="detailPage previewPage"><strong>'+esc(item.name)+' · 선택한 '+ranges.length+'곳 중 '+changes.length+'곳 변경</strong><div class="rangeDiff">'+
    changeExamples({text:d.state.doc.toString(),changes})+'</div><div class="dialogActions">'+btn("hide","취소")+action("commitPlugin","변경 적용")+'</div></section>');
  pluginResult={d,rev,changes};
}
async function previewPlugin(item,scope,direct=false) {
  if (!item || item.disabled || get("noPlugins", false))
    throw Error("확장이 꺼져 있습니다. 확장 관리에서 켜 주세요.");
  const d=current, rev=d.rev, selection=d.state.selection, ranges=selection.ranges.filter(r=>!r.empty);
  if(selection.ranges.length>1&&!scope){
    modal("확장 적용 범위",'<section class="detailPage"><strong>'+esc(item.name)+'</strong>'+
      note(ranges.length?"선택한 영역을 각각 처리하거나 문서 전체를 처리할 수 있습니다.":"여러 커서에 선택된 글자가 없습니다. 문서 전체를 처리할지 확인하세요.")+
      '<div class="dialogActions">'+btn("hide","취소")+btn("scopeDocument","문서 전체 미리보기")+
      (ranges.length?action("scopeRanges","선택한 "+ranges.length+"곳 미리보기"):"")+'</div></section>');
    for(const button of $("modal").querySelectorAll('[data-op^="scope"]'))button.onclick=e=>{
      e.stopPropagation();
      if(current!==d||rev!==d.rev||!selection.eq(d.state.selection))return error(Error("선택이 변경되었습니다. 다시 실행하세요."));
      previewPlugin(item,button.dataset.op,direct).catch(previewError);
    };
    return;
  }
  if(scope==="scopeRanges"&&ranges.length>1)return previewRanges(item,d,rev,selection,ranges,direct);
  const m=scope==="scopeDocument"?EditorSelection.cursor(0):ranges[0]||selection.main,
    from=m.empty?0:m.from, to=m.empty?doc().length:m.to,
    text=d.state.sliceDoc(from,to);
  if (!text) return previewNotice(item,"문서가 비어 있어요","텍스트를 입력하거나 파일을 연 뒤 ‘실행’을 눌러 주세요.");
  if (text.length > 2000000) throw Error("200만 자 이하로 선택하세요.");
  if(isSpaceReducer(item))return previewSpaces(item,d,rev,m,from,to,text,selection);
  const progress=preparingPreview(item);
  const { result } = await run({ text, ops: item.steps });
  if (!progress.isConnected || (!direct&&drawer!=="plugins")) return;
  if (current!==d || d.rev!==rev || !selection.eq(d.state.selection) || !installed.includes(item) || item.disabled || get("noPlugins",false))
    throw Error("문서 또는 확장이 변경됐습니다. 다시 실행하세요.");
  if (text===result) return previewNotice(item,"변경할 내용이 없어요","이 확장을 적용해도 내용이 같습니다. 다른 텍스트를 선택해 보세요.");
  let offset=0;
  while (text[offset]===result[offset]) offset++;
  const start=Math.max(0,Math.min(offset-200,Math.max(text.length,result.length)-2000));
  const excerpt=value=>{
    const part=value.slice(start,start+2000);
    if (!part) return '<span class="dim">내용 없음</span>';
    return (start?"…":"")+esc(part)+(value.length>start+2000?"…":"");
  };
  const block=(label,value)=>`<section><h4>${label}<small>${previewLength(value)}</small></h4><pre class="output">${excerpt(value)}</pre></section>`;
  modal("변경 미리보기",`<section class="detailPage previewPage">
    <div class="productLine"><span class="detailIcon">${icon("plugins")}</span>
      <div><strong>${esc(item.name)}</strong><small>${esc(d.name)} · ${m.empty?"문서 전체":"선택한 텍스트"}</small></div></div>
    <div class="previewPair">${block("변경 전",text)}${block("변경 후",result)}</div>
    ${start || Math.max(text.length,result.length)>2000 ? '<small>첫 변경 위치 주변을 최대 2,000자까지 표시합니다. 적용하면 전체 대상이 바뀝니다.</small>':""}
    <div class="dialogActions">${btn("hide","취소")}${action("commitPlugin", "변경 적용")}</div></section>`);
  pluginResult = {d,rev,from,to,insert:result,steps:item.steps};
}
function toolsPane() {
  show(
    "external",
    "Mac 도구",
    native
      ? btn("revealFile", "Finder에서 보기", "open") +
          btn("openWith", "다른 앱에서 열기", "open") +
          btn("topmost", "항상 위 전환", "panel") +
          btn("mini", "작은 창 전환", "panel") +
          btn("printText", "선택 또는 본문 인쇄", "file") +
          "<hr><h4>프로그램 실행</h4>" +
          note(
            "실행할 프로그램에 전달할 값을 한 줄에 하나씩 입력하세요. {file}은 저장된 파일 경로, {line}은 현재 행입니다. 저장하지 않은 수정은 전달되지 않습니다.",
          ) +
          field(
            "실행 옵션과 전달 값",
            '<textarea id="toolArgs" rows="4" placeholder="--version">' +
              esc(toolArgs) +
              "</textarea>",
          ) +
          check("toolFolder", "작업 폴더 직접 선택", toolFolder) +
          btn("runTool", "실행 파일 선택 및 확인", "play") +
          btn("stopTool", "중지", "stop") +
          '<pre class="output" id="toolOutput">' +
          esc(toolOutput) +
          "</pre>"
      : note("Finder와 외부 프로그램은 현재 창에서 사용할 수 없습니다."),
    "확장과 실행",
  );
}

const actions = {
  reloadDisk: "디스크에서 다시 읽기",
  multiSelect: "같은 내용 찾아 선택",
  colorMarks: "색상으로 표시",
  checksum: "해시값 계산",
  docInfo: "문서 요약",
  moreTabs: "탭 정리와 색상",
  saveAll: "수정한 파일 모두 저장",
  saveCopy: "사본 저장",
  toggleLock: "현재 탭 읽기 전용 전환",
  lockAll: "모든 탭 읽기 전용 설정",
  unlockAll: "모든 탭 읽기 전용 해제",
  zoomIn: "확대",
  zoomOut: "축소",
  zoomReset: "기본 크기",
  toggleSpaces: "공백과 탭 표시",
  fullView: "전체 화면",
  blankAbove: "위에 빈 행 삽입",
  joinLines: "선택 행 합치기",
  maskText: "선택한 글자를 █로 바꾸기",
  insertTime: "날짜와 시간 삽입",
  workspaceTree:"파일 탐색기",
  "direction:rtl":"오른쪽에서 왼쪽으로",
  "direction:ltr":"왼쪽에서 오른쪽으로",
  copyNames: "모든 파일 이름 복사",
  prevBookmark: "이전 북마크",
  invertBookmarks: "북마크 반전",
  keepBookmarks: "북마크 없는 행 삭제",
};
const colorNames = ["파랑", "보라", "주황", "분홍", "하늘"];
const paint = StateEffect.define(),
  paintField = StateField.define({
    create: () => Decoration.none,
    update(value, tr) {
      value = value.map(tr.changes);
      for (const e of tr.effects)
        if (e.is(paint)) {
          const { color, ranges } = e.value;
          value = value.update({
            filter: (_, __, v) => color !== -1 && v.spec.color !== color,
            add: ranges.map((r) =>
              Decoration.mark({ class: "paint" + color, color }).range(
                r.from,
                r.to,
              ),
            ),
            sort: true,
          });
        }
      return value;
    },
    provide: (f) => EditorView.decorations.from(f),
  });
function chooseOccurrences(op) {
  const state = current.state,
    s = state.selection,
    r = s.main,
    word = r.empty ? state.wordAt(r.head) : r;
  if (!word) throw Error("찾을 글자를 드래그하거나 단어 안에 커서를 놓으세요.");
  if (op === "remove") {
    if (s.ranges.length > 1)
      v().dispatch({
        selection: EditorSelection.create(s.ranges.filter((x) => x !== r)),
      });
    else toast("한 곳만 선택되어 있어요. 본문을 클릭하면 선택이 해제됩니다.");
    return;
  }
  const hits = occurrences(
    doc().toString(),
    state.sliceDoc(word.from, word.to),
    $("multiCase").checked,
    $("multiWord").checked,
  );
  const selected = s.ranges.filter((x) => !x.empty);
  let next = hits;
  if (op !== "all") {
    const free = hits.filter(
      (h) => !selected.some((x) => h.from < x.to && h.to > x.from),
    );
    const hit = r.empty ? word : free.find((x) => x.from >= r.to) || free[0];
    if (!hit) return toast("더 선택할 항목이 없습니다.");
    next = [...selected.filter((x) => op !== "skip" || x !== r), hit];
  }
  if (!next.length) throw Error("일치하는 내용이 없습니다. 대소문자와 단어 단위 설정을 확인하세요.");
  v().dispatch({
    selection: EditorSelection.create(
      next.map((x) => EditorSelection.range(x.from, x.to)),
      next.length - 1,
    ),
    scrollIntoView: true,
  });
  v().focus();
}
function markColor(op,slot) {
  const state = current.state,
    m = state.selection.main,
    color = slot ?? $("colorSlot").selectedIndex;
  if (["prev", "next"].includes(op)) {
    const positions = [];
    state.field(paintField).between(0, doc().length, (from, to, d) => {
      if (d.spec.color === color) positions.push({ from, to });
    });
    positions.sort((a, b) => a.from - b.from);
    if (op === "prev") positions.reverse();
    const h =
      positions.find((x) =>
        op === "prev" ? x.from < m.head : x.from >= m.head && x.from!==m.from,
      ) || positions[0];
    if (h)
      v().dispatch({
        selection: op==="prev"?{anchor:h.to,head:h.from}:{anchor:h.from,head:h.to},
        scrollIntoView: true,
      });
    return;
  }
  if (m.empty && (op === "all" || op === "one"))
    throw Error("먼저 표시할 범위를 선택하세요.");
  const ranges =
    op === "all"
      ? occurrences(doc().toString(), state.sliceDoc(m.from, m.to), true, false)
      : op === "one"
        ? [m]
        : [];
  v().dispatch({
    effects: paint.of({ color: op === "clearAll" ? -1 : color, ranges }),
  });
}
function handleTabs(op) {
  const node = activeLeaf(),
    ids = node.tabs
      .slice()
      .sort((a, b) => Number(!!byID(b).pin) - Number(!!byID(a).pin)),
    i = ids.indexOf(current.id);
  if (op.startsWith("color")) {
    current.color = +op.slice(5)===5 ? -1 : Number(op.slice(5));
    tabs();
    return;
  }
  if (["left", "right", "others", "unpinned", "clean", "all"].includes(op)) {
    const group =
      op === "left"
        ? ids.slice(0, i).map(byID)
        : op === "right"
          ? ids.slice(i + 1).map(byID)
          : [...docs];
    return closeGroup(group.filter(d=>
        op === "all" ||
        (!d.pin &&
          (op === "unpinned" || op==="clean" || d !== current) &&
          (op !== "clean" || !d.dirty))));
  }
  const result = tabOrder(ids, current.id, op, (x) => byID(x).pin);
  if (result.ids !== ids) {
    node.tabs = result.ids;
    tabs();
  } else if (current.id !== result.id) switchTo(byID(result.id));
}
let queueSave = [];
async function saveFollowing() {
  const d = queueSave.shift();
  if (!d) return;
  if (!docs.includes(d) || !d.dirty) return saveFollowing();
  switchTo(d);
  try {
    if (await saveFormatted() === false) {
      queueSave = [];
      return;
    }
    if (!native) saveFollowing();
  } catch (e) {
    queueSave = [];
    error(e);
  }
}

const clipJobs = new Map();
const macOps = {
  workspace: "이 파일의 폴더를 작업 공간으로",
  terminal: "Terminal에서 폴더 열기",
  powershell: "PowerShell에서 폴더 열기",
  viewer: "기본 앱으로 보기",
  renameFile: "파일 이름 변경",
  trashFile: "휴지통으로 이동",
  filePath: "전체 경로 복사",
  parentPath: "상위 폴더 경로 복사",
  allPaths: "열린 파일 경로 모두 복사",
  selectedOpen: "선택한 경로의 파일 열기",
  selectedShow: "선택 경로 Finder 표시",
  firefox: "Firefox에서 보기",
  chrome: "Chrome에서 보기",
  edge: "Edge에서 보기",
  safari: "Safari에서 보기",
  udlFolder: "사용자 언어 폴더",
  quit: "Quire 종료",
  printNow: "기본 프린터로 바로 인쇄",
  printText: "인쇄",
  mini: "작은 창",
  revealFile: "Finder에서 권한 확인",
};
function versions() {
  const rc=APP_VERSION.includes("-rc.");
  modal("Quire 정보 및 업데이트", `<section class="detailPage">
    <div class="productLine"><img alt="" width="56" height="56" src="data:image/svg+xml,${encodeURIComponent(APP_ICON)}">
      <div><strong>Quire ${APP_VERSION}</strong><small>현재 버전 · 빌드 ${APP_BUILD} · ${rc?"출시 후보":"정식 버전"}</small></div></div>
    <div class="releaseStatus" role="status" aria-live="polite"><strong id="releaseTitle"></strong><span id="releaseInfo"></span></div>
    <div class="dialogActions">${btn("site:updatePage","전체 릴리스")}${btn("checkReleases","다시 확인","refresh")}</div>
  </section>`);
  checkReleases();
}
async function checkReleases() {
  const title=$("releaseTitle"),info=$("releaseInfo"),check=$("modal").querySelector('[data-op="checkReleases"]');
  if (!title || !check || check.disabled) return;
  check.disabled=true;
  title.textContent="새 버전을 확인하고 있어요";
  info.textContent=APP_VERSION.includes("-rc.")?"GitHub에서 정식 버전과 출시 후보를 확인합니다.":"GitHub에서 정식 버전만 확인합니다.";
  try {
    const result=releaseStatus(APP_VERSION,JSON.parse(await requestResource(native,"releases")));
    if (!title.isConnected) return;
    title.textContent=!result ? "설치할 수 있는 버전을 찾지 못했어요" :
      result.order>0 ? "새 버전 "+result.version+"을 사용할 수 있어요" :
      result.order===0 ? "최신 버전을 사용하고 있어요" : "공개된 버전보다 새 빌드입니다";
    info.textContent=result ? "최근 공개 버전 "+result.version+" · "+new Date().toLocaleString("ko-KR")+" 확인" :
      "전체 릴리스에서 Mac용 파일을 확인해 주세요.";
    if (result?.order>0) {
      const link=document.createElement("button");
      link.className="primary";
      link.textContent="새 버전 다운로드 페이지 열기";
      link.onclick=()=>visit(webLinks.updatePage[1]+"/tag/v"+result.version);
      info.append(link);
    }
  } catch {
    title.textContent="업데이트를 확인하지 못했어요";
    info.textContent=native?"인터넷 연결을 확인한 뒤 다시 시도하거나 전체 릴리스를 열어 주세요.":"Mac 기본 창에서 확인하거나 전체 릴리스를 열어 주세요.";
  } finally {check.disabled=false}
}

const webLinks = {
  forum: [
    "문의와 문제 보고",
    "https://github.com/Polar-Little-Lab/Quire/issues",
  ],
  udlSite: [
    "사용자 언어 모음",
    "https://github.com/notepad-plus-plus/userDefinedLanguages",
  ],
  updatePage: [
    "GitHub 릴리스 열기",
    "https://github.com/Polar-Little-Lab/Quire/releases",
  ],
};
function visit(value) {
  if (native) native.postMessage({ op: "web", value });
  else if (confirm("브라우저로 열까요?\n" + value))
    window.open(value, "_blank", "noopener,noreferrer");
}
function codepoints(s) {
  let n = 0;
  for (const ch of s) n++;
  return n;
}
function documentStats(s, enc, eol, lines) {
  const words = /[\p{L}\p{N}\p{M}_]+/gu;
  let count = 0, bytes = null;
  while (words.test(s)) count++;
  try { bytes = encode(s, enc, eol).length; } catch { /* mixed EOL or unrepresentable text */ }
  return { words: count, chars: codepoints(s) - (lines - 1), bytes };
}
function selectedText() {
  const r = current.state.selection.main;
  return current.state.sliceDoc(r.from, r.to);
}
function clipJob() {
  const id = ++taskSerial;
  clipJobs.set(id, {
    d: current,
    rev: current.rev,
    r: current.state.selection.main,
  });
  setTimeout(() => clipJobs.delete(id), 30000);
  return id;
}
function finishClip(p) {
  const job = clipJobs.get(p.id);
  clipJobs.delete(p.id);
  if (!job || current !== job.d || job.rev !== current.rev)
    throw Error("문서가 변경되었습니다.");
  let text = p.text ?? "";
  if (p.mode === "marks") {
    const lines = current.state.field(marks).map((pos) => doc().lineAt(pos));
    change(lines.map((l) => ({ from: l.from, to: l.to, insert: text })));
    return;
  }
  if (p.mode === "binary") {
    if (!p.data) throw Error("바이너리 클립보드가 아닙니다.");
    const bytes = un64(p.data);
    text = decode(bytes, current.enc).text;
    const check = encode(text, current.enc, current.eol);
    if (bytes.length !== check.length || !check.every((x, i) => x === bytes[i]))
      throw Error("현재 형식에서 원본 바이트를 보존할 수 없습니다.");
  }
  change({
    from: job.r.from,
    to: job.r.to,
    insert: p.mode === "cut" ? "" : text,
  });
}
async function pasteContent(mode) {
  const id = clipJob();
  if (native) {
    native.postMessage({ op: "readClip", id, mode });
    return;
  }
  if (mode === "binary")
    return finishClip({ id, mode, data: window.quireBytes });
  if (mode === "text" || mode === "marks")
    return finishClip({ id, mode, text: await navigator.clipboard.readText() });
  for (const item of await navigator.clipboard.read()) {
    const type = item.types.find((x) => x.endsWith("/" + mode));
    if (type) {
      finishClip({ id, mode, text: await (await item.getType(type)).text() });
      return;
    }
  }
  throw Error("클립보드에 해당 형식이 없습니다.");
}
function refData(ref) {
  const id = ++taskSerial;
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      ranges.delete(id);
      reject(Error("읽기 시간 초과"));
    }, 30000);
    ranges.set(id, (msg) => {
      clearTimeout(t);
      ranges.delete(id);
      msg.error ? reject(Error(msg.error)) : resolve(un64(msg.data));
    });
    native.postMessage({ op: "refRead", token: ref, id });
  });
}
function macEvent(p) {
 if(p.op==="independent"){
  if(!p.ok)throw Error("독립 창을 시작하지 못했습니다. 원래 탭을 유지합니다.")
  const d=docs.find(x=>p.token===(x.token||x.page?.token))
  if(d&&p.move&&!d.dirty&&p.rev===d.rev&&watching!==d&&floating?.d!==d&&!d.page?.edit&&!saves.size)closeDoc(d,true)
  return true
 }
 if(p.op==="diskHistory"){
  const panel=$("diskHistory")
  if(panel){
    const active=panel.contains(document.activeElement)?document.activeElement:null;
    const focusLimit=active?.id==="diskLimit",focusSwitch=active?.dataset.op==="toggleDisk";
    panel.paths=p.paths
    panel.innerHTML=recoverySwitch("toggleDisk","최근 파일 기록",p.enabled)+
      (p.enabled?field("목록에 보관할 파일 수",select("diskLimit",["5","10","20","30","50"],String(p.limit||20)))+
       note("이 Mac에 파일 경로를 기록합니다. 끄면 경로 목록이 지워집니다.")+
       (p.paths.length?p.paths.map((path,i)=>{
         const slash=path.lastIndexOf("/");
         return btn("openDisk:"+i,"<span>"+esc(path.slice(slash+1))+"<small>"+esc(path.slice(0,slash)||"/")+"</small></span>","file","pathRow",path);
       }).join("")+
         btn("clearDisk","최근 파일 목록 지우기","","danger"):note("최근 파일이 없습니다.")):
         note("원본 파일의 위치를 기록하지 않습니다."));
    if($("diskLimit"))$("diskLimit").onchange=e=>{
      const limit=Number(e.target.value);
      if(limit<p.paths.length&&!confirm("최근 파일을 "+limit+"개만 남기고 오래된 경로를 목록에서 지울까요? 원본은 유지됩니다.")){
        e.target.value=String(p.limit||20);
        return;
      }
      native.postMessage({op:"diskLimit",limit});
    };
    if(focusSwitch||focusLimit)(focusLimit&&$("diskLimit")||panel.querySelector("button"))?.focus({preventScroll:true});
  }
  return true
 }
 if(p.op==="directoryInfo"){
  if($("folderStatus")){$("folderStatus").innerHTML=note("기본 폴더 · "+esc(p.start))+note("백업 위치 · "+esc(p.backup));$("backupCount").value=p.count}
  return true
 }
 if(p.op==="fileTimes"){
  const changed=docs.filter(d=>d!==watching&&d.modified&&p.items.some(x=>x.token===(d.token||d.page?.token)&&x.modified!==d.modified))
  if(changed.length)show("externalChanges","외부 파일 변경",note("수정 시각이 바뀌었거나 원본을 찾을 수 없습니다. 탭 내용은 유지합니다. 문서를 선택한 뒤 디스크에서 다시 읽기를 사용하세요.")+changed.map(d=>btn("tab:"+d.id,esc(d.name),"file")).join(""))
  return true
 }
  if (p.op === "workspaceReport") {
    plans = [];
    planSign = "";
    show(
      "report",
      "파일별 저장 결과",
      note("다시 변경하려면 새로 검색하세요.") +
        p.items
          .map((r) => "<p>" + esc(r.name) + "<br>" + esc(r.status) + "</p>")
          .join("") +
        btn("showBackups", "백업 폴더 열기"),
    );
    return true;
  }
  if (p.op === "clip") {
    finishClip(p);
    return true;
  }
  if (p.op === "workspace") {
    folderFiles = p.items;
    workspacePath=p.root||""
    ++batchToken;planSign=""
    if(folderMode==="search"&&drawer==="folder"){look();usePickedFolder();return true}
    pref.side = true;
    openedBranches.clear();
    look();
    if(drawer==="workspaceTree"){closeDrawer();go("workspaceTree")}
    toast("작업 공간 " + folderFiles.length + "개 · 최대 3,000개");
    return true;
  }
  if (["renamed", "trashed"].includes(p.op)) {
    const d = docs.find((x) => x.token === p.token);
    if (d) {
      if (p.op === "renamed") {
        d.name = p.name;
        d.path = p.path;
      } else {
        delete d.token;
        delete d.path;
        d.dirty = true;
        toast("휴지통으로 이동했습니다. 탭에는 사본이 남습니다.");
      }
      d.rev++;
      tabs();
      refreshFloat(d);
    }
    return true;
  }
  return false;
}
function macAction(op) {
  if (!native) throw Error("Mac 앱에서 실행하세요.");
  if (current === watching || saves.size)
    throw Error("추적이나 저장이 끝난 뒤 사용하세요.");
  const msg = {
    op,
    token: current.token || current.page?.token || "",
    value: selectedText(),
    tokens: docs.map((x) => x.token || x.page?.token).filter(Boolean),
  };
  if (op === "renameFile") {
    msg.value = prompt("새 파일 이름", current.name);
    if (!msg.value) return;
  }
  if (
    ["viewer", "firefox", "chrome", "safari", "edge"].includes(op) &&
    current.dirty
  )
    throw Error("디스크 파일을 먼저 저장하세요.");
  if (op === "printNow") {
    if (confirm("기본 프린터로 문서 전체를 인쇄할까요?"))
      native.postMessage({
        op: "printText",
        direct: true,
        text: doc().toString(),
      });
    return;
  }
  if (["printText", "mini", "revealFile"].includes(op)) return go(op);
  native.postMessage(msg);
}

let projects = get("projectPanels", [[], [], []]),
  panelIndex = 0;
const projectNames=get("projectNames",[]);
const projectName=i=>projectNames[i]||"프로젝트 "+(i+1);
const projectId = (x) => (x.projectKey ??= crypto.randomUUID());
function resolveProject(r) {
  return (
    docs.find(
      (d) =>
        d.projectKey === r.id ||
        d.file?.projectKey === r.id ||
        (r.path && r.path === d.path),
    ) || folderFiles.find((f) => f.projectKey === r.id || (r.path&&f.path===r.path))
  );
}
function projectSources(i) {
  const all = projects[i].map(resolveProject);
  if (all.includes(undefined))
    throw Error(
      projectName(i)+"에서 연결이 끊긴 파일을 다시 연결하거나 목록에서 빼세요.",
    );
  return [...new Map(all.map((x) => [x.path || x.file || x, x])).values()];
}
function projectPanel(i) {
  panelIndex = i;
  const rows = projects[i],
    groups = [...new Set(rows.map((r) => r.group))];
  show(
    "project",
    esc(projectName(i)),
    '<div class="row">' +
      [1, 2, 3]
        .map((n) => btn("project" + n, "패널 " + n, n === i + 1 ? "check" : ""))
        .join("") +
      "</div>" +
      '<form id="projectTitle"><label for="projectName">프로젝트 이름</label>'+
      '<input id="projectName" maxlength="28" placeholder="프로젝트 '+(i+1)+'" value="'+esc(projectNames[i]||"")+'"><button type="submit">저장</button></form>'+
      note(rows.length?"파일 "+rows.length+"개 · 목록에서 빼도 원본은 남습니다.":"함께 검색할 파일을 추가하세요. 서로 다른 폴더의 파일도 묶을 수 있습니다.")+
      note("이름과 파일 경로는 이 Mac에 암호화 없이 보관합니다.")+
      field(
        "가상 폴더",
        '<input id="projectGroup" maxlength="80" value="기본">',
      ) +
      btn("projectAdd", "현재 탭 추가", "new") +
      btn("projectFolder", "선택한 작업 폴더 전체 추가", "open") +
      (rows.length?btn("projectSearch", "이 프로젝트에서 찾기", "find"):"") +
      groups
        .map(
          (g) =>
            "<h4>" +
            esc(g) +
            "</h4>" +
            rows
              .map((r, j) =>
                r.group !== g
                  ? ""
                  : '<div class="row">' +
                    (resolveProject(r)
                      ? btn("projectOpen:" + j, esc(r.name), "file")
                      : btn("projectLink:" + j, esc(r.name) + " · 재연결")) +
                    btn("projectRemove:" + j, "", "x", "end", "참조 제거") +
                    "</div>",
              )
              .join(""),
        )
        .join(""),
    "프로젝트와 설정",
  );
  $("projectTitle").onsubmit=e=>{
    e.preventDefault();
    const name=$("projectName").value.trim().replace(/\s+/g," ");
    if(projects.some((_,j)=>i!==j&&projectName(j)===(name||"프로젝트 "+(i+1))))
      return toast("다른 패널에서 사용 중인 이름입니다.");
    projectNames[i]=name;
    set("projectNames",projectNames);
    projectPanel(i);
    $("projectName").focus();
  };
}
function projectAction(k, arg) {
  const rows = projects[panelIndex],
    row = rows[+arg],
    group = $("projectGroup").value.trim() || "기본";
  const ref = (x) => ({
    group,
    name: x.name,
    path: x.path || "",
    id: projectId(x.file || x),
  });
  if (k === "projectOpen") {
    const x = resolveProject(row);
    if (!x) throw Error("참조가 끊겼습니다.");
    return docs.includes(x)
      ? switchTo(x)
      : go("treefile:" + folderFiles.indexOf(x));
  }
  if (k === "projectRemove") rows.splice(+arg, 1);
  else if (k === "projectLink") {
    if (!confirm(row.name + " 참조를 " + current.name + " 탭으로 연결할까요?"))
      return;
    rows[+arg] = { ...ref(current), group: row.group };
  } else {
    const items = k === "projectAdd" ? [current] : folderFiles;
    if (!items.length) throw Error("먼저 작업 폴더를 선택하세요.");
    const ids = new Set(rows.map((r) => r.path || r.id));
    for (const x of items) {
      const r = ref(x),
        key = r.path || r.id;
      if (!ids.has(key)) {
        rows.push(r);
        ids.add(key);
      }
    }
  }
  set("projectPanels", projects);
  projectPanel(panelIndex);
}
const contextOptions = {
  find: "찾기",
  replace: "바꾸기",
  marks: "북마크",
  col: "열 편집",
  clipboardPanel: "클립보드",
  format: "인코딩",
  webSearch: "웹 검색",
  stampLong: "날짜 삽입",
  callTip: "함수 힌트",
};
const palette = { kw: "키워드", str: "문자열", num: "숫자" };
function safeOptions(o) {
  if (!o || typeof o !== "object" || o.version !== 1)
    throw Error("Quire 설정 파일이 아닙니다.");
  const clean = { version: 1, colors: {}, indent: {}, menu: [], tokens: {} };
  for (const [name, dict] of Object.entries(o.tokens || {})) {
    if (!Object.hasOwn(langs, name) || name === "__proto__")
      throw Error("알 수 없는 언어입니다.");
    const result = {};
    for (const [kind, entry] of Object.entries(dict)) {
      if (
        !Object.hasOwn(palette, kind) ||
        !["기본", "굵게", "기울임", "고정폭", "명조"].includes(entry.font) ||
        ![entry.fg, entry.bg].every(
          (v) => typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v),
        )
      )
        throw Error("이 구문에는 해당 서식을 적용할 수 없습니다.");
      result[kind] = { fg: entry.fg, bg: entry.bg, font: entry.font };
    }
    clean.tokens[name] = result;
  }
  for (const [k, v] of Object.entries(o.colors || {})) {
    if (
      !Object.hasOwn(palette, k) ||
      typeof v !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(v)
    )
      throw Error("강조 색상을 확인하세요.");
    clean.colors[k] = v;
  }
  clean.languagePairs={}
  for(const [key,value] of Object.entries(o.languagePairs||{})){
    if(!Object.hasOwn(langs,key)||typeof value!=="boolean")throw Error("언어별 자동 닫기 설정 오류")
    clean.languagePairs[key]=value
  }
  for (const [k, v] of Object.entries(o.indent || {})) {
    if (!Object.hasOwn(langs, k) || ![1, 2, 3, 4, 6, 8].includes(v))
      throw Error("언어 또는 들여쓰기 값 오류");
    clean.indent[k] = v;
  }
  for (const k of o.menu || []) {
    if (typeof k !== "string" || !Object.hasOwn(contextOptions, k))
      throw Error("허용되지 않은 메뉴입니다.");
    if (!clean.menu.includes(k)) clean.menu.push(k);
  }
  for (const k of ["pairs", "brackets", "selection", "tags"]) clean[k] = !!o[k];
  if (
    !Number.isInteger(o.margin) ||
    o.margin < 0 ||
    o.margin > 80 ||
    !Number.isInteger(o.ruler) ||
    o.ruler < 0 ||
    o.ruler > 300
  )
    throw Error("여백 또는 기준선 범위를 확인하세요.");
  return { ...clean, margin: o.margin, ruler: o.ruler };
}
const baseOptions = {
  tokens: {},
  version: 1,
  colors: {},
  indent: {},
  menu: [],
  tags: true,
  pairs: false,
  selection: true,
  brackets: true,
  margin: 0,
  ruler: 0,
};
let options = baseOptions;
function applyColors() {
  for (const k in palette)
    document.body.style.setProperty("--" + k, options.colors[k] || "");
}

function systemPanel(){
 show("systemPanel","파일·검색·성능 설정",
 check("tabBelow","편집기 아래에 탭 표시",!!pref.tabBelow)+
 check("externalNotice","Quire로 돌아올 때 파일 변경 알림",pref.externalNotice!==false)+
 field("언어 분석 한도 (백만 자)",select("analysisLimit",[1,2,4,8,16],pref.analysisLimit||4))+
 field("단어에 포함할 기호",'<input maxlength="20" id="wordChars" value="'+esc(pref.wordChars||"")+'">')+
 field("검색 기록 한도 (0은 기록 안 함)",select("historyCap",[0,5,10,20,50],pref.historyCap||0))+
 note("검색어는 기기에 평문으로 보관됩니다. 0으로 변경하면 검색 기록을 지웁니다.")+
 action("systemSave","적용")+
 (native?'<h4>폴더 및 백업</h4><div id="folderStatus"></div>'+btn("chooseDirectory:start","기본 폴더 선택")+btn("resetDirectory:start","최근 사용 폴더로")+btn("chooseDirectory:backup","백업 폴더 선택")+btn("resetDirectory:backup","백업 폴더 초기화")+field("파일별 버전 백업 한도 (0은 무제한)",'<input type="number" id="backupCount" min="0" max="500">')+btn("backupLimit","보관 한도 적용"):""))
 native?.postMessage({op:"directoryInfo"})
}
window.addEventListener("focus",()=>{
 if(!native||!sessionReady||pref.externalNotice===false||saves.size)return
 const tokens=docs.filter(d=>d!==watching&&d.modified).map(d=>d.token||d.page?.token).filter(Boolean)
 if(tokens.length)native.postMessage({op:"fileTimes",tokens})
})
function queryLog(){
 return pref.historyCap?get("queries",[]).filter(x=>typeof x==="string").slice(0,pref.historyCap):[]
}
function logSearch(){
 if(!pref.historyCap||!query.find||query.find.length>4096)return
 set("queries",[query.find,...queryLog().filter(q=>q!==query.find)].slice(0,pref.historyCap))
}


function advancedPanel() {
  show(
    "advanced",
    "편집 환경 설정",
    field(
      current.lang + " · 들여쓰기",
      select(
        "advIndent",
        ["기본", 1, 2, 3, 4, 6, 8],
        options.indent[current.lang] || "기본",
      ),
    ) +
      field(
        "왼쪽 여백 (0~80 px)",
        '<input type="number" id="advMargin" value="' + options.margin + '">',
      ) +
      field(
        "세로 기준선 (0 끄기 · 최대 300열)",
        '<input type="number" id="advRuler" value="' + options.ruler + '">',
      ) +
      field(esc(current.lang)+" · 자동 닫기",select("languagePairs",["공통 설정","사용","사용 안 함"],options.languagePairs?.[current.lang]===undefined?"공통 설정":options.languagePairs[current.lang]?"사용":"사용 안 함"))+check("advTags", "HTML·XML 짝 태그 강조", options.tags) +
      check("advPairs", "괄호·따옴표 자동 닫기", options.pairs) +
      check("advBrackets", "짝 괄호 강조", options.brackets) +
      check("advSelection", "같은 선택어 강조", options.selection) +
      btn("tokenStyle", esc(current.lang) + " · 구문별 서식") +
      "<h4>공통 구문 색상</h4>" +
      Object.entries(palette)
        .map(([k, v]) =>
          field(
            v,
            '<input type="color" id="color' +
              k +
              '" value="' +
              getComputedStyle(document.body)
                .getPropertyValue("--" + k)
                .trim() +
              '">',
          ),
        )
        .join("") +
      "<h4>편집기 우클릭 메뉴</h4>" +
      note(
        "하나도 선택하지 않으면 기본 메뉴를 사용합니다. Shift 키를 누르면 기본 메뉴가 열립니다.",
      ) +
      '<div class="duo">' +
      [...new Set([...options.menu, ...Object.keys(contextOptions)])]
        .map((k) =>
          check("ctx" + k, contextOptions[k], options.menu.includes(k)),
        )
        .join("") +
      "</div>" +
      btn("systemPanel","파일·검색·성능 설정")+btn("ctxOrder", "적용한 우클릭 메뉴 순서 변경") +
      action("advSave", "적용") +
      btn("advReset", "초기화") +
      note(
        "적용된 편집 환경만 JSON으로 저장합니다. 문서·경로·검색어는 포함하지 않습니다.",
      ) +
      btn("advExport", "설정 내보내기") +check("selectImport","JSON에서 가져올 항목 직접 선택",false)+
      field(
        "설정·테마 XML 가져오기 또는 shortcuts.xml 검사",
        '<input type="file" id="advFile" accept=".json,.xml">',
      ),
  );
  $("advFile").onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 1024 * 1024) throw Error("1 MiB 이하 파일만 가능합니다.");
      const data = await file.text();
      if (/\.xml$/i.test(file.name)) {
        const xml=parseSettings(data)
        if(xml.querySelector("UserLang")){
          const {item,warnings}=readLanguage(xml)
          userLang(item.name,item,warnings);return
        }
        if(xml.querySelector("LexerType")){
          const {tokens,count,skipped}=readStyles(xml,langs,options)
          const next=safeOptions({...options,tokens})
          if(confirm("언어별 서식 "+count+"개 적용 · 생략 "+skipped+"개. 키워드·문자열·숫자의 색과 굵게 또는 기울임만 적용합니다. 계속할까요?"))applyOptions(next)
          return
        }
        if(!xml.querySelector("InternalCommands,Macros,UserDefinedCommands,PluginCommands,ScintillaKeys,[Key]"))throw Error("지원하지 않는 XML 문서입니다.")
        const seen = new Set();
        for (const el of xml.querySelectorAll("[Key]")) {
          const key = el.getAttribute("Key");
          if (!/^\d+$/.test(key) || +key > 255) throw Error("잘못된 키 코드");
          if (+key === 0) continue;
          const sig = ["Key", "Ctrl", "Alt", "Shift"]
            .map((n) => el.getAttribute(n) || "no")
            .join("/");
          if (seen.has(sig)) throw Error("중복 단축키 " + sig);
          seen.add(sig);
        }
        return toast(await checkShortcuts(await file.arrayBuffer(),seen.size));
      }
      const next = safeOptions(JSON.parse(data));
      const diffs = Object.keys(next).filter(
        (k) => JSON.stringify(next[k]) !== JSON.stringify(options[k]),
      );
      if (!diffs.length) return toast("현재 설정과 같습니다.");
      if($("selectImport")?.checked){
        const labels={menu:"우클릭 메뉴",indent:"들여쓰기",tokens:"구문별 서식",colors:"구문 색상",pairs:"괄호 닫기",tags:"태그",selection:"선택 강조",brackets:"괄호 강조",margin:"여백",ruler:"기준선",languagePairs:"언어별 괄호"}
        modal("가져올 항목 선택",'<div class="inside">'+diffs.map(k=>check("imp_"+k,labels[k]||k,false)+note(esc(JSON.stringify(options[k])+" → "+JSON.stringify(next[k])))).join("")+action("importSelected","선택한 설정 적용")+'</div>')
        $("modal").selectedOptions={next,diffs};return
      }
      if (
        confirm(
          "변경할 항목\n" +
            diffs
              .map(
                (k) =>
                  k +
                  "  " +
                  JSON.stringify(options[k]) +
                  " → " +
                  JSON.stringify(next[k]),
              )
              .join("\n"),
        )
      )
        applyOptions(next);
    } catch (e) {
      error(e);
    }
  };
}
function applyOptions(o) {
  options = safeOptions(o);
  set("advanced", options);
  applyColors();
  look();
  advancedPanel();
}
function readOptions() {
  const indent = { ...options.indent },
    colors = { ...options.colors };
  if (+$("advIndent").value) indent[current.lang] = +$("advIndent").value;
  else delete indent[current.lang];
  for (const k in palette)
    if (
      $("color" + k).value !==
      getComputedStyle(document.body)
        .getPropertyValue("--" + k)
        .trim()
        .toLowerCase()
    )
      colors[k] = $("color" + k).value;
  const languagePairs={...options.languagePairs}
  if(!$("languagePairs").selectedIndex)delete languagePairs[current.lang]
  else languagePairs[current.lang]=$("languagePairs").selectedIndex===1
  applyOptions({
    version: 1,languagePairs,
    colors,
    tokens: options.tokens,
    indent,
    margin: +$("advMargin").value,
    ruler: +$("advRuler").value,
    menu: [
      ...new Set([...options.menu, ...Object.keys(contextOptions)]),
    ].filter((k) => $("ctx" + k).checked),
    tags: $("advTags").checked,
    pairs: $("advPairs").checked,
    brackets: $("advBrackets").checked,
    selection: $("advSelection").checked,
  });
}
function exportOptions() {
  const json = JSON.stringify(options, null, 2);
  if (native) return native.postMessage({ op: "saveConfig", json });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = "Quire-settings.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
document.addEventListener("contextmenu", (e) => {
  if ((!options.menu.length&&!runnable().length) || e.shiftKey || !e.target.closest(".cm-content"))
    return;
  e.preventDefault();
  const i = views.findIndex((x) => x.view.dom.contains(e.target));
  if (i >= 0) views[i].view.focus();
  modal(
    "편집",
    '<div class="editContext">'+(options.menu.length?options.menu.map((k) => btn("menu:" + k, contextOptions[k])).join(""):
      btn("menu:copyText","복사")+btn("menu:cutText","잘라내기")+btn("menu:pasteText","붙여넣기")+btn("menu:EDIT_SELECTALL","모두 선택"))+'</div>'+
      (runnable().length?'<div class="contextExtensions"><strong>확장 실행</strong>'+runnable().map(item=>btn("menu:ext_"+item.id,esc(item.name),"play")).join("")+'</div>':""),
  );
});

const moreOps = {systemPanel:"파일·검색·성능 설정",incrementalFind:"입력 즉시 찾기",
  VIEW_GOTO_START: "현재 탭 맨 앞으로",
  VIEW_GOTO_END: "현재 탭 맨 뒤로",
  project1: "프로젝트 패널 1",
  project2: "프로젝트 패널 2",
  project3: "프로젝트 패널 3",
  advanced: "편집 환경 · 구문 색상 · 설정 이전",
  clipboardPanel: "클립보드 형식",
  nameCopy: "파일 이름 복사",
  webSearch: "선택 영역 웹 검색",
  searchSite: "웹 검색 사이트",
  nativePanel: "파일과 시스템",
  versions: "Quire 정보 및 업데이트 확인",
  support: "도움말 및 진단",
  results: "검색 결과 목록",
  resultNextHit: "다음 검색 결과",
  resultPrevHit: "이전 검색 결과",
  selNext: "선택한 내용으로 다음 찾기",
  selPrev: "선택한 내용으로 이전 찾기",
  volatileNext: "검색어를 유지하고 다음 찾기",
  volatilePrev: "검색어를 유지하고 이전 찾기",
  rangeChar: "문자 범위 찾기",
  changedNext: "다음 수정 위치",
  changedPrev: "이전 수정 위치",
  changedClear: "수정 위치 기록 지우기",
  copyPaint: "색상 표시 복사",
  markSearch:"검색 결과 표시",
  copyFound: "검색 결과 텍스트 복사",
  cutMarks: "북마크 행 잘라내기",
  pasteMarks: "북마크 행 붙여넣기",
  switches: "공백·줄바꿈·들여쓰기 표시",
  folds: "단계별 접기 · 행 숨김",
  mini:"작은 메모 창",topmost:"항상 위",
  focusMode: "집중 모드",
  syncOptions: "분할 창 동기화",
  orderTabs: "창 정렬 및 최근 탭",
  recentTab: "직전 탭으로",
  otherView: "다른 영역으로 이동",
  cloneOther: "다른 영역에 복제",
  switchView: "다음 영역으로 전환",
  instanceMove:"저장한 파일을 독립 창으로 이동",
  instanceCopy:"저장한 파일을 독립 창에서 다시 열기",
  moveWindow: "동기화 창으로 이동",
  functionComplete:"함수 이름 자동 완성",
  typeMode: "덮어쓰기 전환",
  virtualSpace: "줄 끝 너머로 커서 이동 전환",
  callTip: "함수 매개변수 힌트",
  pathHint: "경로 자동 완성",
  charPanel: "문자표",
  stamp: "사용자 날짜와 시간",
  stampLong: "긴 날짜와 시간",
  startSelect: "선택 시작 · 종료",
  startColumn: "직사각 선택 시작 · 종료",
  toggleComment2: "주석 전환",
  eolLF: "줄바꿈 형식 변경 · LF",
  eolCR: "줄바꿈 형식 변경 · CR",
  eolCRLF: "줄바꿈 형식 변경 · CRLF",
};
let beforeSelect,
  recency = [],
  changeList = new WeakMap(),
  syncX = false,
  syncZoom = false,
  modeOverwrite = false,
  virtual = false,
  virtualCount = 0;
function historyEdit(d, u) {
  const arr = (changeList.get(d) || []).map((n) => u.changes.mapPos(n, 1));
  u.changes.iterChangedRanges((a, b, c, e) => {
    if (arr.length < 5000) arr.unshift(c);
  });
  changeList.set(d, [...new Set(arr)].slice(0, 500));
}
function sortOpen(key) {
  const [col, dir] = key.split("-");
  const val = (d) =>
    ({
      name: d.name,
      path: d.path || d.file?.webkitRelativePath || d.name,
      ext: d.name.split(".").pop(),
      size: d.page?.size ?? d.bytes?.length ?? d.state.doc.length,
      date: d.modified || d.file?.lastModified || 0,
    })[col];
  const cmp = (a, b) =>
    typeof val(a) === "string"
      ? val(a).localeCompare(val(b), undefined, { numeric: true })
      : val(a) - val(b);
  docs.sort((a, b) => cmp(a, b) * (dir === "up" ? 1 : -1));
  for (const node of leaves())
    node.tabs.sort((a, b) => docs.indexOf(byID(a)) - docs.indexOf(byID(b)));
  tabs();
  orderPanel();
}
function orderPanel() {
  show(
    "orderTabs",
    "창 정렬",
    Object.entries({
      name: "파일명",
      path: "경로",
      ext: "확장자",
      size: "크기",
      date: "수정일",
    })
      .map(
        ([id, name]) =>
          '<div class="row"><b>' +
          name +
          "</b>" +
          btn("order:" + id + "-up", "오름차순", "", "end") +
          btn("order:" + id + "-down", "내림차순") +
          "</div>",
      )
      .join("") +
      note(
        "경로·수정일 정보가 없는 문서는 파일명과 기본값으로 정렬합니다. 고정 탭은 먼저 표시됩니다.",
      ) +
      btn("orderSave", "선택 저장") +
      btn("orderClose", "선택 닫기") +
      btn("orderRecent", "최근 사용 순서") +
      docs
        .map(
          (d) =>
            '<div class="row">' +
            check("chooseDoc" + d.id, "", false) +
            btn("tab:" + d.id, esc(d.name) + (d.dirty ? " •" : ""), "file") +
            "</div>",
        )
        .join(""),
  );
}
function switchPanel() {
  show(
    "switches",
    "표시 기호",
    Object.entries({
      spaces: "공백·탭",
      eol: "줄바꿈 기호",
      npc: "제어 문자",
      unicode: "보이지 않는 유니코드",
      indent: "들여쓰기 안내선",
      wrapMark: "자동 줄바꿈 표시",
      urls: "링크 밑줄",
    })
      .map(([id, name]) => btn("flip:" + id, name, pref[id] ? "check" : ""))
      .join("") +
      btn("flip:all", "모두 표시 전환") +
      btn("wrap", "자동 줄바꿈"),
  );
}
function copyText(text) {
  if (!text) throw Error("복사할 내용이 없습니다.");
  if (native) {
    native.postMessage({ op: "textCopy", text });
    return Promise.resolve();
  }
  return navigator.clipboard.writeText(text);
}
function insertText(text) {
  const { from, to } = current.state.selection.main;
  change({ from, to, insert: text });
  v().focus();
}
function showHints(offset = 0) {
  const pos = current.state.selection.main.head,
    context = doc().sliceString(Math.max(0, pos - 240), pos);
  const name=callContext(context)
  if(!name)throw Error("함수명이나 여는 괄호 뒤에서 실행하세요.")
  const list=functionList(current.lang,doc(),name,apiData[current.lang]?.signatures).filter(x=>x.split("(")[0].toLowerCase()===name.toLowerCase())
  if (!list.length) throw Error("현재 문서에서 함수 선언을 찾지 못했습니다.");
  const index = ((offset % list.length) + list.length) % list.length;
  show(
    "tips",
    "함수 매개변수",
    '<pre class="output">' +
      esc(list[index]) +
      '</pre><div class="row">' +
      btn("hint:" + (index - 1), "이전") +
      esc(index + 1 + " / " + list.length) +
      btn("hint:" + (index + 1), "다음") +
      "</div>",
  );
}

function resultPanel() {
  const source = current,
    rev = current.rev,
    items = hits,
    hidden = new Set();
  show(
    "results",
    "검색 결과",
    note(esc(current.path || current.name) + " · " + hits.length + "건") +
      field("결과 내 검색", '<input id="resultFilter">') +
      btn("prev", "이전 결과") +
      btn("next", "다음 결과") +
      btn("resultCopy", "목록 복사") +
      '<div id="resultRows"></div>',
  );
  const render = () => {
    const key = $("resultFilter").value.toLowerCase(),
      rows = [];
    if (current !== source || source.rev !== rev || items !== hits)
      throw Error("문서나 검색 조건이 달라졌습니다. 다시 검색하세요.");
    for (const [i, x] of items.entries()) {
      if (hidden.has(i)) continue;
      const l = doc().lineAt(x.from),
        start = Math.max(l.from, x.from - 50);
      const line =
        l.number +
        "행 " +
        (x.from - l.from + 1) +
        "열　" +
        doc().sliceString(start, Math.min(l.to, x.from + 110));
      if (line.toLowerCase().includes(key)) rows.push({ i, line });
      if (rows.length === 500) break;
    }
    $("resultRows").innerHTML =
      note("최대 500건 표시 · 목록에서만 제거합니다.") +
      rows
        .map(
          ({ i, line }) =>
            '<div class="row">' +
            btn("resultJump:" + i, esc(line), "find") +
            btn("resultRemove:" + i, "", "x", "end", "목록에서 제거") +
            "</div>",
        )
        .join("");
    return rows;
  };
  $("resultFilter").oninput = () => {
    try {
      render();
    } catch (e) {
      error(e);
    }
  };
  $("drawer").resultAction = (k, i) => {
    const rows = render();
    if (k === "resultCopy") return copyText(rows.map((x) => x.line).join("\n"));
    if (k === "resultRemove") {
      hidden.add(i);
      render();
      return;
    }
    if (rows.some((x) => x.i === i)) return go("hit:" + i);
  };
  render();
}
function formatStamp(fmt) {
  const n = new Date();
  return fmt.replace(/YYYY|MM|DD|HH|mm|ss/g, (k) =>
    String(
      {
        YYYY: n.getFullYear(),
        MM: n.getMonth() + 1,
        DD: n.getDate(),
        HH: n.getHours(),
        mm: n.getMinutes(),
        ss: n.getSeconds(),
      }[k],
    ).padStart(2, "0"),
  );
}

// Keep old names searchable without listing a second command.
const aliases = {
  multiSelect:["다중 선택 옵션","다중 변경","같은 단어 선택","일치 항목 선택","같은 텍스트 선택"],
  folder:["파일 검색","폴더에서 찾기"], format:["인코딩 · 개행"], plugins:["플러그인","마켓플레이스"],
  lockAll:["모든 탭 잠금"], unlockAll:["모든 탭 잠금 해제"], toggleLock:["읽기 전용 전환"],
  selNext:["선택값 찾아 다음으로"], selPrev:["선택값 찾아 이전으로"],
  volatileNext:["선택값 임시 검색 · 다음"], volatilePrev:["선택값 임시 검색 · 이전"],
  tailmenu:["로그 모니터링","tail"], switches:["공백·개행·들여쓰기 표시"],
  eolLF:["개행 변환 · LF"], eolCR:["개행 변환 · CR"], eolCRLF:["개행 변환 · CRLF"],
  maskText:["선택 영역 가리기"],language:["언어 및 사용자 정의"],paneMenu:["분할 · 복제 · 동기화"],
  EDIT_SELECTALL:["모두 선택"],formatCode:["포맷팅","포매팅","코드 서식 정리","JSON 정렬","XML 들여쓰기","SQL 정렬"],
};
function matchesCommand(button,query) {
  const id=button.dataset.op.replace(/^(?:menu|bind):/,"");
  const normalize=s=>s.toLowerCase().replace(/\s+/g,"");
  const term=normalize(query);
  return [button.textContent,...(Object.hasOwn(aliases,id)?aliases[id]:[])].some(text=>normalize(text).includes(term));
}
function settingsMenu() {
  const list = [
    ["new", "새 문서", "⌘N"],
    ["open", "파일 열기", "⌘O"],
    ["save", "저장", "⌘S"],
    ["saveas", "다른 이름으로 저장", "⇧⌘S"],
    ["undo", "실행 취소", "⌘Z"],
    ["redo", "다시 실행", "⇧⌘Z"],
    ["col", "열 편집", "⌥⌘C"],
    ["complete", "자동 완성", "⌃Space"],
    ["outline", "함수 목록"],
    ["language", "언어"],
    ["clips", "클립보드 기록"],
    ["keys", "단축키 지정"],
    ["find", "찾기", "⌘F"],
    ["replace", "바꾸기", "⌥⌘F"],
    ["folder", "여러 파일 검색", "⇧⌘F"],
    ["format", "인코딩 및 줄바꿈"],
    ["marks", "북마크"],
    ["macro", "매크로"],
    ["tailmenu", "로그 추적"],
    ["map", "문서 맵"],
    ["tabOptions", "탭 관리"],
    ["popout", "동기화 창에서 편집"],
    ["paneMenu", "화면 분할"],
    ...(supportsPreview(current)?[["togglePreview",current.preview?"문서 미리보기 닫기":"문서 미리보기 열기"]]:[]),
    ["tree", "폴더 열기"],
    ["recovery", "저장 및 복구"],
    ["reopenClosed", "최근 닫은 탭 다시 열기", "⇧⌘T"],
    ["compare", "파일 비교"],
    ["plugins", "확장 관리"],
    ...runnable().map(item=>["ext_"+item.id,"확장 실행 · "+item.name,shortcuts["ext_"+item.id]]),
    ["external", "Mac 도구 및 실행"],
    ["direction", "쓰기 방향 전환"],
    ["extras", "편집 도구"],
    ["formatCode", "코드 정렬", "⇧⌥F"],
    ["transforms", "문자 변환 및 행 순서 정렬"],
    ["settings", "설정", "⌘,"],
    ["help", "가이드 및 FAQ", "F1"],
    ["help:다중 커서", "다중 커서 사용법"],
    ...Object.entries(actions),
    ...Object.entries(moreOps),
    ...Object.entries(cmds).map(([id, [label]]) => [id, label]),
  ];
  modal(
    "모든 명령",
    '<div class="commandList">' + searchField("filter", "명령 검색") + '<div class="choices">' +
      list
        .map(([id, n, h]) =>
          btn(
            "menu:" + id,
            '<span>' + esc(n) + "</span>" + (h ? '<small class="end">' + h + "</small>" : ""),
            id.startsWith("help:") ? "book" : id,
            "",
            n,
          ),
        )
        .join("") +
      '</div><p role="status" class="note" hidden>일치하는 명령이 없습니다.</p></div>',
  );
  const results = $("modal").querySelector(".commandList .choices");
  const empty = results.nextElementSibling;
  $("filter").oninput = (e) => {
    const query = e.target.value.trim().toLowerCase();
    results.scrollTop = 0;
    for (const button of results.querySelectorAll("button"))
      button.hidden = !matchesCommand(button,query);
    empty.hidden = !!results.querySelector("button:not([hidden])");
    results.hidden = !empty.hidden;
  };
  $("filter").onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing)
      $("modal").querySelector(".choices button:not([hidden])")?.click();
  };
  $("filter").focus({preventScroll:true});
}

async function go(cmd) {
  try {
    let [k, arg] = cmd.split(":"),
      d = docs.find((d) => d.id === +arg);
    if (
      current.page &&
      (!current.page.edit || ["tailmenu", "format", "setformat"].includes(k)) &&
      [
        "format",
        "setformat",
        "col",
        "macro",
        "compact",
        "all",
        "one",
        "tailmenu",
        "undo",
        "redo",
        "delmarks",
      ].includes(k)
    )
      throw Error("대용량 문서는 읽기 전용입니다.");
    if(k.startsWith("ext_")){
      const item=runnable().find(x=>x.id===k.slice(4));
      if(!item)throw Error("확장 관리에서 실행 상태를 확인하세요.");
      return await previewPlugin(item,null,true).catch(previewError);
    }
    if (Object.hasOwn(cmds, k)) {
      if (current.lock && k.startsWith("EDIT_") && k !== "EDIT_SELECTALL")
        throw Error("읽기 전용입니다.");
      if(k==="EDIT_SPLIT_LINES")lineCommand(v(),false,options.ruler);else if(k==="VIEW_FOLDALL")foldLevel(v(),0,false);else cmds[k][1](v());
      v().focus();
      return;
    }
    if (
      current.lock &&
      ["undo", "redo", "setformat", "reread", "tailmenu", "editPage"].includes(
        k,
      )
    )
      throw Error("읽기 전용입니다.");
    switch (k) {
      case "clipboardPanel":
        show(
          k,
          "클립보드 형식",
          note(
            "바이너리 복사와 붙여넣기는 글자를 원본 바이트로 바꿨다가 그대로 복원할 수 있을 때만 가능합니다.",
          ) +
            Object.entries({
              copyText: "복사",
              cutText: "잘라내기",
              pasteText: "붙여넣기",
              deleteText: "선택 삭제",
              pasteHTML: "HTML 소스 붙여넣기",
              pasteRTF: "RTF 소스 붙여넣기",
              copyBinary: "바이너리 복사",
              cutBinary: "바이너리 잘라내기",
              pasteBinary: "바이너리 붙여넣기",
            })
              .map(([id, n]) => btn(id, n))
              .join(""),
        );
        break;
      case "pasteHTML":
      case "pasteRTF":
      case "pasteBinary":
      case "pasteText":
        await pasteContent(k.slice(5).toLowerCase());
        break;
      case "copyText":
      case "cutText":
      case "copyBinary":
      case "cutBinary":
      case "deleteText": {
        const s = selectedText();
        if (!s) {
          if (k === "deleteText"){
            const before=ops.length
            if(deleteCharForward(v())&&record&&ops.length===before+1){
              // NPP 8.9.9.1 records both the menu Delete and its editor delete.
              // Keep keyboard Delete separate. Display the exact replay action before running.
              ops[before]={kind:"menuDelete"}
              macroPane()
              toast("원본 호환 · 선택 없는 메뉴 삭제는 재생할 때 두 글자를 지웁니다.")
            }
          }
          else throw Error("먼저 텍스트를 선택하세요.");
          break;
        }
        const cut = k.startsWith("cut"),
          id = clipJob();
        if (k.endsWith("Binary")) {
          const data = b64(encode(s, current.enc, current.eol));
          if (native) {
            native.postMessage({ op: "writeBinary", data, cut, id });
            break;
          }
          window.quireBytes = data;
        } else if (k !== "deleteText") await copyText(s);
        if (cut || k === "deleteText") finishClip({ mode: "cut", id });
        break;
      }
      case "nameCopy":
        await copyText(current.name);
        break;
      case "webSearch": {
        if (current.state.selection.ranges.length !== 1) throw Error("웹 검색은 한 곳만 선택하세요.");
        const query = selectedText();
        if (!query || query.length > 2000)
          throw Error("검색할 내용을 2,000자 이내로 선택하세요.");
        const sites = [
          "https://www.google.com/search?q=",
          "https://search.naver.com/search.naver?query=",
          "https://duckduckgo.com/?q=",
        ];
        const url=sites[get("searchSite", 0)] + encodeURIComponent(query)
        if(native&&!confirm("다음 내용을 "+new URL(url).hostname+"에서 검색할까요?\n"+query))break
        visit(url);
        break;
      }
      case "searchSite":
        show(
          k,
          "웹 검색 사이트",
          field(
            "선택한 내용을 전송할 사이트",
            select(
              "webSite",
              ["Google", "Naver", "DuckDuckGo"],
              ["Google", "Naver", "DuckDuckGo"][get("searchSite", 0)],
            ),
          ) + note("전송할 내용과 주소를 확인한 뒤에만 브라우저가 열립니다."),
        );
        $("webSite").onchange = (e) =>
          set("searchSite", e.target.selectedIndex);
        break;
      case "nativePanel":
        show(
          k,
          "파일과 시스템",
          Object.entries(macOps)
            .map(([id, label]) => btn("nativeOp:" + id, label))
            .join(""),
        );
        break;
      case "nativeOp":
        if(arg==="workspace")folderMode="tree"
        if(["filePath","parentPath","allPaths"].includes(arg) && current.path){
          const value=arg==="allPaths"?docs.filter(d=>d.path).map(d=>d.path+"\n").join(""):arg==="filePath"?current.path:current.path.slice(0,current.path.lastIndexOf("/"))||"/"
          await copyText(value)
        }else macAction(arg);
        break;
      case "versions":
        versions();
        break;
      case "checkReleases":
        await checkReleases();
        break;
      case "support":
        show(
          k,
          "Quire · " + APP_VERSION,
          btn("versions","버전 및 업데이트 확인","info")+btn("help","가이드 및 FAQ","book") +
            note(
              "업데이트는 GitHub Releases에서 설치합니다. 네트워크 프록시는 시스템 설정을 사용합니다.",
            ) +
            btn("debugInfo", "진단 정보", "info") +
            Object.entries(webLinks)
              .map(([id, [label]]) => btn("site:" + id, label))
              .join(""),
        );
        break;
      case "site":
        visit(webLinks[arg][1]);
        break;
      case "debugInfo":
        modal(
          "진단 정보",
          '<pre class="output">' +
            esc(
              [
                "Quire " + APP_VERSION,
                navigator.userAgent,
                "문서 수 " + docs.length,
                "언어 모드 " + Object.keys(langs).length,
                "인코딩 " + encodings.length,
                "확장 " + installed.length,
                "자동 복구 " + (auto ? "켬" : "끔"),

              ].join("\n"),
            ) +
            "</pre>",
        );
        break;

      case "VIEW_GOTO_START":
      case "VIEW_GOTO_END":
        handleTabs(k.endsWith("START") ? "toStart" : "toEnd");
        break;
      case "orderRecent":
        show(
          "orderMRU",
          "최근 사용 순서",
          [...new Set([...recency, ...docs.map((d) => d.id)])]
            .map(byID)
            .filter(Boolean)
            .map((d) => btn("tab:" + d.id, esc(d.name), "file"))
            .join("") + btn("orderTabs", "정렬로 돌아가기"),
        );
        break;
      case "orderSave":
      case "orderClose": {
        if (saves.size || link || queueSave.length)
          throw Error("기본 창에서 저장이 끝난 뒤 사용하세요.");
        const chosen = docs.filter((d) => $("chooseDoc" + d.id)?.checked);
        if (!chosen.length) throw Error("문서를 선택하세요.");
        if (k === "orderClose") {
          if (
            confirm(
              "선택한 " +
                chosen.length +
                "개 문서를 모든 분할 영역에서 닫을까요?",
            )
          ) {
            await closeGroup(chosen);
            orderPanel();
          }
        } else {
          const pending = chosen.filter(
            (d) => d.dirty && d !== watching && !d.lock,
          );
          if (!pending.length)
            throw Error("선택한 탭에 저장할 변경이 없습니다.");
          if (confirm("변경된 " + pending.length + "개 문서를 저장할까요?")) {
            queueSave = pending;
            saveFollowing();
          }
        }
        break;
      }
      case "orderTabs":
        orderPanel();
        break;
      case "order":
        sortOpen(arg);
        break;
      case "tokenStyle": {
        const lang = current.lang;
        show(
          "styles",
          esc(lang) + " 서식",
          field("구문 종류", select("styleKey", Object.values(palette), "")) +
            field("글자색", '<input type="color" id="styleFG">') +
            field("배경색", '<input type="color" id="styleBG">') +
            field(
              "글꼴",
              select(
                "styleFont",
                ["기본", "굵게", "기울임", "고정폭", "명조"],
                "기본",
              ),
            ) +
            '<p><code id="stylePreview"></code></p>' +
            action("styleCommit", "적용") +
            btn("styleClear", "선택한 구문 서식 초기화") +
            btn("advanced", "편집 환경으로"),
        );
        const preview = () => {
          const el = $("stylePreview");
          el.textContent = ["return", '"Quire"', "123"][
            $("styleKey").selectedIndex
          ];
          el.removeAttribute("style");
          Object.assign(el.style, {
            color: $("styleFG").value,
            backgroundColor: $("styleBG").value,
            padding: "6px",
            ...fontRule($("styleFont").value),
          });
        };
        const refresh = () => {
          const key = Object.keys(palette)[$("styleKey").selectedIndex],
            v = options.tokens?.[lang]?.[key],
            css = getComputedStyle(document.body);
          $("styleFG").value = v?.fg || css.getPropertyValue("--" + key).trim();
          $("styleBG").value = v?.bg || css.getPropertyValue("--bg").trim();
          $("styleFont").value = v?.font || "기본";
          preview();
        };
        $("drawer").styleLanguage = lang;
        $("styleKey").onchange = refresh;
        $("styleFG").oninput =
          $("styleBG").oninput =
          $("styleFont").onchange =
            preview;
        refresh();
        break;
      }
      case "styleCommit":
      case "styleClear": {
        const lang = $("drawer").styleLanguage,
          key = Object.keys(palette)[$("styleKey").selectedIndex];
        const tokens = structuredClone(options.tokens || {});
        tokens[lang] ??= {};
        if (k === "styleClear") delete tokens[lang][key];
        else
          tokens[lang][key] = {
            fg: $("styleFG").value,
            bg: $("styleBG").value,
            font: $("styleFont").value,
          };
        applyOptions({ ...options, tokens });
        break;
      }
      case "systemPanel":systemPanel();break
      case "systemSave":{
        pref.tabBelow=$("tabBelow").checked;pref.externalNotice=$("externalNotice").checked;pref.analysisLimit=+$("analysisLimit").value;pref.wordChars=$("wordChars").value;pref.historyCap=+$("historyCap").value
        set("queries",queryLog())
        for(const d of docs)d.large=d.state.doc.length>pref.analysisLimit*1000000
        look();systemPanel();break
      }
      case "chooseDirectory":case "resetDirectory":native?.postMessage({op:k,kind:arg});break
      case "backupLimit":{
        const limit=$("backupCount").valueAsNumber
        if(!Number.isInteger(limit)||limit<0||limit>500)throw Error("0~500 사이의 정수를 입력하세요.")
        native?.postMessage({op:"backupsLimit",limit});break
      }
      case "importSelected":{
        const {next,diffs}=$("modal").selectedOptions
        const merged={...options}
        for(const k of diffs)if($("imp_"+k).checked)merged[k]=next[k]
        hide();applyOptions(merged);break
      }
      case "advanced":
        hide();
        advancedPanel();
        break;
      case "ctxOrder":
        show(
          "ctxOrder",
          "우클릭 순서",
          options.menu
            .map(
              (k, i) =>
                '<div class="row">' +
                esc(contextOptions[k]) +
                (i ? btn("ctxUp:" + i, "위로", "", "end") : "") +
                "</div>",
            )
            .join("") + btn("advanced", "편집 환경으로"),
        );
        break;
      case "ctxUp": {
        const a = options.menu,
          i = Number(arg);
        if (i > 0 && i < a.length) {
          [a[i - 1], a[i]] = [a[i], a[i - 1]];
          set("advanced", options);
          go("ctxOrder");
        }
        break;
      }
      case "advReset":
        applyOptions(baseOptions);
        break;
      case "advSave":
        readOptions();
        break;
      case "advExport":
        exportOptions();
        break;
      case "project1":
      case "project2":
      case "project3":
        if(drawer==="project"&&panelIndex===+k.at(-1)-1){closeDrawer();break}
        projectPanel(+k.at(-1) - 1);
        break;
      case "projectSearch":
        folder(true);

        break;
      case "projectOpen":
      case "projectAdd":
      case "projectLink":
      case "projectFolder":
      case "projectRemove":
        return await projectAction(k, arg);
      case "recentTab":
        {
          const other = byID(
            recency.find((id) => byID(id) && id !== current.id),
          );
          if (other) switchTo(other);
        }
        break;
      case "eolLF":
      case "eolCRLF":
      case "eolCR":
        if (current.lock || current.page || current === watching)
          throw Error("일반 편집 문서에서 사용하세요.");
        if(current.eol===k.slice(3))break;
        current.eol = k.slice(3);
        current.rev++;
        current.dirty = !!dirtySinceSave(current);
        tabs();
        status();
        break;
      case "typeMode":
        modeOverwrite = !modeOverwrite;
        status();
        break;
      case "virtualSpace":
        virtual = !virtual;
        virtualCount = 0;
        status();
        break;
      case "toggleComment2":
        toggleComment(v());
        break;
      case "stampLong":
        insertText(
          new Date().toLocaleString("ko-KR", {
            dateStyle: "full",
            timeStyle: "long",
          }),
        );
        break;
      case "stamp": {
        const fmt = prompt("날짜 형식", get("dateFmt", "YYYY-MM-DD HH:mm:ss"));
        if (fmt) {
          set("dateFmt", fmt);
          insertText(formatStamp(fmt));
        }
        break;
      }
      case "startSelect":
      case "startColumn": {
        const end = current.state.selection.main.head;
        if (beforeSelect?.d !== current || beforeSelect.rev !== current.rev) {
          beforeSelect = { d: current, rev: current.rev, pos: end };
          toast("시작점을 저장했습니다. 끝에서 다시 실행하세요.");
          break;
        }
        const start = beforeSelect.pos;
        beforeSelect = null;
        if (k === "startSelect")
          v().dispatch({ selection: { anchor: start, head: end } });
        else {
          const a = doc().lineAt(start),
            b = doc().lineAt(end),
            ranges = [];
          for (
            let i = Math.min(a.number, b.number);
            i <= Math.max(a.number, b.number);
            i++
          ) {
            const row = doc().line(i);
            ranges.push(
              EditorSelection.range(
                Math.min(row.to, row.from + start - a.from),
                Math.min(row.to, row.from + end - b.from),
              ),
            );
          }
          v().dispatch({ selection: EditorSelection.create(ranges) });
        }
        v().focus();
        break;
      }
      case "switches":
        switchPanel();
        break;
      case "flip": {
        if (arg === "all")
          for (const name of ["spaces", "npc", "eol"])
            pref[name] = !pref.all;
        if (arg === "all") pref.all = !pref.all;
        else pref[arg] = !pref[arg];
        look();
        switchPanel();
        break;
      }
      case "folds":
        show(
          "folds",
          "단계별 접기",
          btn("hideLines", "선택 행 숨기기") +
            btn("VIEW_UNFOLDALL", "모두 펼치기") +
            Array.from(
              { length: 8 },
              (_, i) =>
                '<div class="row"><b>' +
                (i + 1) +
                "단계</b>" +
                btn("foldDepth:" + (i + 1), "접기", "", "end") +
                btn("expandDepth:" + (i + 1), "펼치기") +
                "</div>",
            ).join(""),
        );
        break;
      case "foldDepth":
      case "expandDepth":
        foldLevel(v(), Number(arg), k === "expandDepth");
        break;
      case "hideLines":
        hideLines(v());
        break;
      case "focusMode":case "mini":
        changeWindowMode(k);
        break;
      case "syncOptions":
        show(
          "sync",
          "분할 창 동기화",
          btn("syncY", "세로 스크롤", linked ? "check" : "") +
            btn("syncX", "가로 스크롤", syncX ? "check" : "") +
            btn("syncZoom", "글자 확대", syncZoom ? "check" : ""),
        );
        break;
      case "syncX":
      case "syncY":
      case "syncZoom":
        if (k === "syncX") syncX = !syncX;
        else if (k === "syncY") linked = !linked;
        else {
          syncZoom = !syncZoom;
          if (syncZoom) {
            for (const n of leaves()) delete n.size;
            mount();
          }
        }
        go("syncOptions");
        break;
      case "switchView":
        activate((focus + 1) % views.length);
        v().focus();
        break;
      case "cloneOther":
      case "otherView": {
        const target = leaves()[(focus + 1) % views.length];
        if (current.page)
          throw Error("일반 문서만 이동하거나 복제할 수 있습니다.");
        if (
          views.length === 1 &&
          activeLeaf().tabs.length === 1 &&
          k === "otherView"
        )
          (newDoc(), switchTo(byID(recency[1])));
        splitAt(
          current,
          target,
          views.length === 1 ? "right" : "center",
          k === "cloneOther",
        );
        break;
      }
      case "instanceMove":case "instanceCopy":{
        const token=current.token||current.page?.token
        if(!native)throw Error("독립 창은 이 창에서 사용할 수 없습니다.")
        if(!token||current.dirty||current.page?.edit||watching===current||saves.size||current.changedDuringTail||floating?.d===current)throw Error("동기화·추적을 끝내고 파일을 먼저 저장하세요.")
        native.postMessage({op:"independent",token,move:k==="instanceMove",rev:current.rev})
        break
      }
      case "moveWindow": {
        const old = current;
        detach();
        moveToFloat(old)
        break;
      }
      case "callTip":
      case "hint":
        showHints(+arg || 0);
        break;
      case "pathHint": {
        const files = [
          ...new Set([
            ...folderFiles.map((x) => x.webkitRelativePath || x.name),
            ...docs.map((x) => x.path || x.name),
          ]),
        ];
        const m = current.state.selection.main,
          word = doc()
            .sliceString(Math.max(0, m.from - 400), m.from)
            .match(/[^\s"'()<>]*$/)[0];
        const list = files.filter((x) =>
          x.toLowerCase().includes(word.toLowerCase()),
        );
        filteredTools(
          "paths",
          "경로 자동 완성",
          list.map((x, i) => btn("pickPath:" + i, esc(x), "file")).join("") ||
            note("일치하는 파일이 없습니다. 먼저 폴더를 여세요."),
        );
        $("drawer").paths = {
          list,
          from: m.from - word.length,
          to: m.to,
          d: current,
          rev: current.rev,
        };
        break;
      }
      case "pickPath": {
        const p = $("drawer").paths;
        if (p.d === current && current.rev === p.rev)
          change({ from: p.from, to: p.to, insert: p.list[arg] });
        closeDrawer();
        v().focus();
        break;
      }
      case "selNext":
      case "selPrev":
      case "volatileNext":
      case "volatilePrev": {
        const m = current.state.selection.main,
          r = m.empty ? current.state.wordAt(m.head) : m;
        if (!r) throw Error("단어나 구절을 먼저 선택하세요.");
        const find = current.state.sliceDoc(r.from, r.to),
          dir = k.endsWith("Next") ? 1 : -1;
        if (k.startsWith("sel")) {
          query = { ...query, find, rx: false,ext:false,whole:false };
          findBar();
          resetSearch();
        }
        const arr = occurrences(doc().toString(), find, query.exact, false);
        if (dir < 0) arr.reverse();
        const x =
          arr.find((x) => (dir > 0 ? x.from >= r.to : x.to <= r.from)) ||
          arr[0];
        if (x) revealRange(v(), x.from, x.to);
        break;
      }
      case "results":
      case "resultNextHit":
      case "resultPrevHit": {
        if (!searchOpen) findBar();
        if (!query.find) throw Error("찾을 내용을 입력한 뒤 실행하세요.");
        if (k === "results") {
          if (await search()) resultPanel();
          else toast("일치하는 내용이 없습니다.");
        } else await nextHit(k === "resultNextHit" ? 1 : -1);
        break;
      }
      case "resultCopy":
      case "resultJump":
      case "resultRemove":
        return await $("drawer").resultAction(k, +arg);
      case "hit": {
        const h = hits[arg];
        if (h) {
          hit = Number(arg);
          revealRange(v(), h.from, h.to);
        }
        break;
      }
      case "rangeChar":
        show(
          "chars",
          "문자 범위 찾기",
          field("시작 · 16진수", '<input id="rangeStart" value="0080">') +
            field("끝 · 16진수", '<input id="rangeEnd" value="10FFFF">') +
            btn("rangeFind", "검색"),
        );
        break;
      case "rangeFind": {
        const a = $("rangeStart").value,
          b = $("rangeEnd").value;
        if (
          ![a, b].every((x) => /^[a-f0-9]{1,6}$/i.test(x)) ||
          parseInt(a, 16) > parseInt(b, 16) ||
          parseInt(b, 16) > 1114111
        )
          throw Error("범위를 확인하세요.");
        query = {
          ...query,
          find: "[\\u{" + a + "}-\\u{" + b + "}]",
          rx: true, boost: false, ext: false, whole: false,
          exact: true,
        };
        findBar();
        resetSearch();
        await go("results");
        break;
      }
      case "charPanel":
      case "charBlock": {
        const page = Math.max(0, Math.min(4351, Number(arg) || 0));
        show(
          "chars",
          "문자표",
          field(
            "유니코드 · 16진수",
            '<input id="codePoint" value="' + (page * 256).toString(16) + '">',
          ) +
            btn("charPage", "영역 이동") +
            '<div class="row">' +
            btn("charBlock:" + (page - 1), "이전") +
            btn("charBlock:" + (page + 1), "다음") +
            '</div><div class="charGrid">' +
            Array.from({ length: 256 }, (_, i) => {
              const n = page * 256 + i;
              return n < 32 || (n >= 55296 && n <= 57343)
                ? ""
                : btn(
                    "insertChar:" + n,
                    esc(String.fromCodePoint(n)),
                    "",
                    "",
                    "U+" + n.toString(16).toUpperCase(),
                  );
            }).join("") +
            "</div>",
        );
        break;
      }
      case "charPage":
        go("charBlock:" + Math.floor(parseInt($("codePoint").value, 16) / 256));
        break;
      case "insertChar":
        insertText(String.fromCodePoint(+arg));
        break;
      case "changedNext":
      case "changedPrev":
      case "changedClear": {
        if (k === "changedClear") {
          changeList.delete(current);
          break;
        }
        const pos = current.state.selection.main.head,
          arr = [...(changeList.get(current) || [])].sort((a, b) => a - b);
        if (!arr.length) throw Error("수정 기록이 없습니다.");
        if (k === "changedPrev") arr.reverse();
        revealRange(
          v(),
          arr.find((n) => (k === "changedNext" ? n > pos : n < pos)) ?? arr[0],
        );
        break;
      }
      case "markSearch":
        if(!searchOpen)findBar()
        show("markSearch","검색 결과 표시",note("찾기 막대의 조건으로 표시합니다. 검색창을 닫아도 표시는 유지됩니다.")+
          btn("markDefault:all","모두 표시")+btn("markDefault:prev","이전 표시")+btn("markDefault:next","다음 표시")+btn("copyColor:6","표시 텍스트 복사")+btn("markDefault:clear","표시 지우기"))
        break
      case "markDefault":
        if(arg==="all"){
          const d=current
          if(await search()&&current===d)v().dispatch({effects:paint.of({color:6,ranges:hits.filter(h=>h.to>h.from)})})
        }else markColor(arg,6)
        break
      case "copyPaint":
        show(
          "copyPaint",
          "표시 영역 복사",
          [...colorNames, "모든 색상"]
            .map((name, i) =>
              btn("copyColor:" + i, name + " 복사", "", "paint" + i),
            )
            .join(""),
        );
        break;
      case "copyColor":
      case "copyFound": {
        const ranges = [];
        if (k === "copyFound") ranges.push(...hits);
        else
          current.state
            .field(paintField)
            .between(0, doc().length, (from, to, mark) => {
              if ((+arg === 5 && mark.spec.color<5) || +arg === mark.spec.color)
                ranges.push({ from, to });
            });
        await copyText(
          ranges
            .sort((a, b) => a.from - b.from)
            .map((x) => current.state.sliceDoc(x.from, x.to))
            .join("\n")+(ranges.length?"\n":""),
        );
        break;
      }
      case "cutMarks":
      case "pasteMarks": {
        const lines = current.state.field(marks).map((n) => doc().lineAt(n));
        if (!lines.length) throw Error("북마크한 행이 없습니다.");
        if (k === "cutMarks") {
          const state = current.state;
          await copyText(lines.map(l=>doc().sliceString(l.from,Math.min(doc().length,l.to+1))).join(""));
          if (state.doc === doc()) await go("delmarks");
        } else await pasteContent("marks");
        break;
      }

      case "tabPicker":
        tabOptions($("tabs"+focus).querySelector(".tabPicker"));
        break;
      case "tabOptions":
        tabOptions();
        break;
      case "pin":
        current.pin = !current.pin;
        hide();
        tabs();
        break;
      case "jump":
        hide();
        switchTo(d);
        break;
      case "popout":
        if ($("modal").open) hide();
        detach();
        break;
      case "closeClean":
        hide();
        for (const x of [...docs])
          if (!x.pin && !x.dirty && x !== current && x !== watching)
            await closeDoc(x, true);
        break;
      case "paneMenu":
        paneMenu();
        break;
      case "addRight":
      case "addBelow":
      case "clone":
      case "cloneDown": {
        hide();
        const target = k.startsWith("add")
          ? make("제목 없음 " + (seq + 1))
          : current;
        splitAt(
          target,
          activeLeaf(),
          k === "addBelow" || k === "cloneDown" ? "bottom" : "right",
          true,
        );
        break;
      }
      case "zoom":
        if ($("modal").open) hide();
        setZoom(zoomed ? null : activeLeaf());
        break;
      case "linkScroll":
        linked = !linked;
        hide();
        schedule();
        toast(linked ? "스크롤 동기화 켬" : "스크롤 동기화 끔");
        break;
      case "merge":
        if ($("modal").open) hide();
        mergePane(activeLeaf());
        break;
      case "refreshRoot":
        if(native&&workspacePath)native.postMessage({op:"refreshRoot"})
        else $("pickFolder").click()
        break
      case "removeRoot":
        native?.postMessage({op:"removeRoot"})
        workspacePath="";++batchToken;planSign=""
        folderFiles=[];openedBranches.clear();look()
        if(drawer==="workspaceTree"){closeDrawer();go("workspaceTree")}
        break
      case "workspaceTree":
        if(drawer==="workspaceTree")closeDrawer()
        else show("workspaceTree","파일 탐색기",btn("tree","폴더 열기","open")+(native?btn("nativeOp:workspace","현재 파일의 폴더"):"")+((workspacePath||folderFiles.length)?btn("removeRoot","폴더 목록에서 제거"):"")+explorer())
        break
      case "tree":
        folderMode = "tree";
        if(native)native.postMessage({op:"pickRoot"});else $("pickFolder").click();
        break;
      case "treefile": {
        const f = folderFiles[+arg],
          prev = docs.find((x) => x.file === f || x.page?.file === f);
        if (prev) switchTo(prev);
        else if (f.ref) native.postMessage({ op: "refOpen", token: f.ref });
        else await opened([f]);
        break;
      }
      case "recovery":
        recovery();
        break;
      case "clearDisk":
        if(!confirm("최근 파일 목록에서 경로만 지울까요? 원본 파일은 유지됩니다."))break;
        native?.postMessage({op:k});break;
      case "toggleDisk":
        if($("diskHistory")?.paths?.length&&!confirm("최근 파일 기록을 끄고 경로 목록을 지울까요? 원본은 유지됩니다."))break;
        native?.postMessage({op:k});break;
      case "restoreOnStart":
        set("restoreOnStart",!get("restoreOnStart",true));
        recovery();break;
      case "reopenClosed":reopenClosed();break;
      case "deleteRecovery":
        await deleteRecovery();break;
      case "browseRecovery":
        await browseRecovery();break;
      case "openRecovery":{
        const list=$("restoreChoices")?.records;
        if(!list)break;
        hide();
        if(arg==="all")appendSession({docs:list});
        else reopen(list[+arg]);
        break;
      }
      case "openDisk":{
        const path=$("diskHistory").paths[+arg]
        const opened=docs.find(d=>d.path===path)
        if(opened)switchTo(opened)
        else native?.postMessage({op:k,index:+arg,path})
        break
      }
      case "recentClear":
        if(!confirm("닫은 탭 목록을 지울까요? 열려 있는 탭과 원본 파일은 유지됩니다."))break;
        await clearClosedHistory();
        recovery();break;
      case "recentToggle":
        if(get("recentEnabled",true)&&recent.length&&!confirm("닫은 탭 기록을 끄고 현재 목록을 지울까요? 원본은 유지됩니다."))break;
        set("recentEnabled",!get("recentEnabled",true));
        if(!get("recentEnabled",true))await clearClosedHistory();
        recovery();break;
      case "recent":reopenClosed(+arg);break;
      case "checkpoint":
        if(await checkpoint(true))toast("현재 작업을 복구본으로 저장했습니다.");
        recovery();break;
      case "encrypt":
        if(vault)await disableEncryption();
        else await protectSession();
        break;
      case "auto":
        if(window.quireIndependent||link||locking)break;
        if(!auto&&!(await unlockRecovery()))break;
        auto=!auto;
        set("auto04",auto);
        if(!auto){
          clearTimeout(delay);clearTimeout(deadline);deadline=null;
          emergencyPending=false;
          await persistChain;
          toast("자동 보관을 껐습니다. 기존 복구본은 유지됩니다.");
        }else await checkpoint();
        status();recovery();break;
      case "prevSnapshot": {
        previous = (await unseal(await readStore("before"), vault)) || previous;
        if (!previous?.docs?.length) throw Error("이전 보관본이 없습니다.");
        modal(
          "이전 보관본 · " +
            new Date(previous.time).toLocaleTimeString("ko-KR"),
          '<div class="inside choices">' +
            previous.docs
              .map((r, i) => btn("old:" + i, esc(r.name), "file"))
              .join("") +
            "</div>",
        );
        break;
      }
      case "recoverCopy":reopen(recoveredCopies[+arg]);break;
      case "old":
        hide();
        reopen(previous.docs[+arg]);
        break;
      case "showBackups":
        native.postMessage({ op: "showBackups" });
        break;
      case "exportSession":
        exportSession();
        break;
      case "appendSession":
      case "importSession":
        $("sessionFile").dataset.mode = k;
        $("sessionFile").click();
        break;
      case "editPage": {
        const p = current.page;
        if (p.original.eol === "혼합")
          throw Error("줄바꿈 형식이 섞인 구간은 편집할 수 없습니다.");
        stopStream();
        closeDrawer();
        current.request = (current.request || 0) + 1;
        p.edit = true;
        init(current, p.original.text);
        mount();
        v().focus();
        toast("수정한 구간은 자동 복구되지 않습니다. 저장 후 닫으세요.");
        break;
      }
      case "prevPage":
      case "nextPage":
      case "lastPage":
        await loadPage(
          current,
          k === "lastPage"
            ? current.page.count - 1
            : current.page.n + (k === "nextPage" ? 1 : -1),
        );
        break;
      case "whole":
        streamPane();
        break;
      case "streamStart":
        await streamSearch();
        break;
      case "streamCancel":
        stopStream();
        $("progress").textContent = "중지됨";
        resultPage(0);
        break;
      case "resultNext":
        resultPage(streamed.offset + 100);
        break;
      case "resultPrev":
        resultPage(streamed.offset - 100);
        break;
      case "matchPage":
        await goResult(+arg);
        break;
      case "liveopen": {
        const [h] = await window.showOpenFilePicker();
        const file = await h.getFile();
        if (file.size > MAX_EDIT)
          throw Error("추적은 32 MiB 이하 파일에서 시작하세요.");
        switchTo(addFile({ ...(await readFile(file)), handle: h }));
        await startTail();
        break;
      }

      case "menu":
        hide();
        return go(cmd.slice(5));
      case "hide":
        hide();
        break;
      case "dismiss":
        closeDrawer();
        v().focus();
        break;
      case "more":
        settingsMenu();
        break;
      case "changeKeys":
        help("기본과 단축키","다중 변경");
        break;
      case "multiKeys":
        help("기본과 단축키","다중 커서");
        break;
      case "guideJump":
      case "help":
        help(arg);
        break;
      case "regexGuide":
        help("정규식 기준");break;
      case "side":
        if(innerWidth<1070&&drawer&&pref.side){closeDrawer();break}
        if(innerWidth<1070&&drawer)closeDrawer();
        pref.side=!pref.side;look();break;
      case "map":
      case "wrap":
        pref[k] = !pref[k];
        look();
        break;
      case "settings":
        settings();
        break;
      case "theme":
      case "reset":
        pref = {
          ...pref,
          ...defaults(k === "reset" ? pref.theme : +arg),
          indent: pref.indent, unicode: pref.unicode,
          mode: pref.mode,
        };
        look();
        settings();
        break;
      case "new":
        newDoc();
        break;
      case "open":
        if (native) native.postMessage({ op: "open" });
        else $("openFile").click();
        break;
      case "save":
      case "saveas":
        await saveFormatted(k === "saveas");
        break;
      case "tab":
        switchTo(d);
        break;
      case "saveClose":
      case "discardClose":
        closingPrompt?.(k);
        hide();
        break;
      case "close":
        await closeDoc(d || current);
        break;
      case "undo":
        undo(v());
        break;
      case "redo":
        redo(v());
        break;
      case "incrementalFind":findBar(false,true);break;
      case "find":
      case "replace":
        findBar(k === "replace");
        break;
      case "reveal":
        $("replacebar").hidden = !$("replacebar").hidden;
        syncTriggers();
        break;
      case "endfind":
        endfind();
        break;
      case "case":
      case "regex": {
        const key = k === "case" ? "exact" : "rx";
        query[key] = !query[key];
        if(query.rx){query.ext=query.whole=false;$("findWhole").checked=$("findExtended").checked=false}
        resetSearch();
        if (k === "regex") syncRegexOptions();
        else $("findbar").querySelector('[data-op="case"]').classList.toggle("chosen", query.exact);
        break;
      }
      case "next":
      case "prev":
        await nextHit(k === "next" ? 1 : -1);
        break;
      case "one":
        if(hit<0&&!current.state.selection.main.empty){
          if(!await search())break;
          const selected=current.state.selection.main;
          hit=hits.findIndex(h=>h.from===selected.from&&h.to===selected.to);
        }
        if (
          hit < 0 ||
          !hits[hit] ||
          current.state.selection.main.from !== hits[hit].from ||
          current.state.selection.main.to !== hits[hit].to
        )
          await nextHit(1);
        else {
          const h = hits[hit];
          change(h);
          v().dispatch({ selection: { anchor: h.from + h.insert.length } });
          if(h.from!==h.to)await nextHit(1)
        }
        break;
      case "all":
        if (await search()) {
          const count = hits.length;
          const sample=hits.slice(0,3).map(x=>JSON.stringify(doc().sliceString(x.from,Math.min(x.to,x.from+60)))+" → "+JSON.stringify(x.insert.slice(0,60))).join("\n")
          if (confirm(($("inSelection").checked?"선택 영역에서 ":"현재 문서에서 ")+count + "건을 바꿀까요?\n"+sample)) {
            change(hits);
            recordOp({ kind: "rx", ...query });
            toast(count + "건 변경 · ⌘Z로 취소");
          }
        }
        break;
      case "folder":
        folder();
        break;
      case "pick":
        folderMode = "search";
        if(native)native.postMessage({op:"pickRoot"});else $("pickFolder").click();
        break;
      case "cancel":
        clearFileResults();
        if ($("plans")) $("plans").textContent = "중지됨";
        break;
      case "allFileNames":
        $("glob").value="";
        $("fileFilter").querySelector("summary").textContent="파일 이름으로 범위 좁히기";
        await review(false);
        break;
      case "fileSearchRun":
      case "review":
        await review(k==="review");
        break;
      case "selectPlans":
      case "clearPlans":
        for(const field of $("plans").querySelectorAll('input[type="checkbox"]:not(:disabled)'))field.checked=k==="selectPlans";
        countPlans();
        break;
      case "expandHits":
      case "collapseHits":
        $("plans").querySelectorAll(".fileHits").forEach(g=>g.open=k==="expandHits");
        break;
      case "diff": {
        const p = plans[arg];
        modal(
          "변경 미리보기",
          '<div class="inside choices">' +
            esc(p.name) +
            " · " +
            p.changes.length +
            "건" +
            changeExamples(p) +
            note(
              "최대 200건, 각 200자까지 표시합니다. 적용 범위는 체크한 파일의 모든 일치 항목입니다.",
            ) +
            "</div>",
        );
        break;
      }
      case "saveWorkspace": {
        if (planSign !== signature() || !native)
          throw Error("다시 검색하세요.");
        let total = 0;
        const rows = picked().map((p) => {
          const f = p.f;
          if (
            !f?.file?.ref ||
            docs.some(
              (d) => d.file === f.file || (d.path && d.path === f.file.path),
            )
          )
            throw Error("열린 문서는 탭에서 변경하세요.");
          const bytes = encode(apply(p.text, p.changes), f.enc, f.eol);
          total += f.bytes.length + bytes.length;
          if (total > 67108864)
            throw Error("원본과 결과를 합해 64 MiB까지 지원합니다.");
          return { ref: f.file.ref, before: b64(f.bytes), after: b64(bytes) };
        });
        if (rows.length) native.postMessage({ op: "replaceWorkspace", rows });
        break;
      }
      case "batch":
        applyBatch();
        break;
      case "rollback":
        rollback();
        break;
      case "multiUp":
      case "multiDown":
      case "multiAll":
        ({
          multiUp: addCursorAbove,
          multiDown: addCursorBelow,
          multiAll: selectSelectionMatches,
        })[k](v());
        col(true);
        v().focus();
        break;
      case "col":
        col();
        break;
      case "macro":
        macroPane();
        break;
      case "record":
        if (!record) {
          if (ops.length && !confirm("이전 기록 대신 새 매크로를 기록할까요?"))
            break;
          ops = [];
        }
        record = !record;
        macroPane();
        status();
        break;
      case "macroSave": {
        let name = prompt("매크로 이름 · 검색어와 입력값도 저장됩니다.");
        if (name) {
          record = false;
          const old=macros.find(m=>m.name===name)
          if(old){if(!confirm("같은 이름의 매크로를 갱신할까요?"))break;old.ops=[...ops]}
          else macros.push({uid:crypto.randomUUID(),name,ops:[...ops]});
          set("macros", macros);
          macroPane();
          status();
        }
        break;
      }
      case "load":
        ops = [...macros[arg].ops];
        record = false;
        status();
        macroPane();
        break;
      case "renameMacro":{
        const m=macros[arg],name=prompt("매크로 이름",m.name)?.trim()
        if(name&&!macros.some(x=>x!==m&&x.name===name)){m.name=name;set("macros",macros);macroPane()}
        break
      }
      case "bindMacro":{
       const m=macros[arg];m.uid??=crypto.randomUUID();set("macros",macros);captureKey("saved_"+m.uid);break
      }
      case "remove":
        delete shortcuts["saved_"+macros[arg].uid];set("keys",shortcuts)
        macros.splice(+arg, 1);
        set("macros", macros);
        macroPane();
        break;
      case "macroCancel":if(macroAbort)macroAbort();break
      case "macroEnd":
      case "macroPlay":
        record = false;
        {const count=k==="macroEnd"?"end":+$("times").value
        if(macroAbort)throw Error("이미 재생 중입니다.")
        try{await play(ops,count);if(count!=="end")toast(count+"회 완료")}finally{macroAbort=null}}
        macroPane();
        status();
        break;
      case "trim":
      case "sort":
      case "unique":
        await play([{ kind: k }]);
        recordOp({ kind: k });
        macroPane();
        break;
      case "marks":
        markPane();
        break;
      case "toggle":
        toggleMark(v(), doc().lineAt(current.state.selection.main.head).from);
        break;
      case "markall":
      case "errors": {
        const target = doc(),
          { result } = await run({
            text: target.toString(),
            ...(k === "errors" ? { find: "ERROR" } : query),
          });
        if (target !== doc()) break;
        if (k === "markall" && !query.find)
          throw Error("찾기 창에서 먼저 검색어를 입력하세요.");
        v().dispatch({
          effects: markChange.of([
            ...new Set(result.map((x) => doc().lineAt(x.from).from)),
          ]),
        });
        markPane();
        break;
      }
      case "nextmark": {
        const arr = current.state.field(marks),
          n = arr.find((x) => x > current.state.selection.main.head) ?? arr[0];
        if (n != null) gotoLine(doc().lineAt(n).number);
        break;
      }
      case "clear":
        v().dispatch({ effects: markChange.of([]) });
        markPane();
        break;
      case "copymarks":
      case "delmarks": {
        const a = current.state.field(marks).map((n) => doc().lineAt(n));
        if (!a.length) throw Error("북마크한 행이 없습니다.");
        if (k === "copymarks") {
          const text=a.map(l=>doc().sliceString(l.from,Math.min(doc().length,l.to+1))).join("");
          try {
            await copyText(text);
            toast("복사 완료");
          } catch {
            modal(
              "행 복사",
              '<textarea id="manual">' + esc(text) + "</textarea>",
            );
            $("manual").select();
          }
        } else if (confirm("북마크가 있는 " + a.length + "개 행을 삭제할까요? 북마크와 행 내용이 함께 사라집니다.")) {
          change(a.map(l=>({from:l.from,to:Math.min(doc().length,l.to+1),insert:""})))
          go("clear");
        }
        break;
      }
      case "line":
        gotoLine(+arg);
        break;

      case "goto":{
        const m=current.state.selection.main,line=doc().lineAt(m.head)
        modal("위치 이동",'<div class="settings">'+field("이동 기준",select("jumpMode",["행과 열","바이트 위치"],"행과 열"))+field("행 번호 또는 바이트 위치",'<input id="jumpLine" type="number" value="'+line.number+'">')+field("열 번호",'<input id="jumpColumn" type="number" value="1">')+note("행과 열은 1부터, 바이트 위치는 BOM을 포함해 0부터 셉니다. 대용량 문서에서는 현재 구간 기준입니다.")+'<p class="warn" id="jumpError"></p>'+action("jumpNow","이동")+'</div>')
        $("jumpMode").onchange=()=>{$("jumpColumn").disabled=!!$("jumpMode").selectedIndex;$("jumpLine").value=$("jumpMode").selectedIndex?0:line.number}
        for(const id of ["jumpLine","jumpColumn"])$(id).onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();go("jumpNow")}}
        $("jumpLine").select();break
      }
      case "jumpNow":{
        try{
        const n=$("jumpLine").valueAsNumber,byByte=$("jumpMode").selectedIndex
        if(!byByte&&(!Number.isSafeInteger(n)||n<1||n>doc().lines))throw Error("문서의 행 범위를 확인하세요.")
        const target=byByte?bytePosition(doc().toString(),current.enc,current.eol,n):columnPosition(doc().line(n),$("jumpColumn").valueAsNumber)
        hide();revealRange(v(),target)
        }catch(e){$("jumpError").textContent=e.message}
        break
      }

      case "reloadDisk": {
        const d = current,
          rev = d.rev;
        if (d === watching || d.page || d.lock || saves.size)
          throw Error("저장과 로그 추적이 끝난 일반 문서에서 사용하세요.");
        if (d.dirty && !confirm("저장되지 않은 수정을 버리고 다시 읽을까요?"))
          break;
        if (native && d.token)
          native.postMessage({ op: "reload", token: d.token, id: d.id, rev });
        else if (d.handle) {
          const f = await readFile(await d.handle.getFile());
          if (rev !== d.rev) throw Error("편집 중인 문서는 유지됩니다.");
          replaceDisk(d, f);
        } else
          throw Error(
            "파일 → 열기로 원본 파일을 먼저 여세요.",
          );
        break;
      }
      case "saveCopy":
        save(true, true);
        break;
      case "saveAll": {
        if (saves.size || link)
          throw Error("기본 창에서 저장이 끝난 뒤 다시 시도하세요.");
        queueSave = docs.filter((x) => x.dirty && x !== watching);
        if (
          queueSave.length &&
          confirm(queueSave.length + "개 탭을 차례로 저장할까요?")
        )
          saveFollowing();
        else queueSave = [];
        break;
      }
      case "multiSelect":
        show(
          k,
          actions[k],
          note(
            "바꿀 글자를 먼저 선택하세요. 같은 내용을 찾아 선택한 뒤 새 글자를 입력하면 선택한 곳이 함께 바뀝니다.",
          ) +
            check("multiCase", "대소문자 구분", false) +
            check("multiWord", "단어 단위", false) +
            btn("multi:all", "일치 항목 모두 선택") +
            btn("multi:next", "다음 일치 항목 추가") +
            btn("multi:skip", "현재 항목 건너뛰기") +
            btn("multi:remove", "현재 항목 선택 해제"),
          "다중 변경",
        );
        break;
      case "multi":
        chooseOccurrences(arg);
        break;
      case "colorMarks":
        show(
          k,
          actions[k],
          select("colorSlot", colorNames, colorNames[0]) +
            btn("paint:one", "선택 영역 표시") +
            btn("paint:all", "일치 항목 모두 표시") +
            btn("paint:prev", "이전 표시") +
            btn("paint:next", "다음 표시") +
            btn("paint:clear", "이 색상 지우기") +
            btn("paint:clearAll", "모든 색상 지우기"),
        );
        break;
      case "paint":
        markColor(arg);
        break;
      case "moreTabs":
        show(
          k,
          actions[k],
          Object.entries({
            prev: "이전 탭",
            next: "다음 탭",
            first: "첫 탭",
            last: "마지막 탭",
            toStart: "맨 앞으로 옮기기",
            toEnd: "맨 뒤로 옮기기",
            back: "앞으로 옮기기",
            forward: "뒤로 옮기기",
            left: "왼쪽 탭 닫기",
            right: "오른쪽 탭 닫기",
            others: "다른 탭 닫기",
            clean: "변경 없는 다른 탭 닫기",
            unpinned: "고정되지 않은 탭 닫기",
            all: "모든 탭 닫기",
          })
            .map(([id, label]) => btn("tabAction:" + id, label))
            .join("") +
            "<h4>탭 색상</h4>" +
            ["노랑","초록","파랑","주황","분홍","해제"]
              .map((n, i) => btn("tabAction:color" + i, n, "", "tabTone" + i))
              .join(""),
        );
        break;
      case "tabAction":
        await handleTabs(arg);
        break;
      case "toggleLock":
      case "lockAll":
      case "unlockAll": {
        if (floating?.win.closed) floating = null;
        const list = k === "toggleLock" ? [current] : docs;
        if (list.some((x) => x === floating?.d || x === linkedDoc))
          throw Error("동기화 창을 먼저 닫아 주세요.");
        for (const d of list)
          d.lock = k === "toggleLock" ? !d.lock : k === "lockAll";
        mount();
        toast(current.lock ? "읽기 전용" : "편집 가능");
        break;
      }
      case "zoomIn":
      case "zoomOut":
      case "zoomReset":
        if (!syncZoom && views.length>1) {
          const n = activeLeaf();
          n.size =
            k === "zoomReset"
              ? defaults(pref.theme).size
              : Math.min(
                  40,
                  Math.max(
                    9,
                    (n.size || Number(pref.size)) + (k === "zoomIn" ? 1 : -1),
                  ),
                );
          mount();
          break;
        }
        pref.size =
          k === "zoomReset"
            ? defaults(pref.theme).size
            : Math.min(
                40,
                Math.max(9, Number(pref.size) + (k === "zoomIn" ? 1 : -1)),
              );
        look();
        break;
      case "toggleSpaces":
        pref.spaces = !pref.spaces;
        look();
        break;
      case "fullView":
        if (native) native.postMessage({ op: "fullView" });
        else if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
        break;
      case "blankAbove":
        change({
          from: doc().lineAt(current.state.selection.main.head).from,
          insert: "\n",
        });
        break;
      case "joinLines":lineCommand(v(),true);break;
      case "insertTime":
      case "maskText":
        change(
          current.state.selection.ranges.map(({ from, to }) => ({
            from,
            to,
            insert:
              k === "insertTime"
                ? new Date().toLocaleString()
                : current.state.sliceDoc(from, to).replace(/[^\n\r]/gu, "█"),
          })),
        );
        break;
      case "copyNames":
        await copyText(docs.map((x) => x.name+"\n").join(""));
        toast("파일 이름을 복사했습니다.");
        break;
      case "invertBookmarks":
      case "keepBookmarks":
      case "prevBookmark": {
        const marksSet = new Set(current.state.field(marks)),
          head = current.state.selection.main.head;
        if (k === "prevBookmark") {
          const positions = [...marksSet].sort((a, b) => b - a),
            n =
              positions.find((x) => x < doc().lineAt(head).from) ??
              positions[0];
          if (n != null) gotoLine(doc().lineAt(n).number);
          break;
        }
        const arr = [];
        for (let i = 1; i <= doc().lines; i++) {
          const row = doc().line(i);
          if (
            k === "invertBookmarks"
              ? !marksSet.has(row.from)
              : marksSet.has(row.from)
          )
            arr.push(k==="invertBookmarks"?row.from:doc().sliceString(row.from,Math.min(doc().length,row.to+1)));
        }
        if (k === "invertBookmarks")
          v().dispatch({ effects: markChange.of(arr) });
        else if (arr.length)
          change({ from: 0, to: doc().length, insert: arr.join("") });
        break;
      }
      case "docInfo": {
        const s = doc().toString();
        const selected = current.state.selection.ranges.filter(r => !r.empty);
        const summary = documentStats(s, current.enc, current.eol, doc().lines);
        const number = n => n.toLocaleString();
        show(k, actions[k],
          note(esc(current.path || current.name)) +
          "<h4>" + number(doc().lines) + "행 · " + number(summary.words) + "단어</h4>" +
          note("줄바꿈 제외 " + number(summary.chars) + "자") +
          note(summary.bytes == null ? "현재 인코딩과 줄바꿈을 확인하세요." : "저장 크기 " + number(summary.bytes) + "바이트") +
          note(current.enc + " · " + current.eol + (current.page ? " · 현재 구간" : "")) +
          note("선택 " + number(selected.length) + "곳 · " +
            number(selected.reduce((n,r) => n + codepoints(s.slice(r.from,r.to)),0)) + "자"));
        break;
      }
      case "checksum":
        show(
          k,
          actions[k],
          note(
            "내용이 같은지 비교할 수 있는 값을 만듭니다. 선택 영역과 문서 본문은 UTF-8로, 파일은 저장된 그대로 계산합니다. MD5와 SHA-1은 기존 체크섬 대조용입니다.",
          ) +
            select("algorithm", Object.keys(algorithms), "SHA-256") +
            btn("digest", "선택 또는 본문 계산") +
            btn("hashFile", "파일 선택") +
            '<input type="file" hidden id="hashInput"><pre id="hashResult" class="output"></pre>' +
            btn("hashCopy", "결과 복사"),
        );
        $("hashInput").onchange = () => go("digest:file");
        break;
      case "hashFile":
        $("hashInput").click();
        break;
      case "digest": {
        const m = current.state.selection.main,
          source = arg
            ? $("hashInput").files[0]
            : m.empty
              ? doc().toString()
              : current.state.sliceDoc(m.from, m.to);
        if (source != null) {
          const output = $("hashResult");
          output.textContent = await checksum(source, $("algorithm").value);
        }
        break;
      }
      case "hashCopy":
        await copyText($("hashResult").textContent);
        break;

      case "pinnedMenu": {
        const pins=get("favoriteExtensions",[]);
        modal("고정한 확장 실행",'<section class="contextExtensions">'+runnable().filter(x=>pins.includes(x.id)).map(x=>btn("menu:ext_"+x.id,esc(x.name),"play")).join("")+'</section>');
        break;
      }
      case "plugins":
        pluginPane();
        break;
      case "managePlugins":
        pluginPane("installed");
        break;
      case "catalogInstall":
        await installListing(listings().find(entry=>entry.item.id===arg));
        break;
      case "rollbackPlugin":
        rollbackPlugin(+arg);
        break;
      case "refreshCatalog":
        await refreshCatalog();
        break;
      case "installPlugin":
        $("pluginFile").click();
        break;
      case "safeStart":
        set("noPlugins", !get("noPlugins", false));
        redrawMarket();
        $("drawer").scrollTop=0;
        $("market").querySelector(".extPaused button, .extActions .extPrimary")?.focus({preventScroll:true});
        break;
      case "togglePlugin":
        installed[arg].disabled = !installed[arg].disabled;
        savePlugins();
        redrawMarket();
        break;
      case "pinPlugin": {
        const pins=new Set(get("favoriteExtensions",[])),id=installed[arg].id;
        if(pins.has(id))pins.delete(id);
        else if(pins.size>=3)throw Error("도구 막대에 확장을 최대 3개까지 고정할 수 있어요.");
        else pins.add(id);
        set("favoriteExtensions",[...pins]);redrawMarket();break;
      }
      case "deletePlugin":
        if (confirm("확장을 삭제할까요?")) {
          delete shortcuts["ext_"+installed[arg].id];set("keys",shortcuts);
          set("favoriteExtensions",get("favoriteExtensions",[]).filter(id=>id!==installed[arg].id));
          installed.splice(+arg, 1);
          savePlugins();
          redrawMarket();
        }
        break;
      case "runPlugin":
        await previewPlugin(installed[arg]).catch(previewError);
        break;
      case "commitPlugin": {
        const x = pluginResult;
        if (!x || current !== x.d || x.rev !== current.rev)
          throw Error("문서가 변경되었습니다. 다시 실행하세요.");
        change(x.changes||{ from: x.from, to: x.to, insert: x.insert },!!x.changes);
        for (const step of x.steps || []) recordOp(step);
        pluginResult = null;
        hide();
        toast("변경을 적용했어요. ⌘Z로 되돌릴 수 있습니다.");
        break;
      }
      case "external":
        toolsPane();
        break;
      case "direction":
        current.rtl = arg ? arg==="rtl" : !current.rtl;
        mount();
        break;
      case "runTool": {
        toolArgs = $("toolArgs").value;
        toolFolder = $("toolFolder").checked;
        if (current.dirty && toolArgs.includes("{file}"))
          throw Error("먼저 파일을 저장하세요.");
        native.postMessage({
          op: k,
          args: toolArgs ? toolArgs.split("\n") : [],
          folder: toolFolder,
          token: current.token || current.page?.token,
          line: doc().lineAt(current.state.selection.main.head).number,
        });
        break;
      }
      case "printText": {
        const m = current.state.selection.main;
        native.postMessage({
          op: k,
          text: m.empty
            ? doc().toString()
            : current.state.sliceDoc(m.from, m.to),
        });
        break;
      }
      case "topmost":
        if(!native)throw Error("항상 위는 현재 창에서 사용할 수 없습니다.")
        alwaysAbove=!alwaysAbove
        native.postMessage({op:k,above:alwaysAbove})
        toast(alwaysAbove?"항상 위 켜짐":"항상 위 꺼짐")
        break
      case "openWith":
      case "revealFile":
      case "stopTool":

      case "pluginFolder":
        if (k === "openWith" && current.dirty) throw Error("먼저 저장하세요.");
        native.postMessage({
          op: k,
          token: current.token || current.page?.token,
        });
        break;

      case "functionComplete":{
        const m=current.state.selection.main
        const prefix=doc().sliceString(Math.max(0,m.head-180),m.head).match(/[\p{L}\p{N}_$]*$/u)[0]
        const list=functionList(current.lang,doc(),prefix,apiData[current.lang]?.signatures)
        if(!list.length){toast("일치하는 함수가 없습니다.");break}
        filteredTools("functions","함수 이름 자동 완성",list.map((s,i)=>btn("insertFunction:"+i,esc(s))).join(""))
        $("drawer").func={d:current,rev:current.rev,list,from:m.head-prefix.length,to:m.head}
        break
      }
      case "insertFunction":{
        const x=$("drawer").func
        if(!x||x.d!==current||x.rev!==current.rev)throw Error("다시 함수를 선택하세요.")
        change({from:x.from,to:x.to,insert:x.list[+arg].split("(")[0]})
        closeDrawer();v().focus();break
      }
      case "complete":
        v().focus();
        startCompletion(v());
        break;
      case "keys":
        keysPanel();
        break;
      case "bind":
        captureKey(arg);
        break;
      case "resetKeys":
        for (const k of Object.keys(shortcuts)) delete shortcuts[k];
        set("keys", shortcuts);
        keysPanel();
        break;
      case "outline": {
        if(drawer==="outline"){closeDrawer();break}
        const list = outline(doc());
        filteredTools(
          "outline",
          "함수 목록",
          note(
            list.length +
              "개 · 선언과 제목을 행별로 찾습니다. 최대 4,000개입니다.",
          ) +
            list
              .map((x) =>
                btn(
                  "line:" + x.line,
                  esc(x.label) + "<small class='end'>" + x.line + "</small>",
                  "code",
                  "",
                  x.label,
                ),
              )
              .join(""),
          "도구와 FAQ",
        );
        break;
      }
      case "clips":
        show(
          "clips",
          "클립보드 기록",
          note(
            "이 창에서 복사하거나 잘라낸 최근 30개 항목입니다. 창을 닫으면 사라집니다.",
          ) +
            btn("wipeClips", "기록 삭제", "del") +
            clips
              .map((t, i) =>
                btn(
                  "clip:" + i,
                  esc(t.slice(0, 110)),
                  "file",
                  "",
                  t.slice(0, 110),
                ),
              )
              .join(""),
          "도구와 FAQ",
        );
        break;
      case "wipeClips":
        clips.length = 0;
        go("clips");
        break;
      case "clip":
        change(
          current.state.selection.ranges.map(({ from, to }) => ({
            from,
            to,
            insert: clips[arg],
          })),
        );
        v().focus();
        break;
      case "userLang":
        userLang(current.lang);
        break;
      case "exportLang":
      case "saveLang": {
        const item = {
          ...Object.fromEntries(["operators","open","close","foldOpen","foldClose","blockOpen","blockClose"].map(key=>[key,$("lang"+key).value.trim()])),
          ...$("langXML")._rules,
          groups:Array.from({length:7},(_,i)=>$("group"+(i+1)).value.trim()),
          prefixes:Array.from({length:8},(_,i)=>$("prefix"+i).checked),
          styles:Array.from({length:8},(_,i)=>{
            const style={...$("langXML")._styles?.[i]},fg=$("fg"+i).value.trim()
            if(fg&&!/^[a-f\d]{6}$/i.test(fg))throw Error("글자색은 # 없이 6자리로 입력하세요. 예를 들어 315DA4처럼 숫자와 A~F를 사용하세요.")
            if(fg)style.fgColor=fg
            else delete style.fgColor
            return style
          }),
          escapes:Array.from({length:8},(_,i)=>$("escape"+i).value.trim()),
          continuation:$("continuation").value.trim(),commentEnd:$("commentEnd").value.trim(),foldMiddle:$("foldMiddle").value.trim(),
          extraPairs:$("langExtra").value.trim(),
          insensitive:$("langInsensitive").checked,
          name: $("langName").value.trim(),
          words: $("langWords").value.trim(),
          comment: $("langComment").value,
          ext: $("langExt").value.trim().toLowerCase(),
        };
        if (
          !/^[\p{L}\d _+.#-]{1,32}$/u.test(item.name) ||
          !item.ext.split(/\s+/).every((x) => /^[\w-]+$/.test(x)) ||
          item.ext.length > 255 ||
          (!item.words&&!item.groups.some(Boolean)&&!item.comment&&!item.open&&!item.blockOpen&&!item.operators&&!item.foldOpen)
        )
          throw Error("이름, 확장자, 키워드를 확인하세요.");
        if (item.name in langs && !custom.some((x) => x.name === item.name))
          throw Error("다른 언어 이름을 사용하세요.");
        parseExtraPairs(item.extraPairs);
        if(!!item.blockOpen!==!!item.blockClose || /\s/.test(item.blockOpen+item.blockClose) || item.blockOpen.length>32 || item.blockClose.length>32) throw Error("블록 주석 시작과 끝을 확인하세요.");
        if(!!item.open!==!!item.close||!!item.foldOpen!==!!item.foldClose||/\s/.test(item.open+item.close)||item.operators.length>1024||item.words.length+item.groups.join("").length>65536||item.comment.length>8)throw Error("경계 쌍과 규칙 길이를 확인하세요.")
        if(k==="exportLang"){
         const json=writeLanguage(item)
         if(native)native.postMessage({op:"saveConfig",language:true,json})
         else{
          const a=document.createElement("a")
          a.href=URL.createObjectURL(new Blob([json],{type:"application/xml"}))
          a.download=item.name+".xml";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
         }
         break
        }
        if(custom.some(d=>d.name===item.name)&&!confirm(item.name+" 언어 정의를 교체할까요?"))break
        custom = custom.filter((x) => x.name !== item.name).concat(item);
        set("customLang", custom);
        registerLangs();
        current.lang = item.name;
        hide();
        mount();
        closeDrawer();
        break;
      }
      case "apiImport":{
        const lang=current.lang
        show("apiImport","자동 완성 목록",
          note(esc(lang)+" · 등록된 항목 "+(apiData[lang]?.names.length||0)+"개")+
          field("Notepad++ 자동 완성 XML",'<input type="file" id="apiXML" accept=".xml">')+
          note("현재 언어의 단어와 함수 매개변수 목록을 이 Mac에 저장합니다.")+
          (apiData[lang]?btn("apiClear","가져온 목록 삭제","del"):""))
        $("drawer").apiLang=lang
        $("apiXML").onchange=async e=>{
          const file=e.target.files[0]
          if(!file)return
          try{
            if(file.size>1048576)throw Error("1 MiB 이하의 파일을 선택하세요.")
            const list=readApi(await file.text())
            if(!confirm(lang+"에 단어 "+list.names.length+"개, 함수 서명 "+list.signatures.length+"개를 등록할까요? 기존에 가져온 목록이 교체됩니다."))return
            const next={...apiData,[lang]:list}
            localStorage.setItem("quire.apiData",JSON.stringify(next))
            apiData=next;mount();closeDrawer();toast("자동 완성 목록을 적용했습니다.")
          }catch(err){toast(err.message)}
        }
        break
      }
      case "apiClear":{
        const next={...apiData}
        if(!confirm("가져온 자동 완성 목록을 삭제할까요?"))break
        delete next[$("drawer").apiLang]
        localStorage.setItem("quire.apiData",JSON.stringify(next))
        apiData=next;mount();closeDrawer();break
      }
      case "language":
        filteredTools(
          "language",
          "언어",
          btn("userLang", "사용자 정의 언어", "settings") +btn("apiImport","자동 완성 목록","code")+
            Object.keys(langs)
              .map((n) =>
                btn("lang:" + n, n, n === current.lang ? "check" : "code"),
              )
              .join(""),
          "도구와 FAQ",
        );
        break;

      case "lang":
        setDocumentLanguage(arg);
        closeDrawer();
        break;
      case "format":
        formatPane();
        break;
      case "decodeChosen":{
        const item=unresolvedFiles[0]
        let fmt
        try{fmt=decode(item.bytes,$("decodeChoice").value)}
        catch(e){
          $("decodePreview").textContent=e.message
          $("decodePreview").classList.add("failed")
          $("modal").querySelector('[data-op="decodeChosen"]').disabled=true
          break
        }
        const d=addFile({...item,...fmt})
        item.accepted=true;hide();switchTo(d);break
      }
      case "setformat":
      case "reread": {
        try {
          if (watching === current) throw Error("먼저 추적을 중지하세요.");
          const enc = $("enc").value,
            eol = $("eol").value;
          if (k === "setformat") {
            if(current.enc===enc&&current.eol===eol){closeDrawer();break}
            encode(doc().toString(), enc, eol);
            current.enc = enc;
            current.eol = eol;
            current.dirty = !!dirtySinceSave(current);
          } else {
            const { text, ...fmt } = decode(current.bytes, enc);
            if (
              current.dirty &&
              !confirm("저장하지 않은 변경을 버리고 다시 읽을까요?")
            )
              break;
            Object.assign(current, fmt);
            current.dirty = false;
            init(current, text);
            markSaved(current);
            mount();
          }
          current.rev++;
          tabs();
          status();
          closeDrawer();
        } catch (e) {
          $("formaterr").textContent = e.message;
        }
        break;
      }
      case "tailmenu":
        tailPane();
        break;
      case "starttail":
        await startTail();
        break;
      case "stoptail":
        stopTail();
        closeDrawer();
        break;
      case "follow":
        if (watching) {
          switchTo(watching);
          stick = true;
          pending = 0;
          gotoLine(doc().lines);
          status();
        }
        break;
      case "split":
        paneMenu();
        break;
      case "pairSplit":
        hide();
        splitAt(d, activeLeaf(), "right", false);
        break;
      case "compare":
        choosePair(true);
        break;
      case "pair":
        compareWith(d);
        break;
      case "reverseMerge": {
        const m = merger;
        if (
          m.a.state.doc.toString() !== m.left.state.doc.toString() ||
          m.b.state.doc.toString() !== m.right.state.doc.toString()
        )
          throw Error("선택한 변경을 먼저 반영하거나 창을 다시 여세요.");
        m.target = m.target === m.left ? m.right : m.left;
        m.reconfigure({
          revertControls: m.target === m.left ? "b-to-a" : "a-to-b",
        });
        $("modal").querySelector('[data-op="mergeApply"]').textContent =
          m.target === m.left ? "왼쪽 탭에 반영" : "오른쪽 탭에 반영";
        break;
      }
      case "mergeApply": {
        const m = merger,
          target = m.target;
        if (
          m.left.rev !== m.revisions[0] ||
          m.right.rev !== m.revisions[1] ||
          !docs.includes(target)
        )
          throw Error("원문이 변경됐습니다. 비교를 다시 여세요.");
        const insert = (target === m.left ? m.a : m.b).state.doc.toString();
        if (target.state.doc.toString() === insert)
          throw Error("가운데 화살표로 반영할 부분을 먼저 선택하세요.");
        hide();
        switchTo(target);
        change({ from: 0, to: doc().length, insert });
        toast("병합 완료 · 저장 전 실행 취소 가능");
        break;
      }
      case "diffprev":
      case "diffnext": {
        let len = merger.chunks.length;
        if (!len) break;
        merger.idx = (merger.idx + (k === "diffprev" ? -1 : 1) + len) % len;
        const ch = merger.chunks[merger.idx];
        $("num").textContent = merger.idx + 1 + " / " + len;
        merger.a.dispatch({
          effects: EditorView.scrollIntoView(
            Math.min(ch.fromA, merger.a.state.doc.length),
            { y: "center" },
          ),
        });
        break;
      }
      case "transforms":
        show(
          "transforms",
          "문자 변환 및 행 순서 정렬",
          note(
            "선택한 글자만 변환합니다. 선택이 없으면 현재 문서 또는 대용량 파일의 현재 구간에 적용합니다. 행 정렬은 행 전체를 선택하세요.",
          ) +
            transforms
              .map(
                ([id, label], i) =>
                  ([0, 8, 16, 22].includes(i)
                    ? "<h4>" +
                      {
                        0: "대소문자",
                        8: "공백과 줄바꿈",
                        16: "행 편집",
                        22: "정렬 기준",
                      }[i] +
                      "</h4>"
                    : "") + btn("transform:" + id, label),
              )
              .join(""),
          "도구와 FAQ",
        );
        break;
      case "transform": {
        const fn = transforms.find(([id]) => id === arg)[2];
        const ranges = current.state.selection.ranges.filter((r) => !r.empty);
        if (!ranges.length) ranges.push({ from: 0, to: doc().length });
        change(
          ranges.map(({ from, to }) => ({
            from,
            to,
            insert: fn(current.state.sliceDoc(from, to)),
          })),current.state.selection.ranges.length>1,
        );
        recordOp({kind:"transform",id:arg});v().focus();
        break;
      }
      case "formatCode":
        if(!formatLanguages.includes(current.lang)){
          editingTools();
          $("drawer").scrollTop=0;
          $("documentLanguage").focus();
          $("documentLanguage").click();
          break;
        }
        await formatDocument();
        v().focus();
        break;
      case "plainSave":
        save();
        break;
      case "dialectDefault":
        set("sqlDialect",$("sqlDialect").value);
        toast("새 SQL 문서의 기본값을 변경했습니다.");
        break;
      case "autoFormat":
        set("autoFormat",!get("autoFormat",false));
        editingTools();
        $("drawer").querySelector(".formatDefaults").open=true;
        break;
      case "extras":
        editingTools();
        break;
      case "closePreview":
      case "togglePreview":
        if (supportsPreview(current)) {
          current.preview = k!=="closePreview"&&!current.preview;
          views.forEach(({d,view},i)=>{
            if(d!==current)return;
            $("preview"+i)?.remove();
            attachPreview(d,i);
            view.requestMeasure();
          });
          status();
          v().focus();
        }
        break;
      case "applyJSON":
        if(current.lang==="JSON" && current.preview && doc().length<=previewLimit){
          const before=doc().toString();
          const next=formatJSON(before,false);
          if(next!==before)change({from:0,to:doc().length,insert:next});
          v().focus();
        }
        break;
      case "compact": {
        await formatDocument(false,true);
        v().focus();
        break;
      }
    }
  } catch (e) {
    error(e);
  }
}
// Only direct surface controls toggle. Commands, shortcuts and internal refreshes
// still open/focus their destination, even when the same pane is displayed.
function syncTriggers(scope=document){
  for(const button of scope.querySelectorAll(scope===document?"#nav button[data-op],#tools button[data-op],#files>button[data-op],#status button[data-op]":":scope>button[data-op]")){
    const op=button.dataset.op,find=op==="find"||op==="replace";
    if(!find&&!["col","outline","language","folder","macro","marks","extras","plugins","recovery","format","tailmenu"].includes(op))continue;
    const open=find?searchOpen&&((op==="find")===$("replacebar")?.hidden):drawer===(op==="tailmenu"?"tail":op);
    button.setAttribute("aria-controls",find?"findbar":"drawer");
    button.setAttribute("aria-expanded",String(open));
  }
}
// Keep the editor focused so CodeMirror does not dismiss suggestions before
// the toolbar click can decide whether to open or close them.
document.addEventListener("mousedown", e=>{
  if(e.button===0&&e.target.closest('#tools [data-op="complete"]'))e.preventDefault();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-op]");
  if (b) {
    if(b.matches('#tools [data-op="complete"]')&&completionStatus(v().state)==="active"){
      closeCompletion(v());v().focus();return;
    }
    if(b.matches("#nav button,#tools button,#files>button,#status button")&&b.getAttribute("aria-expanded")==="true"){
      if(b.getAttribute("aria-controls")==="findbar"){endfind();return}
      if(b.getAttribute("aria-controls")==="drawer"){closeDrawer();v().focus();return}
    }
    const pane = b.closest(".pane");
    if (pane) activate(+pane.dataset.pane);
    go(b.dataset.op);
  }
});
document.addEventListener(
  "keydown",
  (e) => {
    if (e.isComposing) return;
    const key = e.key.toLowerCase(),
      mod = e.metaKey || e.ctrlKey;
    if ($("modal").open) {
      if (key === "escape") {
        e.preventDefault();
        hide();
      }
      return;
    }
    if(mod&&e.shiftKey&&!e.altKey&&e.code==="KeyT"){
      e.preventDefault();e.stopPropagation();go("reopenClosed");return;
    }
    if (key === "escape" && windowMode) {
      changeWindowMode(windowMode);
      return;
    }
    if (e.target.closest(".cm-content") && !mod && !e.altKey && !e.shiftKey) {
      if (key === "insert") {
        e.preventDefault();
        go("typeMode");
        return;
      }
      if (virtual) {
        const m = current.state.selection.main;
        if (
          m.empty &&
          m.head === doc().lineAt(m.head).to &&
          (key === "arrowright" ||
            (virtualCount && (key === "arrowleft" || key === "backspace")))
        ) {
          e.preventDefault();
          e.stopPropagation();
          virtualCount = Math.max(
            0,
            Math.min(10000, virtualCount + (key === "arrowright" ? 1 : -1)),
          );
          status();
          return;
        }
      }
    }
    const customOp = Object.keys(shortcuts).find(
      (id) => shortcuts[id] === chord(e),
    );
    if (customOp && e.target.closest(".cm-content")) {
      e.preventDefault();
      e.stopPropagation();
      if(customOp.startsWith("saved_")){
        const m=macros.find(x=>"saved_"+x.uid===customOp)
        if(m&&!record)play(m.ops).catch(error)
      }else if(Object.hasOwn(bindable(),customOp))go(customOp);
      return;
    }
    if(e.altKey && e.shiftKey && !mod && e.code==="KeyF" && e.target.closest(".cm-content")){
      e.preventDefault();e.stopPropagation();go("formatCode");return;
    }
    let op;
    if (mod) {
      op = {
        s: e.shiftKey ? "saveas" : "save",
        o: "open",
        n: "new",
        f: e.altKey ? "replace" : e.shiftKey ? "folder" : "find",
        ",": "settings",
        p: e.shiftKey ? "more" : null,
        w: "close",
        g: searchOpen ? (e.shiftKey?"prev":"next") : "goto",
      }[key];
      if (e.code === "KeyF" && e.altKey) op = "replace";
      if (e.code === "KeyC" && e.altKey) op = "col";
    }
    if (mod && /^[1-9]$/.test(e.key) && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      handleTabs(e.key);
      return;
    }
    if (mod && key === "tab") {
      e.preventDefault();
      handleTabs(e.shiftKey ? "prev" : "next");
      return;
    }
    if (key === "f2") op = e.shiftKey ? "toggle" : "nextmark";
    if (mod && key === "enter" && e.shiftKey) op = "zoom";
    if (key === "f6" && views.length > 1) {
      e.preventDefault();
      activate((focus + 1) % views.length);
      v().focus();
    }
    if (key === "f1") op = "help";
    if (key === "escape" && document.querySelector(".cm-tooltip-autocomplete"))
      return;
    if (key === "escape")
      op = searchOpen&&e.target.closest("#findbar")?"endfind":drawer ? "dismiss" : searchOpen ? "endfind" : null;
    if (op) {
      e.preventDefault();
      go(op);
    }
  },
  true,
);
$("openFile").onchange = (e) => {
  opened([...e.target.files]);
  e.target.value = "";
};
$("pickFolder").onchange = (e) => {
  folderFiles = [...e.target.files];
  e.target.value = "";
  openedBranches.clear();
  if (folderMode === "tree") {
    pref.side = true;
    look();
    if(drawer==="workspaceTree"){closeDrawer();go("workspaceTree")}
  } else usePickedFolder();
  toast(folderFiles.length + "개 파일 선택됨");
};
installTabDrag({
  report:error,
  resolve(id,index) {
    const d=byID(id), nodes=leaves();
    const source=index!=null ? nodes[index] : activeLeaf().tabs.includes(id)
      ? activeLeaf() : nodes.find(n=>n.tabs.includes(id));
    if(d && source?.tabs.includes(id))return {d,source};
  },
  move({d,source},{index,edge,before}) {
    const target=leaves()[index];
    if(!target || !leaves().includes(source) || !source.tabs.includes(d.id))return;
    if($("modal").open)hide();
    if(edge!=="center")return splitAt(d,target,edge,false,source);
    // Drop positions refer to visible neighbours, including pinned tabs.
    if (before!==d.id) {
      const ids=target.tabs.filter(id=>id!==d.id)
        .sort((a,b)=>Number(!!byID(b).pin)-Number(!!byID(a).pin));
      const at=ids.indexOf(before);
      ids.splice(at<0?ids.length:at,0,d.id);
      target.tabs=ids;
    }
    if (source===target && target.id===d.id) {
      activate(index);
      tabs();
      v().focus();
      return;
    }
    splitAt(d,target,"center",false,source);
  },
});
document.addEventListener("drop",e=>{
  if(e.dataTransfer.files.length) {
    e.preventDefault();
    opened([...e.dataTransfer.files]);
  }
});
const storeKey = "quire04:" + location.pathname;
let auto = !link && !window.quireIndependent && get("auto04", true),
  sessionReady = false,
  delay,
  deadline,
  previous = null,
  startupCopy = null,
  recoveryLocked = false,
  recent = [],
  recentChanged = false,
  storedAt = 0,
  db = null,
  storeError = "",
  persistChain = Promise.resolve(),
  emergencyPending = false;
let vault = null,
  locking = false;
async function deriveVault(password, salt) {
  const api = crypto.subtle;
  if (!api) throw Error("이 환경에서는 암호화를 지원하지 않습니다.");
  const material = await api.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await api.deriveKey(
    { name: "PBKDF2", salt: un64(salt), iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return { key, salt };
}
async function seal(snap, keyring) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    keyring.key,
    new TextEncoder().encode(JSON.stringify(snap)),
  );
  return {
    sealed: 1,
    salt: keyring.salt,
    iv: b64(iv),
    data: b64(new Uint8Array(bytes)),
  };
}
async function unseal(record, keyring) {
  if (!record?.sealed) return record;
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: un64(record.iv) },
    keyring.key,
    un64(record.data),
  );
  return JSON.parse(new TextDecoder().decode(raw));
}
function passwordDialog(record,disabling=false) {
  return new Promise((resolve) => {
    const setup = !record;
    modal(
      setup ? "복구본 암호화" : disabling ? "복구본 암호화 끄기" : "복구본 잠금 해제",
      '<form id="unlockForm" class="inside">' +
        note(
          setup
            ? "12자 이상 입력하세요. 암호를 잊으면 복구할 수 없습니다. 현재 세션으로 기존 복구 기록을 교체합니다. 내보낸 파일과 Mac 백업은 평문입니다."
            : disabling ? "암호화를 끄려면 현재 복구본의 암호를 입력하세요." : "이전 작업을 열려면 복구본 암호를 입력하세요.",
        ) +
        field(
          "암호",
          '<input type="password" autocomplete="off" id="secret" required>',
        ) +
        (setup
          ? field(
              "암호 확인",
              '<input type="password" autocomplete="off" id="repeat" required>',
            )
          : "") +
        '<p role="alert" id="unlockError"></p><button type="submit" class="primary">' +
        (setup ? "암호화 시작" : disabling ? "암호화 끄기" : "열기") +
        "</button></form>",
    );
    const form = $("unlockForm");
    $("modal").addEventListener("close", () => resolve(null), { once: true });
    form.onsubmit = async (e) => {
      e.preventDefault();
      const pass = $("secret").value;
      if (setup && (pass.length < 12 || pass !== $("repeat").value)) {
        $("unlockError").textContent =
          "12자 이상으로 두 칸을 동일하게 입력하세요.";
        return;
      }
      const button = form.querySelector("button");
      button.disabled = true;
      try {
        const candidate = await deriveVault(
          pass,
          record?.salt || b64(crypto.getRandomValues(new Uint8Array(16))),
        );
        if (record) await unseal(record, candidate);
        if (form.isConnected) {
          resolve(candidate);
          hide();
        }
      } catch {
        if (form.isConnected)
          $("unlockError").textContent =
            "암호 또는 암호화 지원 여부를 확인하세요.";
      } finally {
        button.disabled = false;
      }
    };
    $("secret").focus();
  });
}
async function protectSession() {
  if (!auto || link || vault || locking || recoveryLocked) return;
  const keyring = await passwordDialog(null);
  if (!keyring) return;
  locking = true;
  try {
    await persistChain;
    const wrapped = await seal(capture(), keyring);
    await writeStore(wrapped, true);
    vault = keyring;
    previous = startupCopy = null;
    for (const k of ["before", "emergency", ...(db ? ["now"] : [])])
      localStorage.removeItem(storeKey + k);
    toast("복구본을 암호화했습니다.");
  } finally {
    locking = false;
    schedule();
    recovery();
  }
}

function connect() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(storeKey, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("sessions");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
}
function readStore(k) {
  if (!db)
    return Promise.resolve(
      JSON.parse(localStorage.getItem(storeKey + k) || "null"),
    );
  return new Promise((resolve, reject) => {
    const req = db.transaction("sessions").objectStore("sessions").get(k);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function writeStore(value, replace = false) {
  if (!db) {
    if (value) {
      const old = localStorage.getItem(storeKey + "now");
      localStorage.setItem(storeKey + "now", JSON.stringify(value));
      if(replace)localStorage.removeItem(storeKey+"before");
      if (old && !replace)
        try {
          localStorage.setItem(storeKey + "before", old);
        } catch {}
    } else
      for (const k of ["now", "before"]) localStorage.removeItem(storeKey + k);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const tr = db.transaction("sessions", "readwrite"),
      s = tr.objectStore("sessions");
    tr.oncomplete = resolve;
    tr.onabort = () => reject(tr.error);
    if (!value) {
      s.clear();
      return;
    }
    const req = s.get("now");
    req.onsuccess = () => {
      if (replace) s.delete("before");
      else if (req.result) s.put(req.result, "before");
      s.put(value, "now");
    };
  });
}
function recordDoc(d) {
  return {
    id: d.id,
    projectKey: d.file?.projectKey || d.projectKey,
    name: d.name,
    pin: !!d.pin,
    color: d.color,
    rtl: !!d.rtl,
    lock: !!d.lock,
    text: d.state.doc.toString(),
    enc: d.enc,
    eol: d.eol,
    lang: d.lang,
    manualLanguage: !!d.manualLanguage, sqlDialect: d.sqlDialect,
    dirty: d.dirty,
    marks: d.state.field(marks),
    cursor: d.state.selection.main.head,selection:d.state.selection.toJSON(),
    scroll: d.scroll,
  };
}
// A save is not a close. Never keep a discarded draft in the closed-tab list.
function rememberClosed(d) {
  if(!get("recentEnabled",true))return;
  const saved=d.dirty?savedStates.get(d):null;
  if(d.dirty&&(!saved||!d.file&&!d.token&&!d.path&&!d.bytes))return;
  const content=saved?.doc??d.state.doc;
  if(content.length>2000000||(!content.length&&/^제목 없음/.test(d.name)))return;
  const item=recordDoc(d);
  const active=views.find(x=>x.d===d);
  if(active)item.scroll=active.view.scrollDOM.scrollTop;
  if(saved)Object.assign(item,{text:content.toString(),enc:saved.enc,eol:saved.eol,
    dirty:false,marks:[],cursor:Math.min(content.length,item.cursor),selection:null});
  item.closedAt=Date.now();
  // Do not include directory, project or discarded text in the history label.
  delete item.projectKey;
  recent=[item,...recent].slice(0,8);
  recentChanged=true;
}
function closedFrom(snap){
  if(!get("recentEnabled",true)||!Array.isArray(snap?.recent))return [];
  return snap.recent.filter(r=>r?.closedAt&&typeof r.text==="string"&&
    typeof r.name==="string"&&Object.hasOwn(langs,r.lang)).slice(0,8);
}
function reopenClosed(index=0){
  const item=recent[index];
  if(!item)return toast(get("recentEnabled",true)?"다시 열 수 있는 닫힌 탭이 없습니다.":"저장 및 복구에서 닫은 탭 기록을 켜세요.");
  reopen(item);
  recent=recent.filter((_,i)=>i!==index);
  recentChanged=true;
  schedule();
  toast("닫은 탭을 사본으로 열었습니다. 저장할 때 위치를 선택하세요.");
}
function capture() {
  if (!root) return null;
  for (const { node, view, d } of views)
    if (node.id === d.id && view.state.doc === d.state.doc) {
      node.top = view.scrollDOM.scrollTop;
      node.left = view.scrollDOM.scrollLeft;
      node.cursor = view.state.selection.main.head;
    }
  const snap = {
    version: 4,
    time: Date.now(),
    focus,
    tree: JSON.parse(JSON.stringify(root)),
    linked,
    docs: docs
      .filter(
        (d) => !d.page && d !== watching && (!d.changedDuringTail || d.dirty),
      )
      .map(recordDoc),
    recent:recent.slice(),
  };
  return snap;
}
function schedule() {
  if (!auto || !sessionReady || locking || recoveryLocked) return;
  emergencyPending = true;
  clearTimeout(delay);
  delay = setTimeout(() => checkpoint(), 700);
  if (!deadline) deadline = setTimeout(() => checkpoint(), 4500);
}
function skipBlankRecovery(){
  return startupCopy&&!get("restoreOnStart",true)&&docs.length===1&&!current.dirty&&
     !current.restored&&!current.token&&!current.file&&!current.state.doc.length&&
     /^제목 없음/.test(current.name)&&!recentChanged;
}
function checkpoint(force=false) {
  clearTimeout(delay);
  clearTimeout(deadline);
  deadline = null;
  if (locking || !sessionReady || !auto||recoveryLocked) return Promise.resolve(false);
  if(force!==true&&skipBlankRecovery())return Promise.resolve(true);
  let snap;
  try {
    snap = capture();
  } catch (e) {
    storeError = e.message;
    status();
    return Promise.resolve(false);
  }
  emergencyPending = false;
  persistChain = persistChain.then(async () => {
    if (!auto) return false;
    try {
      await writeStore(vault ? await seal(snap, vault) : snap);
      storedAt = snap.time;
      storeError = "";
      refreshRecoveryStamp();
      const rescue = localStorage.getItem(storeKey + "emergency");
      if (rescue && JSON.parse(rescue).time <= snap.time)
        localStorage.removeItem(storeKey + "emergency");
      status();
      return true;
    } catch (e) {
      storeError = "복구 공간 부족 또는 접근 제한";
      refreshRecoveryStamp();
      status();
      return false;
    }
  });
  return persistChain;
}
window.quireFlush = async () =>
  auto
    ? (await checkpoint()) && !docs.some((d) => d.dirty && d.page)
    : !window.hasEdits();
function rescue() {
  if (vault || locking || !auto || !sessionReady || !emergencyPending||recoveryLocked||skipBlankRecovery()) return;
  try {
    if (docs.reduce((n, d) => n + d.state.doc.length, 0) < 1500000)
      localStorage.setItem(storeKey + "emergency", JSON.stringify(capture()));
  } catch {}
}
window.addEventListener("pagehide", rescue);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && emergencyPending) checkpoint();
});

let restoreWarning = "",recoveredCopies=[];
function recoverDocs(snap, prior) {
  if (!Array.isArray(snap?.docs)) return false;
  const ids = new Set(),
    valid = (r) =>
      r &&
      Number.isSafeInteger(r.id) &&
      r.id > 0 &&
      r.id <= 10000000 &&
      !ids.has(r.id) &&
      typeof r.name === "string" &&
      typeof r.text === "string" &&
      encodings.includes(r.enc) &&
      [...Object.keys(ends), "혼합"].includes(r.eol) &&
      Object.hasOwn(langs, r.lang);
  const good = [];
  let skipped = 0,
    replaced = 0;
  for (let r of snap.docs) {
    if (!valid(r)) {
      const old =
        Array.isArray(prior?.docs) &&
        prior.docs.find(
          (x) => x?.id === r?.id && x?.name === r?.name && valid(x),
        );
      if (!old) {
        skipped++;
        continue;
      }
      replaced++;recoveredCopies.push(old);
      r = old;
    }
    ids.add(r.id);
    good.push({
      ...r,
      cursor: Math.min(
        r.text.length,
        Math.max(0, Number.isSafeInteger(r.cursor) ? r.cursor : 0),
      ),
      marks: Array.isArray(r.marks)
        ? r.marks.filter(
            (n) => Number.isInteger(n) && n >= 0 && n <= r.text.length,
          )
        : [],
    });
  }
  if (!good.length) return false;
  if (skipped || replaced)
    restoreWarning =
      " · 이전 사본 " + replaced + "개 · 손상 제외 " + skipped + "개";
  const repaired = {
    ...snap,
    docs: good,
    focus: Math.max(0, Math.floor(+snap.focus || 0)),
  };
  if (restore(repaired)) return true;
  return restore({
    ...repaired,
    tree: { tabs: good.map((x) => x.id), id: good[0].id },
    focus: 0,
  });
}
function restoreSelection(r){
 try{
 const selection=EditorSelection.fromJSON(r.selection)
 if(selection.ranges.length<=10000&&selection.ranges.every(x=>Number.isSafeInteger(x.from)&&Number.isSafeInteger(x.to)&&x.from>=0&&x.to<=r.text.length))return selection
 }catch{}
 return EditorSelection.single(r.cursor||0)
}
function restore(snap) {
  if (!snap || snap.version !== 4 || !Array.isArray(snap.docs)) return false;
  recent = closedFrom(snap);
  storedAt = snap.time;
  if (!snap.docs.length) return false;
  const saved = docs,
    oldTree = root;
  try {
    docs = [];
    for (const r of snap.docs) {
      if (
        !Number.isSafeInteger(r.id) ||
        typeof r.text !== "string" ||
        !Object.hasOwn(langs, r.lang)
      )
        throw Error();
      const d = make(r.name, r.text, {
        id: r.id,
        projectKey: r.projectKey,
        pin: !!r.pin,
        color: Number(r.color),
        rtl: !!r.rtl,
        lock: !!r.lock,
        enc: r.enc,
        eol: r.eol,
        lang: r.lang,
        manualLanguage: !!r.manualLanguage, sqlDialect: r.sqlDialect,
        dirty: r.dirty,
        scroll: r.scroll,
        restored: true,
      });
      seq = Math.max(seq, d.id);
      d.state = d.state.update({
        selection: restoreSelection(r),
        effects: markChange.of(r.marks || []),
      }).state;
    }
    root = prune(snap.tree);
    if (!root) throw Error();
    const visible = new Set(leaves().flatMap((n) => n.tabs));
    for (const d of docs) if (!visible.has(d.id)) leaves()[0].tabs.push(d.id);
    current = byID(leaves()[Math.min(snap.focus, leaves().length - 1)].id);
    focus = Math.min(snap.focus, leaves().length - 1);
    linked = snap.linked;
    return true;
  } catch {
    docs = saved;
    root = oldTree;
    return false;
  }
}
async function start() {
  try {
    const raw = localStorage.getItem("quire.advanced");
    if (raw) options = safeOptions(JSON.parse(raw));
  } catch {
    try {
      localStorage.setItem(
        "quire.advanced.invalid",
        localStorage.getItem("quire.advanced"),
      );
      set("advanced", baseOptions);
    } catch {}
  }
  applyColors();
  if (link) {
    linkedDoc = current = make(link.name, link.text, {
      lang: link.lang,
      enc: link.enc,
      eol: link.eol,
    });
    root = leaf(current);
    window.receiveEdit = (text, name, dirty) => {
      syncText(linkedDoc, text);
      linkedDoc.name = name;
      linkedDoc.dirty = dirty;
      tabs();
    };
    look();
    v().focus();
    return;
  }
  try {
    db = await connect();
  } catch {}
  let restored = false;
  if (!window.quireIndependent)
    try {
      const saved = await readStore("now");
      const restoreTabs=get("restoreOnStart",true);
      if (saved?.sealed) {
        recoveryLocked=true;
        if(auto||restoreTabs)vault=await passwordDialog(saved);
        if(!vault){auto=false;throw Error("locked")}
        recoveryLocked=false;
      }
      const last = await unseal(saved, vault),
        backup = await unseal(await readStore("before"), vault).catch(
          () => null,
        ),
        emergency = vault
          ? null
          : JSON.parse(localStorage.getItem(storeKey + "emergency") || "null");
      const list = [last, emergency, backup]
        .filter(Boolean)
        .sort((a, b) => b.time - a.time);
      previous = list[1] || null;
      startupCopy=list[0]||null;
      storedAt=startupCopy?.time||0;
      recent=closedFrom(startupCopy);
      if (restoreTabs&&startupCopy?.docs?.length)
        restored =
          recoverDocs(list[0], previous) || recoverDocs(previous, null);
    } catch {
      auto=false;
      storeError = recoveryLocked?"복구본이 잠겨 있습니다":"자동 복구를 사용할 수 없습니다";
    }
  if (!restored) {
    current = make("제목 없음 1");
    root = leaf(current);
  }
  look();
  v().focus();
  sessionReady = true;
  if (restored)
    toast(
      "문서 " +
        docs.length +
        "개 복원 · 원본과 분리된 복구 사본입니다." +
        restoreWarning,
    );
  for (const msg of waiting) window.quireReceive(msg);
}
function recoverySwitch(op,label,on,disabled=false){
  return '<button type="button" class="recoverySwitch" role="switch" aria-checked="'+!!on+'" data-op="'+op+'"'+(disabled?' disabled':'')+'><span>'+label+'</span><i aria-hidden="true"></i></button>';
}
function refreshRecoveryStamp(){
  if($("recoveryStamp"))$("recoveryStamp").textContent=storeError||
    (storedAt?"마지막 보관 · "+new Date(storedAt).toLocaleString("ko-KR"):"아직 보관한 작업이 없습니다.");
}
async function unlockRecovery(){
  if(!recoveryLocked)return true;
  const record=await readStore("now");
  const key=await passwordDialog(record);
  if(!key)return false;
  startupCopy=await unseal(record,key);
  vault=key;recoveryLocked=false;storeError="";
  storedAt=startupCopy.time;
  recent=closedFrom(startupCopy);
  return true;
}
async function disableEncryption(){
  if(locking||!auto||!vault)return;
  if(!confirm("암호화를 끌까요? 기존 복구 기록은 현재 작업으로 교체되며 앞으로 본문과 파일 이름을 암호화 없이 보관합니다."))return;
  await persistChain;
  const wrapped=await readStore("now");
  if(!wrapped?.sealed||!await passwordDialog(wrapped,true))return;
  locking=true;
  try{
    await persistChain;
    const snap=capture();
    await writeStore(snap,true);
    vault=null;previous=startupCopy=null;
    storedAt=snap.time;
    localStorage.removeItem(storeKey+"emergency");
  }finally{locking=false;schedule();recovery()}
}
async function clearClosedHistory(){
  if(locking||recoveryLocked)return;
  recent=[];recentChanged=true;
  locking=true;
  try{
    await persistChain;
    for(const snap of [previous,startupCopy])if(snap)snap.recent=[];
    const keys=["now","before"],records=[];
    for(const k of keys){
      const snap=await unseal(await readStore(k),vault);
      if(!snap?.recent?.length)continue;
      snap.recent=[];
      records.push([k,vault?await seal(snap,vault):snap]);
    }
    if(db&&records.length)await new Promise((resolve,reject)=>{
      const tx=db.transaction("sessions","readwrite");
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
      for(const [k,v] of records)tx.objectStore("sessions").put(v,k);
    });
    if(!db)for(const [k,v] of records)localStorage.setItem(storeKey+k,JSON.stringify(v));
    const rescue=JSON.parse(localStorage.getItem(storeKey+"emergency")||"null");
    if(rescue?.recent)localStorage.setItem(storeKey+"emergency",JSON.stringify({...rescue,recent:[]}));
  }finally{locking=false;schedule()}
}
async function deleteRecovery(){
  if(locking||link||window.quireIndependent)return;
  if(!confirm("복구본과 닫은 탭 기록을 모두 삭제할까요? 원본 파일, 현재 탭과 저장 전 백업은 유지됩니다. 자동 보관이 켜져 있으면 이후 작업은 다시 보관됩니다."))return;
  locking=true;
  try{
    clearTimeout(delay);clearTimeout(deadline);deadline=null;
    await persistChain;
    await writeStore(null);
    for(const key of ["now","before","emergency"])localStorage.removeItem(storeKey+key);
    startupCopy=previous=null;recent=[];recoveredCopies=[];storedAt=0;
    restoreWarning=storeError="";emergencyPending=false;recoveryLocked=false;
    if(!auto)vault=null;
    toast("복구 데이터를 삭제했습니다.");
  }finally{locking=false;status();recovery()}
}
async function browseRecovery(){
  const wasLocked=recoveryLocked;
  if(!await unlockRecovery())return;
  if(wasLocked)recovery();
  await persistChain;
  const latest=await unseal(await readStore("now"),vault);
  const prior=await unseal(await readStore("before"),vault).catch(()=>null);
  const available=[latest,startupCopy,prior].filter((x,i,a)=>x?.docs?.length&&a.findIndex(v=>v?.time===x.time)===i);
  if(!available.length)return toast("복구할 문서가 없습니다.");
  modal("이전 작업 복원",'<section class="detailPage" id="restoreChoices">'+
    field("복구 시점",'<select id="restoreTime">'+available.map((snap,i)=>'<option value="'+i+'">'+(snap===startupCopy?"앱을 열기 전":snap===latest?"최근 보관":"이전 보관")+' · '+new Date(snap.time).toLocaleString("ko-KR")+'</option>').join("")+'</select>')+
    note("열려 있는 탭을 유지하고 선택한 문서를 새 사본으로 엽니다.")+'<div id="restoreList"></div><div class="dialogActions">'+btn("hide","취소")+action("openRecovery:all","모두 열기")+'</div></section>');
  const choose=$("restoreTime");
  (choose.onchange=()=>{
    const rows=available[+choose.value].docs.filter(r=>typeof r?.text==="string"&&typeof r.name==="string"&&Object.hasOwn(langs,r.lang));
    $("restoreChoices").records=rows;
    $("restoreList").innerHTML=rows.map((r,i)=>snapshotButton("openRecovery:"+i,r)).join("")||note("열 수 있는 문서가 없습니다.");
    $("restoreChoices").querySelector(".primary").disabled=!rows.length;
  })();
}
function snapshotButton(op,r){
  const time=r.closedAt?new Date(r.closedAt).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}):"";
  const length=r.text.length<=4096?countGraphemes(r.text).toLocaleString("ko-KR")+"자":"";
  const detail=[time,length,r.lang].filter(Boolean).join(" · ");
  return btn(op,'<span>'+esc(r.name)+'<small>'+esc(detail)+'</small></span>',"file","snapshotRow",r.name+" · "+detail);
}
function recovery() {
  if (link || window.quireIndependent) return toast("저장 및 복구는 기본 창에서 설정하세요.");
  const focused=document.activeElement?.closest("#recoveryPane button")?.dataset.op;
  const open=$("closedTabs")?.open;
  const part=(label,body)=>'<section><h4>'+label+'</h4>'+body+'</section>';
  show("recovery","저장 및 복구",'<div id="recoveryPane">'+
    part("작업 복구",
      recoverySwitch("restoreOnStart","시작할 때 이전 작업 복원",get("restoreOnStart",true))+
      recoverySwitch("auto","작업 자동 보관",auto)+
      recoverySwitch("encrypt","복구본 암호화",!!vault||recoveryLocked,!auto)+
      note(recoveryLocked?"잠긴 복구본을 열려면 이전 작업 복원을 선택하세요.":!auto?"새 복구본을 만들지 않습니다. 기존 복구본은 유지됩니다.":vault?"이 Mac에 복구본을 암호화해 보관합니다.":"이 Mac에 본문과 파일 이름을 암호화 없이 보관합니다.")+
      '<small id="recoveryStamp" role="status"></small>'+
      (auto?action("checkpoint","지금 보관"):"")+btn("browseRecovery","이전 작업 복원","undo","secondary")+
      (restoreWarning?note(esc(restoreWarning))+recoveredCopies.map((r,i)=>btn("recoverCopy:"+i,esc(r.name)+" · 이전 사본 열기")).join(""):""))+
    part("닫은 탭",recoverySwitch("recentToggle","닫은 탭 기록",get("recentEnabled",true),recoveryLocked)+
      (get("recentEnabled",true)?btn("reopenClosed","최근 닫은 탭 다시 열기 <kbd>⇧⌘T</kbd>","undo","","최근 닫은 탭 다시 열기")+
      (recent.length?'<details id="closedTabs" '+(open?'open':'')+'><summary>닫은 탭 '+recent.length+'개</summary>'+recent.map((r,i)=>snapshotButton("recent:"+i,r)).join("")+btn("recentClear","닫은 탭 목록 지우기","","danger")+'</details>':"")+
      note((recent.length?"":"닫은 탭이 없습니다. ")+"최근 8개까지 사본으로 엽니다. 기록을 끄면 목록이 지워집니다."):""))+
    (native?part("최근 파일",'<div id="diskHistory"></div>')+
      part("저장 전 백업",field("이전 파일 보관",select("backupMode",["사용 안 함","최근 1개","버전별 보관"],get("backup","버전별 보관")))+
      btn("systemPanel","백업 위치와 한도","settings")+btn("showBackups","백업 폴더 열기","open")):"")+
    part("작업 파일",btn("exportSession","현재 작업 내보내기","save")+btn("appendSession","새 탭으로 가져오기","plus")+btn("importSession","현재 창 전체 바꾸기","open")+
      note("내보낸 파일과 저장 전 백업은 암호화되지 않습니다. 대용량 문서와 추적 중인 로그는 복구 대상에서 제외됩니다."))+
    part("데이터 관리",btn("deleteRecovery","복구 데이터 삭제","del","danger"))+"</div>","세션과 분할");
  refreshRecoveryStamp();
  const reopenButton=$("recoveryPane").querySelector('[data-op="reopenClosed"]');
  if(reopenButton)reopenButton.disabled=!recent.length;
  if(focused)$("recoveryPane").querySelector('[data-op="'+focused+'"]')?.focus({preventScroll:true});
  native?.postMessage({op:"diskHistory"});
  if($("backupMode"))$("backupMode").onchange=e=>set("backup",e.target.value);
}
function reopen(r) {
  if (!r) return;
  const d=make(r.name,r.text,{
    enc:r.enc,eol:r.eol,lang:r.lang,manualLanguage:!!r.manualLanguage,
    sqlDialect:r.sqlDialect,dirty:true,restored:true,scroll:r.scroll||0,
    color:r.color,rtl:!!r.rtl
  });
  d.state=d.state.update({selection:restoreSelection(r),
    effects:markChange.of((r.marks||[]).filter(pos=>Number.isInteger(pos)&&pos>=0&&pos<=r.text.length))}).state;
  switchTo(d);
}
function exportSession() {
  const str = JSON.stringify({...capture(),recent:[]});
  if (native) {
    native.postMessage({ op: "export", data: str });
    return;
  }
  const url = URL.createObjectURL(
    new Blob([str], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Quire-session.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function validateSession(s) {
  if (
    s?.version !== 4 ||
    !Array.isArray(s.docs) ||
    !s.docs.length ||
    s.docs.length > 512
  )
    throw Error("올바른 세션 파일이 아닙니다.");
  const ids = new Set();
  for (const d of s.docs) {
    if (
      typeof d.text !== "string" ||
      typeof d.name !== "string" ||
      !Number.isSafeInteger(d.id) ||
      d.id < 1 ||
      d.id > 10000000 ||
      ids.has(d.id) ||
      !encodings.includes(d.enc) ||
      ![...Object.keys(ends), "혼합"].includes(d.eol) ||
      !Object.hasOwn(langs, d.lang)
    )
      throw Error("문서 정보 오류");
    ids.add(d.id);
    d.cursor = Math.min(d.text.length, Math.max(0, +d.cursor || 0));
    d.marks = (d.marks || []).filter(
      (n) => Number.isInteger(n) && n >= 0 && n <= d.text.length,
    );
  }
  let count = 0;
  function clean(n) {
    if (++count > 127) throw Error("분할 수 초과");
    if (n.dir)
      return {
        dir: n.dir === "vertical" ? "vertical" : "horizontal",
        r: Math.min(88, Math.max(12, Number(n.r) || 50)),
        a: clean(n.a),
        b: clean(n.b),
      };
    return {
      tabs: n.tabs.filter((x) => ids.has(x)),
      id: n.id,
      top: Number(n.top) || 0,
      left: Number(n.left) || 0,
      cursor: Math.max(0, Number(n.cursor) || 0),
    };
  }
  s.tree = clean(s.tree);
  s.focus = Math.max(0, Math.floor(+s.focus || 0));
  s.recent = recent;
  return s;
}
function appendSession(session) {
  if (docs.length + session.docs.length > 512)
    throw Error("세션을 합치면 문서 512개를 초과합니다.");
  const before = docs.length;
  try {
    for (const r of session.docs) {
      make(r.name, r.text, {
        lang:r.lang, enc:r.enc, eol:r.eol, dirty:true, restored:true,
        pin:!!r.pin, lock:!!r.lock, cursor:r.cursor, marks:r.marks,
      });
    }
  } catch (e) {
    docs.splice(before);
    throw e;
  }
  activeLeaf().tabs.push(...docs.slice(before).map(d => d.id));
  closeDrawer();
  switchTo(docs[before]);
  schedule();
}
$("sessionFile").onchange = async (e) => {
  const append = e.target.dataset.mode === "appendSession";
  delete e.target.dataset.mode;
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const s = validateSession(JSON.parse(await file.text()));
    if (append) {
      if (confirm("현재 탭을 유지하고 문서 " + s.docs.length + "개를 사본으로 추가할까요?")) appendSession(s);
      return;
    }
    if (saves.size || watching || floating)
      throw Error("먼저 변경 내용을 저장하고 로그 추적과 동기화 창을 닫아 주세요. 현재 작업을 유지하려면 세션 문서를 새 탭으로 추가하세요.");
    if (
      !confirm(
        "현재 창을 불러온 세션으로 교체할까요?" +
        (docs.some(d=>d.dirty) ? "\n저장하지 않은 변경 내용이 사라집니다. 기존 문서를 유지하려면 취소한 뒤 새 탭으로 추가하세요." : ""),
      )
    )
      return;
    if (watching) stopTail();
    closeFloat();
    if (!restore(s)) throw Error("세션을 불러오지 못했습니다.");
    zoomed = null;
    closeDrawer();
    resetSearch();
    mount();
  } catch (err) {
    error(err);
  }
};
let workspacePath="", folderMode = "search",
  openedBranches = new Set();
function explorer() {
  if (!folderFiles.length&&!workspacePath) return "";
  const tree = new Map();
  for (const [i, f] of folderFiles.entries()) {
    const path = (f.webkitRelativePath || f.name).split("/");
    let level = tree;
    path.forEach((part, j) => {
      if (j === path.length - 1) level.set(part, i);
      else {
        if (!level.has(part)) level.set(part, new Map());
        level = level.get(part);
      }
    });
  }
  let n = 0;

  const draw = (level, base) =>
    Array.from(level)
      .sort(
        (a, b) =>
          Number(typeof a[1] === "number") - Number(typeof b[1] === "number") ||
          a[0].localeCompare(b[0]),
      )
      .map(([part, entry]) => {
        if (++n > 600) return "";
        if (typeof entry === "number"){
          const match=part.match(/^(.+)(\.[a-z0-9]{1,10})$/i)
          const glyph=/\.(png|jpe?g|webp|gif|bmp|avif|heic|svg)$/i.test(part)?"image":/\.(js|ts|py|css|java|xml|html|sql|swift|cpp|rs|go)$/i.test(part)?"code":/\.json$/i.test(part)?"json":"file"
          return btn("treefile:"+entry,'<span class="treeName" style="--suffix:'+((match?.[2].length??0)*0.68)+'em"><span>'+esc(match?.[1]??part)+'</span>'+(match?'<span>'+esc(match[2])+'</span>':"")+'</span>',glyph,"treefile",part)
        }
        const path = base + "/" + part,
          id = esc(path);
        return (
          '<details data-path="' +
          id +
          '" ' +
          (openedBranches.has(path) || !base ? "open" : "") +
          '><summary title="'+esc(part)+'">' +
          icon("caret")+icon("folderClosed")+icon("open")+
          '<span>'+esc(part)+'</span></summary><div>'  +
          (openedBranches.has(path)||!base?draw(entry,path):"") +
          "</div></details>"
        );
      })
      .join("");
  return (
    (workspacePath? '<div class="treeRoot"><span title="'+esc(workspacePath)+'">'+esc(workspacePath)+'</span>'+btn("refreshRoot","","refresh","","새로 고침")+"</div>" :"")+
    '<div class="explorer">' +
    draw(tree, "") +
    (n > 600 ? note("앞 600개 항목을 표시합니다.") : "") +
    "</div>"
  );
}
document.addEventListener(
  "toggle",
  (e) => {
    if (e.target.matches(".explorer details[data-path]")&&e.target.isConnected) {
      const path = e.target.dataset.path;
      if (e.target.open){
        const fresh=path&&!openedBranches.has(path)
        openedBranches.add(path)
        if(fresh&&!e.target.querySelector("div").childElementCount){
          const parent=e.target.closest(".explorer")
          if(parent){
            const output=explorer()
            parent.outerHTML=output.slice(output.indexOf('<div class="explorer">'))
          }
        }
      }
      else openedBranches.delete(path);
    }
  },
  true,
);

const PAGE = 256 * 1024,
  MAX_EDIT = 32 * 1024 * 1024,
  ranges = new Map();
let streamJob = 0;
function readPart(source, offset, length) {
  if (source.file)
    return source.file
      .slice(offset, offset + length)
      .arrayBuffer()
      .then((x) => new Uint8Array(x));
  const id = ++taskSerial;
  return new Promise((resolve, reject) => {
    const clock = setTimeout(() => {
      ranges.delete(id);
      reject(Error("파일 읽기 시간 초과"));
    }, 15000);
    ranges.set(id, (p) => {
      clearTimeout(clock);
      ranges.delete(id);
      if (p.error) reject(Error(p.error));
      else resolve(un64(p.data));
    });
    native.postMessage({
      op: "range",
      token: source.token,
      offset,
      length,
      id,
    });
  });
}
async function readPage(source, n) {
  const at = n * PAGE,
    base = Math.max(0, at - 1),
    end = Math.min(at + PAGE, source.size);
  const bytes = await readPart(source, base, end - base + 4);
  function align(i) {
    while ((bytes[i] & 192) === 128) i++;
    if (bytes[i - 1] === 13 && bytes[i] === 10) i++;
    return i;
  }
  const start = align(at - base),
    stop = align(end - base);
  const data = bytes.subarray(start, stop);
  const raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
    data,
  );
  if (raw.includes("\0")) throw Error("UTF-8 텍스트만 지원합니다.");
  const bom = n === 0 && raw.startsWith("\ufeff");
  const content = bom ? raw.slice(1) : raw;
  const kinds = new Set(content.match(/\r\n?|\n/g) || []);
  const eol =
    kinds.size > 1
      ? "혼합"
      : kinds.has("\r\n")
        ? "CRLF"
        : kinds.has("\r")
          ? "CR"
          : "LF";
  return {
    from: base + start,
    to: base + stop,
    bom,
    eol,
    text: content.replace(/\r\n?/g, "\n"),
  };
}
function stash(d) {
  const p = d.page;
  if (!p.edit) return;
  const text = d.state.doc.toString();
  if (text === p.original.text) p.edits.delete(p.n);
  else p.edits.set(p.n, { ...p.original, text });
}
function savePages(d, as, copy) {
  const p = d.page;
  if (!p.edit)
    throw Error("읽기 전용에서는 저장할 수 없습니다. 구간 편집을 선택하세요.");
  stash(d);
  const parts = [],
    patches = [];
  let offset = 0;
  for (const x of [...p.edits.values()].sort((a, b) => a.from - b.from)) {
    const bytes = encode(x.text, x.bom ? "UTF-8 BOM" : "UTF-8", x.eol);
    if (p.file) parts.push(p.file.slice(offset, x.from), bytes);
    else patches.push({ from: x.from, to: x.to, data: b64(bytes) });
    offset = x.to;
  }
  const name = "edited-" + d.name;
  if (!p.file) {
    const id = ++taskSerial;
    if (p.busy) throw Error("저장 중입니다.");
    saves.set(id, { d, rev: d.rev, copy });
    p.busy = true;
    d.request = (d.request || 0) + 1;
    mount();
    native.postMessage({
      op: "saveLarge",
      token: p.token,
      id,
      name,
      patches,
      overwrite: !as,
      backup: get("backup", "버전별 보관"),
    });
    return;
  }
  parts.push(p.file.slice(offset));
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob(parts));
  a.download = name;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (!copy) d.dirty = false;
  tabs();
  toast("전체 사본 저장 요청 · 원본 유지");
}
async function largeOpen(source) {
  if(/\.(png|gif|jpe?g|bmp|avif|webp|heic|pdf|zip|7z|rar)$/i.test(source.name)){
    if(source.token)native?.postMessage({op:"releaseDocument",token:source.token})
    throw Error("32 MiB를 넘는 이미지와 바이너리는 미리 볼 수 없습니다.")
  }
  const original = await readPage(source, 0);
  return make(source.name, original.text, {
    path: source.path,
    modified: source.modified,
    page: {
      ...source,
      n: 0,
      count: Math.ceil(source.size / PAGE),
      original,
      edits: new Map(),
    },
    lang: "일반 텍스트",
  });
}

function paging(d) {
  const p = d.page;
  return `<div class="paging">${btn("prevPage", "", "up", "", "앞 페이지")}<input aria-label="페이지" type="number" min="1" max="${p.count}" value="${p.n + 1}"> / ${p.count}${btn("nextPage", "", "down", "", "뒷 페이지")}${btn("lastPage", "끝")}<span>${(p.size / 1048576).toFixed(1)} MiB · ${p.edit ? "구간 편집" : "읽기 전용"}</span>${p.edit ? (p.token ? btn("save", "원본 저장", "save", "end") : "") + btn("saveas", "전체 사본 저장", "save") : btn("editPage", "구간 편집") + btn("whole", "전체 검색", "find", "end")}</div>`;
}
async function loadPage(d, n, highlight) {
  if (
    !d.page ||
    d.page.busy ||
    !Number.isInteger(n) ||
    n < 0 ||
    n >= d.page.count
  )
    return;
  let req = (d.request = (d.request || 0) + 1);
  const original = await readPage(d.page, n);
  let text = original.text;
  if (req !== d.request || !docs.includes(d)) return;
  if (
    !d.page.edit &&
    highlight &&
    highlight.end > (n + 1) * PAGE &&
    n + 1 < d.page.count
  )
    text += (await readPage(d.page, n + 1)).text;
  if (req !== d.request || !docs.includes(d)) return;
  if (d.page.edit && original.eol === "혼합")
    throw Error("줄바꿈 형식이 섞인 구간은 편집할 수 없습니다.");
  stash(d);
  d.page.original = original;
  text = d.page.edits.get(n)?.text ?? text;
  if (current !== d) switchTo(d);
  resetSearch();
  d.page.n = n;
  d.scroll = 0;
  init(d, text);
  const node = activeLeaf();
  node.top = 0;
  node.cursor = 0;
  node.left = 0;
  for (const o of views)
    if (o.d === d) {
      o.view.scrollDOM.scrollTop = 0;
      o.view.scrollDOM.scrollLeft = 0;
    }
  mount();
  node.top = 0;
  node.cursor = 0;
  const pos = Math.min(text.length, highlight?.pos || 0);
  v().dispatch({
    selection: {
      anchor: pos,
      head: Math.min(text.length, pos + (highlight?.length || 0)),
    },
    effects: EditorView.scrollIntoView(pos, { y: "center" }),
  });
}
function streamPane() {
  show(
    "stream",
    "파일 전체 검색",
    field(
      "UTF-8 · 대소문자 구분",
      '<input id="streamText" placeholder="문자열 입력">',
    ) +
      check("streamRx", "행 단위 정규식", false) +
      '<div class="row">' +
      action("streamStart", "검색") +
      btn("streamCancel", "중지") +
      '</div><p id="progress"></p><div id="resultnav"></div><div id="matches"></div>' +
      note(
        "전체를 검색하고 앞 100만 건의 위치를 보관합니다. 정규식은 한 줄 안에서만 적용됩니다. 상단 찾기는 현재 페이지 대상입니다.",
      ),
    "대용량과 로그",
  );
  $("streamText").onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) go("streamStart");
  };
  $("streamText").focus();
}
let streamed = null,
  stopWorker = null;
function resultPage(offset) {
  const s = streamed;
  if (!s || !s.count) return;
  s.offset = Math.min(
    Math.floor((s.count - 1) / 100) * 100,
    Math.max(0, offset),
  );
  $("resultnav").innerHTML =
    '<div class="row">' +
    btn("resultPrev", "", "up", "", "이전 100건") +
    '<input aria-label="결과 페이지" type="number" min="1" max="' +
    Math.ceil(s.count / 100) +
    '" value="' +
    (1 + s.offset / 100) +
    '"> / ' +
    Math.ceil(s.count / 100) +
    btn("resultNext", "", "down", "", "다음 100건") +
    "</div>";
  $("resultnav").querySelector("input").onchange = (e) =>
    resultPage((Math.floor(+e.target.value || 1) - 1) * 100);
  $("matches").innerHTML = Array.from(
    { length: Math.min(s.count - s.offset, 100) },
    (_, j) => {
      const i = s.offset + j;
      return btn(
        "matchPage:" + i,
        "<small>" +
          s.positions[i].toLocaleString() +
          " B</small> " +
          esc(s.snips[i] || "결과 " + (i + 1)),
      );
    },
  ).join("");
}
function stopStream() {
  streamJob++;
  if (stopWorker) stopWorker();
  stopWorker = null;
}
async function streamSearch() {
  const term = $("streamText").value,
    d = current,
    source = d.page,
    regex = $("streamRx").checked;
  if (!term.length || new TextEncoder().encode(term).length > 4096)
    throw Error("검색어를 1~4096바이트로 입력하세요.");
  stopStream();
  const id = streamJob,
    p = $("progress"),
    block = 1048576;
  const url = URL.createObjectURL(
      new Blob([STREAM_SOURCE], { type: "text/javascript" }),
    ),
    w = new Worker(url);
  URL.revokeObjectURL(url);
  const s = (streamed = {
    offset: 0,
    count: 0,
    positions: new Float64Array(1000000),
    lengths: new Uint32Array(1000000),
    snips: [],
  });
  $("matches").innerHTML = $("resultnav").innerHTML = "";
  let total = 0;
  try {
    for (let off = 0; off < source.size; off += block) {
      if (id !== streamJob || !p.isConnected || d !== current) return;
      const buffer = await readPart(source, off, block);
      if (id !== streamJob || !p.isConnected || current !== d) return;
      if (!buffer.length) throw Error("파일 크기가 변경되었습니다.");
      const r = await new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () =>
            reject(
              Error(
                "한 구간 검색이 10초를 초과했습니다. 식을 단순하게 바꿔 주세요.",
              ),
            ),
          10000,
        );
        stopWorker = () => {
          clearTimeout(timeout);
          resolve(null);
        };
        w.onmessage = (e) => {
          clearTimeout(timeout);
          resolve(e.data);
        };
        w.onerror = () => {
          clearTimeout(timeout);
          reject(Error("검색 작업 실패"));
        };
        w.postMessage(
          { term, regex, buffer, final: off + block >= source.size },
          [buffer.buffer],
        );
      });
      if (!r || id !== streamJob || !p.isConnected) return;
      if (r.error) throw Error(r.error);
      s.positions.set(r.positions, s.count);
      s.lengths.set(r.lengths, s.count);
      s.count += r.positions.length;
      s.snips.push(...r.snips);
      total = r.total;
      p.textContent =
        Math.min(100, Math.floor(((off + block) * 100) / source.size)) +
        "% · " +
        total.toLocaleString() +
        "건";
    }
    p.textContent =
      "완료 · " +
      total.toLocaleString() +
      "건" +
      (total > s.count ? " · 첫 100만 건" : "");
    resultPage(0);
  } catch (e) {
    p.textContent = "중단 · " + e.message;
    resultPage(0);
  } finally {
    w.terminate();
    if (streamJob === id) stopWorker = null;
  }
}
async function goResult(i) {
  const at = streamed.positions[i],
    len = streamed.lengths[i],
    p = current.page,
    n = Math.floor(at / PAGE);
  const start = n * PAGE,
    raw = await readPart(p, start, at - start);
  let first = 0;
  while ((raw[first] & 192) === 128) first++;
  const pos = new TextDecoder("utf-8", { ignoreBOM: n !== 0 })
    .decode(raw.slice(first))
    .replace(/\r\n?/g, "\n").length;
  const matched = new TextDecoder().decode(
    await readPart(p, at, Math.max(1, Math.min(len, PAGE))),
  );
  await loadPage(current, n, {
    pos,
    length: len ? matched.length : 0,
    end: at + len,
  });
}

let tailBusy = false;
async function pollTail(d) {
  if (tailBusy || watching !== d) return;
  if (native && d.token) {
    native.postMessage({ op: "tail", token: d.token, offset: d.tailOffset });
    return;
  }
  tailBusy = true;
  try {
    const file = d.handle ? await d.handle.getFile() : d.file;
    if (
      file.size < d.tailOffset ||
      (file.size === d.tailOffset && file.lastModified !== d.file.lastModified)
    )
      throw Error("원본이 교체되었습니다.");
    if (file.size === d.tailOffset) return;
    const checkpoint = Math.max(0, d.tailOffset - 256);
    let bytes = new Uint8Array(
      await file.slice(checkpoint, d.tailOffset + 1048576).arrayBuffer(),
    );
    if (watching !== d) return;
    if (
      !bytes
        .subarray(0, d.tailOffset - checkpoint)
        .every((x, i) => x === d.tailEnd[i])
    )
      throw Error("로그 경계가 변경되었습니다.");
    d.file = file;
    appendTail(d, bytes.subarray(d.tailOffset - checkpoint), d.tailOffset);
  } catch (e) {
    if (d === watching) {
      stopTail();
      toast("추적 중지 · " + e.message);
    }
  } finally {
    tailBusy = false;
  }
}
function appendTail(d, bytes, offset) {
  if (!d || d !== watching || offset !== d.tailOffset || !bytes.length) return;
  const o = views.find((x) => x.d === d);
  if (!o) {
    stopTail();
    return;
  }
  let part = new Uint8Array(d.tailEnd.length + bytes.length);
  part.set(d.tailEnd);
  part.set(bytes, d.tailEnd.length);
  d.tailEnd = part.slice(-256);
  d.tailOffset += bytes.length;
  let diff = d.decoder.decode(bytes, { stream: true });
  if (d.trailingCR && diff.startsWith("\n")) diff = diff.slice(1);
  if (diff.length) d.trailingCR = diff.endsWith("\r");
  diff = diff.replace(/\r\n?/g, "\n");
  if (!diff) return;
  const old = d.state.doc,
    cut = Math.max(0, old.length + diff.length - 33554432);
  const changes = [{ from: old.length, insert: diff }];
  if (cut > 0)
    changes.unshift({
      from: 0,
      to: Math.min(old.length, old.lineAt(cut).to + 1),
      insert: "",
    });
  const follow = stick;
  o.view.dispatch({ changes, annotations: Transaction.addToHistory.of(false) });
  d.changedDuringTail = true;
  d.bytes = null;
  d.dirty = false;
  tabs();
  if (follow)
    o.view.dispatch({
      effects: EditorView.scrollIntoView(o.view.state.doc.length, { y: "end" }),
    });
  else pending += diff.split("\n").length - 1;
  status();
}

start().catch(error);
