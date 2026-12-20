import { validatePlugin } from "./plugins.js";

export function parseCatalog(data) {
  const {format, revision, entries} = data;
  if(format !== 1 || typeof revision !== "string" || !/^[a-f0-9]{40}$/.test(revision)
     || !Array.isArray(entries) || !entries.length || entries.length>100)
    throw Error("지원하지 않는 확장 목록입니다.");
  const ids = new Set();
  return entries.map(entry=>{
    const {id, name, author, version, description, sha256} = entry;
    if(entry.format!==1 || typeof id!=="string" || !/^community\.[a-z][a-z0-9.-]*$/.test(id)
       || ids.has(id) || typeof sha256!=="string" || !/^[a-f0-9]{64}$/.test(sha256)
       || ![description,name,author].every(x=>typeof x==="string" && x.trim() && x.length<=160 && !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(x)))
      throw Error("확장 목록의 항목이 중복되었거나 파일 확인 정보가 올바르지 않습니다.");
    ids.add(id);
    const item={format:1,id,name,author,version};
    validatePlugin({...item,steps:[{kind:"trim"}]});
    return {item, description, icon:"plugins", revision, sha256};
  });
}

export async function verifyPackage(entry, bytes) {
  if(bytes.length>131072)throw Error("확장 크기를 초과했습니다.");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if(Array.from(hash, x=>x.toString(16).padStart(2,"0")).join("")!==entry.sha256)
    throw Error("확장 파일의 SHA-256이 일치하지 않습니다.");
  const item=validatePlugin(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));
  if(Object.keys(entry.item).some(k=>entry.item[k]!==item[k]))
    throw Error("목록과 확장 정보가 일치하지 않습니다.");
  return item;
}

let serial=0;
const pending=new Map();
export function requestResource(bridge, resource, details={}) {
  if(!bridge)throw Error("Mac 기본 창에서 사용할 수 있습니다.");
  const ticket=++serial;
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{pending.delete(ticket); reject(Error("요청 시간이 초과되었습니다."))},25000);
    pending.set(ticket,p=>{
      clearTimeout(timeout);
      if(p.error)reject(Error(p.error));
      else resolve(p.data);
    });
    bridge.postMessage({op:"resource",resource,ticket,...details});
  });
}
export function acceptResource(p) {
  pending.get(p.ticket)?.(p);
  pending.delete(p.ticket);
}
