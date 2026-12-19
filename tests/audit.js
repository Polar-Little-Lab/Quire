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
return result
}
