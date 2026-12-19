import {parser, GFM} from "@lezer/markdown";
import {formatJSON} from "./core.js";

const markdown = parser.configure(GFM);
const tags = {
  Paragraph:"p", Blockquote:"blockquote", BulletList:"ul", OrderedList:"ol",
  ListItem:"li", Emphasis:"em", StrongEmphasis:"strong", Strikethrough:"del",
  HorizontalRule:"hr", InlineCode:"code", Table:"table", TableHeader:"tr",
  TableRow:"tr", TableCell:"td", Link:"span", Autolink:"span", HardBreak:"br",
};
const skip = new Set(["HeaderMark","QuoteMark","ListMark","EmphasisMark","StrikethroughMark","LinkMark","CodeMark","CodeInfo","LinkTitle","TableDelimiter"]);
function el(parent,tag,cls) {
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  parent.append(node);
  return node;
}
// Only fixed element names are emitted. Source HTML, URLs and images stay inert.
function renderMarkdown(root,text) {
  let budget=18000;
  function render(parent,node,depth) {
    if (--budget < 0 || depth>80) throw Error("문서 구조가 복잡해 원문으로만 볼 수 있습니다.");
    const name=node.name;
    if(skip.has(name))return;
    if(name==="TaskMarker"){
      const box=el(parent,"input");
      box.type="checkbox";box.disabled=true;box.checked=/x/i.test(text.slice(node.from,node.to));
      return;
    }
    if(name==="Image"){
      el(parent,"span","mediaLabel").textContent="▧ "+(text.slice(node.from,node.to).match(/^!\[([^\]]*)\]/)?.[1]||"이미지");
      return;
    }
    if(name==="FencedCode"||name==="CodeBlock"){
      const code=el(el(parent,"pre"),"code");
      code.textContent=node.getChildren("CodeText").map(x=>text.slice(x.from,x.to)).join("\n");
      return;
    }
    const heading=/^(ATX|Setext)Heading([1-6])$/.exec(name);
    const tag=heading?"h"+heading[2]:name==="TableCell"&&node.parent.name==="TableHeader"?"th":tags[name];
    const target=tag?el(parent,tag, name==="Link"||name==="Autolink"?"readLink":""):parent;
    if(name==="OrderedList")target.start=parseInt(text.slice(node.from,node.from+10))||1;
    if(name==="HardBreak"||name==="HorizontalRule")return;
    let pos=node.from;
    const block=/^(Document|Blockquote|BulletList|OrderedList|ListItem|Table|TableHeader|TableRow)$/.test(name);
    function gap(end){
      if(end>pos&&!block)target.append(text.slice(pos,end));
    }
    for(let c=node.firstChild;c;c=c.nextSibling){
      gap(c.from);
      if(c.name==="URL"&&name==="Link")target.title=text.slice(c.from,c.to);
      else render(target,c,depth+1);
      pos=c.to;
    }
    gap(node.to);
  }
  render(root,markdown.parse(text).topNode,0);
}
export function renderPreview(root,lang,text){
  const content=document.createDocumentFragment();
  if(lang==="Markdown")renderMarkdown(content,text);
  else {
    const formatted=formatJSON(text,false);
    const code=el(content,"pre","readJSON");
    const token=/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g;
    let last=0,count=0;
    for (const m of formatted.matchAll(token)){
      if (++count>10000)break;
      code.append(formatted.slice(last,m.index));
      last=m.index+m[0].length;
      const cls=m[0][0]==='"'?(formatted[last]===":"?"jsonKey":"jsonStr"):"jsonNum";
      el(code,"span",cls).textContent=m[0];
    }
    code.append(formatted.slice(last));
  }
  root.replaceChildren(content);
}
