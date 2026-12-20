import UniformTypeIdentifiers
import Cocoa
import WebKit
import CryptoKit

// Native operations only accept file handles issued by a user-selected file panel.
private struct Handle {
    let url: URL
    var digest: SHA256.Digest
}
private struct TailState {
    let inode: UInt64
    let size: Int
    let end: Data
    let date: Date?
}
private func tailState(_ url: URL,_ bytes:Data) throws -> TailState {
    let attr=try FileManager.default.attributesOfItem(atPath:url.path)
    return TailState(inode:(attr[.systemFileNumber] as? NSNumber)?.uint64Value ?? 0,size:bytes.count,end:Data(bytes.suffix(256)),date:attr[.modificationDate] as? Date)
}

private func userFolder(_ key:String)->URL?{
    guard let path=UserDefaults.standard.string(forKey:key) else{return nil}
    return URL(fileURLWithPath:path,isDirectory:true)
}
private func trimVersions(_ folder:URL,_ key:String,_ latest:URL) {
    let count=UserDefaults.standard.integer(forKey:"backupCount")
    guard (1...500).contains(count) else{return}
    let fm=FileManager.default
    guard let list=try? fm.contentsOfDirectory(at:folder,includingPropertiesForKeys:[.isRegularFileKey,.isSymbolicLinkKey,.creationDateKey]) else{return}
    let items=list.compactMap{url->(URL,Date)? in
        let name=url.lastPathComponent
        guard url != latest, name.hasPrefix(key+"-"),name.hasSuffix(".bak"),
              name.count>41, UUID(uuidString:String(name.dropLast(4).suffix(36))) != nil,
              let props=try? url.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey,.creationDateKey]),
              props.isRegularFile==true,props.isSymbolicLink != true,let created=props.creationDate else{return nil}
        return (url,created)
    }.sorted{$0.1 > $1.1}
    for (url,_) in items.dropFirst(count-1) {try? fm.trashItem(at:url,resultingItemURL:nil)}
}


