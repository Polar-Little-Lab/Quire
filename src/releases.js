// Quire tags use major.minor.patch and an optional numbered release candidate.
function parse(value) {
  const m = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})(?:-rc\.([1-9]\d{0,8}))?$/.exec(value);
  return m && [+m[1], +m[2], +m[3], m[4] ? +m[4] : Infinity];
}
function compare(a,b) {
  for (let i=0;i<a.length;i++) if (a[i]!==b[i]) return a[i]>b[i] ? 1 : -1;
  return 0;
}
export function releaseStatus(current, releases) {
  const here = parse(current);
  if (!here || !Array.isArray(releases)) throw Error("버전 정보를 읽을 수 없습니다.");
  let best;
  for (const r of releases) {
    if (r?.draft !== false || typeof r.tag_name !== "string" || !r.tag_name.startsWith("v")) continue;
    const version = r.tag_name.slice(1), parts = parse(version);
    if (!parts || (here[3] === Infinity && (r.prerelease || parts[3] !== Infinity))) continue;
    if (!Array.isArray(r.assets) || !r.assets.some(a=>a?.name==="Quire-"+r.tag_name+"-macOS.zip" && a.state==="uploaded")) continue;
    if (!best || compare(parts,best.parts)>0) best={version,parts};
  }
  if (!best) return null;
  return {version:best.version, order:compare(best.parts,here)};
}
