
import {matchBrackets} from "@codemirror/language"
export function jumpBracket(view,extend=false){
 const s=view.state,h=s.selection.main.head
 const match=matchBrackets(s,h,1)||matchBrackets(s,h,-1)
 if(!match?.matched||!match.end)return false
 const a=match.start.from,b=match.end.from
 view.dispatch({selection:extend?{anchor:Math.min(a,b),head:Math.max(a,b)+1}:{anchor:b},scrollIntoView:true})
 return true
}
export function breakLine(text,limit,tabSize){
 const lines=[]
 let start=0,col=0,space=-1
 for(let i=0;i<text.length;){
   const code=text.codePointAt(i)
   const width=code===9?tabSize-col%tabSize:code>=0x1100&&(/[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Extended_Pictographic}]/u.test(String.fromCodePoint(code)))?2:1
   if(col+width>limit&&i>start){
     const end=space>start?space:i
     lines.push(text.slice(start,end));start=i=end;space=-1;col=0;continue
   }
   col+=width;i+=code>65535?2:1
   if(code===32||code===9)space=i
 }
 lines.push(text.slice(start))
 return lines.join("\n")
}
export function lineCommand(view,join=false,edge=0){
 const {doc,selection,tabSize,readOnly}=view.state
 if(readOnly||selection.ranges.length!==1)return false
 const {from,to}=selection.main
 const first=doc.lineAt(from),last=doc.lineAt(Math.max(from,to-1))
 const limit=edge||Math.max(1,Math.floor((view.scrollDOM.clientWidth-(view.dom.querySelector(".cm-gutters")?.offsetWidth||0)-8)/view.defaultCharacterWidth))
 const changes=[]
 if(join){
   for(let i=first.number;i<last.number;i++){
    const row=doc.line(i)
    changes.push({from:row.to,to:row.to+1,insert:row.text.endsWith(" ")?"":" "})
   }
 }else{
   for(let i=first.number;i<=last.number;i++){
    const row=doc.line(i),insert=breakLine(row.text,limit,tabSize)
    if(row.text!==insert)changes.push({from:row.from,to:row.to,insert})
   }
 }
 const mapped=view.state.changes(changes)
 view.dispatch({changes:mapped,selection:{anchor:first.from,head:mapped.mapPos(last.to,1)},userEvent:"input.quire"})
 return true
}

