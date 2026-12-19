import {
  EditorView,
  Decoration,
  ViewPlugin,
  WidgetType,
} from "@codemirror/view";
import {
  foldable,
  foldedRanges,
  foldEffect,
  unfoldEffect,
  ensureSyntaxTree,
} from "@codemirror/language";
class SymbolMark extends WidgetType {
  constructor(value) {
    super();
    this.value = value;
  }
  eq(other) {
    return this.value === other.value;
  }
  toDOM() {
    const el = document.createElement("span");
    el.className = "symbolMark";
    el.textContent = this.value;
    el.setAttribute("aria-hidden", "true");
    return el;
  }
}
export function visualMarks(pref, d) {
  function ranges(view) {
    const all = [],
      doc = view.state.doc;
    const widget = (pos, c) =>
      all.push(
        Decoration.widget({ widget: new SymbolMark(c), side: 1 }).range(pos),
      );
    for (const r of view.visibleRanges) {
      const first = doc.lineAt(r.from).number,
        last = doc.lineAt(r.to).number;
      for (let i = first; i <= last; i++) {
        const l = doc.line(i);
        if (pref.eol && i < doc.lines && l.to >= r.from && l.to <= r.to)
          widget(l.to, d.eol === "CRLF" ? "CR LF" : d.eol);
        if (pref.indent && l.from >= r.from) {
          const spaces = l.text.match(/^[ \t]+/)?.[0] || "";
          for (
            let j = 0;
            j < Math.min(256, spaces.length);
            j += spaces[j] === "\t" ? 1 : pref.indentSize || 4
          )
            all.push(
              Decoration.mark({ class: "indentGuide" }).range(
                l.from + j,
                l.from + j + 1,
              ),
            );
        }
        if (pref.wrapMark && pref.wrap && l.length && l.from >= r.from)
          all.push(Decoration.line({ class: "wrapGuide" }).range(l.from));
      }
      if (pref.npc || pref.unicode || pref.urls) {
        const s = doc.sliceString(r.from, r.to);
        if (pref.npc || pref.unicode)
          for (const m of s.matchAll(
            /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060\ufeff]/gu,
          )) {
            const n = m[0].codePointAt(0);
            if (pref.npc && (n < 160 || pref.unicode))
              widget(
                r.from + m.index,
                "U+" + n.toString(16).toUpperCase().padStart(4, "0"),
              );
          }
        if (pref.urls)
          for (const m of s.matchAll(/https?:\/\/[^\s<>"']+/g))
            all.push(
              Decoration.mark({ class: "quireUrl" }).range(
                r.from + m.index,
                r.from + m.index + m[0].length,
              ),
            );
      }
    }
    return Decoration.set(all, true);
  }
  return ViewPlugin.fromClass(
    class {
      constructor(v) {
        this.decorations = ranges(v);
      }
      update(u) {
        if (u.viewportChanged || u.docChanged)
          this.decorations = ranges(u.view);
      }
    },
    { decorations: (x) => x.decorations },
  );
}
export function revealRange(view, from, to = from) {
  const effects = [];
  foldedRanges(view.state).between(from, to, (a, b) => {
    if (a <= to && b >= from) effects.push(unfoldEffect.of({ from: a, to: b }));
  });
  view.dispatch({
    effects,
    selection: { anchor: from, head: to },
    scrollIntoView: true,
  });
  view.focus();
}
export function foldLevel(view, level, open) {
  const s = view.state,
    doc = s.doc,
    effects = [],
    ends = [];
  if (doc.lines > 150000) throw Error("단계별 접기는 15만 행까지 지원합니다.");
  ensureSyntaxTree(s, doc.length, 250);
  // A parser update can change the inferred end between fold and unfold.
  // Unfold the stored decoration, including its original end position.
  const stored = new Map();
  if (open) foldedRanges(s).between(0, doc.length, (from,to) => {
    stored.set(doc.lineAt(from).number, {from,to});
  });
  for (let i = 1; i <= doc.lines; i++) {
    const l = doc.line(i);
    while (ends.length && ends.at(-1) <= l.from) ends.pop();
    const range = stored.get(i) || foldable(s, l.from, l.to);
    if (!range || range.to <= l.to) continue;
    ends.push(range.to);
    if (!level || ends.length === level)
      effects.push((open ? unfoldEffect : foldEffect).of(range));
  }
  if (!effects.length) throw Error("해당 단계에 접을 블록이 없습니다.");
  view.dispatch({ effects });
  return effects.length;
}
export function hideLines(view) {
  const {
    doc,
    selection: { main: m },
  } = view.state;
  if(doc.lines<3)return
  const first=Math.max(2,doc.lineAt(m.from).number),last=Math.min(doc.lines-1,doc.lineAt(m.to).number)
  if(first>last)return
  const a=doc.line(first),b=doc.line(last)
  view.dispatch({
    selection: { anchor: a.from },
    effects: foldEffect.of({ from: a.from, to: b.to }),
  });
}

import { syntaxTree } from "@codemirror/language";
export const tagPairs = EditorView.decorations.compute(
  ["doc", "selection"],
  (state) => {
    const p = state.selection.main.head;
    for (const side of [-1, 1]) {
      let node = syntaxTree(state).resolveInner(p, side);
      while (node && !["OpenTag", "CloseTag"].includes(node.name))
        node = node.parent;
      const parent = node?.parent;
      if (!parent) continue;
      const a = parent.getChild("OpenTag")?.getChild("TagName");
      const b = parent.getChild("CloseTag")?.getChild("TagName");
      if (
        a &&
        b &&
        state.sliceDoc(a.from, a.to) === state.sliceDoc(b.from, b.to)
      )
        return Decoration.set(
          [a, b].map((n) =>
            Decoration.mark({ class: "cm-pairedTag" }).range(n.from, n.to),
          ),
        );
    }
    return Decoration.none;
  },
);
