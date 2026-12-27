import CryptoKit
import AppKit
import PDFKit
import Foundation

// A read-only projection of existing shelves and papers discovered on disk.
// Records contain references and short text only. Never move originals into an archive.
struct PaperRecord: Codable, Sendable {
    var id = UUID().uuidString
    var title:String
    var sample:String
    var doi = "", authors = "", year = "", category = ""
    var trace:FileTrace?
    var stored:URL?
    var number:Int?
    var pmc:String?
    var row:[String:String] {
        ["id":id,"pmc":pmc ?? "","title":title,"sample":sample,"doi":doi,"authors":authors,"year":year,
         "modified55":trace.map{String($0.stamp.split(separator:":").dropFirst(3).first ?? "")} ?? "",
         "fileLabel":trace.map{URL(fileURLWithPath:$0.path).lastPathComponent} ?? "","category":category,"paperType":pmc != nil ? "oa" : number != nil ? "citation" : stored != nil ? "shelf" : "pdf"]
    }
    static func shelf(_ doc:SourceDoc, category:String, url:URL? = nil)->Self {
        let sample = doc.parts.prefix(6).map(\.text).joined(separator:"\n")
        return Self(id:doc.id.uuidString,title:(doc.title as NSString).lastPathComponent,
                    sample:String(sample.prefix(3200)),category:category,trace:doc.tracking ?? doc.original,stored:url)
    }
}

