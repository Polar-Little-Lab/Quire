import {transforms} from "../src/transforms.js"
import fs from "node:fs"
const cases=[]
for(const [id,label,run] of transforms){
 if(id.includes("RANDOM"))continue
 let sample="hELLO wORLD. good Day!"
 if(id.includes("SORT"))sample=id.includes("INTEGER")?"23\n-1\n3":id.includes("DECIMAL")?"2.5\n-3.2\n11.1":"red\nblue\na"
 if(id.includes("COMMA"))sample=sample.replaceAll(".",",")
 if(id.includes("TRIM")||id==="EOL2WS")sample="  alpha  \n  beta  "
 if(id.includes("DUP"))sample="cat\ncat\ndog\ncat"
 if(id.includes("REMOVEEMPTY"))sample="cat\n\n   \ndog"
 if(id.includes("TAB"))sample=id==="TAB2SW"?"\tcat\n\tdog":"    cat    dog"
 cases.push({id:"IDM_EDIT_"+id,sample,quire:run(sample)})
}
import {encode} from "../src/codec.js"
for(const [id,enc,eol="LF"] of [
 ["TODOS","UTF-8","CRLF"],["TOUNIX","UTF-8"],["TOMAC","UTF-8","CR"],
 ["CONV2_ANSI","ANSI (1252)"],["CONV2_AS_UTF_8","UTF-8"],["CONV2_UTF_8","UTF-8 BOM"],["CONV2_UTF_16BE","UTF-16BE"],["CONV2_UTF_16LE","UTF-16LE"]
]){
 const s=id==="CONV2_ANSI"?"café\nbeta":"한글\nbeta"
 const sample=(["CONV2_ANSI","CONV2_AS_UTF_8"].includes(id)?"\ufeff":"")+(id==="TOUNIX"?s.replace("\n","\r\n"):s)
 cases.push({id:"IDM_FORMAT_"+id,sample,hex:true,quire:Buffer.from(encode(s,enc,eol)).toString("hex")})
}
fs.writeFileSync("cases.json",JSON.stringify(cases))
