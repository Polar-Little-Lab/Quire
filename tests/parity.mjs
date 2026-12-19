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
fs.writeFileSync("cases.json",JSON.stringify(cases))
