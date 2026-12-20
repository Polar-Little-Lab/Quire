import {encode} from "./codec.js"
// Zero-based offset in serialized bytes, including any BOM. Newline sequences are indivisible.
export function bytePosition(text,encoding,eol,offset){
 if(!Number.isSafeInteger(offset)||offset<0)throw Error("0 이상의 바이트 위치를 입력하세요.")
 const bom=encode("",encoding,eol).length
 if(!offset)return 0
 let bytes=bom,pos=0
 while(pos<text.length){
  if(bytes===offset)return pos
  let end=Math.min(pos+8192,text.length)
  if(end<text.length&&/[\uDC00-\uDFFF]/.test(text[end]))end--
  const count=encode(text.slice(pos,end),encoding,eol).length-bom
  if(bytes+count<=offset){bytes+=count;pos=end;continue}
  for(const ch of text.slice(pos,end)){
    if(bytes===offset)return pos
    bytes+=encode(ch,encoding,eol).length-bom
    if(bytes>offset)throw Error("문자 또는 줄바꿈 중간으로 이동할 수 없습니다.")
    pos+=ch.length
  }
 }
 if(bytes===offset)return pos
 throw Error("파일 범위를 벗어났거나 파일 시작의 인코딩 표시(BOM) 안에 있는 위치입니다.")
}
export function columnPosition(line,column){
 if(!Number.isSafeInteger(column)||column<1)throw Error("열은 1부터 시작합니다.")
 let count=1,pos=0
 for(const ch of line.text){
   if(count===column)break
   pos+=ch.length;count++
 }
 if(count!==column)throw Error("행 길이를 초과했습니다.")
 return line.from+pos
}
