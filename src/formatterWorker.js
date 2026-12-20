import {formatCode} from "./formatter.js";
self.onmessage=async ({data})=>{
  try { self.postMessage({text:await formatCode(data.lang,data.source,data.dialect)}); }
  catch(e) { self.postMessage({error:String(e.message).slice(0,350)}); }
};
