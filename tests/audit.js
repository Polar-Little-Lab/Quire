import {foldedRanges} from "@codemirror/language"
// Included in the test bundle only. Never ship the test entry point in Quire.html.
window.audit=async()=>{
const result={}
let clip=""
Object.defineProperty(navigator,"clipboard",{value:{writeText:async s=>{clip=s},readText:async()=>clip}})
const text=()=>doc().toString(),sel=(anchor,head=anchor)=>v().dispatch({selection:{anchor,head}}),selection=()=>current.state.selection.ranges.map(x=>[x.from,x.to])
const open=(content,name="example.txt")=>{
  const bytes=new TextEncoder().encode(content)
  const d=make(name,content,{bytes})
  switchTo(d)
  sel(0)
  return d
}
const check=async(key,op,read=text)=>{await go(op);result[key]=read()}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await go("new")
result.FILE_NEW=[doc().length,Number(current.dirty)]
await opened([new File(["one two one"],"example.txt")])
result.FILE_OPEN=text()
sel(0,3);await go("copyText");sel(11)
await check("EDIT_PASTE","pasteText")
result.EDIT_COPY=text()
sel(0,3);await check("EDIT_CUT","cutText")
const writes=[],urls=new Map(),createURL=URL.createObjectURL;URL.createObjectURL=b=>{const u=createURL(b);urls.set(u,b);return u}
const orig=HTMLAnchorElement.prototype.click
HTMLAnchorElement.prototype.click=function(){writes.push(urls.get(this.href).text())}
await go("save");result.FILE_SAVE=await writes[0]
const one=open("abc"),two=open("xyz","other.txt")
for(const d of [one,two]){switchTo(d);sel(0,1);await go("deleteText")}
await go("saveAll");result.FILE_SAVEALL=await Promise.all(writes.slice(1))
HTMLAnchorElement.prototype.click=orig;URL.createObjectURL=createURL
for(const [key,sample,op] of [["INS_TAB","red\nblue"],["RMV_TAB","\tred\n    blue"],["SPLIT_LINES","short words"],["JOIN_LINES","a   \n  b\nc","joinLines"],["BLANKLINEABOVECURRENT","a\nb","blankAbove"]]){
 open(sample);sel(0,op==="blankAbove"?0:sample.length);await check("EDIT_"+key,op||"EDIT_"+key)
}
open("cat Cat cats cat cat")
await go("multiSelect")
for(const type of ["ALL","NEXT","UNDO","SSKIP"]){
 for(const flag of ["","MATCHCASE","WHOLEWORD","MATCHCASEWHOLEWORD"]){
  sel(0,3);$("multiCase").checked=flag.includes("MATCHCASE");$("multiWord").checked=flag.includes("WHOLEWORD")
  if(["UNDO","SSKIP"].includes(type))await go("multi:next")
  await check("EDIT_MULTISELECT"+type+flag,"multi:"+({ALL:"all",NEXT:"next",UNDO:"remove",SSKIP:"skip"}[type]),selection)
  if(["UNDO","SSKIP"].includes(type))break
 }
}
const lockA=open("abc"),lockB=open("xyz")
for(const [key,op] of [["TOGGLEREADONLY","toggleLock"],["SETREADONLYFORALLDOCS","lockAll"],["CLEARREADONLYFORALLDOCS","unlockAll"]])
 await check("EDIT_"+key,op,()=>[+!!lockA.lock,+!!lockB.lock])
open("cat dog cat dog cat")
for(const [key,op] of [["SETANDFINDNEXT","selNext"],["FINDNEXT","next"],["FINDPREV","prev"],["SETANDFINDPREV","selPrev"],["VOLATILE_FINDNEXT","volatileNext"],["VOLATILE_FINDPREV","volatilePrev"]]){
 if(!key.startsWith("FIND"))sel(8,11)
 await check("SEARCH_"+key,op,selection)
}
await go("endfind")
open("f(a(b)c)","a.js")
for(const id of ["SEARCH_GOTOMATCHINGBRACE","SEARCH_SELECTMATCHINGBRACES"]){
 sel(1);await check(id,id,selection)
}
for(const [k,name] of Object.entries({TAB_SPACE:"spaces",EOL:"eol",NPC:"npc",NPC_CCUNIEOL:"unicode",ALL_CHARACTERS:"all",INDENT_GUIDE:"indent",WRAP_SYMBOL:"wrapMark",WRAP:"wrap"})){
 const actions=[!!pref[name]]
 for(let i=0;i<2;i++){await go(name==="wrap"?"wrap":"flip:"+name);actions.push(!!pref[name])}
 result["VIEW_"+k]=actions
}
const base=pref.size
for(const [k,op] of [["ZOOMIN","zoomIn"],["ZOOMOUT","zoomOut"],["ZOOMIN","zoomIn"],["ZOOMRESTORE","zoomReset"]])await check("VIEW_"+k,op,()=>pref.size-base)
for(const [k,name] of Object.entries({ANSI:"ANSI (1252)",AS_UTF_8:"UTF-8",UTF_8:"UTF-8 BOM",UTF_16BE:"UTF-16BE",UTF_16LE:"UTF-16LE",KOREAN_WIN:"CP949",EUC_KR:"EUC-KR"})){
 open("ABCD");await go("format");$("enc").value=name;await go("setformat");result["FORMAT_"+k]=[current.enc===name,text()]
}

for(const [key,sample] of Object.entries({BLOCK_COMMENT:"alpha\nbeta",BLOCK_COMMENT_SET:"alpha\nbeta",BLOCK_UNCOMMENT:"// alpha\n// beta",STREAM_COMMENT:"alpha",STREAM_UNCOMMENT:"/*alpha*/",REDACT_SELECTION:"a b\nc\td"})){
 open(sample,"example.js");sel(0,sample.length)
 await check("EDIT_"+key,({BLOCK_COMMENT:"toggleComment2",REDACT_SELECTION:"maskText"})[key]||"EDIT_"+key)
}
open("abcd\nefgh\nijkl")
for(const [key,op] of [["BEGINENDSELECT","startSelect"],["BEGINENDSELECT_COLUMNMODE","startColumn"]]){
 sel(1);await go(op);sel(13);await check("EDIT_"+key,op,selection)
}
open("cat dog cat end cat")
await go("colorMarks")
const marked=()=>{
 const indexes=new Set()
 current.state.field(paintField).between(0,doc().length,(from,to)=>{for(let i=from;i<to;i++)indexes.add(i)})
 return [...indexes].sort((a,b)=>a-b)
}
for(let i=1;i<=5;i++){
 $("colorSlot").selectedIndex=i-1;sel(0,3)
 for(const [key,op,read] of [["MARKONEEXT","one",marked],["MARKALLEXT","all",marked],["GONEXTMARKER","next",selection],["GOPREVMARKER","prev",selection]]) await check("SEARCH_"+key+i,"paint:"+op,read)
 await check("SEARCH_STYLE"+i+"TOCLIP","copyColor:"+(i-1),()=>clip)
 await check("SEARCH_UNMARKALLEXT"+i,"paint:clear",marked)
}
sel(0,3);$("colorSlot").selectedIndex=0;await go("paint:all")
sel(4,7);$("colorSlot").selectedIndex=1;await go("paint:all")
await check("SEARCH_ALLSTYLESTOCLIP","copyColor:5",()=>clip)
await check("SEARCH_CLEARALLMARKS","paint:clearAll",marked)
for(const [key,op] of Object.entries({TOGGLE_BOOKMARK:"toggle",NEXT_BOOKMARK:"nextmark",PREV_BOOKMARK:"prevBookmark",CLEAR_BOOKMARKS:"clear",INVERSEMARKS:"invertBookmarks",CUTMARKEDLINES:"cutMarks",COPYMARKEDLINES:"copymarks",PASTEMARKEDLINES:"pasteMarks",DELETEMARKEDLINES:"delmarks",DELETEUNMARKEDLINES:"keepBookmarks"})){
 open("one\ntwo\ntri\nend")
 sel(0,3);await go("copyText");for(const pos of [4,12]){sel(pos);await go("toggle")}
 sel(0)
 await check("SEARCH_"+key,op,["nextmark","prevBookmark"].includes(op)?selection:["toggle","clear","invertBookmarks"].includes(op)?()=>current.state.field(marks).map(n=>doc().lineAt(n).number-1).sort():op==="copymarks"?()=>clip:text)
}
open("if (true) {\n".repeat(8)+"run();\n"+"}\n".repeat(8),"example.js")
await wait(150)
function folded(){
 const list=[]
 foldedRanges(current.state).between(0,doc().length,(a,b)=>list.push(doc().lineAt(a).number-1))
 return list
}
for(const k of ["VIEW_FOLDALL","VIEW_UNFOLDALL","VIEW_FOLD_CURRENT","VIEW_UNFOLD_CURRENT"])await check(k,k,folded)
for(let i=1;i<=8;i++){
 await check("VIEW_FOLD_"+i,"foldDepth:"+i,folded)
 await check("VIEW_UNFOLD_"+i,"expandDepth:"+i,folded)
}
sel(12,24);await check("VIEW_HIDELINES","hideLines",()=>{
 const hidden=[];foldedRanges(current.state).between(0,doc().length,(a,b)=>{
 for(let i=doc().lineAt(a).number;i<=doc().lineAt(b).number;i++)hidden.push(i-1)
 });return hidden
})

return result
}