struct DiscoveryRules:Codable,Sendable {
    var automatic = true, online = false
    var skipStorage:Bool?
    static var storage:URL {FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Zotero/storage",isDirectory:true)}
    static func storageExists(_ dir:URL)->Bool {
        guard dir.standardizedFileURL.path==dir.resolvingSymlinksInPath().path,
              let v=try? dir.resourceValues(forKeys:[.isDirectoryKey,.volumeIsLocalKey]) else{return false}
        return v.isDirectory==true && v.volumeIsLocal != false && FileManager.default.isReadableFile(atPath:dir.path)
    }
    func includesStorage(_ root:URL)->Bool {
        skipStorage != true && !blocked(root.path) && (automatic || folders.contains{Self.under(root.path,$0) || Self.under($0,root.path)})
    }
    var folders = [String](), excluded = [String]()
    static func under(_ path:String,_ root:String)->Bool {
        let p = path.precomposedStringWithCanonicalMapping.lowercased()
        let r = root.precomposedStringWithCanonicalMapping.lowercased()
        return p==r || p.hasPrefix(r=="/" ? "/" : r+"/")
    }
    func blocked(_ path:String)->Bool {excluded.contains{Self.under(path,$0)}}
    func accepts(_ u:URL)->Bool {
        let p=u.standardizedFileURL.path
        guard ["pdf","ris","bib","nbib"].contains(u.pathExtension.lowercased()),
              !blocked(p), !p.split(separator:"/").contains(where:{$0.hasPrefix(".") || $0.hasSuffix(".app")}),
              !Self.under(p,Self.storage.path) || (includesStorage(Self.storage) && u.pathExtension.lowercased()=="pdf"),
              !p.lowercased().contains("/backups.backupdb/"),
              !p.lowercased().contains("/library/application support/"),
              !p.lowercased().contains("/node_modules/"),
              !p.lowercased().contains("/deriveddata/"),
              !p.lowercased().contains("/out/acceptance/"),
              !p.lowercased().contains("/site-packages/"),
              !p.lowercased().contains("/.trash/"),
              !["/System","/Library","/Applications","/private","/usr","/opt"].contains(where:{Self.under(p,$0)}) || folders.contains(where:{Self.under(p,$0)}) else{return false}
        if folders.contains(where:{Self.under(p,$0)}) {return true}
        if Self.under(p,FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library").path){return false}
        if Self.under(p,"/Users") && !Self.under(p,FileManager.default.homeDirectoryForCurrentUser.path) && !Self.under(p,"/Users/Shared"){return false}
        return automatic
    }
}

enum PaperDiscovery {
    static func candidates(_ rules:DiscoveryRules)throws->[URL] {
        let fm=FileManager.default
        var urls=[URL]()
        var roots=rules.folders
        let storage=DiscoveryRules.storage
        if rules.automatic && rules.includesStorage(storage) && DiscoveryRules.storageExists(storage)
            && !roots.contains(where:{DiscoveryRules.under(storage.path,$0)}) {roots.append(storage.path)}
        if rules.automatic {
            do {
            let task=Process(), pipe=Pipe()
            task.executableURL=URL(fileURLWithPath:"/usr/bin/mdfind")
            task.arguments=["-0",["pdf","ris","bib","nbib"].map{"kMDItemFSName == '*."+$0+"'c"}.joined(separator:" || ")]
            task.standardOutput=pipe;task.standardError=FileHandle.nullDevice
            try task.run()
            let bytes=pipe.fileHandleForReading.readDataToEndOfFile()
            task.waitUntilExit()
            guard task.terminationStatus==0 else{throw Problem("系统索引不可用，请改为手动添加文件夹。")}
            urls=bytes.split(separator:0).compactMap{line in
                guard let path=String(data:line,encoding:.utf8) else{return nil}
                let url=URL(fileURLWithPath:path)
                return rules.accepts(url) ? url:nil
            }
            } catch { if roots.isEmpty {throw error} }
        }
        for path in roots where !rules.blocked(path) {
            let root=URL(fileURLWithPath:path).standardizedFileURL
            guard root.resolvingSymlinksInPath().path==root.path,
                  let iter=fm.enumerator(at:root,includingPropertiesForKeys:[.isSymbolicLinkKey],options:[.skipsPackageDescendants,.skipsHiddenFiles]) else{continue}
            for case let url as URL in iter {
                try Task.checkCancellation()
                if (rules.skipStorage==true && DiscoveryRules.under(url.path,storage.path)) || rules.blocked(url.path) || (try? url.resourceValues(forKeys:[.isSymbolicLinkKey]).isSymbolicLink) != false {
                    iter.skipDescendants()
                }else if rules.accepts(url){urls.append(url)}
            }
        }
        return Array(Set(urls))
    }
    static func bibliography(_ u:URL,_ trace:FileTrace)throws->[PaperRecord] {
        let data=try Data(contentsOf:u)
        guard data.count<=20_000_000,let text=String(data:data,encoding:.utf8) else{return []}
        let bib=u.pathExtension.lowercased()=="bib"
        let sections = text.replacingOccurrences(of:bib ? #"(?m)^\s*@\w+\s*\{"# : #"(?m)^(?:TY  -|PMID-)"#,with:"\u{1e}",options:.regularExpression).components(separatedBy:"\u{1e}")
        return sections.enumerated().compactMap{n,s in
            func field(_ pattern:String)->String {
                let expr=bib ? #"(?im)^\s*(?:"# + pattern + #")\s*=\s*[{"]([^\n]+)"# : #"(?m)^(?:"# + pattern + #")\s*-\s*([^\n]+)"#
                guard let m=s.range(of:expr,options:.regularExpression) else{return ""}
                return String(s[m]).split(separator:bib ? "=":"-",maxSplits:1).last.map{String($0).trimmingCharacters(in:CharacterSet(charactersIn:" \t\r\n{},\""))} ?? ""
            }
            let title=field(bib ? "title":"TI|T1")
            guard !title.isEmpty else{return nil}
            let abs=field(bib ? "abstract":"AB|N2")
            let doi=field(bib ? "doi":"DO|LID|AID").replacingOccurrences(of:" [doi]",with:"")
            return PaperRecord(title:title,sample:String(abs.prefix(3200)),doi:doi.hasPrefix("10.") ? doi:"",
                authors:field(bib ? "author":"AU|FAU"),year:field(bib ? "year":"PY|DP"),trace:trace,number:n)
        }
    }
    static func extract(_ url:URL,_ trace:FileTrace)->[PaperRecord] {
        if url.pathExtension.lowercased() != "pdf"{return (try? bibliography(url,trace)) ?? []}
        guard let pdf=PDFDocument(url:url), !pdf.isLocked,pdf.allowsCopying else{return []}
        let title=(pdf.documentAttributes?[PDFDocumentAttribute.titleAttribute] as? String)?.trimmingCharacters(in:.whitespacesAndNewlines) ?? ""
        let p0 = pdf.pageCount > 0 ? (pdf.page(at:0)?.string ?? "") : ""
        let doiRe = #"(?i)\b10\.[0-9]{4,9}/[-._;()/:a-z0-9]+"#
        let schRe = #"(?i)\b(abstract|keywords|pubmed|issn|arxiv|journal of|meta-analysis)\b|摘\s*要|关键[词字]|学报|中华.{2,10}杂志|博士学位论文|硕士学位论文"#
        var sample = p0
        let quickText = title + "\n" + String(p0.prefix(6000))
        let quickMatch = quickText.range(of:schRe,options:.regularExpression) != nil || quickText.range(of:doiRe,options:.regularExpression) != nil
        if !quickMatch || sample.count < 1200 {
            let extra = (1..<min(pdf.pageCount,3)).compactMap{pdf.page(at:$0)?.string}.joined(separator:"\n")
            if !extra.isEmpty { sample += "\n" + extra }
        }
        let text=title+"\n"+String(sample.prefix(8000))
        let doi=text.range(of:doiRe,options:.regularExpression).map{String(text[$0]).trimmingCharacters(in:CharacterSet(charactersIn:".,;"))} ?? ""
        let scholarly=text.range(of:schRe,options:.regularExpression) != nil
        guard scholarly || !doi.isEmpty else{return []}
        return [PaperRecord(title:title.count>6 && title.count<320 ? title:url.lastPathComponent,
            sample:String(sample.prefix(3200)),doi:doi,trace:trace)]
    }
    struct Entry:Codable,Sendable {let trace:FileTrace;let records:[PaperRecord]}
    static func scan(_ rules:DiscoveryRules,known:Set<String>,cache:[String:Entry],privacy:FilePolicy48=FilePolicy48(),
                     progress:@Sendable (Int,Int)->Void)throws->[String:Entry] {
        let files=try candidates(rules)
        var next=[String:Entry]()
        var toExtract=[(URL,FileTrace)]()
        for (i,url) in files.enumerated() {
            try Task.checkCancellation()
            if i%80==0{progress(i,files.count)}
            guard let v=try? url.resourceValues(forKeys:[.isRegularFileKey,.isAliasFileKey,.fileSizeKey,.volumeIsLocalKey,.ubiquitousItemDownloadingStatusKey]),
                  v.isRegularFile==true,v.isAliasFile != true,v.volumeIsLocal != false,
                  v.ubiquitousItemDownloadingStatus != .notDownloaded,
                  let size=v.fileSize,size>0,size<200_000_000,
                  url.pathExtension.lowercased()=="pdf" || size<=20_000_000,
                  let t=try? FileTrace(url),!known.contains(t.key),next[t.key]==nil else{continue}
            if privacy.contains(t){
                // Leave any prior cached ID intact for recovery; never extract a private file.
                if let previous=cache[t.key]{next[t.key]=previous}
                continue
            }
            if let previous=cache[t.key],previous.trace.contentStamp==t.contentStamp {
                next[t.key]=Entry(trace:t,records:previous.records.map{var r=$0;r.trace=t;return r})
                continue
            }
            toExtract.append((url,t))
        }
        // Extract uncached files concurrently across CPU cores (up to 6 workers)
        if !toExtract.isEmpty {
            let total = files.count
            let baseDone = files.count - toExtract.count
            let lock = NSLock()
            var extracted = [(String, Entry)]()
            extracted.reserveCapacity(toExtract.count)
            var doneCount = 0
            let workers = min(6, max(2, ProcessInfo.processInfo.activeProcessorCount))
            let chunk = max(1, (toExtract.count + workers - 1) / workers)
            DispatchQueue.concurrentPerform(iterations: workers) { w in
                let lo = w * chunk, hi = min(toExtract.count, lo + chunk)
                guard lo < hi else { return }
                for idx in lo..<hi {
                    if Task.isCancelled { return }
                    let (url, t) = toExtract[idx]
                    var rows = autoreleasepool { extract(url, t) }
                    guard (try? FileTrace(url)) == t else { continue }
                    if let old = cache[t.key], old.trace.sameFile(t) {
                        for j in rows.indices {
                            if let prior = old.records.first(where:{rows[j].doi.isEmpty ? $0.title==rows[j].title : $0.doi==rows[j].doi}) { rows[j].id = prior.id }
                        }
                    }
                    lock.lock()
                    extracted.append((t.key, Entry(trace: t, records: rows)))
                    doneCount += 1
                    let cur = baseDone + doneCount
                    lock.unlock()
                    if cur % 20 == 0 { progress(cur, total) }
                }
            }
            try Task.checkCancellation()
            for (k, e) in extracted { next[k] = e }
        }
        return next
    }
}

// Only controlled vocabulary crosses the network. Neither a prompt nor a title
// from a private library can become an API parameter.
enum OpenPapers {
    static let terms:[(String,String)] = [
        ("脑卒中|中风|卒中|\\bstroke\\b","stroke"),("帕金森|parkinson","Parkinson disease"),
        ("阿尔茨海默|alzheimer","Alzheimer disease"),("脊髓损伤|spinal cord injur","spinal cord injury"),
        ("脑损伤|brain injur","brain injury"),("失语|aphasia","aphasia"),("吞咽|dysphagi|swallow","dysphagia"),
        ("糖尿病|diabet","diabetes"),("肥胖|减重|obes","obesity"),("高血压|hypertension","hypertension"),
        ("肌少|sarcopenia","sarcopenia"),("肌力|muscle strength","muscle strength"),
        ("步态|步行|walking|gait","gait"),("平衡|balance","balance"),("疼痛|pain","pain"),
        ("磁刺激|transcranial magnetic|\\brTMS\\b","transcranial magnetic stimulation"),
        ("睡眠|失眠|sleep|insomnia","sleep"),("心梗|myocardial infarction","myocardial infarction"),
        ("癌症|肿瘤|cancer|tumor","cancer"),("抑郁|depression","depression"),
        ("认知|cognit","cognition"),("训练|运动|exercise","exercise"),("康复|rehabilitation","rehabilitation")
    ]
    static func topics(_ q:String)->[String] {
        Array(terms.compactMap{q.range(of:$0.0,options:[.regularExpression,.caseInsensitive]) != nil ? $0.1:nil}.prefix(3))
    }
    static func query(_ q:String)->URL? {
        let words=topics(q)
        guard !words.isEmpty else{return nil}
        var c=URLComponents(string:"https://www.ebi.ac.uk/europepmc/webservices/rest/search")!
        let filter=words.map{"TITLE_ABS:\""+$0+"\""}.joined(separator:" AND ")+" AND OPEN_ACCESS:Y"
        c.queryItems=[URLQueryItem(name:"query",value:filter),.init(name:"format",value:"json"),.init(name:"pageSize",value:"8")]
        return c.url
    }
    static func fetch(_ url:URL)async throws->Data {
        guard url.scheme=="https",url.host=="www.ebi.ac.uk" else{throw Problem("文献服务地址无效。")}
        let (file,response)=try await StudyLoopback.session.download(for:URLRequest(url:url,timeoutInterval:25))
        guard (response as? HTTPURLResponse)?.statusCode==200, response.url==url,
              let size=try file.resourceValues(forKeys:[.fileSizeKey]).fileSize, size>0,size<16_000_000 else{throw Problem("开放文献服务暂时不可用。")}
        return try Data(contentsOf:file)
    }
    static func list(_ data:Data)throws->[PaperRecord] {
        guard let obj=try JSONSerialization.jsonObject(with:data) as? [String:Any],
              let list=obj["resultList"] as? [String:Any],let items=list["result"] as? [[String:Any]] else{throw Problem("题录响应无效。")}
        return items.compactMap{v in
            guard v["isOpenAccess"] as? String=="Y",let pmc=v["pmcid"] as? String,
                  valid(pmc),let title=v["title"] as? String else{return nil}
            return PaperRecord(title:title,sample:"",doi:v["doi"] as? String ?? "",authors:v["authorString"] as? String ?? "",year:v["pubYear"] as? String ?? "",pmc:pmc)
        }
    }
    static func valid(_ key:String)->Bool {key.range(of:#"\APMC[0-9]{1,12}\z"#,options:.regularExpression) != nil}
    static func parse(_ bytes:Data)throws->[Passage] {
        guard bytes.count<16_000_000,let text=String(data:bytes,encoding:.utf8),!text.contains("<!ENTITY") else{throw Problem("全文格式不可用。")}
        let xml=XMLParser(data:bytes), collector=ArticleBody()
        xml.shouldResolveExternalEntities=false
        xml.delegate=collector
        guard xml.parse(),collector.bodyCount>0 else{throw Problem("未取得文章正文。")}
        return collector.parts
    }
    private final class ArticleBody:NSObject,XMLParserDelegate {
        var path=[String](),parts=[Passage](), section="正文",value="",depth=0,bodyCount=0
        func parser(_ parser:XMLParser,didStartElement name:String,namespaceURI:String?,qualifiedName:String?,attributes:[String:String]=[:]){
            path.append(name)
            if depth==0,(path.contains("body") || path.contains("abstract")),name=="p" || name=="title"{depth=path.count;value=""}
        }
        func parser(_ parser:XMLParser,foundCharacters s:String){if depth>0{value+=s}}
        func parser(_ parser:XMLParser,didEndElement name:String,namespaceURI:String?,qualifiedName:String?){
            defer{path.removeLast()}
            guard path.count==depth else{return}
            depth=0
            let s=value.trimmingCharacters(in:.whitespacesAndNewlines)
            if s.isEmpty{return}
            if name=="title"{if path.contains("body"){section=String(s.prefix(90))};return}
            if path.contains("body"){bodyCount+=1}
            for block in SourceDoc.split(s,limit:1500){parts.append(Passage(label:path.contains("abstract") ? "摘要":section,text:block))}
        }
    }
}

@MainActor final class UnifiedDesk {
    let dir:URL
    var rules=DiscoveryRules()
    private(set) var extras=[String:PaperRecord]()
    private(set) var scans=[String:PaperDiscovery.Entry](), online=[PaperRecord]()
    private var epoch=0, job:Task<Void,Never>?, initialized=false, loaded=false
    private var known=Set<String>()
    private let watcher68 = FolderEvents()
    private var watchDebounce68: Task<Void, Never>?
    private(set) var isSleeping69 = false
    private(set) var watchedPaths68 = [String]()
    private var lastFolderCounts68 = [String: Int]()
    private var cachedDiscovered69: (rev: Int, watchCount: Int, rows: [[String: Any]])?
    var revision=0, status="准备检索", scanning=false
    init(_ base:URL){
        dir=base.appendingPathComponent("PaperDiscovery38",isDirectory:true)
        if let data=try? Data(contentsOf:dir.appendingPathComponent("rules.json")){
            if let saved=try? JSONDecoder().decode(DiscoveryRules.self,from:data){rules=saved}
            else{rules.automatic=false;status="设置异常，已暂停扫描。"}
        }
    }
    nonisolated static func save<T:Encodable>(_ v:T,_ file:URL)throws{
        try FileManager.default.createDirectory(at:file.deletingLastPathComponent(),withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
        try JSONEncoder().encode(v).write(to:file,options:.atomic)
    }
    private static func folderKey68(for filePath:String)->String {
        let storage = DiscoveryRules.storage.standardizedFileURL.path
        if DiscoveryRules.under(filePath, storage) { return storage }
        return URL(fileURLWithPath:filePath).deletingLastPathComponent().standardizedFileURL.path
    }
    func discoveredFolders68()->[[String:Any]] {
        if let c = cachedDiscovered69, c.rev == revision, c.watchCount == watchedPaths68.count {
            return c.rows
        }
        var counts=[String:Int]()
        for entry in scans.values where !entry.records.isEmpty {
            let dir = Self.folderKey68(for: entry.trace.path)
            counts[dir, default: 0] += entry.records.count
        }
        for (dir, cnt) in counts where cnt > 0 { lastFolderCounts68[dir] = cnt }
        for ex in rules.excluded where counts[ex] == nil {
            if let prev = lastFolderCounts68[ex], prev > 0 { counts[ex] = prev }
        }
        for added in rules.folders where counts[added] == nil {
            if let prev = lastFolderCounts68[added], prev > 0 { counts[added] = prev }
        }
        let watchedSet = Set(watchedPaths68)
        let home = FileManager.default.homeDirectoryForCurrentUser.path
        let out = counts.filter { $0.value > 0 }.map { (path, count) -> [String:Any] in
            let included = !rules.blocked(path) && (path != DiscoveryRules.storage.path || rules.includesStorage(DiscoveryRules.storage))
            let display = path.hasPrefix(home + "/") ? "~/" + path.dropFirst(home.count + 1) : path
            let name = URL(fileURLWithPath:path).lastPathComponent
            let isWatched = included && (watchedSet.contains(path) || watchedSet.contains(where: { DiscoveryRules.under(path, $0) }))
            return ["path": path, "display": display, "name": name.isEmpty ? path : name, "count": count, "included": included, "watched": isWatched]
        }.sorted { a, b in
            let ca = a["count"] as? Int ?? 0, cb = b["count"] as? Int ?? 0
            if ca != cb { return ca > cb }
            return (a["path"] as? String ?? "") < (b["path"] as? String ?? "")
        }
        cachedDiscovered69 = (revision, watchedPaths68.count, out)
        return out
    }
    func setSleeping69(_ asleep: Bool) {
        isSleeping69 = asleep
        if asleep {
            watchDebounce68?.cancel(); watchDebounce68 = nil
            if scanning { job?.cancel(); scanning = false }
        } else {
            syncWatcher68()
        }
    }
    func syncWatcher68() {
        let fm = FileManager.default
        var raw = Set<String>()
        for entry in scans.values {
            let dir = Self.folderKey68(for: entry.trace.path)
            if !rules.blocked(dir) { raw.insert(dir) }
        }
        for f in rules.folders where !rules.blocked(f) { raw.insert(f) }
        let sorted = raw.filter { fm.fileExists(atPath: $0) }.sorted { $0.count < $1.count }
        var dedup = [String]()
        for p in sorted {
            if dedup.contains(where: { DiscoveryRules.under(p, $0) }) { continue }
            dedup.append(p)
            if dedup.count >= 64 { break }
        }
        guard dedup != watchedPaths68 else { return }
        watchedPaths68 = dedup
        watchDebounce68?.cancel(); watchDebounce68 = nil
        _ = watcher68.watch(dedup) { [weak self] in
            Task { @MainActor [weak self] in
                guard let self, !self.isSleeping69 else { return }
                self.watchDebounce68?.cancel()
                self.watchDebounce68 = Task { @MainActor [weak self] in
                    try? await Task.sleep(nanoseconds: 2_000_000_000)
                    guard !Task.isCancelled, let self, !self.isSleeping69, !self.scanning else { return }
                    self.start()
                }
            }
        }
    }
    func toggleFolder68(path:String, include:Bool)throws {
        let clean = URL(fileURLWithPath:path).standardizedFileURL.path
        guard !clean.isEmpty, clean != "/" else { throw Problem("无效文件夹路径") }
        var next = rules
        let storage = DiscoveryRules.storage.standardizedFileURL.path
        if clean == storage {
            next.skipStorage = !include
            if include { next.excluded.removeAll { DiscoveryRules.under(clean, $0) || DiscoveryRules.under($0, clean) } }
        } else if include {
            next.excluded.removeAll { DiscoveryRules.under(clean, $0) || DiscoveryRules.under($0, clean) }
            if !next.automatic && !next.folders.contains(clean) { next.folders.append(clean) }
        } else {
            next.folders.removeAll { DiscoveryRules.under($0, clean) }
            if !next.excluded.contains(clean) { next.excluded.append(clean) }
        }
        try Self.save(next, dir.appendingPathComponent("rules.json"))
        rules = next
        rebuild()
        syncWatcher68()
        if include { start() }
    }
    func setAllFolders68(include:Bool)throws {
        let all = discoveredFolders68().compactMap { $0["path"] as? String }
        var next = rules
        let storage = DiscoveryRules.storage.standardizedFileURL.path
        if include {
            next.skipStorage = false
            next.excluded.removeAll { ex in all.contains { DiscoveryRules.under($0, ex) || DiscoveryRules.under(ex, $0) } }
        } else {
            next.skipStorage = true
            for p in all where p != storage {
                next.folders.removeAll { DiscoveryRules.under($0, p) }
                if !next.excluded.contains(p) { next.excluded.append(p) }
            }
        }
        try Self.save(next, dir.appendingPathComponent("rules.json"))
        rules = next
        rebuild()
        syncWatcher68()
        if include { start() }
    }
    func snapshot()->[String:Any] {
        let storage=DiscoveryRules.storage
        let discovered=discoveredFolders68()
        return ["hasStorage":DiscoveryRules.storageExists(storage),"storageEnabled":rules.includesStorage(storage),"skipStorage":rules.skipStorage==true,"storageBlocked":rules.blocked(storage.path),"online":rules.online,"automatic":rules.automatic,"folders":rules.folders,"excluded":rules.excluded,
         "discovered68":discovered,"watchedCount68":watchedPaths68.count,
         "status":status,"revision":revision,"scanning":scanning]
    }
    func edit(_ action:String,_ n:Int)throws {
        var next=rules
        switch action {
        case "add","exclude":
            let p=NSOpenPanel();p.canChooseFiles=false;p.canChooseDirectories=true;p.allowsMultipleSelection=true
            p.prompt=action=="exclude" ? "屏蔽文件夹":"添加文件夹"
            guard p.runModal() == .OK else{return}
            for u in p.urls {
                let path=u.resolvingSymlinksInPath().standardizedFileURL.path
                if action=="add" {if !next.folders.contains(path){next.folders.append(path)}}
                else if !next.excluded.contains(path){next.excluded.append(path)}
            }
        case "remove":guard next.folders.indices.contains(n) else{return};next.folders.remove(at:n)
        case "restore":guard next.excluded.indices.contains(n) else{return};next.excluded.remove(at:n)
        case "storage":
            let root=DiscoveryRules.storage
            guard DiscoveryRules.storageExists(root),!next.blocked(root.path) else{throw Problem("请核对附件目录或排除设置。")}
            next.skipStorage=next.includesStorage(root)
            if next.skipStorage==false && !next.automatic && !next.folders.contains(root.path){next.folders.append(root.path)}
        case "toggle":next.automatic.toggle()
        case "network":
            if !next.online {
                let a=NSAlert()
                a.messageText="允许自动补充开放文献？"
                a.informativeText="在首页提问或查依据时，若本地依据不足，向 Europe PMC 发送最多三个固定英文医学主题词及所选公开论文编号。服务可看到你的 IP 和主题，不发送原问题、题名、笔记或文件。每次最多下载三篇开放全文到本机。可随时在首页「联网补充」中关闭，不会授权云端模型。"
                a.addButton(withTitle:"取消");a.addButton(withTitle:"允许自动补充")
                guard a.runModal() == .alertSecondButtonReturn else{return}
            }
            next.online.toggle()
        case "rescan":break
        default:throw Problem("无效设置")
        }
        try Self.save(next,dir.appendingPathComponent("rules.json"))
        rules=next
        if action != "network"{start()}
    }
    func start(){
        job?.cancel();epoch+=1
        guard let privacy=try? policy48() else{status="私密清单异常，已暂停扫描";scanning=false;rebuild();return}
        let current=epoch,r=rules,old=scans,existing=known,file=dir.appendingPathComponent("index.json")
        scanning=true;status="正在查找本机文献…"
        rebuild()
        let task=Task.detached(priority:.utility) { [weak self] in
            try PaperDiscovery.scan(r,known:existing,cache:old,privacy:privacy){[weak self] i,n in
                Task{@MainActor in
                    guard let self,self.epoch==current,self.scanning else{return}
                    self.status="筛查文献 \(i) / \(n)"
                }
            }
        }
        job=Task {
            defer{if epoch==current{scanning=false}}
            do{
                let found=try await withTaskCancellationHandler(operation:{try await task.value},onCancel:{task.cancel()})
                guard epoch==current else{return}
                scans=found;rebuild();syncWatcher68()
                status="已扫描 \(found.count) 个文件 · 实时监控 \(watchedPaths68.count) 个文件夹"
                try await Task.detached(priority:.utility){try UnifiedDesk.save(found,file)}.value
            }catch{if epoch==current{status="扫描未完成，请核对目录权限。"}}
        }
    }
    func rebuild(){
        extras=[:]
        guard let policy=try? policy48() else{revision+=1;return}
        for row in online {
            if let t=row.trace,rules.blocked(t.path){continue}
            extras[row.id]=row
        }
        for entry in scans.values where !known.contains(entry.trace.key) && rules.accepts(URL(fileURLWithPath:entry.trace.path)) {
            for row in entry.records where policy.visible(row.id,row.trace){extras[row.id]=row}
        }
        revision+=1
    }
    func rows(_ engine:Engine)async ->[[String:String]] {
        // Never walk obsolete library generations. Only the current manual shelf participates.
        let r=rules, libs=engine.libraries, version=epoch
        let primary=engine.books.map{PaperRecord.shelf($0,category:engine.categories.name($0))}
        known=Set(primary.compactMap{$0.trace?.key})
        if !loaded {
            let path=dir
            let cached=await Task.detached(priority:.utility){
                let a=(try? JSONDecoder().decode([String:PaperDiscovery.Entry].self,from:Data(contentsOf:path.appendingPathComponent("index.json")))) ?? [:]
                let b=(try? JSONDecoder().decode([PaperRecord].self,from:Data(contentsOf:path.appendingPathComponent("open.json")))) ?? []
                return (a,b)
            }.value
            if !loaded{scans=cached.0;online=cached.1;loaded=true;syncWatcher68()}
        }
        guard libs==engine.libraries,epoch==version else{return []}
        if !initialized {initialized=true;start()}else{let rev=revision;rebuild();revision=rev}
        var seen=Set<String>()
        guard let policy=try? policy48() else{return []}
        return (primary+extras.values.sorted{$0.title<$1.title}).compactMap{row in
            if let t=row.trace,r.blocked(t.path){return nil}
            guard policy.visible(row.id,row.trace),seen.insert(row.id).inserted else{return nil}
            var data=row.row
            if !policy.folds.isEmpty {
                data["merged48"]=policy.folds.compactMap{(id,f) in
                    f.keeper==row.id && !policy.contains(f.copy) && !policy.visible(id,f.copy) ? id:nil
                }.sorted().joined(separator:",")
            }
            return data
        }
    }
    var connected47=true
    var fetching=false
    func supplement(_ q:String,excluding:[String])async throws->[[String:String]] {
        guard connected47,rules.online, !fetching, let url=OpenPapers.query(q) else{return []}
        fetching=true;defer{fetching=false}
        let candidates=try OpenPapers.list(await OpenPapers.fetch(url))
        var seen=Set(excluding.map{$0.lowercased()}), added=[PaperRecord]()
        var identifiers=Set(online.compactMap(\.pmc))
        guard connected47,rules.online else{return []}
        let batch=candidates.filter{paper in
            guard let key=paper.pmc,identifiers.insert(key).inserted else{return false}
            return paper.doi.isEmpty || seen.insert(paper.doi.lowercased()).inserted
        }.prefix(3)
        await withTaskGroup(of:(PaperRecord,Data)?.self) { group in
            for candidate in batch {
                group.addTask(priority:.utility) {
                    guard let key=candidate.pmc,
                          let src=URL(string:"https://www.ebi.ac.uk/europepmc/webservices/rest/"+key+"/fullTextXML"),
                          let bytes=try? await OpenPapers.fetch(src),
                          let parts=try? OpenPapers.parse(bytes) else{return nil}
                    var paper=candidate
                    paper.sample=String(parts.prefix(8).map(\.text).joined(separator:"\n").prefix(3200))
                    return (paper,bytes)
                }
            }
            for await result in group {
                guard connected47,rules.online else{group.cancelAll();break}
                guard let (paper,bytes)=result, let key=paper.pmc else{continue}
                do{
                    try bytes.write(to:dir.appendingPathComponent(key+".xml"),options:.atomic)
                    try Self.save(online+[paper],dir.appendingPathComponent("open.json"))
                    online.append(paper);added.append(paper)
                }catch{continue}
            }
        }
        if !added.isEmpty {rebuild()}
        return added.map(\.row)
    }
    func link(_ paper:PaperRecord)throws->URL {
        if let key=paper.pmc,OpenPapers.valid(key){return dir.appendingPathComponent(key+".xml")}
        guard let t=paper.trace,!rules.blocked(t.path) else{throw Problem("原件已屏蔽或不可用。")}
        let u=URL(fileURLWithPath:t.path)
        guard (try? FileTrace(u))==t else{throw Problem("原件发生变化，请重新扫描。")}
        return u
    }
    func read(_ paper:PaperRecord)async throws->[Passage] {
        if let stored=paper.stored {
            guard stored.resolvingSymlinksInPath().path==stored.standardizedFileURL.path else{throw Problem("原件不可用。")}
            let doc=try JSONDecoder().decode(SourceDoc.self,from:Data(contentsOf:stored))
            guard doc.id.uuidString==paper.id else{throw Problem("原文更新，请刷新。")}
            return doc.parts
        }
        let file=try link(paper)
        if paper.pmc != nil {
            return try await Task.detached(priority:.utility){try OpenPapers.parse(Data(contentsOf:file))}.value
        }
        if paper.number != nil {return paper.sample.isEmpty ? []:[Passage(label:"题录摘要",text:paper.sample)]}
        let trace=try FileTrace(file)
        return try await ImportReader.extract(file,trace:trace){_ in}.parts
    }
    func search(_ query:String,semantic:Bool,excluding:Set<String>=[])async throws->[Reference] {
        let rows=extras.values.filter{!excluding.contains($0.id)}
        let docs=await Task.detached(priority:.utility){
            rows.compactMap{row -> SourceDoc? in
                guard let id=UUID(uuidString:row.id),var doc=try? SourceDoc(row.title,[("文献摘录 · ",row.sample.isEmpty ? row.title:row.sample)]) else{return nil}
                doc.id=id;doc.original=row.trace;return doc
            }
        }.value
        let hits=try await KnowledgeSearch.shared.search(docs,query,semantic:semantic).hits
        return hits.compactMap{r in
            guard let p=extras[r.document.uuidString] else{return nil}
            var v=r;v.external=p.trace;return v
        }
    }
}

// Scoped to the application data root, separate from public desk metadata.
struct FilePolicy48: Codable,Sendable {
    struct Fold:Codable,Sendable {
        let keeper:String,copy:FileTrace,original:FileTrace
    }
    var privateFiles=[String:FileTrace]()
    var folds=[String:Fold]()
    static func url(_ root:URL)->URL {root.appendingPathComponent("Private48/registry.json")}
    static func load(_ root:URL)throws->Self {
        let f=url(root)
        if !FileManager.default.fileExists(atPath:f.path){return Self()}
        guard f.resolvingSymlinksInPath().path==f.standardizedFileURL.path else{throw Problem("私密目录不可用。")}
        return try JSONDecoder().decode(Self.self,from:Data(contentsOf:f))
    }
    func save(_ root:URL)throws {
        let f=Self.url(root)
        guard f.resolvingSymlinksInPath().path==f.standardizedFileURL.path else{throw Problem("私密目录不可用。")}
        try UnifiedDesk.save(self,f)
    }
    func contains(_ t:FileTrace?)->Bool {
        guard let t else{return false}
        return privateFiles.values.contains{$0.sameFile(t) || $0.path.precomposedStringWithCanonicalMapping.lowercased()==t.path.precomposedStringWithCanonicalMapping.lowercased()}
    }
    func visible(_ id:String,_ t:FileTrace?)->Bool {
        if contains(t){return false}
        guard let f=folds[id],let t,t.contentStamp==f.copy.contentStamp,!contains(f.original),
              let actual=try? FileTrace(URL(fileURLWithPath:f.original.path)),actual.contentStamp==f.original.contentStamp else{return true}
        return false
    }
}
struct LocalFile48:Sendable {
    let id:String,trace:FileTrace
    let manual:Bool
    var url:URL {URL(fileURLWithPath:trace.path)}
    var size:Int {Int(trace.stamp.split(separator:":").dropFirst(2).first ?? "") ?? 0}
    static func restricted(_ path:String,roots:[String])->Bool{
        let p=path.lowercased().precomposedStringWithCanonicalMapping
        let home=FileManager.default.homeDirectoryForCurrentUser.path
        guard DiscoveryRules.under(path,home),!roots.contains(where:{DiscoveryRules.under(path,$0)}) else{return true}
        let reserved=["zotero","dropbox","icloud","cloudstorage","onedrive","google drive","googledrive","synology","sync","坚果云","nutstore","百度网盘","阿里云盘","夸克网盘","微云","金山文档","wps云","同步","云盘","网盘","/library/","/desktop/","/documents/","/box/","/box drive/","/seafile","坚果"]
        return reserved.contains{p.contains($0)} || path.split(separator:"/").contains{$0.hasPrefix(".") || $0.hasSuffix(".app")}
    }
    func canTrash(_ roots:[String])->Bool{
        guard !manual,!Self.restricted(trace.path,roots:roots),url.pathExtension.lowercased()=="pdf",size>0,
              let v=try? url.resourceValues(forKeys:[.isUbiquitousItemKey,.isAliasFileKey,.volumeIsLocalKey,.volumeIsInternalKey]),
              v.isUbiquitousItem != true,v.isAliasFile != true,v.volumeIsLocal==true,v.volumeIsInternal==true,
              let attr=try? FileManager.default.attributesOfItem(atPath:trace.path),attr[.referenceCount] as? Int==1 else{return false}
        var parent=url.deletingLastPathComponent()
        while parent.path.count>1 {
            if ["zotero.sqlite",".dropbox",".sync",".stfolder",".synologyworkingdirectory",".owncloudsync.log",".driveupload"].contains(where:{FileManager.default.fileExists(atPath:parent.appendingPathComponent($0).path)}){return false}
            parent.deleteLastPathComponent()
        }
        return true
    }
    func valid()->Bool { (try? FileTrace(url))==trace }
    func hash48()throws->String {
        guard valid(),size>0,url.pathExtension.lowercased()=="pdf" else{throw Problem("文件已变化，请重新扫描。")}
        let h=try FileHandle(forReadingFrom:url);defer{try? h.close()}
        var digest=SHA256(),total=0
        while let data=try h.read(upToCount:524288),!data.isEmpty{
            try Task.checkCancellation()
            if total==0 && !data.starts(with:Data("%PDF-".utf8)){throw Problem("不是有效 PDF。")}
            digest.update(data:data);total+=data.count
        }
        guard size==total,valid() else{throw Problem("文件已改变。")}
        return digest.finalize().map{String(format:"%02x",$0)}.joined()
    }
    func identical(_ other:Self)->Bool {
        trace.key != other.trace.key && size>0 && size==other.size && valid() && other.valid() &&
        FileManager.default.contentsEqual(atPath:trace.path,andPath:other.trace.path) && valid() && other.valid()
    }
    func moveCopy48(keeping keeper:Self,roots:[String])throws->URL{
        guard canTrash(roots),identical(keeper) else{throw Problem("文件状态已变化，停止清理。")}
        var target:NSURL?
        try FileManager.default.trashItem(at:url,resultingItemURL:&target)
        guard let target else{throw Problem("请检查废纸篓。")}
        return target as URL
    }
    static func inventory(_ files:[Self],roots:[String],scan:Bool)->[[String:Any]] {
        let sizes=Dictionary(grouping:files,by:{$0.size})
        return files.map{f in
            let check=scan && f.size>0 && (sizes[f.size]?.count ?? 0)>1
            return ["id":f.id,"name":f.url.lastPathComponent,"parent":f.url.deletingLastPathComponent().path,
                "bytes":f.size,"protected":!f.canTrash(roots),"valid":f.valid(),"checked":check,
                "digest":check ? ((try? f.hash48()) ?? ""):""]
        }
    }
}
@MainActor extension UnifiedDesk {
    var root48:URL {dir.deletingLastPathComponent()}
    func policy48()throws->FilePolicy48 {
        do{return try FilePolicy48.load(root48)}catch{throw Problem("私密清单不可用，已暂停读取，请检查本机备份。")}
    }
    func files48(_ engine:Engine)throws->[String:LocalFile48] {
        let policy=try policy48()
        var files=[String:LocalFile48](),seen=Set<String>()
        func add(_ id:String,_ t:FileTrace?,_ manual:Bool){
            guard let t,t.path.lowercased().hasSuffix(".pdf"),!rules.blocked(t.path),!policy.contains(t),seen.insert(t.key).inserted else{return}
            files[id]=LocalFile48(id:id,trace:t,manual:manual)
        }
        for book in engine.books {add(book.id.uuidString,book.tracking ?? book.original,true)}
        for entry in scans.values where rules.accepts(URL(fileURLWithPath:entry.trace.path)){
            for paper in entry.records{add(paper.id,paper.trace,false)}
        }
        return files
    }
    func protect48(_ urls:[URL])throws{
        var state=try policy48()
        for url in urls{
            let t=try FileTrace(url)
            if !state.contains(t){state.privateFiles[UUID().uuidString]=t}
        }
        try state.save(root48);if scanning{start()}else{rebuild()}
    }
}
@MainActor extension StudyView.Bridge {
    func filesAction48(_ b:[String:Any])async throws->Any{
        let papers=engine.papers
        guard !engine.syncing,!engine.busy,!engine.changingLibrary,!papers.fetching else{throw Problem("请等本次任务完成。")}
        let op=b["op"] as? String ?? ""
        let roots=(engine.categories.folders ?? []).map(\.path)+papers.rules.folders
        let files=try papers.files48(engine)
        var state=try papers.policy48()
        if op=="files48"{
            let hash=b["hash"] as? Bool==true
            let rows=await Task.detached(priority:.utility){LocalFile48.inventory(Array(files.values),roots:roots,scan:hash)}.value
            return ["rows":rows,"merged":state.folds.count] as [String:Any]
        }
        if op=="undo48"{
            state.folds.removeAll();try state.save(papers.root48);papers.rebuild();return true
        }
        if op=="protect48"{
            guard let ids=b["ids"] as? [String],!ids.isEmpty else{throw Problem("请选择本机 PDF。")}
            let urls=ids.compactMap{files[$0]}.filter{$0.valid()}.map(\.url)
            guard urls.count==ids.count else{throw Problem("目录已变化，请刷新。")}
            try papers.protect48(urls);return true
        }
        let trash=op=="trash48"
        guard trash || op=="fold48",let pairs=b["pairs"] as? [[String:String]],!pairs.isEmpty,pairs.count<=10000 else{throw Problem("没有可处理的副本。")}
        let keep=Set(pairs.compactMap{$0["keep"]})
        var seen=Set<String>(),work=[(LocalFile48,LocalFile48)]()
        for p in pairs{
            guard let a=files[p["keep"] ?? ""],let c=files[p["copy"] ?? ""],seen.insert(c.id).inserted,!keep.contains(c.id),
                  a.size==c.size,a.size>0,a.trace.key != c.trace.key,!trash || c.canTrash(roots) else{throw Problem("副本或保护范围已改变，请重新扫描。")}
            work.append((a,c))
        }
        if trash{
            guard work.allSatisfy({!$0.0.trace.path.isEmpty && $0.1.canTrash(roots)}) else{throw Problem("保护范围变化，已停止。")}
            let alert=NSAlert();alert.alertStyle = .warning
            alert.messageText="将 \(work.count) 份本地 PDF 副本移入废纸篓？"
            alert.informativeText="请确认这些位置不受任何同步服务管理。每对都会重新逐字节核对，保留原件。可在访达废纸篓中放回。"
            let scroll=NSScrollView(frame:NSRect(x:0,y:0,width:525,height:220))
            let view=NSTextView(frame:scroll.bounds);view.isEditable=false
            view.string=work.map{"保留　"+$0.0.trace.path+"\n移走　"+$0.1.trace.path}.joined(separator:"\n\n")
            scroll.documentView=view;scroll.hasVerticalScroller=true;alert.accessoryView=scroll
            alert.addButton(withTitle:"取消");alert.addButton(withTitle:"确认移入废纸篓")
            guard alert.runModal() == .alertSecondButtonReturn else{return 0}
        }
        let valid=await Task.detached(priority:.utility){[work] in work.allSatisfy{$0.0.identical($0.1)}}.value
        guard valid,!ended,scope==engine.libraries.selected,!engine.syncing,!engine.changingLibrary,
              roots==(engine.categories.folders ?? []).map(\.path)+papers.rules.folders else{throw Problem("文件、目录或内容发生变化，已停止。")}
        state=try papers.policy48()
        let now=try papers.files48(engine)
        var moved=0
        for (a,c) in work{
            guard a.valid(),c.valid(),now[a.id]?.trace==a.trace,now[c.id]?.trace==c.trace else{throw Problem("文件变化，已停止。已移走 \(moved) 份。")}
            if trash{
                guard c.canTrash(roots) else{throw Problem("发现受保护的目录，已停止。")}
                do{_=try c.moveCopy48(keeping:a,roots:roots);moved+=1}
                catch{throw Problem("已移走 \(moved) 份，剩余文件未处理，请刷新。")}
            }else{
                state.folds[c.id] = .init(keeper:a.id,copy:c.trace,original:a.trace)
            }
        }
        if trash{papers.start();return moved}
        try state.save(papers.root48);papers.rebuild()
        return work.count
    }
}