private func backupDirectory() throws -> URL {
    if let chosen=userFolder("backupFolder"){
        let folder=chosen.appendingPathComponent("Quire-Backups",isDirectory:true)
        try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
        return folder
    }
    let dir=try FileManager.default.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true).appendingPathComponent("Quire/Backups",isDirectory:true)
    try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
    return dir
}
private func backup(_ bytes:Data,_ url:URL,_ mode:String?,_ directory:URL? = nil) throws {
    if mode=="사용 안 함" {return}
    let dir=try directory ?? backupDirectory()
    let key=SHA256.hash(data:Data(url.standardizedFileURL.path.utf8)).prefix(10).map{String(format:"%02x",$0)}.joined()
    let name=key + (mode=="최근 1개" ? ".bak" : "-"+String(Int(Date().timeIntervalSince1970))+"-"+UUID().uuidString+".bak")
    let path=dir.appendingPathComponent(name)
    try bytes.write(to:path,options:.atomic)
    try FileManager.default.setAttributes([.posixPermissions:0o600],ofItemAtPath:path.path)
    if directory==nil && mode != "최근 1개" {trimVersions(dir,key,path)}
}
private func fingerprint(_ url: URL) throws -> String {
    let a = try FileManager.default.attributesOfItem(atPath:url.path)
    return [a[.systemFileNumber],a[.size],a[.modificationDate] as? Date].map{String(describing:$0)}.joined(separator:"/") + String((a[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0)
}
private func writeLargeCopy(_ input:URL,_ output:URL,_ expected:String,_ patches:[[String:Any]],_ overwrite:Bool=false,_ mode:String?=nil,_ directory:URL?=nil) throws {
    let fm=FileManager.default
    guard try fingerprint(input)==expected,overwrite ? input==output : !fm.fileExists(atPath:output.path) else {throw FileIssue.changed}
    let tmp=output.deletingLastPathComponent().appendingPathComponent(".quire-"+UUID().uuidString)
    guard fm.createFile(atPath:tmp.path,contents:nil,attributes:[.posixPermissions:0o600]) else {throw FileIssue.unreadable}
    defer {try? fm.removeItem(at:tmp)}
    let src=try FileHandle(forReadingFrom:input)
    defer {try? src.close()}
    let dst=try FileHandle(forWritingTo:tmp)
    defer {try? dst.close()}
    let size=Int(try src.seekToEnd())
    try src.seek(toOffset:0)
    var offset=0
    func copyUntil(_ end:Int) throws {
        while offset<end {
            guard let bytes=try src.read(upToCount:min(end-offset,1048576)),!bytes.isEmpty else {throw FileIssue.changed}
            try dst.write(contentsOf:bytes)
            offset+=bytes.count
        }
    }
    for patch in patches {
        guard let from=patch["from"] as? Int,let to=patch["to"] as? Int,offset<=from,from<=to,to<=size,
              let raw=patch["data"] as? String,let data=Data(base64Encoded:raw) else {throw FileIssue.unreadable}
        try copyUntil(from)
        try dst.write(contentsOf:data)
        try src.seek(toOffset:UInt64(to))
        offset=to
    }
    try copyUntil(size)
    try dst.synchronize()
    guard try fingerprint(input)==expected else {throw FileIssue.changed}
    if overwrite {
        if mode != "사용 안 함" {
            let folder=try directory ?? backupDirectory()
            let key=SHA256.hash(data:Data(input.standardizedFileURL.path.utf8)).prefix(10).map{String(format:"%02x",$0)}.joined()
            let bak=folder.appendingPathComponent(key+(mode=="최근 1개" ? ".bak" : "-"+String(Int(Date().timeIntervalSince1970))+"-"+UUID().uuidString+".bak"))
            let tempBackup=folder.appendingPathComponent(UUID().uuidString)
            defer {try? fm.removeItem(at:tempBackup)}
            try fm.copyItem(at:input,to:tempBackup)
            try fm.setAttributes([.posixPermissions:0o600],ofItemAtPath:tempBackup.path)
            guard try fingerprint(input)==expected else {throw FileIssue.changed}
            if fm.fileExists(atPath:bak.path) { _=try fm.replaceItemAt(bak,withItemAt:tempBackup) }
            else {try fm.moveItem(at:tempBackup,to:bak)}
            if directory==nil && mode != "최근 1개" {trimVersions(folder,key,bak)}
        }
        guard try fingerprint(input)==expected else {throw FileIssue.changed}
        _=try fm.replaceItemAt(input,withItemAt:tmp)
    } else {try fm.moveItem(at:tmp,to:output)}
}

private enum FileIssue: LocalizedError {
    case tooLarge, changed, unreadable
    var errorDescription: String? {
        switch self {
        case .tooLarge: return "32 MiB 이하의 파일만 열 수 있습니다."
        case .changed: return "원본이 변경되었습니다. 다른 이름으로 저장하세요."
        case .unreadable: return "파일을 읽을 수 없습니다."
        }
    }
}
private func readDocument(_ url: URL) throws -> Data {
    let attr = try url.resourceValues(forKeys: [.fileSizeKey, .isRegularFileKey])
    guard attr.isRegularFile == true else { throw FileIssue.unreadable }
    guard (attr.fileSize ?? 0) <= 33554432 else { throw FileIssue.tooLarge }
    return try Data(contentsOf: url)
}
private func pollLog(_ url:URL,_ old:TailState) throws -> (Data,TailState)? {
    let offset=old.size
    let attr=try FileManager.default.attributesOfItem(atPath:url.path)
    let inode=(attr[.systemFileNumber] as? NSNumber)?.uint64Value ?? 0
    let size=(attr[.size] as? NSNumber)?.intValue ?? 0
    let date=attr[.modificationDate] as? Date
    guard inode==old.inode,size>=offset else {throw FileIssue.changed}
    if size==offset {
        guard date==old.date else {throw FileIssue.changed}
        return nil
    }
    let f=try FileHandle(forReadingFrom:url);defer {try? f.close()}
    try f.seek(toOffset:UInt64(offset-old.end.count))
    guard (try f.read(upToCount:old.end.count) ?? Data())==old.end else {throw FileIssue.changed}
    let bytes=try f.read(upToCount:min(size-offset,1048576)) ?? Data()
    let state=TailState(inode:inode,size:offset+bytes.count,end:Data((old.end+bytes).suffix(256)),date:date)
    return (bytes,state)
}

private func commitReplacement(_ file:URL,_ before:Data,_ after:Data,_ folder:URL?=nil) throws {
    let fm=FileManager.default
    guard after.count<=33554432, file.resolvingSymlinksInPath().standardizedFileURL==file.standardizedFileURL,
          try readDocument(file)==before else {throw FileIssue.changed}
    let attrs=try fm.attributesOfItem(atPath:file.path)
    guard (attrs[.referenceCount] as? NSNumber)?.intValue==1, fm.isWritableFile(atPath:file.path) else {throw FileIssue.unreadable}
    try backup(before,file,"버전별 보관",folder)
    guard try readDocument(file)==before else {throw FileIssue.changed}
    try after.write(to:file,options:.atomic)
}
final class App: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {
    private var window: NSWindow!
    private var detached: NSWindow?
    private var web: WKWebView!
    private var files = [String:Handle]()
    private var queue = [URL]()
    private var ready = false
    private var quitting = false
    private var checking = false
    private var tailBusy = false
    private var stamps = [String:String]()
    private var largeFiles = [String:URL]()
    private var tails = [String:TailState]()
    private var saving = false
    private let io = DispatchQueue(label: "local.quire.io", qos: .userInitiated)
    func applicationDidFinishLaunching(_ note: Notification) {
        let cfg = WKWebViewConfiguration()
        if CommandLine.arguments.contains("--no-session") {
            cfg.userContentController.addUserScript(WKUserScript(source:"window.quireIndependent=true",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        cfg.userContentController.add(self, name: "quire")
        web = WKWebView(frame: .zero, configuration: cfg)
        web.uiDelegate = self
        web.navigationDelegate = self
        window = NSWindow(contentRect: NSRect(x: 0,y: 0,width: 1220,height: 780),
                          styleMask: [.titled,.closable,.miniaturizable,.resizable], backing: .buffered, defer: false)
        window.minSize = NSSize(width: 780, height: 540)
        window.title = "Quire"
        window.titlebarAppearsTransparent = true
        if #available(macOS 11.0, *) { window.titlebarSeparatorStyle = .none }
        window.contentView = web
        window.delegate = self
        window.isReleasedWhenClosed = false
        window.center()
        window.setFrameAutosaveName("QuireMain")
        menus()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        let html = Bundle.main.url(forResource: "Quire", withExtension:"html")!
        web.loadFileURL(html, allowingReadAccessTo: html)
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy)->Void) {
        if webView !== web { decisionHandler(action.request.url?.absoluteString == "about:blank" ? .allow : .cancel); return }
        decisionHandler(action.request.url?.standardizedFileURL == Bundle.main.url(forResource:"Quire", withExtension:"html")?.standardizedFileURL ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard webView === web else {return}
        ready = true
        let args=CommandLine.arguments
        if let index=args.firstIndex(of:"--file"),args.indices.contains(index+1){
            let input=URL(fileURLWithPath:args[index+1])
            if !queue.contains(input){queue.append(input)}
        }
        queue.forEach(openURL)
        queue.removeAll()
    }
    func application(_ application: NSApplication, open urls: [URL]) {
        for url in urls where url.isFileURL {
            if ready { openURL(url) } else { queue.append(url) }
        }
    }
    private func menus(){
        let bar = NSMenu()
        func add(_ name:String)->NSMenu {
            let root = NSMenuItem(title:name,action:nil,keyEquivalent:"")
            bar.addItem(root)
            let m = NSMenu(title:name); root.submenu = m; return m
        }
        func item(_ m:NSMenu,_ name:String,_ key:String,_ op:String,_ mods:NSEvent.ModifierFlags = [.command]){
            let it = m.addItem(withTitle:name,action:#selector(action(_:)),keyEquivalent:key)
            it.target = self; it.representedObject = op; it.keyEquivalentModifierMask = mods
        }
        let app = add("Quire")
        item(app,"Quire 정보 및 업데이트…","","versions")
        item(app,"설정…",",","settings")
        app.addItem(withTitle:"Quire 가리기",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(withTitle:"Quire 종료",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let f = add("파일")
        item(f,"새 문서","n","new");item(f,"열기…","o","open")
        item(f,"저장","s","save");item(f,"다른 이름으로 저장…","s","saveas",[.command,.shift])
        item(f,"탭 닫기","w","close")
        item(f,"최근 닫은 탭 다시 열기","t","reopenClosed",[.command,.shift])
        item(f,"저장 및 복구…","","recovery")
        let edit = add("편집")
        item(edit,"실행 취소","z","undo");item(edit,"다시 실행","z","redo",[.command,.shift])
        for (label,sel,key) in [("잘라내기","cut:","x"),("복사","copy:","c"),("붙여넣기","paste:","v"),("전체 선택","selectAll:","a")] {
            edit.addItem(withTitle:label,action:NSSelectorFromString(sel),keyEquivalent:key)
        }
        item(edit,"열 편집","c","col",[.command,.option])
        let search = add("검색")
        item(search,"찾기","f","find");item(search,"바꾸기","f","replace",[.command,.option])
        item(search,"여러 파일 검색","f","folder",[.command,.shift])
        let view = add("보기")
        item(view,"모든 명령","p","more",[.command,.shift]);item(view,"문서 목록","","side")
        item(view,"화면 분할","","split");item(view,"문서 맵","","map")
        let tools=add("도구")
        item(tools,"함수 목록","","outline");item(tools,"확장 관리","","plugins")
        item(tools,"Mac 도구 및 실행","","external");item(f,"인쇄…","p","printText")
        let help=add("도움말")
        item(help,"가이드 및 FAQ","","help")
        NSApp.mainMenu=bar
    }
    @objc private func action(_ sender:NSMenuItem){
        if let op=sender.representedObject as? String { send(["op":"action","action":op]) }
    }
    func windowShouldClose(_ sender:NSWindow)->Bool {
        NSApp.terminate(nil);return false
    }
    func applicationShouldTerminate(_ app:NSApplication)->NSApplication.TerminateReply {
        if !ready || quitting {return .terminateNow}
        if saving || checking {NSSound.beep();return .terminateCancel}
        checking=true
        web.callAsyncJavaScript("return await window.quireFlush()", arguments:[:], in:nil, in:.page) { [self] result in
            let saved=((try? result.get()) as? Bool) == true
            var ok=saved
            if !saved {
                let alert=NSAlert()
                alert.alertStyle = .warning
                alert.messageText="저장하지 않은 변경이 있을 수 있습니다."
                alert.informativeText="모든 변경이 복구본에 보관됐는지 확인할 수 없습니다. 편집기로 돌아가 문서를 저장하세요."
                let cancel=alert.addButton(withTitle:"편집기로 돌아가기")
                cancel.keyEquivalent="\r"
                let discard=alert.addButton(withTitle:"저장하지 않고 종료")
                discard.hasDestructiveAction=true
                ok=alert.runModal() == .alertSecondButtonReturn
            }
            checking=false;quitting=ok
            NSApp.reply(toApplicationShouldTerminate:ok)
        }
        return .terminateLater
    }
    private func send(_ obj:[String:Any]){
        web.callAsyncJavaScript("window.quireReceive(payload)", arguments:["payload":obj], in:nil, in:.page, completionHandler:nil)
    }
    private let recentKey="recentDiskPaths"
    private var recentLimit:Int {
        let n=UserDefaults.standard.integer(forKey:"recentLimit")
        return [5,10,20,30,50].contains(n) ? n : 20
    }
    private func rememberDisk(_ url:URL) {
        let prefs=UserDefaults.standard
        guard prefs.bool(forKey:"rememberDisk") else {return}
        let others=(prefs.stringArray(forKey:recentKey) ?? []).filter{$0 != url.path}
        prefs.set([url.path]+Array(others.prefix(recentLimit-1)),forKey:recentKey)
    }
    private func diskHistory(_ op:String,_ p:[String:Any]){
        let prefs=UserDefaults.standard
        if op=="diskLimit",let n=p["limit"] as? Int,[5,10,20,30,50].contains(n) {
            prefs.set(n,forKey:"recentLimit")
            let paths=prefs.stringArray(forKey:recentKey) ?? []
            prefs.set(Array(paths.prefix(n)),forKey:recentKey)
        }
        if op=="toggleDisk" {prefs.set(!prefs.bool(forKey:"rememberDisk"),forKey:"rememberDisk")}
        let enabled=prefs.bool(forKey:"rememberDisk")
        if !enabled || op=="clearDisk" {prefs.removeObject(forKey:recentKey)}
        var paths=prefs.stringArray(forKey:recentKey) ?? []
        if op=="openDisk",let id=p["index"] as? Int,paths.indices.contains(id),paths[id]==p["path"] as? String {
            let url=URL(fileURLWithPath:paths[id])
            if FileManager.default.isReadableFile(atPath:url.path){openURL(url);return}
            if confirm("파일을 찾을 수 없습니다. 최근 파일 목록에서만 제거할까요?"){
                paths.remove(at:id);prefs.set(paths,forKey:recentKey)
            }
        }
        send(["op":"diskHistory","enabled":enabled,"paths":paths,"limit":recentLimit])
    }
    private func backupBeforeSave(_ bytes:Data,_ url:URL,_ mode:String?) throws {
        do {try backup(bytes,url,mode)}
        catch {
            let message="백업을 만들 수 없습니다.\n"+url.lastPathComponent+"\n"+error.localizedDescription+"\n이번 한 번만 백업 없이 덮어쓸까요?"
            let proceed=DispatchQueue.main.sync { () -> Bool in
                let alert=NSAlert();alert.messageText=message
                alert.addButton(withTitle:"저장 취소");alert.addButton(withTitle:"백업 없이 저장")
                return alert.runModal() == .alertSecondButtonReturn
            }
            if !proceed {throw error}
        }
    }
    private func openURL(_ url:URL) {
        io.async { [self] in
            do {
                let attrs=try url.resourceValues(forKeys:[.isRegularFileKey,.fileSizeKey])
                guard attrs.isRegularFile == true else {throw FileIssue.unreadable}
                if let size=attrs.fileSize, size>33554432 {
                    let id=UUID().uuidString
                    let stamp=try fingerprint(url)
                    DispatchQueue.main.async { [self] in
                        largeFiles[id]=url;stamps[id]=stamp;rememberDisk(url)
                        send(["op":"large","path":url.path,"modified":Int(((try? url.resourceValues(forKeys:[.contentModificationDateKey]))?.contentModificationDate?.timeIntervalSince1970 ?? 0)*1000),"name":url.lastPathComponent,"token":id,"size":size])
                    }
                    return
                }
                let bytes=try readDocument(url)
                let tail=try tailState(url,bytes)
                let h=Handle(url:url,digest:SHA256.hash(data:bytes))
                let token=UUID().uuidString
                let str=bytes.base64EncodedString()
                DispatchQueue.main.async { [self] in
                    files[token]=h; tails[token]=tail;rememberDisk(url)
                    send(["op":"open","path":url.path,"modified":Int(((try? url.resourceValues(forKeys:[.contentModificationDateKey]))?.contentModificationDate?.timeIntervalSince1970 ?? 0)*1000),"name":url.lastPathComponent,"token":token,"data":str])
                }
            } catch { DispatchQueue.main.async { [self] in send(["op":"open","error":error.localizedDescription]) } }
        }
    }
    private func save(_ p:[String:Any]) {
        guard let id=p["id"] as? Int,let raw=p["data"] as? String else {return}
        guard !saving else {send(["op":"cancel","id":id,"error":"저장 중입니다."]);return}
        let token=p["token"] as? String ?? UUID().uuidString
        let handle=files[token]
        let url:URL
        if let h=handle {url=h.url}
        else {
            let panel=NSSavePanel();panel.directoryURL=userFolder("startFolder")
            panel.nameFieldStringValue=p["name"] as? String ?? "메모.txt"
            guard panel.runModal() == .OK,let picked=panel.url else {send(["op":"cancel","id":id]);return}
            url=picked
        }
        saving=true
        io.async { [self] in
            do {
                guard let data=Data(base64Encoded:raw) else {throw FileIssue.unreadable}
                if let h=handle {
                    guard let disk=try? readDocument(url),SHA256.hash(data:disk)==h.digest else {throw FileIssue.changed}
                    try backupBeforeSave(disk,url,p["backup"] as? String)
                    guard SHA256.hash(data:try readDocument(url))==h.digest else {throw FileIssue.changed}
                } else if FileManager.default.fileExists(atPath:url.path) {
                    let original=try readDocument(url)
                    try backupBeforeSave(original,url,p["backup"] as? String)
                    guard try readDocument(url)==original else {throw FileIssue.changed}
                }
                try data.write(to:url,options:.atomic)
                let newTail=try tailState(url,data)
                let updated=Handle(url:url,digest:SHA256.hash(data:data))
                DispatchQueue.main.async { [self] in
                    saving=false;files[token]=updated;tails[token]=newTail;rememberDisk(url)
                    send(["op":"saved","token":token,"path":url.path,"modified":Int(((try? url.resourceValues(forKeys:[.contentModificationDateKey]))?.contentModificationDate?.timeIntervalSince1970 ?? 0)*1000),"name":url.lastPathComponent,"id":id])
                }
            } catch { DispatchQueue.main.async { [self] in saving=false;send(["op":"cancel","id":id,"error":error.localizedDescription]) } }
        }
    }
    private var runningTool:Process?
    // Run bounded local searches outside the UI process.
    private let searchQueue: OperationQueue = {
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = 2
        return queue
    }()
    private func boostSearch(_ p:[String:Any], _ ticket:Int) {
        guard let pattern = p["find"] as? String, let text = p["text"] as? String,
              let replacement = p["replace"] as? String,
              !pattern.isEmpty, pattern.utf8.count <= 16384, replacement.utf8.count <= 65536,
              text.utf8.count <= 33554432, searchQueue.operationCount < 4 else {
            send(["op":"resource","ticket":ticket,"error":"검색 범위를 줄이거나 진행 중인 검색이 끝나면 다시 시도하세요."])
            return
        }
        let exact = (p["exact"] as? Bool ?? true) ? 1 : 0
        searchQueue.addOperation {
            let task = Process(), input = Pipe(), output = Pipe()
            _ = fcntl(input.fileHandleForWriting.fileDescriptor, F_SETNOSIGPIPE, 1)
            task.executableURL = Bundle.main.bundleURL.appendingPathComponent("Contents/MacOS/QuireRegex")
            task.standardInput = input
            task.standardOutput = output
            var reply:[String:Any] = ["op":"resource","ticket":ticket]
            do {
                var data = Data("\(pattern.utf8.count) \(replacement.utf8.count) \(text.utf8.count) \(exact)\n".utf8)
                for part in [pattern,replacement,text] { data.append(contentsOf:part.utf8) }
                try task.run()
                DispatchQueue.global().asyncAfter(deadline:.now()+4) {
                    if task.isRunning { task.terminate() }
                }
                try input.fileHandleForWriting.write(contentsOf:data)
                try input.fileHandleForWriting.close()
                let bytes = try output.fileHandleForReading.readToEnd() ?? Data()
                task.waitUntilExit()
                if task.terminationStatus == 0 {
                    reply["data"] = try JSONSerialization.jsonObject(with:bytes)
                } else {
                    reply["error"] = task.terminationStatus == 3 ? "검색 결과가 너무 많습니다." : "고급 정규식의 찾기와 바꾸기 내용을 확인하세요. 검색이 오래 걸린다면 범위를 줄여 보세요."
                }
            } catch {
                if task.isRunning { task.terminate() }
                reply["error"] = "고급 정규식 검색을 완료하지 못했습니다."
            }
            let response = reply
            DispatchQueue.main.async { self.send(response) }
        }
    }
    private func resource(_ p: [String:Any]) {
        guard let ticket = p["ticket"] as? Int, let kind = p["resource"] as? String else { return }
        if kind == "regex" { boostSearch(p,ticket);return }
        Task { @MainActor in
            do {
                let repo = "Polar-Little-Lab/Quire-Extensions"
                func fetch(_ location: String, limit: Int) async throws -> Data {
                    guard let target = URL(string: location) else { throw FileIssue.unreadable }
                    var request = URLRequest(url: target, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
                    request.httpShouldHandleCookies = false
                    let (stream, response) = try await URLSession.shared.bytes(for: request)
                    guard let http = response as? HTTPURLResponse, http.statusCode == 200,
                          http.expectedContentLength <= Int64(limit),
                          http.url?.scheme == "https",
                          ["api.github.com","raw.githubusercontent.com","github.com","release-assets.githubusercontent.com","objects.githubusercontent.com"].contains(http.url?.host ?? "")
                    else { throw FileIssue.unreadable }
                    var data = Data()
                    for try await byte in stream {
                        guard data.count < limit else { throw FileIssue.unreadable }
                        data.append(byte)
                    }
                    return data
                }
                let result: String
                switch kind {
                case "releases":
                    let data = try await fetch("https://api.github.com/repos/Polar-Little-Lab/Quire/releases?per_page=30", limit: 2097152)
                    result = String(decoding:data,as:UTF8.self)
                case "catalog":
                    let response = try await fetch("https://api.github.com/repos/\(repo)/commits/catalog", limit: 524288)
                    guard let root = try JSONSerialization.jsonObject(with: response) as? [String:Any],
                          let sha = root["sha"] as? String, sha.range(of: "^[0-9a-f]{40}$",options:.regularExpression) != nil,
                          let info = root["commit"] as? [String:Any],
                          let signature = info["verification"] as? [String:Any],
                          signature["verified"] as? Bool == true,
                          let author = root["author"] as? [String:Any], author["login"] as? String == "github-actions[bot]"
                    else {
                        send(["op":"resource","ticket":ticket,"error":"GitHub 서명 또는 게시자 확인에 실패했습니다."])
                        return
                    }
                    let data = try await fetch("https://raw.githubusercontent.com/\(repo)/\(sha)/catalog.json", limit: 262144)
                    result = String(decoding:data,as:UTF8.self)
                case "package":
                    guard let revision = p["revision"] as? String, revision.count == 40,
                          revision.range(of:"^[0-9a-f]{40}$",options:.regularExpression) != nil,
                          let id = p["id"] as? String, id.count <= 63,
                          id.range(of:"^community[.][a-z][a-z0-9.-]*\\z",options:.regularExpression) != nil
                    else { throw FileIssue.unreadable }
                    let bytes = try await fetch("https://github.com/\(repo)/releases/download/catalog-\(revision)/\(id).json", limit:131072)
                    result = bytes.base64EncodedString()
                case "formatter":
                    guard let file = Bundle.main.url(forResource:"Formatter",withExtension:"js") else { throw FileIssue.unreadable }
                    result = try String(contentsOf:file,encoding:.utf8)
                default: return
                }
                send(["op":"resource","ticket":ticket,"data":result])
            } catch {
                send(["op":"resource","ticket":ticket,"error":kind == "formatter" ? "포맷터를 열 수 없습니다." : "GitHub 연결 실패 · 기존 확장과 저장된 목록을 유지합니다."])
            }
        }
    }
    private var previousFrame:NSRect?
    private func nativeTool(_ op:String,_ p:[String:Any]) {
        let token=p["token"] as? String ?? ""
        let url=files[token]?.url ?? largeFiles[token]
        func fail(_ text:String) {send(["op":"toolError","error":text])}
        switch op {
        case "pluginFolder":
            do {
                let folder=try FileManager.default.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true).appendingPathComponent("Quire/Extensions",isDirectory:true)
                try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
                NSWorkspace.shared.open(folder)
            } catch {fail(error.localizedDescription)}
        case "topmost":window.level = (p["above"] as? Bool == true || previousFrame != nil) ? .floating : .normal
        case "displayMode":
            let mode=p["mode"] as? String ?? ""
            let on=mode=="mini" || mode=="focusMode"
            if on && previousFrame==nil {previousFrame=window.frame}
            window.level = (on || p["above"] as? Bool == true) ? .floating : .normal
            window.titleVisibility=on ? .hidden : .visible
            if mode=="mini" {window.setContentSize(NSSize(width:780,height:540))}
            else if mode=="focusMode",let rect=window.screen?.visibleFrame {window.setFrame(rect,display:true)}
            else if let frame=previousFrame {window.setFrame(frame,display:true);previousFrame=nil}
        case "printText":
            guard let body=p["text"] as? String else {return}
            let info=NSPrintInfo.shared.copy() as! NSPrintInfo
            info.horizontalPagination = .fit
            info.verticalPagination = .automatic
            let text=NSTextView(frame:NSRect(x:0,y:0,width:max(180,info.paperSize.width-info.leftMargin-info.rightMargin),height:500))
            text.font=NSFont.monospacedSystemFont(ofSize:11,weight:.regular)
            text.string=body
            text.isVerticallyResizable=true
            text.sizeToFit()
            let job=NSPrintOperation(view:text,printInfo:info)
            job.showsPrintPanel = p["direct"] as? Bool != true
            job.run()
        case "revealFile","openWith":
            guard let file=url else {fail("Mac에서 연 파일을 먼저 선택하세요.");return}
            if op=="revealFile" {NSWorkspace.shared.activateFileViewerSelecting([file]);return}
            let picker=NSOpenPanel()
            picker.directoryURL=URL(fileURLWithPath:"/Applications")
            picker.allowedContentTypes=[.applicationBundle]
            guard picker.runModal() == .OK,let app=picker.url else {return}
            NSWorkspace.shared.open([file],withApplicationAt:app,configuration:NSWorkspace.OpenConfiguration()){_,error in
                if let error=error {DispatchQueue.main.async {fail(error.localizedDescription)}}
            }
        case "stopTool":
            if let tool=runningTool,tool.isRunning {tool.terminate()}
        case "runTool":
            guard runningTool==nil else {fail("실행 중인 작업을 먼저 종료하세요.");return}
            guard let args=p["args"] as? [String],args.count<=256,let line=p["line"] as? Int else {fail("프로그램에 전달할 값을 확인하세요. 최대 256개까지 입력할 수 있습니다.");return}
            if args.contains(where:{$0.contains("{file}")}) && url==nil {fail("파일을 먼저 저장하세요.");return}
            let panel=NSOpenPanel();panel.title="실행 파일 선택";panel.directoryURL=URL(fileURLWithPath:"/usr/bin")
            guard panel.runModal() == .OK,let exe=panel.url else {return}
            guard FileManager.default.isExecutableFile(atPath:exe.path) else {fail("실행 가능한 파일을 선택하세요.");return}
            var dir=url?.deletingLastPathComponent() ?? FileManager.default.homeDirectoryForCurrentUser
            if p["folder"] as? Bool == true {
                let pick=NSOpenPanel();pick.canChooseFiles=false;pick.canChooseDirectories=true;pick.directoryURL=dir
                guard pick.runModal() == .OK,let chosen=pick.url else {return}
                dir=chosen
            }
            let actual=args.map{$0.replacingOccurrences(of:"{line}",with:String(line)).replacingOccurrences(of:"{file}",with:url?.path ?? "")}
            let summary=actual.enumerated().map{"\($0.offset+1)  \(String(reflecting:$0.element))"}.joined(separator:"\n")
            guard summary.count<=4000,confirm("프로그램을 실행할까요?\n\(exe.path)\n작업 폴더  \(dir.path)\n\(summary)") else {return}
            let proc=Process(),pipe=Pipe()
            proc.executableURL=exe;proc.arguments=actual;proc.currentDirectoryURL=dir
            proc.standardInput=FileHandle.nullDevice;proc.standardOutput=pipe;proc.standardError=pipe
            do {try proc.run()} catch {fail(error.localizedDescription);return}
            runningTool=proc
            send(["op":"toolResult","output":"실행 중…"])
            DispatchQueue.global(qos:.userInitiated).async { [self] in
                var output=Data(),truncated=false
                while true {
                    let chunk=pipe.fileHandleForReading.availableData
                    if chunk.isEmpty {break}
                    let room=1048576-output.count
                    output.append(chunk.prefix(room))
                    if chunk.count>room {truncated=true}
                }
                proc.waitUntilExit()
                let message="종료 코드 \(proc.terminationStatus)\n"+String(decoding:output,as:UTF8.self)+(truncated ? "\n출력 1 MiB 초과 생략" : "")
                DispatchQueue.main.async { [self] in runningTool=nil;send(["op":"toolResult","output":message]) }
            }
        default:break
        }
    }
    func applicationDockMenu(_ sender:NSApplication)->NSMenu? {
        let menu=NSMenu()
        for (name,op) in [("새 문서","new"),("열기…","open"),("탭 관리","tabOptions")] {
            let item=menu.addItem(withTitle:name,action:#selector(action(_:)),keyEquivalent:"")
            item.representedObject=op;item.target=self
        }
        return menu
    }

    private var workspaceRoot:URL?
    private var workspaceGeneration=UUID()
    private var workspaceFiles=[String:URL]()
    private func indexWorkspace(_ dir:URL) {
        workspaceRoot=dir
        let generation=UUID()
        workspaceGeneration=generation
        io.async { [self] in
            var rows=[[String:Any]](),refs=[String:URL]()
            if let entries=FileManager.default.enumerator(at:dir,includingPropertiesForKeys:[.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey],options:[.skipsHiddenFiles,.skipsPackageDescendants]){
                for case let item as URL in entries {
                    guard let props=try? item.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey]),props.isRegularFile==true,props.isSymbolicLink != true else {continue}
                    let key=UUID().uuidString;refs[key]=item
                    rows.append(["ref":key,"path":item.path,"name":item.lastPathComponent,"size":props.fileSize ?? 0,"webkitRelativePath":String(item.path.dropFirst(dir.path.count+1))])
                    if rows.count>=3000 {break}
                }
            }
            let output=rows,lookup=refs
            DispatchQueue.main.async { [self] in guard workspaceGeneration==generation else{return};workspaceFiles=lookup;send(["op":"workspace","root":dir.path,"items":output]) }
        }
    }
    private func special(_ op:String,_ p:[String:Any]) {
        let token=p["token"] as? String ?? ""
        let url=files[token]?.url ?? largeFiles[token] ?? workspaceFiles[token]
        let paste=NSPasteboard.general
        let binary=NSPasteboard.PasteboardType("local.quire.bytes")
        func errorMessage(_ s:String){send(["op":"nativeError","error":s])}
        func copy(_ text:String){paste.clearContents();paste.setString(text,forType:.string)}
        do {
            switch op {
            case "chooseDirectory","resetDirectory","backupsLimit","directoryInfo":
                let defaults=UserDefaults.standard
                if op=="backupsLimit",let count=p["limit"] as? Int,(0...500).contains(count) {
                    if count==0 || confirm("파일별 최근 "+String(count)+"개 백업을 남기고 다음 백업 시 오래된 Quire 버전별 사본을 휴지통으로 보낼까요?") {defaults.set(count,forKey:"backupCount")}
                } else if op != "directoryInfo" && op != "backupsLimit" {
                    let key=(p["kind"] as? String)=="backup" ? "backupFolder":"startFolder"
                    if op=="resetDirectory"{defaults.removeObject(forKey:key)}
                    else{
                        let panel=NSOpenPanel();panel.canChooseDirectories=true;panel.canChooseFiles=false
                        if panel.runModal() == .OK,let url=panel.url {defaults.set(url.path,forKey:key)}
                    }
                }
                send(["op":"directoryInfo","start":defaults.string(forKey:"startFolder") ?? "최근 사용","backup":defaults.string(forKey:"backupFolder") ?? "Application Support","count":defaults.integer(forKey:"backupCount")])
            case "fileTimes":
                let requested=(p["tokens"] as? [String] ?? []).prefix(512)
                let known=requested.compactMap { id in (files[id]?.url ?? largeFiles[id]).map{(id,$0)} }
                io.async { [self] in
                    let result=known.map{(id,url)->[String:Any] in
                        let date=(try? url.resourceValues(forKeys:[.contentModificationDateKey]))?.contentModificationDate
                        return ["token":id,"modified":Int((date?.timeIntervalSince1970 ?? 0)*1000)]
                    }
                    DispatchQueue.main.async { [self] in send(["op":"fileTimes","items":result]) }
                }
            case "replaceWorkspace":
                guard let rows=p["rows"] as? [[String:String]], !rows.isEmpty, rows.count<=100,!saving else {throw FileIssue.unreadable}
                var writes=[(URL,Data,Data)](),seen=Set<URL>()
                let opened=Set(files.values.map{$0.url.standardizedFileURL})
                for row in rows {
                    guard let id=row["ref"],let file=workspaceFiles[id],!opened.contains(file.standardizedFileURL),seen.insert(file.standardizedFileURL).inserted,
                          let before=Data(base64Encoded:row["before"] ?? ""),let after=Data(base64Encoded:row["after"] ?? "") else {throw FileIssue.changed}
                    writes.append((file,before,after))
                }
                guard confirm("아래 파일의 원본을 백업한 뒤 교체할까요?\n"+writes.map{$0.0.path}.joined(separator:"\n")) else {return}
                saving=true
                let work=writes
                io.async { [self] in
                    var results=[[String:String]]()
                    for (url,before,after) in work {
                        do {try commitReplacement(url,before,after)
                            results.append(["name":url.path,"status":"저장 완료"])
                        }catch{results.append(["name":url.path,"status":"건너뜀 · "+error.localizedDescription])}
                    }
                    let report=results
                    DispatchQueue.main.async { [self] in saving=false;send(["op":"workspaceReport","items":report]) }
                }
            case "textCopy":if let s=p["text"] as? String {copy(s)}
            case "readClip":
                let mode=p["mode"] as? String ?? "text"
                let type:NSPasteboard.PasteboardType=mode=="rtf" ? .rtf : mode=="html" ? .html : .string
                var result:[String:Any]=["op":"clip","id":p["id"] ?? 0,"mode":mode]
                if mode=="binary",let data=paste.data(forType:binary) ?? paste.data(forType:NSPasteboard.PasteboardType("public.data")) {
                    result["data"]=data.base64EncodedString()
                } else if let raw=paste.string(forType:type) ?? paste.data(forType:type).flatMap({String(data:$0,encoding:.utf8)}) {result["text"]=raw}
                else {errorMessage("클립보드에 해당 형식이 없습니다.");return}
                send(result)
            case "writeBinary":
                guard let base=p["data"] as? String, let data=Data(base64Encoded:base) else {throw FileIssue.unreadable}
                paste.clearContents()
                guard paste.setData(data,forType:binary) else {throw FileIssue.unreadable}
                if p["cut"] as? Bool == true {send(["op":"clip","id":p["id"] ?? 0,"mode":"cut"])}
            case "saveConfig":
                guard let raw=p["json"] as? String else {return}
                let panel=NSSavePanel();panel.nameFieldStringValue=(p["language"] as? Bool == true) ? "UserLang.xml" : "Quire-settings.json"
                if panel.runModal() == .OK,let target=panel.url {try Data(raw.utf8).write(to:target,options:.atomic)}
            case "udlFolder":
                let dir=try FileManager.default.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true).appendingPathComponent("Quire/Languages")
                try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
                NSWorkspace.shared.open(dir)
            case "quit":NSApp.terminate(nil)
            case "allPaths":
                let tokens=p["tokens"] as? [String] ?? []
                copy(tokens.compactMap { files[$0]?.url.path ?? largeFiles[$0]?.path }.map{$0+"\n"}.joined())
            case "selectedOpen","selectedShow":
                guard let name=p["value"] as? String,!name.isEmpty else {throw FileIssue.unreadable}
                let target=URL(fileURLWithPath:(name as NSString).expandingTildeInPath,relativeTo:url?.deletingLastPathComponent()).standardizedFileURL
                guard FileManager.default.fileExists(atPath:target.path) else {throw FileIssue.unreadable}
                if op=="selectedShow"{NSWorkspace.shared.activateFileViewerSelecting([target])}
                else if confirm("선택 경로를 열까요?\n"+target.path){openURL(target)}
            case "web":
                guard let raw=p["value"] as? String,let target=URL(string:raw),target.scheme=="https",let host=target.host else {throw FileIssue.unreadable}
                if confirm("브라우저에서 "+host+"을 열까요?\n"+raw){NSWorkspace.shared.open(target)}
            default:
                guard let file=url else {errorMessage("Mac에서 연 파일 또는 저장한 문서가 필요합니다.");return}
                let dir=file.deletingLastPathComponent()
                switch op {
                case "filePath":copy(file.path)
                case "parentPath":copy(dir.path)
                case "workspace":
                    guard confirm("이 폴더의 파일 목록을 읽을까요?\n"+dir.path) else {return}
                    indexWorkspace(dir)
                case "refOpen":openURL(file)
                case "refRead":
                    guard let id=p["id"] as? Int else {return}
                    io.async { [self] in
                        do {
                            let data=try readDocument(file)
                            let encoded=data.base64EncodedString()
                            DispatchQueue.main.async { [self] in send(["op":"range","id":id,"data":encoded]) }
                        }catch{DispatchQueue.main.async { [self] in send(["op":"range","id":id,"error":error.localizedDescription]) }}
                    }
                case "renameFile","trashFile":
                    guard !saving,let handle=files[token],try SHA256.hash(data:readDocument(file))==handle.digest else {throw FileIssue.changed}
                    if op=="trashFile" {
                        guard confirm("다음 파일을 휴지통으로 옮길까요?\n"+file.path) else {return}
                        try FileManager.default.trashItem(at:file,resultingItemURL:nil)
                        files[token]=nil;tails[token]=nil
                        send(["op":"trashed","token":token])
                    }else{
                        guard let name=p["value"] as? String,!name.isEmpty,!name.contains("/"),name != ".",name != ".." else {throw FileIssue.unreadable}
                        let target=dir.appendingPathComponent(name)
                        guard confirm("이름을 변경할까요?\n"+file.path+"\n→ "+target.lastPathComponent) else {return}
                        try FileManager.default.moveItem(at:file,to:target)
                        files[token]=Handle(url:target,digest:handle.digest)
                        send(["op":"renamed","token":token,"path":target.path,"name":target.lastPathComponent])
                    }
                case "viewer":
                    guard confirm("기본 앱에서 열까요?\n"+file.path) else {return}
                    NSWorkspace.shared.open(file)
                default:
                    let apps=["terminal":"com.apple.Terminal","powershell":"com.microsoft.PowerShell","firefox":"org.mozilla.firefox","chrome":"com.google.Chrome","edge":"com.microsoft.edgemac","safari":"com.apple.Safari"]
                    guard let bundle=apps[op],let app=NSWorkspace.shared.urlForApplication(withBundleIdentifier:bundle) else {errorMessage("해당 앱을 찾지 못했습니다. Mac 도구에서 직접 선택하세요.");return}
                    let target=op=="terminal" || op=="powershell" ? dir:file
                    if confirm(app.lastPathComponent+"에서 열까요?\n"+target.path) {
                        NSWorkspace.shared.open([target],withApplicationAt:app,configuration:NSWorkspace.OpenConfiguration()){_,err in
                            if let err=err{DispatchQueue.main.async{errorMessage(err.localizedDescription)}}
                        }
                    }
                }
            }
        }catch{errorMessage(error.localizedDescription)}
    }


    func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage) {
        guard message.frameInfo.isMainFrame,let p=message.body as? [String:Any],let op=p["op"] as? String else {return}
        switch op {
        case "windowChrome":
            guard message.webView === web, let rgb = p["rgb"] as? [Int],
                  rgb.count == 3, rgb.allSatisfy({ (0...255).contains($0) }) else { return }
            switch p["mode"] as? String {
            case "라이트": window.appearance = NSAppearance(named: .aqua)
            case "다크": window.appearance = NSAppearance(named: .darkAqua)
            default: window.appearance = nil
            }
            window.backgroundColor = NSColor(srgbRed: CGFloat(rgb[0]) / 255,
                                            green: CGFloat(rgb[1]) / 255,
                                            blue: CGFloat(rgb[2]) / 255, alpha: 1)
        case "resource": if message.webView === web { resource(p) }
        case "open":
            let panel=NSOpenPanel();panel.allowsMultipleSelection=true;panel.directoryURL=userFolder("startFolder")
            if panel.runModal() == .OK {panel.urls.forEach(openURL)}
        case "independent":
            guard message.webView===web,let token=p["token"] as? String,let file=files[token]?.url ?? largeFiles[token] else {return}
            guard FileManager.default.isReadableFile(atPath:file.path) else {send(["op":"nativeError","error":"디스크 파일을 찾을 수 없습니다."]);return}
            let config=NSWorkspace.OpenConfiguration()
            config.createsNewApplicationInstance=true
            config.arguments=["--no-session","--file",file.path]
            let move=p["move"] as? Bool ?? false,rev=p["rev"] as? Int ?? -1
            NSWorkspace.shared.openApplication(at:Bundle.main.bundleURL,configuration:config) { [weak self] app,error in
                let success=app != nil && error==nil
                DispatchQueue.main.async {
                    self?.send(["op":"independent","token":token,"rev":rev,"move":move,"ok":success])
                }
            }
        case "pickRoot","refreshRoot","removeRoot":
            guard message.webView===web else {return}
            if op=="pickRoot" {
                let panel=NSOpenPanel();panel.canChooseFiles=false;panel.canChooseDirectories=true;panel.directoryURL=userFolder("startFolder")
                if panel.runModal() == .OK,let folder=panel.url {indexWorkspace(folder)}
            } else if op=="refreshRoot",let dir=workspaceRoot {indexWorkspace(dir)}
            else if op=="removeRoot" {workspaceRoot=nil;workspaceGeneration=UUID();workspaceFiles.removeAll()}
        case "releaseDocument":
            guard message.webView===web,let id=p["token"] as? String else {return}
            files[id]=nil;largeFiles[id]=nil;tails[id]=nil;stamps[id]=nil
        case "diskHistory","openDisk","toggleDisk","clearDisk","diskLimit":
            guard message.webView===web else {return}
            diskHistory(op,p)
        case "pluginFolder","runTool","stopTool","openWith","revealFile","topmost","displayMode","printText":
            guard message.webView===web else {return}
            nativeTool(op,p)
        case "chooseDirectory","resetDirectory","backupsLimit","directoryInfo","fileTimes","replaceWorkspace","workspace","refOpen","refRead","textCopy","readClip","writeBinary","udlFolder","quit","allPaths","filePath","parentPath","selectedOpen","selectedShow","web","renameFile","trashFile","viewer","terminal","powershell","firefox","chrome","edge","safari","saveConfig":
            guard message.webView===web else {return}
            special(op,p)
        case "reload":
            guard let old=p["token"] as? String,let url=files[old]?.url,let id=p["id"] as? Int,let rev=p["rev"] as? Int else {return}
            io.async { [self] in
                do {
                    let data=try readDocument(url),token=UUID().uuidString
                    let tail=try tailState(url,data)
                    let handle=Handle(url:url,digest:SHA256.hash(data:data))
                    let encoded=data.base64EncodedString()
                    DispatchQueue.main.async { [self] in
                        files[token]=handle;tails[token]=tail
                        send(["op":"reload","modified":Int((tail.date?.timeIntervalSince1970 ?? 0)*1000),"previous":old,"token":token,"id":id,"rev":rev,"data":encoded])
                    }
                } catch { DispatchQueue.main.async { [self] in send(["op":"reload","error":error.localizedDescription]) } }
            }
        case "fullView":window.toggleFullScreen(nil)
        case "save":save(p)
        case "showBackups":
            if let dir=try? backupDirectory() {NSWorkspace.shared.open(dir)}
        case "export":
            guard let text=p["data"] as? String else {return}
            let panel=NSSavePanel();panel.nameFieldStringValue="Quire-session.json"
            if panel.runModal() == .OK, let url=panel.url {
                do {try Data(text.utf8).write(to:url,options:.atomic)}
                catch {send(["op":"export","error":error.localizedDescription])}
            }
        case "saveLarge":
            guard let id=p["id"] as? Int,let token=p["token"] as? String,let url=largeFiles[token],
                  let stamp=stamps[token],let patches=p["patches"] as? [[String:Any]] else {return}
            guard !saving else {send(["op":"cancel","id":id,"error":"저장 중입니다."]);return}
            let overwrite=p["overwrite"] as? Bool == true
            let dest:URL
            if overwrite {
                guard confirm("대용량 원본 "+url.lastPathComponent+"에 수정한 구간을 저장할까요?") else {send(["op":"cancel","id":id]);return}
                dest=url
            } else {
                let panel=NSSavePanel()
                panel.message="새 파일 이름을 선택하세요."
                panel.nameFieldStringValue="edited-"+url.lastPathComponent
                guard panel.runModal() == .OK,let picked=panel.url else {send(["op":"cancel","id":id]);return}
                dest=picked
            }
            saving=true
            io.async { [self] in
                do {
                    try writeLargeCopy(url,dest,stamp,patches,overwrite,p["backup"] as? String)
                    let fresh=try fingerprint(url)
                    let size=try url.resourceValues(forKeys:[.fileSizeKey]).fileSize ?? 0
                    DispatchQueue.main.async { [self] in
                        saving=false
                        if overwrite {stamps[token]=fresh}
                        send(["op":"largeSaved","id":id,"overwrite":overwrite,"size":size])
                    }
                } catch { DispatchQueue.main.async { [self] in saving=false;send(["op":"cancel","id":id,"error":error.localizedDescription]) } }
            }
        case "range":
            guard let token=p["token"] as? String,let url=largeFiles[token],let id=p["id"] as? Int,
                  let offset=p["offset"] as? Int,offset>=0,let length=p["length"] as? Int,(1...1048576).contains(length) else {return}
            io.async { [self] in
                do {
                    let f=try FileHandle(forReadingFrom:url);defer {try? f.close()}
                    try f.seek(toOffset:UInt64(offset))
                    let bytes=try f.read(upToCount:length) ?? Data()
                    let encoded=bytes.base64EncodedString()
                    DispatchQueue.main.async { [self] in send(["op":"range","id":id,"data":encoded]) }
                } catch {DispatchQueue.main.async { [self] in send(["op":"range","id":id,"error":error.localizedDescription]) }}
            }
        case "tail":
            guard let token=p["token"] as? String,let h=files[token],let old=tails[token],let offset=p["offset"] as? Int,offset==old.size,!tailBusy else {return}
            tailBusy=true
            io.async { [self] in
                do {
                    guard let (bytes,state)=try pollLog(h.url,old) else {
                        DispatchQueue.main.async { [self] in tailBusy=false }
                        return
                    }
                    let encoded=bytes.base64EncodedString()
                    DispatchQueue.main.async { [self] in
                        tailBusy=false;tails[token]=state
                        send(["op":"append","offset":offset,"token":token,"data":encoded])
                    }
                } catch {DispatchQueue.main.async { [self] in tailBusy=false;send(["op":"tail","token":token,"error":error.localizedDescription]) }}
            }
        default:break
        }
    }
    private func confirm(_ msg:String)->Bool {
        let a=NSAlert();a.messageText=msg;a.addButton(withTitle:"확인");a.addButton(withTitle:"취소")
        return a.runModal() == .alertFirstButtonReturn
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard webView === web,action.request.url == nil || action.request.url?.absoluteString == "about:blank" else {return nil}
        let view=WKWebView(frame:.zero,configuration:configuration)
        let panel=NSWindow(contentRect:NSRect(x:0,y:0,width:820,height:620),styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
        panel.isReleasedWhenClosed=false
        panel.title="Quire · 별도 편집"
        view.uiDelegate=self
        view.navigationDelegate=self
        panel.contentView=view
        panel.center()
        panel.makeKeyAndOrderFront(nil)
        detached=panel
        return view
    }
    func webViewDidClose(_ webView: WKWebView) {
        if webView === detached?.contentView { detached?.close();detached=nil }
    }
    func webView(_ webView:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping (Bool)->Void){completionHandler(confirm(message))}
    func webView(_ webView:WKWebView,runJavaScriptTextInputPanelWithPrompt prompt:String,defaultText:String?,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping (String?)->Void){
        let a=NSAlert();a.messageText=prompt
        let input=NSTextField(frame:NSRect(x:0,y:0,width:320,height:24));input.stringValue=defaultText ?? ""
        a.accessoryView=input;a.addButton(withTitle:"확인");a.addButton(withTitle:"취소");a.window.initialFirstResponder=input
        completionHandler(a.runModal() == .alertFirstButtonReturn ? input.stringValue:nil)
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel=NSOpenPanel()
        panel.allowsMultipleSelection=parameters.allowsMultipleSelection
        panel.canChooseDirectories=parameters.allowsDirectories
        panel.canChooseFiles = !parameters.allowsDirectories
        completionHandler(panel.runModal() == .OK ? panel.urls:nil)
    }
}
let application=NSApplication.shared
let delegate=App()
application.setActivationPolicy(.regular)
application.delegate=delegate
application.run()

