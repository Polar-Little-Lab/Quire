#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
sed '/^final class App:/,$d' mac/main.swift > "$tmp/main.swift"
cat >> "$tmp/main.swift" <<'SWIFT'
private func runChecks() throws {
    let fm=FileManager.default,dir=URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
    let log=dir.appendingPathComponent("sample.log"),original=Data("start\n".utf8)
    try original.write(to:log)
    let before=try tailState(log,original)
    let f=try FileHandle(forWritingTo:log)
    try f.seekToEnd()
    let extra=Data("새 로그\n".utf8)
    try f.write(contentsOf:extra)
    try f.close()
    let change=try pollLog(log,before)
    precondition(change?.0==extra)
    let out=dir.appendingPathComponent("copy.log")
    let stamp=try fingerprint(log)
    try writeLargeCopy(log,out,stamp,[["from":0,"to":5,"data":Data("end".utf8).base64EncodedString()]])
    let saved=try Data(contentsOf:out)
    precondition(saved==Data("end\n".utf8)+extra)
    try Data().write(to:log)
    do { _=try pollLog(log,before);fatalError("truncation missed") } catch FileIssue.changed {}
    do { try writeLargeCopy(log,dir.appendingPathComponent("bad"),stamp,[]);fatalError("stale input") } catch FileIssue.changed {}
    let backups=dir.appendingPathComponent("backups")
    try fm.createDirectory(at:backups,withIntermediateDirectories:true)
    for mode in ["사용 안 함","최근 1개","최근 1개","버전별 보관","버전별 보관"]{
        try backup(original,log,mode,backups)
    }
    let copies=try fm.contentsOfDirectory(at:backups,includingPropertiesForKeys:nil)
    precondition(copies.count==3)
    for item in copies {let content=try Data(contentsOf:item);precondition(content==original)}
    let fixture=dir.resolvingSymlinksInPath().appendingPathComponent("batch.txt")
    try original.write(to:fixture)
    try commitReplacement(fixture,original,extra,backups)
    do {try commitReplacement(fixture,original,original,backups);fatalError("stale overwrite")}catch FileIssue.changed {}
    let committed=try Data(contentsOf:fixture)
    precondition(committed==extra)
    let raw=Data(repeating:65,count:34*1024*1024)
    try raw.write(to:log)
    let changed=Data("한글".utf8)
    try writeLargeCopy(log,log,try fingerprint(log),[["from":100,"to":105,"data":changed.base64EncodedString()]],true,"최근 1개",backups)
    let updated=try Data(contentsOf:log)
    var expected=raw;expected.replaceSubrange(100..<105,with:changed);precondition(updated==expected)
    let all=try fm.contentsOfDirectory(at:backups,includingPropertiesForKeys:nil)
    let matches=try all.filter{try Data(contentsOf:$0)==raw}
    precondition(matches.count==1)
    print("Native backup, tail, truncation, range copy and stale input checks passed")
}
try runChecks()
SWIFT
xcrun swift -swift-version 5 "$tmp/main.swift" "$tmp"
python3 tests/boost.py build/Quire.app/Contents/MacOS/QuireRegex
