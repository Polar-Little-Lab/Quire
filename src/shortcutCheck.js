// User-selected shortcuts.xml only. Store a local integrity reference, never execute its contents.
function store(mode, callback) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("quire-shortcut-check", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("refs");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("refs", mode);
      const operation = callback(tx.objectStore("refs"));
      tx.oncomplete = () => {
        db.close();
        resolve(operation.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export async function checkShortcuts(bytes, count) {
  const ref = await store("readonly", (db) => db.get("shortcuts"));
  if (
    ref &&
    (await crypto.subtle.verify("HMAC", ref.key, ref.signature, bytes))
  )
    return "등록한 단축키 XML과 일치합니다.";
  const message = ref
    ? "등록된 파일과 다릅니다. 내용을 직접 확인한 경우에만 기준을 교체하세요."
    : "단축키 " +
      count +
      "개를 검사했습니다. 이 파일을 변경 확인 기준으로 등록할까요?";
  if (
    !confirm(
      message +
        "\n이 기기의 Quire에서만 확인할 수 있습니다. 파일은 실행하지 않습니다.",
    )
  )
    return ref
      ? "XML이 변경되었습니다. 기존 기준을 유지합니다."
      : "구문 검사 완료 · 등록하지 않았습니다.";
  const key = await crypto.subtle.generateKey(
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, bytes);
  await store("readwrite", (db) => db.put({ key, signature }, "shortcuts"));
  return "단축키 XML 기준을 등록했습니다.";
}
