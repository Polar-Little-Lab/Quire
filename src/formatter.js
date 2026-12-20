import {format as prettier} from "prettier/standalone";
import babel from "prettier/plugins/babel";
import estree from "prettier/plugins/estree";
import typescript from "prettier/plugins/typescript";
import html from "prettier/plugins/html";
import postcss from "prettier/plugins/postcss";
import java from "prettier-plugin-java";
import {format as sql} from "sql-formatter";

const parsers = {Java:"java", JavaScript:"babel", TypeScript:"typescript", HTML:"html", CSS:"css"};
export async function formatCode(lang, source, dialect="sql") {
  if(source.length>200000)throw Error("코드 정렬은 20만 자까지 지원합니다.");
  if(!source.trim())return source;
  const trailing=source.endsWith("\n");
  let result;
  if(lang==="SQL") result=sql(source,{language:dialect,tabWidth:2});
  else {
    if(!Object.hasOwn(parsers, lang))throw Error("지원하지 않는 언어입니다.");
    result=await prettier(source,{parser:parsers[lang],plugins:[babel,estree,typescript,html,postcss,java],tabWidth:2,endOfLine:"lf"});
  }
  return result.replace(/\n+$/,"") + (trailing?"\n":"");
}
