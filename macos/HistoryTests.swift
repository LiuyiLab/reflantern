import Foundation
import PDFKit
import Security
import LocalAuthentication
@main struct Tests {
 @MainActor static func main() async throws {
    ImportReader.runWorkerIfNeeded()
    ReaderNotebook.selfTest()
    let refs52=Citation52.references([(1,"10.1234/body\nReferences\n1. doi:10.1234/First."),(2,"2. 10.1234/SECOND\n3. 10.1234/First")])
    precondition(refs52==["10.1234/first":1,"10.1234/second":2])
    precondition(Citation52.references([(1,"See references and 10.1234/not-evidence")]).isEmpty)
    precondition((try? Citation52.url("file:///secret"))==nil && (try? Citation52.url("abc","references"))==nil)
    let url52=try Citation52.url("21933717","citations",2)
    precondition(url52.path.hasSuffix("/MED/21933717/citations") && url52.query!.contains("page=2"))
    let sample52=Data(#"{"hitCount":3,"referenceList":{"reference":[{"source":"MED","id":"120","title":"<i>Test</i>","pubYear":2021},{"source":"MED","id":"121","match":"N"},{"source":"PPR","id":"122"}]}}"#.utf8)
    let rows52=try Citation52.parse(sample52,"references","21933717")["rows"] as! [[String:Any]]
    precondition(rows52.count==1 && rows52[0]["title"] as? String=="Test" && rows52[0]["cited"]==nil)
    let url47=try Research47.request("stroke 123 do-not-share",exact:false)
    precondition(!url47.absoluteString.contains("share") && url47.absoluteString.contains("FIRST_PDATE"))
    precondition((try? Research47.request("姓名与电话",exact:false))==nil)
    let json47=Data(#"{"resultList":{"result":[{"doi":"10.1234/test","pmcid":"PMC247","journalInfo":{"journal":{"title":"Journal","issn":"1234-5678"}},"title":"<i>Synthetic</i>","abstractText":"<b>Abstract</b>","isOpenAccess":"Y","hasPDF":"Y"},{"title":"Other","doi":"10.1234/no","pmcid":"PMC248","isOpenAccess":"N","hasPDF":"Y"}]}}"#.utf8)
    let remote47=try Research47.rows(json47,exact:nil)
    precondition(remote47.count==1 && remote47[0]["pdf47"]=="PMC247" && remote47[0]["title"]=="Synthetic" && remote47[0]["journal"]=="Journal")
    let closed47=try Research47.rows(json47,exact:"10.1234/no")
    precondition(closed47.first?["pdf47"]=="")
    if CommandLine.arguments.contains("--probe47"){
        let ok=await PublicPaper44.probe("PMC13870054",session:StudyLoopback.session)
        print("Live public PDF probe",ok)
        if ok {
            let (id,bytes)=try await PublicPaper44.download("PMC13870054",xml:false,session:StudyLoopback.session)
            precondition(id=="PMC13870054" && PublicPaper44.pdf(bytes))
            print("PASS live OA PDF",bytes.count)
        }
        return
    }
    if CommandLine.arguments.contains("--public47"){
        let sample=try Research47.rows(Data(contentsOf:URL(fileURLWithPath:CommandLine.arguments.last!)),exact:nil)
        precondition(!sample.isEmpty && sample[0]["abstract"]?.isEmpty==false)
        print("PASS Europe PMC live public sample",sample.count)
        return
    }
    print("PASS research topics, exact article, closed access and abstract metadata")
    let query44=try PublicPaper44.request("PMC12345")
    precondition(query44.host=="www.ebi.ac.uk" && !query44.absoluteString.contains("PMCID:"))
    for badID in ["PMC12/a","PMC0","PMC12?query","10.0000/..","https://untrusted.invalid", "10.4321/b\\ntest","10.1234/a?b"] {
        precondition((try? PublicPaper44.request(badID))==nil)
    }
    let response44=Data(#"{"resultList":{"result":[{"doi":"10.1234/x","pmcid":"PMC22","isOpenAccess":"N"},{"doi":"10.1234/y","pmcid":"PMC33","isOpenAccess":"Y"}]}}"#.utf8)
    let exact44=try PublicPaper44.match(response44,"10.1234/Y")
    precondition(exact44=="PMC33" && (try? PublicPaper44.match(response44,"PMC22"))==nil && (try? PublicPaper44.match(response44,"10.1234/x"))==nil)
    let version44=try PublicPaper44.version(Data("<Prefix>PMC33.1/</Prefix><Prefix>PMC33.2/</Prefix><Prefix>PMC22.9/</Prefix>".utf8),"PMC33")
    precondition(version44=="PMC33.2" && !PublicPaper44.pdf(Data("<html>no pdf</html>".utf8)))
    let xml44=try OpenPapers.parse(Data("<article><body><p>中文正文。English.</p></body></article>".utf8))
    precondition(xml44.first?.text=="中文正文。English.")
    precondition(!DiscoveryRules().online && OpenPapers.query("123456 private") == nil)
    let queryTopics44=OpenPapers.query("123456 private 康复 步行 疼痛 失眠")!.absoluteString
    precondition(!queryTopics44.contains("private") && !queryTopics44.contains("123456") && OpenPapers.topics("康复 步行 疼痛 失眠").count==3)
    print("PASS opt-in topics, exact public ID, OA and versions, bilingual XML")
    precondition(PDFSession.elapsed(1,idle:20,active:true)==1)
    precondition(PDFSession.elapsed(1,idle:91,active:true)==0)
    precondition(PDFSession.elapsed(1,idle:1,active:false)==0)
    precondition(PDFSession.elapsed(30,idle:0,active:true)==0)
    let pageSample=String(repeating:"An English sentence. 一句中文。",count:150)
    let chunks=PDFSession.chunks(pageSample)
    precondition(chunks.joined()==pageSample && chunks.allSatisfy{$0.count<=900})
    precondition(StudyLoopback.endpoint("items/ABCD1234/fulltext",0)?.host=="127.0.0.1")
    for path in ["../items","items/top?q=x","items/ABCD1234/file","items/top\n","http://example.invalid"]{
        precondition(StudyLoopback.endpoint(path,0)==nil)
    }
    let entry:[String:Any]=["key":"ABCD1234","version":7,"before":["OLD00001","OLD00002"],"target":"NEW00001"]
    let legacyPlan=try ZoteroMembership.plan([entry.merging(["version":0]){$1}],replace:false)
    precondition(legacyPlan.first?.version==0)
    let add=try ZoteroMembership.plan([entry],replace:false)
    let replace=try ZoteroMembership.plan([entry],replace:true)
    precondition(add.first?.after==["NEW00001","OLD00001","OLD00002"] && replace.first?.after==["NEW00001"])
    for bad in [[],[entry,entry],Array(repeating:entry,count:51),[entry.merging(["target":"../items"]){$1}],[entry.merging(["target":"OLD00001"]){$1}]] {
        precondition((try? ZoteroMembership.plan(bad,replace:false))==nil)
    }
    print("PASS Zotero local read boundaries and scoped classification")
    let p=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    defer {try? FileManager.default.removeItem(at:p)}
    do{
        var unique49=Array("/private/tmp/glimmer49.test.XXXXXXXX".utf8CString)
        guard mkdtemp(&unique49) != nil else{throw Problem("无法创建验证目录")}
        let d=URL(fileURLWithPath:String(cString:unique49),isDirectory:true)
        defer{try? FileManager.default.removeItem(at:d)}
        try FileManager.default.createDirectory(at:d,withIntermediateDirectories:true)
        let urls=["A.pdf","B.pdf","C.pdf"].map{d.appendingPathComponent($0)}
        for (i,u) in urls.enumerated(){try Data(("%PDF-1.7\n"+(i==2 ? "B":"A")+"\n%%EOF").utf8).write(to:u)}
        let files=try urls.enumerated().map{LocalFile48(id:String($0.offset),trace:try FileTrace($0.element),manual:false)}
        let (a,b,c)=(files[0],files[1],files[2])
        let records=LocalFile48.inventory(files,roots:[],scan:true)
        let sums=records.compactMap{$0["digest"] as? String}
        precondition(sums.count==3 && sums[0].count==64 && sums[0]==sums[1] && sums[0] != sums[2])
        precondition(a.identical(b) && !a.identical(a) && !a.identical(c))
        let home=FileManager.default.homeDirectoryForCurrentUser.path
        for f in ["/Zotero/storage/a/test.pdf","/同步空间/test.pdf","/Library/CloudStorage/a.pdf","/Dropbox/one.pdf","/Documents/a.pdf","/localWatch/a.pdf","/OneDrive - Work/s/a.pdf"]{
            precondition(LocalFile48.restricted(home+f,roots:[home+"/localWatch"]))
        }
        precondition(!LocalFile48.restricted(home+"/ResearchLocal/demo.pdf",roots:[]))
        precondition(!a.canTrash([d.path]))
        let s=d.appendingPathComponent("同步目录")
        try FileManager.default.createDirectory(at:s,withIntermediateDirectories:true)
        let copy=s.appendingPathComponent("copy.pdf")
        try Data(contentsOf:a.url).write(to:copy)
        let hidden=s.appendingPathComponent("hidden.pdf")
        try Data(contentsOf:a.url).write(to:hidden)
        var priv=FilePolicy48()
        priv.privateFiles["key"]=try FileTrace(hidden)
        let inventory=try Center49.collect([d,d],initial:[:],rules:DiscoveryRules(),policy:priv){_ in}
        precondition(inventory.files.count==4 && !inventory.files.values.contains{$0.trace.sameFile(priv.privateFiles["key"]!)})
        let syncTrace=try FileTrace(copy)
        guard let sync=inventory.files.values.first(where:{$0.trace.sameFile(syncTrace)}) else{throw Problem("测试副本未枚举")}
        precondition(Center49.kind(sync)=="同步" && Center49.clean("../a:b/")=="a b")
        let zn=d.appendingPathComponent("Zotero/storage/ABC12345/a.pdf")
        try FileManager.default.createDirectory(at:zn.deletingLastPathComponent(),withIntermediateDirectories:true)
        try Data(contentsOf:a.url).write(to:zn)
        let z=LocalFile48(id:"z",trace:try FileTrace(zn),manual:false)
        precondition(Center49.kind(z)=="Zotero" && !Center49.mutable(z))
        let both=try Center49.actions50("smart",copy:LocalFile48(id:"record",trace:sync.trace,manual:false),keeper:z,move:["record"])
        let onlyView=try Center49.actions50("smart",copy:z,keeper:a,move:[])
        let onlyMove=try Center49.actions50("smart",copy:sync,keeper:z,move:[sync.id])
        precondition(both.fold && both.trash && onlyView.fold && !onlyView.trash && !onlyMove.fold && onlyMove.trash)
        precondition((try? Center49.actions50("smart",copy:z,keeper:a,move:[z.id]))==nil)
        precondition((try? Center49.actions50("fold",copy:sync,keeper:z,move:[]))==nil)
        precondition((try? Center49.actions50("trash",copy:sync,keeper:sync,move:[]))==nil)
        let parents49=try Center49.parents(["A2345678","B2345678"].map{k in ["key":k,"data":["itemType":"attachment","parentItem":k]]},keys:["A2345678","B2345678"])
        precondition(parents49==["A2345678","B2345678"] && (try? Center49.parents([],keys:["A2345678"]))==nil)
        let dup49=try Center49.privateGroups(["a":a.trace,"b":b.trace,"c":c.trace])
        precondition(dup49.count==2 && dup49["c"]==nil)
        let blocked=try Center49.collect([d],initial:[:],rules:DiscoveryRules(excluded:[s.path]),policy:priv){_ in}
        precondition(!blocked.files.values.contains{ $0.trace.sameFile(sync.trace) })
        let clean=d.appendingPathComponent("selected")
        try FileManager.default.createDirectory(at:clean,withIntermediateDirectories:true)
        let oa=clean.appendingPathComponent("journal.pdf"),ob=clean.appendingPathComponent("backup.pdf")
        try makePDF(oa,["Published online 2025 DOI 10.1234/check"])
        try FileManager.default.copyItem(at:oa,to:ob)
        let two=try Center49.collect([clean],initial:[:],rules:DiscoveryRules(),policy:priv){_ in}
        let verified=try Center49.rows(two.files,metadata:[:],preferred:clean.path,reader:d,hash:true){_ in}
        precondition(verified.count==2 && verified.allSatisfy { $0["doi"] as? String=="10.1234/check" && $0["stage"] as? String=="published" && $0["year"] as? String=="2025" && $0["preferred"] as? Bool==true && ($0["digest"] as? String)?.count==64 })
        let trial52=d.appendingPathComponent("test52.pdf")
        try makePDF(trial52,["DOI 10.1234/body","References","Study, 10.1234/ABCD."])
        let f52=LocalFile48(id:"trial",trace:try FileTrace(trial52),manual:false)
        let hits52=Citation52.scan([f52])
        precondition(hits52.count==1 && hits52.first?["refs"] as? [String:Int]==["10.1234/abcd":3] && f52.valid())
        let renameLedger55=d.appendingPathComponent("rename55.json")
        let named55=d.appendingPathComponent("2025-03-12 － Synthetic paper.pdf")
        let pdfBytes55=try Data(contentsOf:trial52)
        try Center49.move(f52,to:named55,keeper:nil,ledger:renameLedger55)
        let stamp55=try FileTrace(named55)
        precondition(stamp55.contentStamp==f52.trace.contentStamp && stamp55.key==f52.trace.key)
        let entry55=try Center49.history(renameLedger55)[0]
        try Center49.restore(entry55,ledger:renameLedger55)
        let after55=try Data(contentsOf:trial52)
        precondition(pdfBytes55==after55)
        print("PASS synthetic PDF date rename, stable ID, ledger restore and bytes")
        let ledger=d.appendingPathComponent("journal.json")
        let to=s.appendingPathComponent("archive.pdf")
        try Center49.move(sync,to:to,keeper:nil,ledger:ledger)
        precondition(!sync.valid() && FileManager.default.fileExists(atPath:to.path))
        let rec=try Center49.history(ledger)[0]
        try Data("collision".utf8).write(to:copy)
        precondition((try? Center49.restore(rec,ledger:ledger))==nil)
        try FileManager.default.removeItem(at:copy)
        try Center49.restore(rec,ledger:ledger)
        let restored=try Data(contentsOf:copy),before=try Data(contentsOf:a.url)
        precondition(restored==before && !FileManager.default.fileExists(atPath:to.path))
        precondition((try? Center49.move(c,to:a.url,keeper:nil,ledger:ledger))==nil)
        precondition((try? Center49.move(z,to:to,keeper:nil,ledger:ledger))==nil)
        precondition((try? Center49.move(c,to:nil,keeper:a,ledger:ledger))==nil)
        let archive=d.appendingPathComponent("2025/paper.pdf")
        let candidate=two.files.values.first!
        try Center49.move(candidate,to:archive,keeper:nil,ledger:ledger)
        let archived=try Center49.history(ledger).last!
        try Data("%PDF-changed".utf8).write(to:archive)
        precondition((try? Center49.restore(archived,ledger:ledger))==nil)
        print("PASS center49 scoped discovery, sync labels, private exclusion, protected attachment, mismatch, collision and restore")
        if CommandLine.arguments.contains("--trial49"){
            guard String(cString:unique49).hasPrefix("/private/tmp/glimmer49.test.") else{throw Problem("仅限隔离目录")}
            let f=LocalFile48(id:"copy",trace:try FileTrace(copy),manual:false)
            try Center49.move(f,to:nil,keeper:a,ledger:ledger)
            let last=try Center49.history(ledger).last!
            precondition(!f.valid() && a.valid() && last.trash)
            try Center49.restore(last,ledger:ledger)
            let bytes=try Data(contentsOf:copy)
            precondition(bytes==before && a.valid())
            print("PASS trial49 trash and restore")
            return
        }
        let store=UnifiedDesk(d)
        var state=try store.policy48()
        state.folds[b.id] = .init(keeper:a.id,copy:b.trace,original:a.trace)
        try state.save(d)
        let folded=try store.policy48()
        precondition(!folded.visible(b.id,b.trace) && folded.visible(a.id,a.trace))
        try store.protect48([a.url,a.url])
        let locked=try store.policy48()
        precondition(locked.privateFiles.count==1 && !locked.visible(a.id,a.trace))
        let moved=d.appendingPathComponent("moved.pdf")
        try FileManager.default.moveItem(at:a.url,to:moved)
        let after=try FileTrace(moved)
        precondition(locked.contains(after) && folded.visible(b.id,b.trace))
        try Data("new contents".utf8).write(to:a.url)
        precondition(!a.identical(b) && locked.contains(try! FileTrace(a.url)))
        try Data("invalid".utf8).write(to:FilePolicy48.url(d))
        precondition((try? store.policy48())==nil)
        print("PASS privacy48 duplicate hashes, byte verification, safe exclusions, edited and moved files, isolation and fail closed")
    }
    let t46="https://archive.example.org/item/{doi}",id46="10.1234/Ab:C"
    precondition(PublicPaper44.customURL(t46,doi:id46)?.absoluteString=="https://archive.example.org/item/10.1234/Ab%3AC")
    precondition(PublicPaper44.customURL("https://lib.example.org/?id={doi}",doi:id46)?.absoluteString=="https://lib.example.org/?id=10.1234%2FAb%3AC")
    for bad in ["http://a.example/{doi}","https://a.local/{doi}","https://127.0.0.1/{doi}","https://a.example/../{doi}",t46+"?q={doi}",t46+"#frag","https://host"+"@x.example/{doi}","https://x.example:234/{doi}","https://bad.example/%2e%2e/{doi}"] {
        precondition(PublicPaper44.customURL(bad,doi:id46)==nil)
    }
    precondition(PublicPaper44.customURL(t46,doi:"10.1234/./x")==nil)
    for (url,model) in [("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions","qwen3.7-plus"),("https://ws-demo.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/chat/completions","qwen3.7-plus"),("https://api.deepseek.com/chat/completions","deepseek-flash"),("https://api.deepseek.com/chat/completions","deepseek-v4-pro"),("https://open.bigmodel.cn/api/paas/v4/chat/completions","glm-4.6v")] {
        var c=LibraryMode();c.policy="cloud";c.strategy="api";c.address=url;c.remoteModel=model
        let req=try c.inferenceRequest("test",photo:nil,key:"sample-token",task:.translation)
        precondition(req.url?.absoluteString==url && req.value(forHTTPHeaderField:"Authorization")=="Bearer sample-token")
        let body=try JSONSerialization.jsonObject(with:req.httpBody!) as! [String:Any]
        precondition(body["model"] as? String==model && body["stream"] as? Bool==false)
        if model=="qwen3.7-plus"{precondition(body["enable_thinking"] as? Bool==false)}
        precondition(LibraryMode.allowed("lan",url,model)==nil)
        precondition(LibraryMode.allowed("cloud",url+"?q=123",model)==nil)
    }
    precondition(LibraryMode.allowed("cloud","https://custom.example/chat/completions","demo")==nil)
    var r46=try JSONDecoder().decode(DiscoveryRules.self,from:Data(#"{"automatic":true,"online":false,"folders":[],"excluded":[]}"#.utf8))
    let root46=DiscoveryRules.storage, sample46=root46.appendingPathComponent("ABCD1234/test.pdf")
    precondition(r46.includesStorage(root46))
    r46.automatic=false;precondition(!r46.includesStorage(root46))
    r46.folders=[root46.path]
    precondition(r46.accepts(sample46) && !r46.accepts(root46.appendingPathComponent("zotero.sqlite")))
    r46.skipStorage=true;precondition(!r46.accepts(sample46))
    r46.skipStorage=false;r46.excluded=[root46.path];precondition(!r46.accepts(sample46))
    let sampleDir=p.appendingPathComponent("test-library/Zotero/storage/ABCD1234")
    try FileManager.default.createDirectory(at:sampleDir,withIntermediateDirectories:true)
    let bib46=sampleDir.appendingPathComponent("paper.ris")
    try Data("TY  - JOUR\nTI  - A synthetic study\nDO  - 10.1234/example\nER  - \n".utf8).write(to:bib46)
    r46.folders=[sampleDir.path,sampleDir.deletingLastPathComponent().path]
    let scan46=try PaperDiscovery.scan(r46,known:[],cache:[:]){_,_ in}
    let again46=try PaperDiscovery.scan(r46,known:[],cache:scan46){_,_ in}
    precondition(scan46.count==1 && scan46.values.first?.records.first?.id != nil && scan46.values.first?.records.first?.id==again46.values.first?.records.first?.id)
    print("PASS 2.8.1 local-only discovery, exclusion, deduplication, provider payloads and DOI link validation")
    let old45=try JSONDecoder().decode(LibraryMode.self,from:Data(#"{"policy":"cloud","address":"https://example.invalid/v1/chat/completions","remoteModel":"demo","mcp":false,"choice":"auto","idle":5,"links":[]}"#.utf8))
    precondition(old45.path=="local" && !old45.usesAPI(.analysis))
    precondition((try? old45.inferenceRequest("blocked",photo:nil,key:"",task:.chat))==nil)
    var smart45=old45
    smart45.strategy="smart"
    precondition(smart45.validPlan && smart45.usesAPI(.analysis) && smart45.usesAPI(.vision))
    precondition(!smart45.usesAPI(.translation) && !smart45.usesAPI(.chat))
    let image45=Data([255,216,255,217])
    let photo45=try smart45.inferenceRequest("问图",photo:image45,key:"synthetic",task:.vision)
    let body45=String(decoding:photo45.httpBody!,as:UTF8.self)
    precondition(body45.contains("image_url") && body45.contains("问图") && !body45.contains("synthetic"))
    precondition((try? smart45.inferenceRequest("no",photo:image45,key:"",task:.analysis))==nil)
    smart45.choice="off";precondition(!smart45.validPlan)
    smart45.strategy="api";precondition(smart45.validPlan && smart45.usesAPI(.translation) && smart45.usesAPI(.chat))
    precondition(!smart45.sameRoute(old45))
    smart45.policy="local";precondition(!smart45.validPlan)
    precondition(LibraryMode.mask("demo" + "@example.invalid " + String(repeating:"0",count:8))=="[邮箱] [号码]")
    print("PASS 2.8 local migration, route isolation, image request, redaction and denied sharing")
    if CommandLine.arguments.contains("--synthetic48") {
        let home=URL(fileURLWithPath:FileManager.default.currentDirectoryPath).deletingLastPathComponent().appendingPathComponent("qa48",isDirectory:true)
        guard home.path.hasSuffix("/Glimmer-GrokBuild/qa48"),home.path==home.resolvingSymlinksInPath().path else{throw Problem("必须使用合成测试目录。")}
        let local=home.appendingPathComponent("Trial-"+UUID().uuidString)
        try FileManager.default.createDirectory(at:local,withIntermediateDirectories:false)
        let text=Data("%PDF-1.4\n% Local fixture 48\n%%EOF".utf8)
        let f=try ["keep","copy","other"].map{name ->LocalFile48 in
            let u=local.appendingPathComponent(name+".pdf")
            try (name=="other" ? Data("%PDF-1.4\n% Local fixture 49\n%%EOF".utf8):text).write(to:u)
            return try LocalFile48(id:name,trace:FileTrace(u),manual:false)
        }
        guard f[0].identical(f[1]),!f[0].identical(f[2]),f[1].canTrash([]) else{throw Problem("临时文件目录被保护。")}
        let root=local.appendingPathComponent("trialData")
        let e48=Engine(archive:Archive(root))
        defer{e48.shutdown()}
        guard e48.public48,e48.modelShare48 else{throw Problem("公开初始状态异常")}
        try e48.papers.protect48([f[2].url])
        guard !e48.modelShare48,e48.public48 else{throw Problem("外部模型仍可用")}
        e48.inPrivate48=true
        guard !e48.public48 else{throw Problem("私密模式未拦截查询")}
        let r=try f[1].moveCopy48(keeping:f[0],roots:[])
        guard f[0].valid(),f[2].valid(),!f[1].valid(),try Data(contentsOf:r)==text else{throw Problem("移走测试副本后校验失败")}
        try FileManager.default.moveItem(at:r,to:f[1].url)
        guard try Data(contentsOf:f[1].url)==text else{throw Problem("还原测试失败")}
        print("PASS synthetic only: protected API, public mode, isolated mode, trash and exact restore")
        return
    }
    if CommandLine.arguments.contains("--local9-check") {
        let dir=p.appendingPathComponent("local9")
        let engine=Engine(archive:Archive(dir))
        defer{engine.shutdown()}
        guard LocalModel.q9.available,LocalModel.autoText(.muse) == .q9 else{throw Problem("缺少 9B")}
        let value=try await engine.studyAnswer("将下面这句翻译成中文，只输出译文，保留阿拉伯数字。The trial included 37 participants.",translating:true)
        guard value.contains("37"),value.range(of:"[一-龥]",options:.regularExpression) != nil,engine.activeModel == .q9 else{throw Problem("译文核对失败")}
        let result=try await engine.studyAnswer("只回答数字。研究记录中纳入了几人？记录：本研究纳入 37 人。")
        guard result.contains("37"),engine.activeModel == .q9 else{throw Problem("问答核对失败")}
        try engine.releaseModel()
        print("PASS 9B auto, real translation, evidence answer and release")
        return
    }
    if let i=CommandLine.arguments.firstIndex(of:"--loopback-check"),CommandLine.arguments.count==i+2,let port=UInt16(CommandLine.arguments[i+1]){
        var loop=LibraryMode()
        loop.policy="lan";loop.strategy="api";loop.choice="off";loop.remoteModel="Qwen3.5-9B"
        loop.address="http://127.0.0.1:"+String(port)+"/v1/chat/completions"
        let req=try loop.inferenceRequest("用简体中文回答。观察记录：共有 37 人。多少人？用阿拉伯数字。",photo:nil,key:"",task:.analysis)
        let reply=try await LibraryMode.send(req)
        guard reply.contains("37") else{throw Problem("接口答复不完整")}
        print("PASS 2.8 API-only loopback request and response")
        return
    }
    let privacyDir=p.appendingPathComponent("modes")
    var policy=LibraryMode.read(privacyDir)
    precondition(policy.policy=="local" && !policy.mcp && policy.idle==5)
    let lan="http://192.168.5.3:8000/v1/chat/completions"
    let remote="https://api.example.invalid/v1/chat/completions"
    precondition(LibraryMode.allowed("cloud",remote,"demo") != nil)
    precondition(LibraryMode.allowed("lan",lan,"demo") != nil)
    for invalid in [remote,"http://192.168.2.8"+"@evil.invalid/v1/chat/completions","http://192.168.2.300/v1/chat/completions",lan+"?file=1",lan+"/..","http://172.32.1.1/v1/chat/completions"]{
        precondition(LibraryMode.allowed("lan",invalid,"demo")==nil)
    }
    policy.address=lan;policy.remoteModel="demo"
    precondition((try? policy.request("x",""))==nil)
    policy.policy="lan"
    let testScope55=UUID()
    precondition(EndpointKey55(policy,testScope55)==nil)
    var secure55=policy
    secure55.policy="cloud";secure55.address=remote
    let vault55=EndpointKey55(secure55,testScope55)!
    precondition(vault55.account != EndpointKey55(secure55,UUID())!.account)
    secure55.address="https://other.example.invalid/v1/chat/completions"
    precondition(vault55.account != EndpointKey55(secure55,testScope55)!.account)
    precondition((try? EndpointKey55.validate("bad key"))==nil)
    try EndpointKey55.validate("synthetic")
    let probe56=try secure55.probe56("synthetic")
    let payload56=try JSONSerialization.jsonObject(with:probe56.httpBody!) as! [String:Any]
    let lines56=payload56["messages"] as! [[String:String]]
    precondition(lines56==[["role":"user","content":"Reply only OK."]] && payload56["max_tokens"] as? Int==128)
    precondition(!String(decoding:probe56.httpBody!,as:UTF8.self).contains("synthetic"))
    precondition(probe56.value(forHTTPHeaderField:"Authorization")=="Bearer synthetic")
    precondition((try? policy.probe56("synthetic"))==nil)
    precondition((try? secure55.probe56(""))==nil)
    for code in [301,400,401,403,404,429,500] {
        precondition((try? LibraryMode.checkProbe56(code,Data()))==nil)
    }
    for invalid in ["<html>", "{}", #"{"choices":[{"message":{"content":"   "}}]}"#] {
        precondition((try? LibraryMode.checkProbe56(200,Data(invalid.utf8)))==nil)
    }
    try LibraryMode.checkProbe56(200,Data(#"{"choices":[{"message":{"content":"OK"}}]}"#.utf8))
    print("PASS fixed payload and API verification responses")
    print("PASS vault endpoint and library isolation")
    precondition((try? policy.request("x","secret"))==nil)
    let req=try policy.request("synthetic","")
    precondition(req.httpMethod=="POST" && req.value(forHTTPHeaderField:"Authorization")==nil)
    try policy.write(privacyDir)
    precondition(LibraryMode.read(privacyDir).policy=="lan" && LibraryMode.read(p).policy=="local")
    for m in [LocalModel.q4,.q9] {precondition(m.arguments.contains("--offline") && !m.arguments.contains("--mmproj") && m.arguments.contains(m.light!.name))}
    print("PASS default offline, private address validation, no cleartext credential, library isolation and compact model plans")
    precondition(LocalModel.prefer("查日期",visual:false,review:false) == .qwen)
    precondition(LocalModel.prefer("精读文献",visual:false,review:false) == .muse)
    precondition(LocalModel.prefer("描述",visual:true,review:false) == .muse)
    precondition(!LocalModel.qwen.arguments.contains("--model-draft") && LocalModel.qwen.arguments.contains("off"))
    precondition(Compute.numbers("汇总：-1.2、3.1、0.1")!.contains("合计 2 "))
    precondition(Compute.numbers("平均值：0.1 0.2")!.contains("平均值 0.15") && Compute.numbers("统计 1mg 20kg")==nil)
    precondition(Compute.column("汇总「人数」列")=="人数")
    precondition(Compute.table("人数","Sheet · 第1行 · A=组 | C=人数\nSheet · 第2行 · A=甲 | C=4\nSheet · 第3行 · A=乙 | C=6\nSheet · 第4行 · A=总计 | C=10").contains("合计 10 "))
    precondition(Compute.table("人数","组|人数\n甲|4\n乙|缺失").contains("无法"))
    let sampleGrid="日期|节次|学时\n9/1|1-3|3\n9/1|1-3|3\n10/8|5-6|2\n11/2|1-3|3\n合计8学时"
    precondition(Compute.hours("9月和10月课表统计",[sampleGrid]).contains("2 次，小计 5 学时"))
    precondition(Compute.hours("课表统计",["每次3学时\n- 9/1、9/8 2–4 节"]).contains("合计 6 学时"))
    print("PASS 2.2 routing, decimal list, schedule filters, duplicates and multi-date sessions")
    try await checkLibraries(p)
    try await checkLibraryRename(p)
    try await checkDeleteShelf(p)
    try await checkMaintenance(p)
    try await checkProgressive(p)
    try await checkModelAndAPI57(p)
    if CommandLine.arguments.contains("--libraries") {return}
    let empty=Inspection(at:p,fast:true)
    precondition(empty.missing==19234547392 && empty.issues.count>=4)
    try FileManager.default.createDirectory(at:p,withIntermediateDirectories:true)
    try Data("GGUF".utf8).write(to:p.appendingPathComponent(Inspection.files[0].0))
    precondition(Inspection(at:p,fast:true).issues.contains{$0.contains("异常")})
    print("PASS missing runtime, missing and truncated weights")
    precondition(!Inspection.preferFast(ram:24,free:50000000000,remaining:19000000000))
    precondition(!Inspection.preferFast(ram:48,free:20000000000,remaining:19000000000))
    precondition(Inspection.preferFast(ram:48,free:50000000000,remaining:19000000000))
    precondition(Edition.gguf.assets(fast:false).count==3)
    precondition(Edition.bf16.assets(fast:false).filter{$0.name.hasSuffix(".safetensors")}.count==12)
    precondition(Edition.int4.assets(fast:false).filter{$0.name.hasSuffix(".safetensors")}.count==4)
    let sample=Asset(.gguf,"sample",3,"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad","https://example.invalid")
    let src=p.appendingPathComponent("manual"), dest=p.appendingPathComponent("manual-installed")
    try FileManager.default.createDirectory(at:src,withIntermediateDirectories:true)
    let item=src.appendingPathComponent(sample.name)
    for bad in [nil,"bad"] as [String?] {
        if let bad {try Data(bad.utf8).write(to:item)}
        do{try await transfer([sample],to:dest,limit:1,offline:src);fatalError()}catch is Problem{}
        precondition(!FileManager.default.fileExists(atPath:dest.appendingPathComponent(sample.name).path))
    }
    try Data("abc".utf8).write(to:item)
    try await transfer([sample],to:dest,limit:1,offline:src)
    try Data("bad".utf8).write(to:item)
    try await transfer([sample],to:dest,limit:1,offline:src)
    let validCopy=try sample.valid(dest.appendingPathComponent(sample.name))
    precondition(validCopy)
    print("PASS offline model install, bad hash, missing file and no overwrite")
    let partial=p.appendingPathComponent("sample.part")
    try Data("ab".utf8).write(to:partial)
    precondition(sample.available(p)==2)
    try Data("abc".utf8).write(to:partial)
    try await transfer([sample],to:p,limit:3)
    try await transfer([sample],to:p,limit:1)
    let saved=p.appendingPathComponent("sample")
    try Data("bad".utf8).write(to:saved)
    do{try await transfer([sample],to:p,limit:1);fatalError()}catch is Problem{}
    let kept=try Data(contentsOf:saved)
    precondition(kept==Data("bad".utf8))
    let cancel=Task{try await Asset.run("/bin/sleep",["10"])}
    try await Task.sleep(nanoseconds:300_000_000)
    cancel.cancel()
    do{_=try await cancel.value;fatalError()}catch is CancellationError{}
    print("PASS recommendation, catalog, partial progress, hash, reuse, corruption protection and cancellation")
    if CommandLine.arguments.contains("--network") {
        for edition in [Edition.int4,.bf16] {
            let batch=edition.assets(fast:false).filter{["config.json","LICENSE","generation_config.json"].contains($0.name)}
            let dest=p.appendingPathComponent(edition.rawValue)
            try await transfer(batch,to:dest,limit:3)
            let u=dest.appendingPathComponent("config.json")
            let d=try Data(contentsOf:u)
            try d.prefix(200).write(to:dest.appendingPathComponent("config.json.part"))
            try FileManager.default.removeItem(at:u)
            try await transfer(batch,to:dest,limit:3)
            print("PASS",edition.rawValue,"parallel + resume")
        }
        return
    }
    let text=String(repeating:"山河日月。文档分块测试，保留所有文字。",count:1000)+"登记编号 7391"
    let long=try SourceDoc("长文",[("",text)])
    precondition(long.parts.count>10 && long.parts.map(\.text).joined()==text)
    let other=try SourceDoc("资料",[("第2页 · ","书店活动场地为二楼阅览室。")])
    let matches=Match.search([long,other],"书店活动场地在哪里？")
    precondition(matches.first?.ref=="资料 · 第2页 · 第1段")
    precondition(Match.search([long,other],"7391").first?.part==long.parts.last)
    precondition(Match.search([long,other],"月球背面").isEmpty)
    let shelf=Shelf(url:p.appendingPathComponent("library"))
    try shelf.save(long);try shelf.save(other)
    let savedBooks=try shelf.load()
    precondition(savedBooks.count==2 && savedBooks.contains(other))
    try shelf.remove(long)
    let remaining=try shelf.load()
    precondition(remaining==[other])
    let txt=p.appendingPathComponent("段落.txt")
    try text.write(to:txt,atomically:true,encoding:.utf8)
    let parsed=try SourceDoc.read(txt)
    precondition(parsed.parts==long.parts)
    do{_=try SourceDoc("空白",[("","  ")]);fatalError()}catch is Problem{}
    print("PASS long UTF-8 round trip, last section, source references, no match, persistent library, deletion, TXT and empty input")
    let question="提取开篇与末尾两个登记代号。只写两个数字。"
    for offset in 0..<8 {
        let body=String(repeating:"x",count:1486+offset)+"登记代号为 0028。日期 2026 年。登记代号：7210。"
        let doc=try SourceDoc("跨段",[("",body),("第2页 · ","最终登记代号为 9614。")])
        let read=Reading(doc,question)
        precondition(read.direct=="0028\n9614" && read.pages.first==body)
        precondition(Reading(doc,"列出所有登记代号").direct=="0028\n7210\n9614")
        precondition(Reading(doc,"只提取2026年之后的登记代号").direct==nil)
        precondition(read.excerpts.last=="【第2页】最终登记代号为 9614")
    }
    let ids=try SourceDoc("数据",[("","编号 AB-123。编号 0007。编号 0007。")])
    precondition(Reading(ids,"列出全部编号").direct=="AB-123\n0007\n0007")
    let list=try SourceDoc("多值",[("","编号为 0123、0456。")])
    precondition(Reading(list,"列出所有编号").direct==nil)
    let detail=String(repeating:"普通段落。",count:1500)
    let record=try SourceDoc("计划",[("","负责人林岚。"+detail+"预算 3270 元。"+detail+"最终决定延期至 9 月 21 日。")])
    let summary=Reading(record,"概括主要事实")
    precondition(summary.direct==nil && summary.hints.contains("林岚") && summary.hints.contains("3270") && summary.hints.contains("21"))
    let previous=Line(user:false,text:"旧版回答")
    let previousData=try JSONEncoder().encode(previous)
    let restoredLine=try JSONDecoder().decode(Line.self,from:previousData)
    precondition(restoredLine.excerpts==nil)
    print("PASS boundary-spanning codes, leading zeros, mixed IDs, duplicates, ambiguous tasks, evidence and legacy messages")
    if CommandLine.arguments.contains("--ocr") {
        let pdf=PDFDocument()
        let rows=["Rainy Night Bookshop • Event code 7391","春季阅读计划 登记编号 0286","会议室 Room B 日期 2026-05-18"]
        let rect=CGRect(x:0,y:0,width:720,height:420)
        let img=NSImage(size:rect.size)
        img.lockFocus()
        NSColor.white.setFill();rect.fill()
        for (i,row) in rows.enumerated(){
            NSAttributedString(string:row,attributes:[.font:NSFont.systemFont(ofSize:25),.foregroundColor:NSColor.black]).draw(at:NSPoint(x:20,y:330-i*90))
        }
        img.unlockFocus()
        pdf.insert(PDFPage(image:img)!,at:0)
        let u=p.appendingPathComponent("scan.pdf")
        precondition(pdf.write(to:u))
        for _ in 0..<3 {
            let parsed=try await ImportReader.extract(u,trace:FileTrace(u)){_ in}.parts.map(\.text).joined().filter{!$0.isWhitespace}
            print("OCR",parsed)
            for row in rows {precondition(parsed.contains(row.filter{!$0.isWhitespace}))}
        }
    }
    let invitation=try SourceDoc("成立大会邀请函.docx",[("","临床研究 随机对照 doi: sample")])
    let unknown=try SourceDoc("备忘录.txt",[("","详情见 doi: sample")])
    let course=try SourceDoc("课程教学进度.xlsx",[("","研究论文")])
    precondition(LocalClassification.suggest(invitation)=="会议与活动")
    precondition(LocalClassification.suggest(unknown)==nil && LocalClassification.suggest(course)=="课表与教务")
    let sorter=Engine(archive:Archive(p.appendingPathComponent("review")))
    try sorter.editCategory(nil,to:"研究论文")
    try sorter.addBook(invitation,category:"研究论文")
    try sorter.addBook(course);try sorter.addBook(unknown)
    let proposed=await sorter.classificationPlan()
    precondition(proposed.defaults==[course.id] && proposed.remaining==1 && proposed.choices.count==2)
    precondition(sorter.categories.name(invitation)=="研究论文")
    try sorter.applyClassification(proposed,selected:proposed.defaults)
    precondition(sorter.categories.name(course)=="课表与教务" && sorter.categories.name(invitation)=="研究论文")
    let nextPlan=await sorter.classificationPlan()
    try sorter.applyClassification(nextPlan,selected:[invitation.id])
    let savedSorter=Engine(archive:sorter.archive)
    precondition(savedSorter.categories.name(invitation)=="会议与活动" && savedSorter.categories.name(unknown)=="")
    let repeatPlan=await savedSorter.classificationPlan()
    precondition(repeatPlan.choices.isEmpty)
    print("PASS classification preview, explicit correction, safe defaults, unknowns, saved result and repeat")
    if CommandLine.arguments.contains("--office") {
      let fixtures=Bundle.main.executableURL!.deletingLastPathComponent().appendingPathComponent("fixtures")
      let linked=p.appendingPathComponent("linked")
      try FileManager.default.createDirectory(at:linked,withIntermediateDirectories:true)
      let base=linked.resolvingSymlinksInPath()
      let sheet=base.appendingPathComponent("星云课表.xlsx")
      let ppt=fixtures.appendingPathComponent("talk.pptx")
      try FileManager.default.copyItem(at:fixtures.appendingPathComponent("schedule.xlsx"),to:sheet)
      let x=try SourceDoc.read(sheet),slides=try SourceDoc.read(ppt)
      precondition(x.parts.count==1 && x.parts[0].label.contains("第3行") && x.parts[0].text.contains("B=STAR87") && x.parts[0].text.contains("D=42"))
      precondition(slides.parts.count==2 && slides.parts[0].text.contains("ORBIT78") && slides.parts[1].text.contains("TAIL42"))
      var root=LinkedFolder(path:base.path,category:"",identity:try LinkedFolder.identifier(base.path))
      let empty=SearchResults(hits:[],semantic:false)
      func find(_ roots:[LinkedFolder]) async throws ->[Reference]{
        try await Hybrid.supplement(empty,question:"星云课表",roots:roots,known:[],limit:nil).hits
      }
      let none=try await find([])
      precondition(none.isEmpty && !Hybrid.allowed(ppt,root))
      let link=base.appendingPathComponent("星云课表.pptx")
      try FileManager.default.createSymbolicLink(at:link,withDestinationURL:ppt)
      precondition(!Hybrid.allowed(link,root))
      let hits=try await find([root])
      precondition(hits.count==1 && hits.first?.external?.path==sheet.path && hits.first?.passage.text.contains("STAR87")==true)
      let test=Engine(archive:Archive(p.appendingPathComponent("hybrid")))
      test.categories.folders=[root]
      let ref=hits.first!
      let target=try Original.resolve(ref,doc:test.sourceFor(ref))
      precondition(target.current && test.books.isEmpty)
      root.paused=true
      let paused=try await find([root])
      precondition(paused.isEmpty)
      root.paused=false;root.excluded.insert(sheet.path)
      let excluded=try await find([root])
      test.categories.folders=[root]
      precondition(excluded.isEmpty && test.sourceFor(ref)==nil)
      let bad=base.appendingPathComponent("bad.xlsx")
      try Data([0,1,2]).write(to:bad)
      do{_=try SourceDoc.read(bad);fatalError()}catch{}
      let report=await test.importFiles([sheet,ppt],folders:false,category:""){_ in}
      precondition(report.added==2)
      print("PASS Office cells, slide order, hybrid on demand, linked roots, exclusions, pause, revoked access and classification")
    }
    let legacy=try SourceDoc("原有文档",[("","已有的未分类资料。")])
    let kb=Archive(p.appendingPathComponent("Personal"))
    let files=Shelf(url:kb.dir.appendingPathComponent("Knowledge"))
    try files.save(legacy)
    let original=try Data(contentsOf:files.path(legacy.id))
    let engine=Engine(archive:kb)
    precondition(engine.categories.name(legacy)=="" && engine.books==[legacy])
    try engine.editCategory(nil,to:"书目")
    try engine.editCategory(nil,to:"教学")
    do {try engine.editCategory(nil,to:"教学");fatalError()}catch is Problem{}
    let folder=p.appendingPathComponent("资料")
    let sub=folder.appendingPathComponent("子目录")
    try FileManager.default.createDirectory(at:sub,withIntermediateDirectories:true)
    for (filename,value) in [("目录.txt","图书归还处设在东门蓝色柜台。"),("子目录/目录.txt","宾馆位于湖畔。"),("子目录/手册.MD","登记码 0836"),(".隐藏.txt","隐藏"),("~$锁定.docx","临时"),("忽略.csv","忽略"),("空白.txt"," ")] {
      try value.write(to:folder.appendingPathComponent(filename),atomically:true,encoding:.utf8)
    }
    try FileManager.default.createSymbolicLink(at:sub.appendingPathComponent("循环"),withDestinationURL:folder)
    let firstBatch=await engine.importFiles([folder],folders:true,category:"书目"){_ in}
    precondition(firstBatch.added==3 && firstBatch.failures.count==1 && firstBatch.skipped==4)
    let again=await engine.importFiles([folder],folders:true,category:"教学"){_ in}
    precondition(again.unchanged==3 && again.added==0 && engine.books.count==4)
    try engine.editCategory("书目",to:"读者服务")
    let reloaded=Engine(archive:kb)
    let docs=reloaded.categories.filter(reloaded.books,"读者服务")
    precondition(docs.count==3 && reloaded.categories.filter(reloaded.books,"")==[legacy])
    let hotel=docs.first{$0.origin=="资料/子目录/目录.txt"}!
    try reloaded.move(hotel,to:"教学")
    try reloaded.editCategory("教学",to:nil)
    let check=Engine(archive:kb)
    precondition(check.categories.name(hotel)=="" && check.books.count==4)
    let oldBytes=try Data(contentsOf:files.path(legacy.id))
    precondition(original==oldBytes)
    let idHits=try await KnowledgeSearch.shared.search(docs,"0836",semantic:true)
    precondition(idHits.hits.count==1 && idHits.hits.first?.title=="资料/子目录/手册.MD")
    let exact=try await KnowledgeSearch.shared.search(docs,"书籍",semantic:false)
    precondition(exact.hits.isEmpty)
    let page=try SourceDoc("报名.pdf",[("第3页 · ","审核编号 9457，地点在南门。")])
    let hit=try await KnowledgeSearch.shared.search([page],"9457",semantic:false)
    let line=Line(user:false,text:Reference.normalize("南门【1】[0][99]",count:1),references:hit.hits)
    precondition(line.text=="南门[1]（出处未核实）（出处未核实）")
    precondition(line.annotated.contains("[1] 报名.pdf · 第3页 · 第1段") && line.annotated.contains("审核编号 9457"))
    try check.addBook(page,category:"读者服务")
    check.lines=[Line(user:true,text:"审核地点？"),line];precondition(check.flush())
    try check.removeBook(page)
    let after=Engine(archive:kb)
    precondition(after.lines.last==line && !after.books.contains(page))
    let interrupted=Task {await after.importFiles([folder],folders:true,category:""){_ in}}
    interrupted.cancel()
    let cancelled=await interrupted.value
    precondition(cancelled.stopped && cancelled.added==0)
    print("PASS legacy knowledge, categories, nested folders, duplicates, errors, symlinks, cancellation, citation validation, copy and persistence")
    if CommandLine.arguments.contains("--semantic") {
      let en=try SourceDoc("Staff",[("","Please contact the doctor at reception.")])
      for _ in 0..<3 {
        for (q,expected) in [("书籍","图书"),("酒店","宾馆"),("physician","doctor")] {
          let result=try await KnowledgeSearch.shared.search(docs+[en],q,semantic:true)
          precondition(result.semantic && result.hits.first?.passage.text.contains(expected)==true)
        }
        let outside=try await KnowledgeSearch.shared.search(after.categories.filter(after.books,"读者服务"),"酒店",semantic:true)
        precondition(!outside.hits.contains{$0.document==hotel.id})
        let none=try await KnowledgeSearch.shared.search(docs,"火星轨道",semantic:true)
        precondition(none.hits.isEmpty)
      }
      print("PASS semantic and keyword distinction, Chinese, English, no match, category isolation x3")
    }
    if CommandLine.arguments.contains("--knowledge") {
      let qa=Engine(archive:Archive(p.appendingPathComponent("QA")))
      defer { qa.shutdown() }
      try qa.editCategory(nil,to:"读者服务")
      let guide=try SourceDoc("读者指南.txt",[("","读者借阅服务：图书归还处设在东门蓝色柜台，开放到晚上八点。")])
      try qa.addBook(guide,category:"读者服务")
      try qa.addBook(SourceDoc("其他分馆.txt",[("","书籍送到西门。")]))
      await qa.connect()
      guard qa.ready else {print(qa.warning);exit(1)}
      qa.askLibrary("读者服务",semantic:true)
      qa.draft="书籍应该送到哪里？请简短回答并标注出处。"
      qa.send()
      for _ in 0..<180 where qa.busy { try await Task.sleep(nanoseconds:1_000_000_000) }
      let last=try qa.archive.read(qa.active).lines.last
      print(qa.warning,last?.text ?? "")
      guard !qa.busy, let last, !last.user, last.text.contains("东门"), !last.text.contains("西门"),
        last.text.contains("[1]"),last.references?.map(\.document)==[guide.id],
        last.references?.first?.passage==guide.parts.first else {exit(1)}
      print("PASS scoped semantic QA with a persisted, numbered original passage")
      qa.switchTo()
      let course=try SourceDoc("秋季课程表.txt",[("","秋季课程表：周三上午的课程是天文学，地点为蓝色教室。")])
      try qa.addBook(course)
      precondition(qa.queryMode == .smart && !qa.useLibrary)
      qa.draft="根据我的课表，周三上午上什么课？"
      qa.send()
      for _ in 0..<180 where qa.busy {try await Task.sleep(nanoseconds:1_000_000_000)}
      let auto=try qa.archive.read(qa.active).lines.last
      guard !qa.busy,let auto,!auto.user,auto.text.contains("天文学"),auto.references?.first?.document==course.id else{print(qa.warning);exit(1)}
      print("PASS default smart chat retrieved timetable, answered and saved source")
      qa.switchTo()
      let paper=try SourceDoc("天文学试卷A.docx",[("","第1题：演示观测站的编号是什么？")])
      let key=try SourceDoc("天文学试卷A答案.docx",[("","第1题答案：演示观测站编号为 829471。")])
      try qa.addBook(paper);try qa.addBook(key)
      qa.draft="逐题检查天文学试卷，列出每一题的答案。"
      qa.send()
      for _ in 0..<180 where qa.busy {try await Task.sleep(nanoseconds:1_000_000_000)}
      let review=try qa.archive.read(qa.active).lines.last
      guard !qa.busy,let review,!review.user,review.text.contains("829471"),Set(review.references?.map(\.document) ?? [])==[paper.id,key.id] else{print(qa.warning);exit(1)}
      print("PASS automatic exam and answer review with both source links")
      return
    }
    try await testIndex(p)
    try await test15(p)
    try await test16(p)
    try await testIncremental(p)
    try await testInterruptedImport(p)
    let store=Archive(p)
    if CommandLine.arguments.contains("--smoke") {
        let e=Engine(archive:store)
        await e.connect()
        guard e.ready else {print(e.warning); e.shutdown();exit(1)}
        e.draft="请只回答数字，1加1等于几？"
        e.send()
        for _ in 0..<180 where e.busy {try await Task.sleep(nanoseconds:1_000_000_000)}
        print(e.state,e.warning,e.lines.last?.text ?? "")
        e.shutdown()
        guard e.lines.last?.user==false,e.lines.last?.text.contains("2")==true else {exit(1)}
        return
    }
    let a=Engine(archive:store)
    let first=a.active
    let photo=Data([55,88,22])
    a.lines=[Line(user:true,text:"第一条",photo:photo),Line(user:false,text:"回答内容")]
    a.draft="草稿";a.picture=photo
    try await Task.sleep(nanoseconds:900_000_000)
    let restored=try store.read(first)
    precondition(!a.pending && restored.lines.count==2 && restored.lines[0].photo==photo && restored.picture==photo)
    a.switchTo()
    let second=a.active
    a.draft="新对话草稿"
    a.switchTo(first)
    precondition(a.history.count==2 && a.draft=="草稿" && a.picture==photo)
    a.rename(first,"重命名")
    let b=Engine(archive:store)
    precondition(b.active==first && b.title=="重命名" && b.lines.last?.text=="回答内容")
    let stamp=b.history.first(where:{$0.id==first})!.modified
    b.draft=String(b.draft);b.flush()
    precondition(b.history.first(where:{$0.id==first})!.modified==stamp)
    b.switchTo(second)
    precondition(b.draft=="新对话草稿")
    b.lines=[Line(user:true,text:"问"),Line(user:false,text:"")]
    b.shutdown()
    let c=Engine(archive:store)
    precondition(c.active==second && c.lines.count==1)
    let broken=store.file(UUID());try Data([0]).write(to:broken)
    let d=Engine(archive:store)
    precondition(d.damaged==1 && d.history.count==2 && d.active==second)
    let data=try Data(contentsOf:broken)
    precondition(data==Data([0]))
    print("PASS auto-save, images, draft, switch, titles, reload, interrupted reply, damaged record isolation")
 }
 @MainActor static func testIndex(_ base:URL) async throws {
    let store=Archive(base.appendingPathComponent("Search"))
    let e=Engine(archive:store)
    let exam=try SourceDoc("康复课程试卷A.docx",[("","运动方向；第一题。机密代号 736209。")])
    let solution=try SourceDoc("康复课程试卷A答案.docx",[("","运动方向；第一题答案如下。")])
    let time=try SourceDoc("周课程表.txt",[("","周二在蓝色教学楼授课。")])
    try e.editCategory(nil,to:"课程")
    try e.addBook(exam);try e.addBook(solution);try e.addBook(time,category:"课程")
    let first=try await e.lookup("课表",category:nil,semantic:true)
    precondition(first.hits.first?.document==time.id)
    let history=[Line(user:true,text:"逐题检查康复课程试卷"),Line(user:false,text:"请上传")]
    let plan=Lookup("在个人专业知识库里，你看不到吗",prior:history,mode:.smart)
    precondition(plan.enabled && plan.required && plan.follow && plan.review)
    let hit=try await e.lookup(plan.query,category:nil,semantic:true)
    precondition(Set(e.reviewDocuments(hit.hits,query:plan.query).map(\.id))==[exam.id,solution.id])
    precondition(!Lookup("你好",prior:[],mode:.smart).enabled)
    precondition(!Lookup("谢谢",prior:[Line(user:false,text:"",references:hit.hits)],mode:.smart).enabled)
    precondition(e.reviewDocuments(hit.hits,query:"检查康复课程试卷B卷").isEmpty)
    precondition(!Lookup("搜索我的课表",prior:history,mode:.chat).enabled)
    precondition(Lookup("任意问题",prior:[],mode:.strict).required)
    let outside=try await e.lookup("736209",category:"课程",semantic:false)
    precondition(outside.hits.isEmpty)
    let index=LocalIndex(store.dir)
    let changes=try await index.update(e.books,generation:0)
    precondition(changes==0)
    try e.removeBook(exam)
    let stale=try await e.lookup("736209",category:nil,semantic:false)
    precondition(stale.hits.isEmpty)
    let doc=try SourceDoc("安排名单.txt",[("","调课代号 396841")])
    try e.addBook(doc)
    let added=try await e.lookup("396841",category:nil,semantic:false)
    precondition(added.hits.first?.document==doc.id)
    let matches=try GlimmerMCP.hits("396841",dir:store.dir)
    precondition(matches.first?.contains("396841")==true)
    let removed=try GlimmerMCP.hits("736209",dir:store.dir)
    precondition(removed.isEmpty)
    var ready=false
    func ask(_ method:String,_ params:String="{}",_ answer:String?=nil)->String {
        let message=#"{"jsonrpc":"2.0","id":1,"method":"\#(method)","params":\#(params)}"#
        let data=GlimmerMCP.reply(message,ready:&ready){q in precondition(q=="396841");return answer}
        return String(data:data!,encoding:.utf8)!
    }
    let request=#"{"name":"glimmer_search","arguments":{"query":"396841"}}"#
    precondition(ask("tools/call",request).contains("-32601"))
    precondition(ask("initialize").contains("protocolVersion"))
    precondition(ask("tools/list").contains("glimmer_search"))
    precondition(ask("tools/call",request).contains(GlimmerMCP.withheld))
    precondition(ask("tools/call",request,"approved").contains("approved"))
    precondition(ask("tools/call",request,String(repeating:"a",count:361)).contains(GlimmerMCP.withheld))
    precondition(ask("tools/call",#"{"name":"glimmer_search","arguments":{"query":"test","path":".."}}"#).contains("-32602"))
    print("PASS MCP consent, scoped read-only index, stale rows, size limit and path rejection")
    let reopened=Engine(archive:store)
    let persisted=try await reopened.lookup("396841",category:nil,semantic:false)
    precondition(persisted.hits.first?.document==doc.id)
    let f=base.appendingPathComponent("changed")
    try FileManager.default.createDirectory(at:f,withIntermediateDirectories:true)
    let url=f.appendingPathComponent("first.txt")
    try "094832".write(to:url,atomically:true,encoding:.utf8)
    _=await reopened.importFiles([f],folders:true,category:""){_ in}
    let original=try await reopened.lookup("094832",category:nil,semantic:false)
    precondition(original.hits.count==1)
    try "094833".write(to:url,atomically:true,encoding:.utf8)
    await reopened.refreshFolders()
    let previous=try await reopened.lookup("094832",category:nil,semantic:false)
    let changed=try await reopened.lookup("094833",category:nil,semantic:false)
    precondition(previous.hits.isEmpty && changed.hits.first?.document==original.hits.first?.document)
    let fall=TeachingTerm(year:2031,month:9)
    precondition(fall.label==TeachingTerm(year:2032,month:1).label)
    precondition(fall.matches("个人课表（2031–2032 学年第1学期）.pdf"))
    precondition(!fall.matches("个人课表 2031-2032 第二学期.pdf"))
    precondition(TeachingTerm(year:2032,month:4).matches("我的授课安排 2032年春季.md"))
    precondition(!TeachingTerm.personal("请比较上学期和这学期的课表"))
    precondition(!TeachingTerm.personal("我的课表与其他班级的课表有何不同"))
    precondition(!TeachingTerm.personal("这学期的课表里有其他老师的课程吗"))
    let term=TeachingTerm.current.label
    let mine=try SourceDoc("我的课表与授课安排（"+term+"）.md",[("","周一星图识读"),("","周四观测实验")])
    try e.addBook(mine)
    try e.addBook(SourceDoc("个人课表 2018-2019学年第一学期.md",[("","过去的安排")]))
    try e.addBook(SourceDoc("其他班级课表 "+term+".pdf",[("","其他课程")]))
    for question in ["这学期我有哪些课？","这学期的课表和授课安排","我的课表","我这学期的授课安排","这学期我有哪些课？分别在哪上课，共多少学时？"] {
      let answer=try await e.lookup(question,category:nil,semantic:true)
      precondition(answer.hits.map(\.document)==[mine.id,mine.id])
    }
    let scoped=try await e.lookup("我的课表",category:"课程",semantic:true)
    precondition(!scoped.hits.contains{$0.document==mine.id})
    precondition(Scan.needsOCR("扫描全能王 创建") && Scan.needsOCR("Scanned with CamScanner"))
    precondition(!Scan.needsOCR("课程教学进度表\n扫描全能王 创建"))
    print("PASS personal timetable, semester boundaries, category scope and scanner watermarks")
    print("PASS 1.8 local FTS, modes, follow-up, scope, restart reuse, change, deletion and review selection")
 }
 @MainActor static func test15(_ p:URL) async throws {
    // Isolated folder with a stable document identity, an independent history snapshot
    // and a second category used for manual moves.
    let syncArchive=Archive(p.appendingPathComponent("SyncArchive"))
    let syncEngine=Engine(archive:syncArchive)
    try syncEngine.editCategory(nil,to:"报告")
    try syncEngine.editCategory(nil,to:"归档")
    let root=p.appendingPathComponent("关联目录")
    let nested=root.appendingPathComponent("第二期")
    try FileManager.default.createDirectory(at:nested,withIntermediateDirectories:true)
    let mainFile=root.appendingPathComponent("计划.txt")
    try "春季图书计划 0198".write(to:mainFile,atomically:true,encoding:.utf8)
    let batch=await syncEngine.importFiles([root],folders:true,category:"报告"){_ in}
    precondition(batch.added==1 && syncEngine.categories.folders?.count==1)
    let oldDoc=syncEngine.books[0],rootID=syncEngine.categories.folders![0].id
    let snapshot=try await KnowledgeSearch.shared.search([oldDoc],"0198",semantic:true)
    syncEngine.lines=[Line(user:true,text:"计划？"),Line(user:false,text:"0198[1]",references:snapshot.hits)]
    precondition(syncEngine.flush())
    try syncEngine.move(oldDoc,to:"归档")
    try syncEngine.editCategory("报告",to:"年度报告")
    let newFile=nested.appendingPathComponent("计划.md")
    try "下半年安排 0734".write(to:newFile,atomically:true,encoding:.utf8)
    try "春季图书计划 0268".write(to:mainFile,atomically:true,encoding:.utf8)
    let reopened=Engine(archive:syncArchive)
    reopened.attach(reopened.books.first!,full:false)
    // The production timer executes one initial check before sleeping.
    reopened.startSync(seconds:1)
    for _ in 0..<60 where reopened.books.count<2 || reopened.syncing {try await Task.sleep(nanoseconds:100_000_000)}
    precondition(reopened.books.count==2 && reopened.source?.id==oldDoc.id && reopened.source?.parts[0].text.contains("0268")==true)
    precondition(reopened.categories.name(oldDoc)=="归档")
    let secondDoc=reopened.books.first{$0.id != oldDoc.id}!
    precondition(reopened.categories.name(secondDoc)=="年度报告")
    try "春季图书计划 0527".write(to:mainFile,atomically:false,encoding:.utf8)
    for _ in 0..<60 where reopened.source?.parts[0].text.contains("0527") != true || reopened.syncing {try await Task.sleep(nanoseconds:100_000_000)}
    precondition(reopened.source?.parts[0].text.contains("0527")==true)
    reopened.shutdown()
    let latest=Engine(archive:syncArchive)
    let updated=try await KnowledgeSearch.shared.search(latest.books,"0527",semantic:true)
    let stale=try await KnowledgeSearch.shared.search(latest.books,"0198",semantic:true)
    precondition(stale.hits.isEmpty && updated.hits.first?.document==oldDoc.id && latest.lines.last?.annotated.contains("0198")==true)
    try latest.configureFolder(rootID,paused:true)
    try "春季图书计划 0628".write(to:mainFile,atomically:true,encoding:.utf8)
    await latest.refreshFolders()
    precondition(latest.books.first{$0.id==oldDoc.id}!.parts[0].text.contains("0527"))
    try latest.configureFolder(rootID,paused:false)
    await latest.refreshFolders()
    let expectedDoc=latest.books.first{$0.id==oldDoc.id}!
    precondition(expectedDoc.parts[0].text.contains("0628"))
    try "".write(to:mainFile,atomically:true,encoding:.utf8)
    await latest.refreshFolders()
    precondition(latest.books.contains(expectedDoc) && latest.folderStatus[rootID]?.contains("异常")==true)
    try FileManager.default.removeItem(at:mainFile)
    let away=p.appendingPathComponent("离线")
    try FileManager.default.moveItem(at:root,to:away)
    await latest.refreshFolders()
    precondition(latest.books.count==2 && latest.books.contains(expectedDoc))
    try FileManager.default.moveItem(at:away,to:root)
    try latest.removeBook(secondDoc)
    await latest.refreshFolders()
    precondition(latest.books.isEmpty && latest.lines.last?.annotated.contains("0198")==true)
    try "春季图书计划 0628".write(to:mainFile,atomically:true,encoding:.utf8)
    await latest.refreshFolders()
    precondition(latest.books.count==1 && latest.books.first?.parts==expectedDoc.parts)
    let restoredDoc=latest.books[0]
    try latest.configureFolder(rootID,paused:nil)
    try "新版本".write(to:mainFile,atomically:true,encoding:.utf8)
    await latest.refreshFolders()
    precondition(latest.books==[restoredDoc] && latest.categories.folders?.isEmpty==true)
    print("PASS folder startup and timer, atomic replacement, same-size edits, subfolders, stable ID, saved evidence, moves, pause/resume, read failure, offline, exclusions, unlink")
    let library=try (0..<7).map { i in
      try SourceDoc("分馆\(i)",(0..<(i==0 ? 20:2)).map{ page in ("第\(page+1)页 · ","四月活动到场人数 \(100+i) 人，批次 \(i)-\(page)。") })
    }
    let combined=try await KnowledgeSearch.shared.search(library,"综合比较四月活动到场人数",semantic:false)
    precondition(Set(combined.hits.prefix(7).map(\.document)).count==7 && combined.hits.count>7)
    precondition(combined.hits.map(\.id)==Array(1...combined.hits.count))
    let mixedQuery=try await KnowledgeSearch.shared.search(library,"综合比较各分馆四月活动到场人数，标注出处。只列六行，不写其他内容。",semantic:false)
    precondition(Set(mixedQuery.hits.map(\.document)).count==7)
    let overview=try await KnowledgeSearch.shared.search(library,"概括所有文档",semantic:false)
    precondition(Set(overview.hits.map(\.document)).count==7)
    let brief=try await KnowledgeSearch.shared.search(library,"106",semantic:false)
    precondition(brief.hits.count==2 && brief.hits.allSatisfy{$0.document==library.last!.id})
    let multiple=Reference.normalize("对照【资料1，4、6】[2][19]",count:6)
    precondition(multiple=="对照[1][4][6][2]（出处未核实）")
    let rich=Reference(id:17,document:UUID(),title:"项目",passage:Passage(label:"第1段",text:String(repeating:"其他文字。",count:45)+"预算上限 3821 元。"+String(repeating:"其他文字。",count:30)))
    let excerpt=rich.material("预算上限",bytes:100)
    precondition(excerpt.contains("3821") && excerpt.hasPrefix("[17]"))
    precondition(rich.material("预算上限",bytes:64).contains("3821"))
    let large=try (1...55).map{try SourceDoc("分馆报告\($0)",[("","四月活动到场人数 \($0) 人。")])}
    let bounded=try await KnowledgeSearch.shared.search(large,"比较四月活动到场人数",semantic:false)
    precondition(bounded.total==55 && Set(bounded.hits.map(\.document)).count==48)
    print("PASS adaptive retrieval, multi-document diversity, coverage, focused numeric question, grouped citations and long context excerpts")
 }

 @MainActor static func test16(_ p:URL) async throws {
    let fm=FileManager.default
    let archive=Archive(p.appendingPathComponent("sync16"))
    let e=Engine(archive:archive)
    let a=p.appendingPathComponent("甲库"), b=p.appendingPathComponent("乙库")
    let sub=a.appendingPathComponent("报告")
    for dir in [sub,b] {try fm.createDirectory(at:dir,withIntermediateDirectories:true)}
    try e.editCategory(nil,to:"专题")
    let original=a.appendingPathComponent("一.txt")
    let renamed=sub.appendingPathComponent("新一.txt")
    let moved=b.appendingPathComponent("二.txt")
    let outside=p.appendingPathComponent("移出.txt")
    let text="资料编号 0058。"
    try text.write(to:original,atomically:true,encoding:.utf8)
    let batch=await e.importFiles([a,b],folders:true,category:""){_ in}
    precondition(batch.added==1 && e.categories.folders?.count==2)
    let saved=e.books[0]
    try e.move(saved,to:"专题")
    e.attach(saved,full:false)
    let citation=try await KnowledgeSearch.shared.search(e.books,"0058",semantic:false).hits[0]
    e.lines=[Line(user:false,text:"0058[1]",references:[citation])]
    precondition(e.flush())
    try fm.moveItem(at:original,to:renamed)
    await e.refreshFolders()
    precondition(e.books.count==1 && e.books[0].id==saved.id && e.source?.title=="新一.txt")
    try fm.moveItem(at:renamed,to:moved)
    try "新编资料 0036。".write(to:renamed,atomically:true,encoding:.utf8)
    await e.refreshFolders()
    let after=Engine(archive:archive)
    let active=after.books.first{$0.id==saved.id}!
    let file=try Original.resolve(citation,doc:active)
    precondition(file.url.standardizedFileURL==moved.standardizedFileURL && active.origin=="乙库/二.txt")
    precondition(after.books.count==2 && after.categories.name(active)=="专题")
    try fm.moveItem(at:moved,to:outside)
    await after.refreshFolders()
    precondition(after.books.count==1 && !after.books.contains(active) && after.categories.assignments[active.id.uuidString]==nil)
    let stale=try await KnowledgeSearch.shared.search(after.books,"0058",semantic:false)
    precondition(stale.hits.isEmpty && after.lines.last?.references==[citation])
    try fm.removeItem(at:renamed)
    let offline=p.appendingPathComponent("旧目录")
    try fm.moveItem(at:a,to:offline)
    try fm.createDirectory(at:a,withIntermediateDirectories:true)
    await after.refreshFolders()
    precondition(after.books.count==1)
    try fm.removeItem(at:a)
    try fm.moveItem(at:offline,to:a)
    after.attach(after.books[0],full:false)
    await after.refreshFolders()
    precondition(after.books.isEmpty && after.source==nil)
    let direct=await after.importFiles([outside],folders:false,category:""){_ in}
    precondition(direct.added==1)
    let standalone=after.books[0]
    let hit=try await KnowledgeSearch.shared.search([standalone],"0058",semantic:false).hits[0]
    let directFile=try Original.resolve(hit,doc:standalone)
    precondition(directFile.page==nil && directFile.index==0)
    try "另一个内容".write(to:outside,atomically:true,encoding:.utf8)
    precondition((try? Original.resolve(hit,doc:standalone))==nil)
    try fm.removeItem(at:outside)
    await after.refreshFolders()
    precondition(after.books==[standalone] && (try? Original.resolve(hit,doc:standalone))==nil)
    // Cross-volume equivalent: independent copy with a different inode.
    try text.write(to:original,atomically:true,encoding:.utf8)
    await after.refreshFolders()
    let copyID=after.books.first{$0.title=="一.txt"}!.id
    try fm.copyItem(at:original,to:moved)
    try fm.removeItem(at:original)
    await after.refreshFolders()
    precondition(after.books.count==2 && after.books.first{$0.title=="二.txt"}?.id==copyID)
    let root=after.categories.folders!.first{$0.title=="乙库"}!
    try after.configureFolder(root.id,paused:true)
    try fm.removeItem(at:moved)
    await after.refreshFolders()
    precondition(after.books.count==2)
    try after.configureFolder(root.id,paused:false)
    await after.refreshFolders()
    precondition(after.books==[standalone])
    print("PASS rename, cross-root move with reused name, persistence, disappearance, changed root, standalone, copy-delete and pause")
    let pdf=a.appendingPathComponent("活动说明.pdf")
    try makePDF(pdf,["Page one","Page two","Check number 8306"])
    await after.refreshFolders()
    let ref=try await KnowledgeSearch.shared.search(after.books,"8306",semantic:false).hits[0]
    let linked=Reference.linked("编号 8306[1]，[1] [99]",refs:[ref])
    let urls=linked.runs.compactMap{$0.link}
    precondition(urls.count==2 && Reference.target(urls[0],refs:[ref])==ref)
    precondition(Reference.target(URL(string:"file:///tmp/1")!,refs:[ref])==nil)
    let pdfDoc=after.books.first{$0.id==ref.document}!
    let page=try Original.resolve(ref,doc:pdfDoc)
    precondition(page.page==3)
    _=NSApplication.shared
    let view=PDFView(frame:NSRect(x:0,y:0,width:720,height:435))
    let loaded=PDFDocument(url:page.url)!
    view.document=loaded;view.displayMode = .singlePage
    PageView.show(view,document:loaded,number:page.page!)
    precondition(view.currentPage===loaded.page(at:2))
    let renamedPDF=b.appendingPathComponent("新版.pdf")
    try fm.moveItem(at:pdf,to:renamedPDF)
    await after.refreshFolders()
    let reopened=Engine(archive:archive)
    let newDoc=reopened.books.first{$0.id==ref.document}!
    let newPage=try Original.resolve(ref,doc:newDoc)
    precondition(newPage.page==3 && newPage.url.lastPathComponent=="新版.pdf")
    try makePDF(renamedPDF,["Check number 8306","Page one","Page two"])
    let changed=try Original.resolve(ref,doc:newDoc)
    precondition(changed.page==1)
    try makePDF(renamedPDF,["No matching text"])
    precondition((try? Original.resolve(ref,doc:newDoc))==nil)
    try fm.removeItem(at:renamedPDF)
    await reopened.refreshFolders()
    precondition(reopened.books==[standalone] && (try? Original.resolve(ref,doc:nil))==nil)
    let md=p.appendingPathComponent("笔记.md")
    try (String(repeating:"正文内容。",count:200)+"末段编号 0351").write(to:md,atomically:true,encoding:.utf8)
    let word=p.appendingPathComponent("示例.docx")
    let data=try NSAttributedString(string:"Word 末段校验 0482").data(from:NSRange(location:0,length:("Word 末段校验 0482" as NSString).length),documentAttributes:[.documentType:NSAttributedString.DocumentType.officeOpenXML])
    try data.write(to:word)
    let extra=await reopened.importFiles([word,md],folders:false,category:""){_ in}
    precondition(extra.added==2)
    for query in ["0482","0351"] {
      let hit=try await KnowledgeSearch.shared.search(reopened.books,query,semantic:false).hits[0]
      let target=try Original.resolve(hit,doc:reopened.books.first{$0.id==hit.document})
      precondition(target.page==nil && target.parts[target.index].text.contains(query))
      if query=="0351" {precondition(target.index>0)}
    }
    print("PASS DOCX and multi-paragraph Markdown navigation")
    // Simulate a 1.5 library. Its traces lack the birth timestamp and
    // root ID and the folder record lacks the persistent identity.
    let compat=Engine(archive:Archive(p.appendingPathComponent("compat")))
    let legacyRoot=p.appendingPathComponent("版本兼容")
    try fm.createDirectory(at:legacyRoot,withIntermediateDirectories:true)
    let initial=legacyRoot.appendingPathComponent("旧名.txt")
    let changedPath=legacyRoot.appendingPathComponent("新名.txt")
    try text.write(to:initial,atomically:true,encoding:.utf8)
    var legacy=try SourceDoc.read(initial)
    legacy.tracking=try FileTrace(initial)
    legacy.tracking?.birth=nil
    legacy.origin="版本兼容/旧名.txt"
    try compat.addBook(legacy)
    try compat.storeFolders([LinkedFolder(path:legacyRoot.standardizedFileURL.path,category:"")])
    try fm.moveItem(at:initial,to:changedPath)
    let migrated=Engine(archive:compat.archive)
    await migrated.refreshFolders()
    precondition(migrated.books.count==1 && migrated.books[0].id==legacy.id && migrated.books[0].title=="新名.txt")
    precondition(migrated.categories.folders?.first?.identity != nil)
    print("PASS 1.5 trace migration after an offline rename")
    print("PASS citation links, PDFView page 3, rename and reopen, new page 1, obsolete and missing originals")
 }
 @MainActor static func makePDF(_ url:URL,_ strings:[String]) throws {
    var rect=CGRect(x:0,y:0,width:680,height:380)
    let pdf=CGContext(url as CFURL,mediaBox:&rect,nil)!
    for text in strings {
      pdf.beginPDFPage(nil)
      NSGraphicsContext.saveGraphicsState()
      NSGraphicsContext.current=NSGraphicsContext(cgContext:pdf,flipped:false)
      NSAttributedString(string:text,attributes:[.font:NSFont.systemFont(ofSize:20)]).draw(at:NSPoint(x:30,y:170))
      NSGraphicsContext.restoreGraphicsState()
      pdf.endPDFPage()
    }
    pdf.closePDF()
 }
}

extension Tests {
 @MainActor static func testIncremental(_ base:URL) async throws {
    let root=base.appendingPathComponent("import-162")
    let fm=FileManager.default
    let archive=Archive(base.appendingPathComponent("archive-162"))
    for name in ["a","b"] {
      let dir=root.appendingPathComponent(name)
      try fm.createDirectory(at:dir,withIntermediateDirectories:true)
      try "研究方案".write(to:dir.appendingPathComponent("指南.txt"),atomically:true,encoding:.utf8)
    }
    let bad=root.appendingPathComponent("empty.txt")
    try "".write(to:bad,atomically:true,encoding:.utf8)
    let first=Engine(archive:archive)
    let batch=await first.importFiles([root],folders:true,category:""){_ in}
    precondition(batch.duplicates==1 && batch.added==1 && batch.failures.count==1)
    precondition(first.categories.name(first.books[0])=="指南与共识")
    try fm.setAttributes([.posixPermissions:0o600],ofItemAtPath:root.appendingPathComponent("a/指南.txt").path)
    try fm.setAttributes([.posixPermissions:0o600],ofItemAtPath:bad.path)
    for _ in 0..<3 {
      let next=Engine(archive:archive)
      await next.refreshFolders()
      precondition(next.libraryError.isEmpty && next.importReads==0 && next.deferredFiles.count==2 && next.books.count==1)
    }
    let next=Engine(archive:archive)
    await next.refreshFolders(retry:.failed)
    precondition(next.importReads==1)
    try "systematic review".write(to:bad,atomically:true,encoding:.utf8)
    await next.refreshFolders()
    precondition(next.importReads==1 && next.books.count==2 && next.deferredFiles.count==1)
    let review=next.books.first{$0.title=="empty.txt"}!
    precondition(next.categories.name(review)=="综述与荟萃分析")
    try next.move(review,to:"")
    let sorted=try await next.classifyUnassigned()
    precondition(sorted==1 && next.categories.name(review)=="综述与荟萃分析")
    try fm.removeItem(at:root.appendingPathComponent("a/指南.txt"))
    await next.refreshFolders()
    precondition(next.importReads==1 && next.deferredFiles.isEmpty && next.books.count==2)
    let x=root.appendingPathComponent("pending.txt")
    try "教学大纲".write(to:x,atomically:true,encoding:.utf8)
    next.deferredFiles[x.path]=ImportMemo(root:next.categories.folders![0].id,stamp:try FileTrace(x).contentStamp,kind:.pending)
    next.saveMemos()
    let legacy=Engine(archive:archive)
    await legacy.refreshFolders()
    precondition(legacy.importReads==0 && legacy.books.count==2)
    await legacy.refreshFolders(retry:.pending)
    precondition(legacy.importReads==1 && legacy.books.count==3 && legacy.deferredFiles.isEmpty)
    let failed=[root.appendingPathComponent("修复.txt"),root.appendingPathComponent("继续失败.txt")]
    for url in failed {try "".write(to:url,atomically:true,encoding:.utf8)}
    await legacy.refreshFolders()
    precondition(legacy.books.count==3 && legacy.deferredFiles.count==2)
    let trace=try legacy.reviewTrace(failed[0].path)
    let opened=try LibraryFile.resolve(trace)
    precondition(opened==failed[0])
    try legacy.editCategory(nil,to:"示例草稿")
    try legacy.labelFailure(failed[0].path,as:"示例草稿")
    try legacy.editCategory("示例草稿",to:"自选资料")
    let fixed=Engine(archive:archive)
    await fixed.refreshFolders(only:[failed[0].path])
    precondition(fixed.importReads==1 && fixed.deferredFiles[failed[0].path]?.manualCategory=="自选资料")
    await fixed.refreshFolders(only:Set(failed.map(\.path)))
    precondition(fixed.importReads==2 && fixed.books.count==3)
    try "康复教学大纲".write(to:failed[0],atomically:true,encoding:.utf8)
    precondition((try? fixed.reviewTrace(failed[0].path))==nil)
    await fixed.refreshFolders(only:[failed[0].path])
    precondition(fixed.importReads==1 && fixed.books.count==4 && fixed.deferredFiles.count==1)
    precondition(fixed.categories.name(fixed.books.first{$0.tracking?.path==failed[0].path}!)=="自选资料")
    try "例行同步修复".write(to:failed[1],atomically:true,encoding:.utf8)
    await fixed.refreshFolders()
    precondition(fixed.importReads==1 && fixed.books.count==5 && fixed.deferredFiles.isEmpty)
    await fixed.refreshFolders()
    precondition(fixed.importReads==0 && fixed.books.count==5)
    let renamed=root.appendingPathComponent("c/指南.txt")
    try fm.createDirectory(at:renamed.deletingLastPathComponent(),withIntermediateDirectories:true)
    try "".write(to:renamed,atomically:true,encoding:.utf8)
    await fixed.refreshFolders()
    try "研究方案".write(to:renamed,atomically:true,encoding:.utf8)
    await fixed.refreshFolders(only:[renamed.path])
    precondition(fixed.importReads==1 && fixed.deferredFiles[renamed.path]?.kind == .duplicate && fixed.books.count==5)
    try "".write(to:failed[1],atomically:true,encoding:.utf8)
    await fixed.refreshFolders()
    precondition(fixed.availableBooks.count==4 && fixed.books.count==5)
    let stale=try await fixed.lookup("例行同步修复",category:nil,semantic:false)
    precondition(!stale.hits.contains{$0.passage.text.contains("例行同步修复")})
    try fixed.labelFailure(failed[1].path,as:"自选资料")
    try "可再次使用".write(to:failed[1],atomically:true,encoding:.utf8)
    await fixed.refreshFolders(only:[failed[1].path])
    precondition(fixed.availableBooks.count==5 && fixed.categories.name(fixed.books.first{$0.tracking?.path==failed[1].path}!)=="自选资料")
    print("PASS 2.1.1 review, manual label across restart, selected and batch retry, auto recovery, no re-import")
    print("PASS 1.6.2 zero re-reads across three launches, duplicate promotion, retry, legacy pending, local categories")
 }
 @MainActor static func testInterruptedImport(_ base:URL) async throws {
    let fm=FileManager.default,root=base.appendingPathComponent("断点")
    try fm.createDirectory(at:root,withIntermediateDirectories:true)
    for i in 0..<750 {
      try "非真实资料 \(i)".write(to:root.appendingPathComponent(String(format:"%04d.txt",i)),atomically:true,encoding:.utf8)
    }
    let store=Archive(base.appendingPathComponent("恢复测试"))
    let first=Engine(archive:store)
    try first.editCategory(nil,to:"示例")
    let job=Task {await first.importFiles([root],folders:true,category:"示例"){ label in
      if label.contains("741/750") {withUnsafeCurrentTask{$0?.cancel()}}
    }}
    let stopped=await job.value
    precondition(stopped.stopped && first.books.count==740 && first.categories.folders?.first?.paused==true)
    let savedIDs=Set(first.books.map(\.id))
    let fresh=Engine(archive:store)
    await fresh.refreshFolders()
    precondition(fresh.categories.folders?.first?.incomplete==true && fresh.books.count==740)
    // Simulate the previous version's interrupted import with no saved folder.
    var catalog=fresh.categories
    catalog.folders=nil
    try fresh.shelf.saveCategories(catalog)
    let recovered=Engine(archive:store)
    await recovered.refreshFolders()
    precondition(recovered.categories.folders?.count==1 && recovered.categories.folders?.first?.paused==true)
    precondition(recovered.books.count==740)
    let paused=recovered.categories.folders![0]
    let resumed=await recovered.importFiles([URL(fileURLWithPath:paused.path)],folders:true,category:paused.category){_ in}
    precondition(resumed.unchanged==740 && resumed.added==10 && resumed.failures.isEmpty)
    precondition(recovered.books.count==750 && savedIDs.isSubset(of:Set(recovered.books.map(\.id))))
    print("PASS interrupted at 740/750, paused across restart, legacy recovery, resume without re-reading 740")
    let firstDoc=recovered.books[0]
    recovered.attach(firstDoc,full:true)
    let unrelated=try SourceDoc("独立文档",[("","其他分类中的保留记录")])
    try recovered.addBook(unrelated)
    let ids=Set(recovered.categories.filter(recovered.books,"示例").map(\.id))
    let moved=firstDoc.id,staged=recovered.shelf.url.appendingPathComponent("Organization/Removal/"+UUID().uuidString)
    try fm.createDirectory(at:staged,withIntermediateDirectories:true)
    try fm.moveItem(at:recovered.shelf.path(moved),to:staged.appendingPathComponent(moved.uuidString+".json"))
    let repaired=try recovered.shelf.load()
    precondition(repaired.count==751)
    try recovered.removeBooks(ids)
    precondition(recovered.source==nil && recovered.books==[unrelated] && recovered.categories.assignments.isEmpty)
    let remaining=Engine(archive:store)
    await remaining.refreshFolders()
    let originalCount=try fm.contentsOfDirectory(atPath:root.path).count
    precondition(remaining.books==[unrelated] && originalCount==750 && remaining.categories.folders?[0].excluded.count==750)
    print("PASS interrupted removal rollback, bulk removal of 750, other category intact, 750 originals retained and excluded on refresh")
    let stall=Process()
    stall.executableURL=URL(fileURLWithPath:"/bin/sleep")
    stall.arguments=["15"]
    do {_=try await ImportReader.collect(stall,pdf:false,stall:0.15){_ in};fatalError("timeout not detected")}
    catch let issue as Problem {precondition(issue.message.contains("超时"))}
    precondition(!stall.isRunning)
    let pdf=base.appendingPathComponent("跳过.pdf")
    try makePDF(pdf,["First","Next","Last"])
    let bad=base.appendingPathComponent("损坏.pdf")
    try Data("not pdf".utf8).write(to:bad)
    let good=base.appendingPathComponent("保留.txt")
    try "书籍 830".write(to:good,atomically:true,encoding:.utf8)
    let skipTask=Task {await remaining.importFiles([pdf,bad,good],folders:false,category:""){_ in}}
    while remaining.currentRead==nil {await Task.yield()}
    remaining.currentRead?.cancel()
    let report=await skipTask.value
    precondition(report.added==1 && report.failures.count==2 && !report.stopped)
    precondition(report.failures[0].contains("手动跳过"))
    print("PASS stalled worker timeout, skip current, corrupt PDF does not block next file")
 }
}

@MainActor private func checkLibraries(_ p:URL) async throws {
    let base=p.appendingPathComponent("catalog-test")
    let qa=Engine(archive:Archive(base))
    let old=LibraryCatalog.original.id
    let a=try SourceDoc("个人课表.txt",[("","排课编号 721945")])
    try qa.addBook(a)
    try qa.editCategory(nil,to:"教学")
    try qa.move(a,to:"教学")
    qa.draft="保留这条草稿"
    let original=qa.active
    let location=qa.shelf.path(a.id)
    let bytes=try Data(contentsOf:location)
    let originalHit=try await qa.lookup("721945",category:nil,semantic:false)
    precondition(originalHit.hits.first?.document==a.id)
    let folder=p.appendingPathComponent("materials")
    try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
    try "教学进度 139852".write(to:folder.appendingPathComponent("教学进度表.txt"),atomically:true,encoding:.utf8)
    for ext in ["mp3","wav","m4a","mp4","jpg"] {try Data().write(to:folder.appendingPathComponent("sample."+ext))}
    let batch=try ImportList.scan([folder],folders:true)
    precondition(batch.files.count==1 && batch.skipped==5)
    try await qa.openLibrary(creating:"  科研  ")
    let second=qa.libraries.selected
    precondition(qa.libraryName=="科研" && qa.books.isEmpty && qa.categories.names.isEmpty && qa.active != original && qa.draft.isEmpty)
    let saved=try qa.archive.read(original)
    precondition(saved.draft=="保留这条草稿")
    for bad in [""," 科研 ","个人专业知识库",String(repeating:"字",count:33)] {
      do {try await qa.openLibrary(creating:bad);preconditionFailure()} catch {}
    }
    let report=await qa.importFiles([folder],folders:true,category:""){_ in}
    precondition(report.added==1 && qa.books.count==1 && qa.categories.folders?.count==1)
    let newHit=try await qa.lookup("139852",category:nil,semantic:false)
    let hidden=try await qa.lookup("721945",category:nil,semantic:false)
    precondition(!newHit.hits.isEmpty && hidden.hits.isEmpty)
    let restored=Engine(archive:Archive(base))
    precondition(restored.libraries.selected==second && restored.books.count==1 && restored.categories.folders?.count==1)
    let stale=await restored.classificationPlan()
    try await restored.openLibrary(old)
    precondition(restored.books.map(\.id)==[a.id] && restored.categories.name(a)=="教学" && restored.categories.folders==nil)
    let away=try await restored.hybridLookup("139852",category:nil,semantic:false)
    precondition(away.hits.isEmpty)
    do {try restored.applyClassification(stale,selected:stale.defaults);preconditionFailure()} catch {}
    let unchanged=try Data(contentsOf:location)
    precondition(unchanged==bytes)
    print("PASS libraries: legacy data, separate folders, index, scope, drafts, restart, stale previews, duplicate names, excluded audio and media")
}

@MainActor private func checkProgressive(_ base:URL) async throws {
    let folder=base.appendingPathComponent("volume")
    try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
    let count=CommandLine.arguments.contains("--volume") ? 1000:144
    let learner=Engine(archive:Archive(base.appendingPathComponent("examples")))
    try learner.editCategory(nil,to:"光谱")
    for i in 1...3 {try learner.addBook(SourceDoc("星云光谱测定\(i).txt",[("","示例")]),category:i<3 ? "光谱":"")}
    let learned=await learner.classificationPlan()
    precondition(learned.choices.first?.after=="光谱" && learned.defaults.isEmpty)
    let personalized=Engine(archive:Archive(base.appendingPathComponent("learn21")))
    try personalized.editCategory(nil,to:"观测数据")
    func example21(_ i:Int,_ text:String) throws -> SourceDoc {
      var doc=try SourceDoc("记录\(i).txt",[("","开头"),("","附页"),("",text),("","结束")])
      doc.origin="演示/观星/原始/记录\(i).txt"
      return doc
    }
    let detail="天体光谱测定 恒星距离估算 波长色散分析 多次采样结果 观测星图"
    for i in 1...5 {try personalized.addBook(example21(i,detail),category:"观测数据")}
    let query21=try example21(9,detail),weak21=try example21(10,"江山")
    try personalized.addBook(query21);try personalized.addBook(weak21)
    var meeting=try example21(12,"请主讲老师到会场签到")
    meeting.origin="示例/学术会议/活动.txt"
    var unrelated=try example21(13,"其他内容")
    unrelated.origin=meeting.origin
    precondition(LibraryClassifier.genre(meeting)=="会议与活动" && LibraryClassifier.genre(unrelated)==nil)
    let learned21=await personalized.classificationPlan()
    precondition(learned21.defaults==[query21.id] && learned21.folders==[weak21.id])
    precondition(learned21.choices.first{$0.id==weak21.id}?.after=="目录 · 观星")
    let empty21=LibraryClassifier([],labels:[:])
    precondition(empty21.predict(query21)==nil)
    var conflict=[String:String](),exampleDocs=[SourceDoc]()
    for i in 11..<21{
      let sample=try example21(i,detail);exampleDocs.append(sample)
      conflict[sample.id.uuidString]=i%2==0 ? "甲":"乙"
    }
    precondition(LibraryClassifier(exampleDocs,labels:conflict).predict(query21)?.strong != true)
    precondition(LibraryClassifier(exampleDocs,labels:conflict.mapValues{_ in "目录 · 观星"}).predict(query21)==nil)
    try personalized.applyClassification(learned21,selected:learned21.defaults.union(learned21.folders))
    let again21=Engine(archive:personalized.archive)
    precondition(again21.categories.name(weak21)=="目录 · 观星" && again21.categories.name(query21)=="观测数据")
    let repeat21=await again21.classificationPlan()
    precondition(repeat21.choices.isEmpty)
    print("PASS 2.1 local training, summary evidence, conflicting labels, directory opt-in, isolation, restart")
    let note=String(repeating:"本次教学演示记录。课程与评估，资料整理和关键词检索。\n",count:20)
    for n in 0..<count {
        try (note+"资料号 \(708000+n)").write(to:folder.appendingPathComponent("教学进度表-\(n).txt"),atomically:true,encoding:.utf8)
    }
    let e=Engine(archive:Archive(base.appendingPathComponent("fresh20")))
    e.beginIndexing();await e.indexTask?.value
    var partial=false
    let start=Date()
    let report=await e.importFiles([folder],folders:true,category:""){_ in
        if !e.books.isEmpty && e.books.count<count && e.queuedFiles.count==count && e.indexStatus.contains("后台索引"){partial=true}
    }
    let loaded=Date()
    precondition(partial && report.added==count && report.failures.isEmpty && e.queuedFiles.isEmpty && e.categories.assignments.count==count)
    await e.indexTask?.value
    let indexed=Date()
    let search=try await e.lookup("708123",category:nil,semantic:true)
    precondition(search.hits.first?.passage.text.contains("708123")==true)
    let searchEnd=Date()
    await e.refreshFolders()
    precondition(e.importReads==0)
    let end=Date()
    let trace=e.books.first!.tracking!
    let url=try LibraryFile.resolve(trace)
    try "changed".write(to:url,atomically:true,encoding:.utf8)
    precondition((try? LibraryFile.resolve(trace))==nil)
    await e.refreshFolders()
    precondition(e.importReads==1)
    let memo=try SourceDoc("活动工作汇报.docx",[("","开展教学活动")])
    let study=try SourceDoc("示例教学效果.pdf",[("","方法 结果 摘要 关键词 教学资料")])
    precondition(LocalClassification.suggest(memo)=="行政与事务" && LocalClassification.suggest(study)=="研究论文")
    print("PASS progressive",count,"load",loaded.timeIntervalSince(start),"index tail",indexed.timeIntervalSince(loaded),"search",searchEnd.timeIntervalSince(indexed),"no-change",end.timeIntervalSince(searchEnd),"one change, file identity, genre")
}

@MainActor private func checkMaintenance(_ p:URL) async throws {
    let archive=Archive(p.appendingPathComponent("maintenance"))
    let e=Engine(archive:archive)
    let sample=try SourceDoc("示例",[("","院系代号 678901")])
    try e.addBook(sample)
    let original=e.libraries.selected
    e.draft="保留草稿"
    let chat=e.active
    try await e.openLibrary(creating:"文献")
    let folder=p.appendingPathComponent("linked-source")
    try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
    let file=folder.appendingPathComponent("材料.txt")
    let bytes=Data("材料编号 989192".utf8)
    try bytes.write(to:file)
    _=await e.importFiles([folder],folders:true,category:""){_ in}
    let saved=e.books
    precondition(saved.count==1 && e.categories.folders?.count==1)
    var m=LibraryMode()
    m.zoteroSource="both";m.choice="off";m.idle=30;m.mcp=true;m.policy="cloud"
    m.links=[["first","second"]]
    try m.write(e.libraryDir)
    e.categories.autoClassify=false
    try e.shelf.saveCategories(e.categories)
    let suite="TestReset-"+UUID().uuidString
    let prefs=UserDefaults(suiteName:suite)!
    defer{prefs.removePersistentDomain(forName:suite)}
    prefs.set("dark",forKey:"glimmerAppearance")
    try await e.maintain(.preferences,expected:e.libraries,defaults:prefs)
    let fresh=LibraryMode.read(e.libraryDir)
    precondition(fresh.policy=="local" && !fresh.mcp && fresh.links==m.links && fresh.choice=="auto" && fresh.zoteroSource==nil && fresh.idle==5)
    precondition(prefs.object(forKey:"glimmerAppearance")==nil && e.books==saved && e.categories.autoClassify==nil && e.categories.folders?.count==1)
    try m.write(e.libraryDir)
    let prev=e.libraries
    e.syncing=true
    do{try await e.maintain(.current,expected:prev);preconditionFailure()}catch{}
    e.syncing=false
    e.writingZotero=true
    do{try await e.maintain(.all,expected:prev);preconditionFailure()}catch{}
    e.writingZotero=false
    e.beginIndexing()
    try await e.maintain(.current,expected:prev)
    do{try await e.maintain(.current,expected:prev);preconditionFailure()}catch{}
    await e.refreshFolders()
    let hidden=try await e.lookup("989192",category:nil,semantic:false)
    precondition(e.canUndoClear && hidden.hits.isEmpty && e.books.isEmpty && e.categories==Categories() && e.libraries.items.count==2)
    precondition(LibraryMode.read(e.libraryDir).zoteroSource==nil && e.importReads==0)
    e.shutdown()
    let next=Engine(archive:archive)
    precondition(next.canUndoClear && next.books.isEmpty)
    try await next.maintain(.undo,expected:next.libraries)
    precondition(next.books==saved && next.categories.folders?.count==1 && LibraryMode.read(next.libraryDir).links==m.links)
    try await next.openLibrary(original)
    precondition(next.books==[sample])
    try await next.maintain(.all,expected:next.libraries)
    let last=Engine(archive:archive)
    precondition(last.libraries.items.count==1 && last.books.isEmpty && last.canUndoClear)
    try await last.maintain(.undo,expected:last.libraries)
    precondition(last.libraries.items.count==2 && last.books==[sample])
    try await last.maintain(.all,expected:last.libraries)
    _=await last.importFiles([folder],folders:true,category:""){_ in}
    await last.refreshFolders()
    precondition(last.books.count==1 && !last.canUndoClear)
    do{try await last.maintain(.undo,expected:last.libraries);preconditionFailure()}catch{}
    let intact=try Data(contentsOf:file),conversation=try archive.read(chat)
    precondition(intact==bytes && conversation.draft=="保留草稿")
    print("PASS reset: scoped settings, clear one/all, undo, guards, restart, no auto-refill, reimport once, original and chat retained")
}

@MainActor private func checkLibraryRename(_ base:URL) async throws {
    let store=Archive(base.appendingPathComponent("rename-check"))
    let e=Engine(archive:store)
    let original=e.libraries.selected
    try e.renameLibrary("资料总库",expected:original)
    let first=Engine(archive:store)
    precondition(first.libraryName=="资料总库" && first.libraryDir==store.dir)
    try await e.openLibrary(creating:"原库")
    let id=e.libraries.selected,dir=e.libraryDir
    try e.editCategory(nil,to:"教学")
    let doc=try SourceDoc("计划",[("","授课时间 671292")])
    try e.addBook(doc,category:"教学")
    e.categories.folders=[LinkedFolder(path:base.path,category:"教学",paused:true)]
    try e.shelf.saveCategories(e.categories)
    var policy=LibraryMode()
    policy.zoteroSource="zot";policy.choice="q9";policy.links=[["x","y"]]
    try policy.write(dir)
    let saved=try Data(contentsOf:e.shelf.path(doc.id))
    let mode=try Data(contentsOf:LibraryMode.file(dir))
    let rev=e.libraryRevision,chat=e.active
    e.draft="草稿"
    let old=try await e.lookup("671292",category:nil,semantic:false)
    precondition(old.hits.count==1)
    for bad in ["","  ","资料总库",String(repeating:"稿",count:33),"a\nb"]{
      do{try e.renameLibrary(bad,expected:id);preconditionFailure()}catch{}
    }
    do{try e.renameLibrary("不应写入",expected:original);preconditionFailure()}catch{}
    do{try first.renameLibrary("过期目录",expected:original);preconditionFailure()}catch{}
    try e.renameLibrary("  康复 / Research  ",expected:id)
    precondition(e.libraryName=="康复 / Research" && e.libraries.selected==id && e.libraryDir==dir && e.active==chat && e.draft=="草稿" && e.libraryRevision==rev)
    let copy=Engine(archive:store)
    let updated=try Data(contentsOf:copy.shelf.path(doc.id))
    let mode2=try Data(contentsOf:LibraryMode.file(copy.libraryDir))
    precondition(updated==saved && mode==mode2 && copy.categories==e.categories && copy.libraryName==e.libraryName)
    let hits=try await copy.lookup("671292",category:nil,semantic:false)
    precondition(hits.hits.first?.document==doc.id)
    try await e.maintain(.current,expected:e.libraries)
    try e.renameLibrary("新名称",expected:id)
    try await e.maintain(.undo,expected:e.libraries)
    precondition(e.books==[doc] && e.libraryName=="新名称" && e.libraryDir==dir && e.libraries.selected==id)
    print("PASS library rename: validation, stale catalogue, original and new IDs, restart, index, filters, sync, policy, draft and undo")
}

@MainActor private func checkDeleteShelf(_ p:URL) async throws {
    let fm=FileManager.default
    let archive=Archive(p.appendingPathComponent("delete-case"))
    let e=Engine(archive:archive)
    let home=LibraryCatalog.original.id
    let input=p.appendingPathComponent("shared-input")
    let original=input.appendingPathComponent("source.txt")
    let z=p.appendingPathComponent("fake-zotero.sqlite")
    try fm.createDirectory(at:input,withIntermediateDirectories:true)
    let plain=Data("测试资料 561722".utf8)
    try plain.write(to:original);try Data("zotero fixture".utf8).write(to:z)
    let trash=p.appendingPathComponent("recycled")
    func recycle(_ url:URL)throws {try fm.moveItem(at:url,to:trash)}
    do{try await e.maintain(.delete,expected:e.libraries,recycle:recycle);preconditionFailure()}catch{}
    _=await e.importFiles([input],folders:true,category:""){_ in}
    let retained=e.books
    precondition(retained.count==1)
    try await e.openLibrary(creating:"备用库")
    let keep=e.libraries.selected
    try e.addBook(SourceDoc("other",[("","课表编号 112299")]))
    let keepDir=e.libraryDir
    try await e.openLibrary(creating:"要删除的库")
    let doomed=e.libraries.selected
    let oldDir=e.libraryDir
    _ = try DeskStore.patch(oldDir, ["sorted": true, "reviews": [], "z:ABCD1234": ["star": 0]])
    _=await e.importFiles([input],folders:true,category:""){_ in}
    let hits=try await e.lookup("561722",category:nil,semantic:false)
    precondition(!hits.hits.isEmpty)
    try await e.openLibrary(home)
    try await e.maintain(.current,expected:e.libraries)
    let homeBackup=e.libraryDir.appendingPathComponent("BeforeClear.backup")
    let backup=try Data(contentsOf:homeBackup)
    try await e.openLibrary(doomed)
    let stale=e.libraries
    try await e.maintain(.current,expected:stale)
    let dir=e.libraryDir
    try await e.maintain(.current,expected:e.libraries)
    let live=e.libraryDir
    _ = try DeskStore.patch(live, ["sorted": false, "reviews": [], "z:ABCD1234": ["star": 1]])
    let sample83:[String:Any]=["title":"Mock","md":"test","html":"<p>test</p>","citeMap":["1":"z:ABCD1234"]]
    _=try DeskStore.patch(live,["writingDoc73":sample83,"writingBackups83":[sample83],"searchRecent81":["synthetic"],
        "customCorpus67":[["text":"test","paperId":"z:ABCD1234","cid":"c:1"]],"colWidths62":["title":130],"hideSuspect62":true])
    precondition(DeskStore.isOwnedSettings(DeskStore.file(live)))
    let settings = [oldDir, live].map(DeskStore.file)
    let savedSettings = try settings.map { try Data(contentsOf: $0) }
    let src=try SourceDoc("temporary",[("","临时资料 923818")])
    try e.addBook(src)
    let id=e.active
    e.draft="保留历史草稿"
    var mode=LibraryMode();mode.zoteroSource="both";try mode.write(live)
    e.beginIndexing()
    _=try await e.lookup("923818",category:nil,semantic:false)
    let expected=e.libraries
    do{try await e.maintain(.delete,expected:stale,recycle:recycle);preconditionFailure()}catch{}
    e.writingZotero=true
    do{try await e.maintain(.delete,expected:expected,recycle:recycle);preconditionFailure()}catch{}
    e.writingZotero=false
    e.syncing=true
    do{try await e.maintain(.delete,expected:expected,recycle:recycle);preconditionFailure()}catch{}
    e.syncing=false
    let alias=live.appendingPathComponent("alias")
    try fm.createSymbolicLink(at:alias,withDestinationURL:input)
    do{try await e.maintain(.delete,expected:expected,recycle:recycle);preconditionFailure()}catch{}
    try fm.removeItem(at:alias)
    let stray=live.appendingPathComponent("private.pdf")
    try plain.write(to:stray)
    do{try await e.maintain(.delete,expected:expected,recycle:recycle);preconditionFailure()}catch{}
    try fm.moveItem(at:stray,to:p.appendingPathComponent("rescue.pdf"))
    // A settings filename alone must not allow an unrelated file to be recycled.
    for invalid in [Data("not JSON".utf8), Data(#"{"unrelated":true}"#.utf8)] {
        try invalid.write(to: settings[0], options: .atomic)
        var reachedRecycle = false
        do {
            try await e.maintain(.delete, expected: expected, recycle: { _ in
                reachedRecycle = true
                throw Problem("unexpected recycle")
            })
            preconditionFailure()
        } catch {}
        let unchanged = try Data(contentsOf: settings[0])
        let catalog = try LibraryCatalog.load(archive.dir)
        precondition(!reachedRecycle && unchanged == invalid && catalog == expected)
    }
    try savedSettings[0].write(to: settings[0], options: .atomic)
    var attempted=false
    do{
      try await e.maintain(.delete,expected:expected,recycle:{_ in attempted=true;throw Problem("test failure")})
      preconditionFailure()
    }catch{}
    let afterFailure=try LibraryCatalog.load(archive.dir)
    let restoredSettings = try settings.map { try Data(contentsOf: $0) }
    precondition(restoredSettings == savedSettings)
    let still=try await e.lookup("923818",category:nil,semantic:false)
    precondition(attempted && afterFailure==expected && e.books==[src] && !still.hits.isEmpty)
    let index=e.localIndex
    try await e.maintain(.delete,expected:expected,recycle:recycle)
    do{_=try await index.update([src],generation:99999);preconditionFailure()}catch{}
    let moved=try fm.contentsOfDirectory(atPath:trash.path)
    precondition(moved.count==3 && [oldDir,dir,live].allSatisfy{!fm.fileExists(atPath:$0.path)})
    precondition(fm.fileExists(atPath:keepDir.path) && e.libraries.selected==home && e.books.isEmpty && e.canUndoClear)
    let chat=try archive.read(id),currentBytes=try Data(contentsOf:homeBackup)
    precondition(chat.draft=="保留历史草稿" && currentBytes==backup)
    let reopened=Engine(archive:archive)
    try await reopened.maintain(.undo,expected:reopened.libraries)
    precondition(reopened.books==retained && reopened.libraries.items.map(\.id)==[home,keep])
    do{try await reopened.openLibrary(doomed);preconditionFailure()}catch{}
    try await reopened.openLibrary(keep)
    precondition(reopened.books.count==1)
    let stillOriginal=try Data(contentsOf:original),zotero=try Data(contentsOf:z)
    precondition(stillOriginal==plain && zotero==Data("zotero fixture".utf8))
    print("PASS delete library: protected default, scoped IDs, shared originals, Zotero fixture, stale index, failure rollback, undo and restart")
}

@MainActor func checkModelAndAPI57(_ root:URL)async throws {
    let fm=FileManager.default
    let sim=root.appendingPathComponent("model-api-57")
    try fm.createDirectory(at:sim,withIntermediateDirectories:true)

    let sink=ServerDiagnostics83(),pipe=Pipe()
    sink.attach(pipe)
    try pipe.fileHandleForWriting.write(contentsOf:Data(repeating:65,count:500_000)+Data("out of memory".utf8))
    try pipe.fileHandleForWriting.close()
    for _ in 0..<100 where sink.message.isEmpty {try await Task.sleep(nanoseconds:10_000_000)}
    precondition(sink.message=="（可用内存不足）")
    try checkDocuments83(sim)
    // 1. Local model inspection, integrity, disk space, symlink escape, active protection, and safe removal.
    let engineBin=sim.appendingPathComponent("llama-b13526/llama-server")
    try fm.createDirectory(at:engineBin.deletingLastPathComponent(),withIntermediateDirectories:true)
    try Data("#!/bin/sh\nexit 0\n".utf8).write(to:engineBin)
    try fm.setAttributes([.posixPermissions:0o755],ofItemAtPath:engineBin.path)
    let external83=sim.appendingPathComponent("simulated-external-30B")
    try fm.createDirectory(at:external83,withIntermediateDirectories:true)
    let report83=Inspection(at:external83,fast:false,runtime:sim)
    precondition(!report83.issues.contains(where:{$0.contains("llama.cpp")}) && report83.missing==Inspection.files.prefix(2).reduce(Int64(0)){$0+$1.1})
    print("PASS 83 custom model directory, shared executable and large stderr drain")
    precondition(LocalModel.executable(sim))

    // Missing model + insufficient disk space check
    let miss=LocalModel.q4.inspect(baseDir:sim,ramOverride:16,freeOverride:500_000_000)
    precondition(miss.status=="missing" && !miss.installed && !miss.enoughSpace && miss.canRun && miss.issue.contains("磁盘空间不足"))
    let lowRam=LocalModel.muse.inspect(baseDir:sim,ramOverride:16,freeOverride:100_000_000_000)
    precondition(!lowRam.canRun && lowRam.issue.contains("内存不足"))

    // Partial download (.part) and oversized .part
    let q4Dir=LocalModel.q4.rootDir(sim)
    try fm.createDirectory(at:q4Dir,withIntermediateDirectories:true)
    let q4Name=LocalModel.q4.light!.name
    let q4Part=q4Dir.appendingPathComponent(q4Name+".part")
    try Data("GGUFpartial".utf8).write(to:q4Part)
    let partState=LocalModel.q4.inspect(baseDir:sim,ramOverride:32,freeOverride:50_000_000_000)
    precondition(partState.status=="partial" && partState.partial && !partState.corrupted && partState.installedBytes==11)
    try fm.removeItem(at:q4Part)

    // Corrupted file (wrong size / bad magic)
    let q4File=q4Dir.appendingPathComponent(q4Name)
    try Data("NOT_GGUF".utf8).write(to:q4File)
    let badState=LocalModel.q4.inspect(baseDir:sim,ramOverride:32,freeOverride:50_000_000_000)
    precondition(badState.status=="corrupted" && badState.corrupted && !badState.installed)

    // Symlink escape protection: symlink inside model dir pointing outside must be rejected
    let outside=sim.appendingPathComponent("user-precious.txt")
    try Data("keep-me".utf8).write(to:outside)
    try fm.removeItem(at:q4File)
    try fm.createSymbolicLink(at:q4File,withDestinationURL:outside)
    let symState=LocalModel.q4.inspect(baseDir:sim,ramOverride:32,freeOverride:50_000_000_000)
    precondition(symState.status=="corrupted" && symState.issue.contains("越界"))
    precondition(LocalModel.q4.removableFiles(baseDir:sim).isEmpty)
    do {
        _=try LocalModel.q4.removeManagedWeights(baseDir:sim,trash:{try fm.removeItem(at:$0)})
        preconditionFailure()
    } catch is Problem {}
    precondition(fm.fileExists(atPath:outside.path))
    try fm.removeItem(at:q4File)

    // Safe removal: blocks while downloading or active without release; preserves shared engine and user files
    try Data("GGUFdemo".utf8).write(to:q4File)
    let unrelated=q4Dir.appendingPathComponent("notes.txt")
    try Data("keep".utf8).write(to:unrelated)
    do {
        _=try LocalModel.q4.removeManagedWeights(baseDir:sim,activeModel:.q4,downloading:true,canRelease:true,trash:{try fm.removeItem(at:$0)})
        preconditionFailure()
    } catch is Problem {}
    do {
        _=try LocalModel.q4.removeManagedWeights(baseDir:sim,activeModel:.q4,downloading:false,canRelease:false,trash:{try fm.removeItem(at:$0)})
        preconditionFailure()
    } catch is Problem {}
    var removedUrls=[URL]()
    let removed=try LocalModel.q4.removeManagedWeights(baseDir:sim,activeModel:.q9,downloading:false,canRelease:true,trash:{removedUrls.append($0);try fm.removeItem(at:$0)})
    precondition(removed.count==1 && removedUrls==[q4File])
    precondition(!fm.fileExists(atPath:q4File.path) && fm.fileExists(atPath:engineBin.path) && fm.fileExists(atPath:unrelated.path))
    precondition(LocalModel.q4.inspect(baseDir:sim,ramOverride:32,freeOverride:50_000_000_000).status=="missing")
    print("PASS 57 local model management: integrity, space, RAM, symlink escape, active lock and shared engine preservation")

    // 2. Multi-API Keychain isolation & legacy migration without silent auto-send upgrade
    let libA=UUID(), libB=UUID()
    let dsURL="https://api.deepseek.com/chat/completions"
    let aliURL="https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
    let glmURL="https://open.bigmodel.cn/api/paas/v4/chat/completions"
    let acct1=APIProfile(id:"ds-1",name:"DeepSeek 账号1",policy:"cloud",address:dsURL,model:"deepseek-flash",enabled:true,priority:1,tasks:["chat","translation"],vision:false,autoApprove:true)
    let acct2=APIProfile(id:"ds-2",name:"DeepSeek 账号2",policy:"cloud",address:dsURL,model:"deepseek-v4-pro",enabled:true,priority:2,tasks:["analysis","vision"],vision:true,autoApprove:true)
    let ali=APIProfile(id:"ali-1",name:"通义视觉",policy:"cloud",address:aliURL,model:"qwen3.7-plus",enabled:true,priority:5,tasks:["analysis","vision","chat"],vision:true,autoApprove:true)
    let glm=APIProfile(id:"glm-1",name:"智谱备用",policy:"cloud",address:glmURL,model:"glm-4.6v",enabled:true,priority:10,tasks:["vision"],vision:true,autoApprove:false)
    // Same-address multi-account isolation & cross-library isolation & address-change isolation
    let k1=ProfileKey57(acct1,libA)!, k2=ProfileKey57(acct2,libA)!, k1B=ProfileKey57(acct1,libB)!
    precondition(k1.account != k2.account && k1.account != k1B.account)
    var acct1Moved=acct1; acct1Moved.address=aliURL
    precondition(ProfileKey57(acct1Moved,libA)!.account != k1.account)
    // Text-only preset must never claim vision even if vision flag is toggled true
    precondition(!acct2.supportsVision && !acct2.supports(.vision) && acct2.supports(.analysis))
    precondition(ali.supportsVision && ali.supports(.vision))

    let query58=Credential58.silent([kSecAttrAccount as String:k1.account])
    precondition((query58[kSecUseAuthenticationContext as String] as? LAContext)?.interactionNotAllowed==true)
    var status58=LibraryMode()
    status58.profiles=[acct1,acct2]
    let previous58=status58
    try status58.recordVerification58(acct1,ok:true)
    try status58.recordVerification58(acct2,ok:false)
    let saved58=try JSONEncoder().encode(status58)
    let reloaded58=try JSONDecoder().decode(LibraryMode.self,from:saved58)
    precondition(reloaded58.verification58?[acct1.id]?.ok==true && reloaded58.verification58?[acct2.id]?.ok==false)
    precondition(reloaded58.verification58?[acct1.id]?.matches(acct1Moved)==false && previous58.sameRoute(reloaded58))
    var changed58=acct1;changed58.keyRevision58=UUID()
    precondition((try? status58.recordVerification58(changed58,ok:true))==nil)
    precondition(!status58.usesAPI(.chat) && !status58.hasAutoAuthorization)
    print("PASS 58 silent Keychain queries, isolated verification records, reopening, stale-key rejection and local boundary")
    // Legacy smooth migration: never silently upgrades per-request confirmation to autoAuthorize
    let legacyJSON=Data(#"{"policy":"cloud","strategy":"smart","address":"https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions","remoteModel":"qwen3.7-plus","mcp":true,"choice":"auto","idle":5,"links":[]}"#.utf8)
    let migrated=try JSONDecoder().decode(LibraryMode.self,from:legacyJSON)
    precondition(migrated.autoAuthorize != true && !migrated.hasAutoAuthorization)
    precondition(migrated.effectiveProfiles.count==1 && migrated.effectiveProfiles[0].id=="legacy-default" && !migrated.effectiveProfiles[0].autoApprove)
    precondition(migrated.mcp && migrated.usesAPI(.analysis) && !migrated.usesAPI(.chat))
    // Corrupted settings file falls back safely to local-only
    let badModeDir=sim.appendingPathComponent("corrupt-mode")
    try fm.createDirectory(at:badModeDir,withIntermediateDirectories:true)
    try Data("{bad json".utf8).write(to:LibraryMode.file(badModeDir))
    let fallback=LibraryMode.read(badModeDir)
    precondition(fallback.path=="local" && fallback.policy=="local" && !fallback.hasAutoAuthorization)

    // 3. Task routing, one-time authorization, privacy guards, and anti-double-billing fallback
    var multi=LibraryMode()
    multi.strategy="api";multi.choice="auto";multi.policy="cloud";multi.address=dsURL;multi.remoteModel="deepseek-flash"
    multi.profiles=[acct1,acct2,ali,glm]
    multi.taskRoutes=["chat":"auto","translation":"local","analysis":"auto","vision":"auto"]
    multi.autoAuthorize=true
    multi.authorizedTasks=["chat","analysis","vision"]
    precondition(multi.candidates(for:.chat,requireAutoAuth:true).isEmpty)
    multi.revoke()
    for p in multi.effectiveProfiles where p.id != glm.id {multi.grant83(p,scope:libA,tasks:["chat","analysis","vision"])}
    var vault83=["one":"synthetic","two":"other"]
    func simulate83(_ code:OSStatus,_ read:String)throws {
        try Credential58.persist83("synthetic",write:{code},readBack:{read},cleanup:{
            vault83=try Credential58.removing83("one",expected:"synthetic",from:vault83)
        })
    }
    do{try simulate83(errSecUserCanceled,"synthetic");preconditionFailure()}catch{}
    do{try simulate83(errSecSuccess,"mismatch");preconditionFailure()}catch{}
    precondition(vault83.count==2)
    try simulate83(errSecSuccess,"synthetic")
    precondition(vault83==["two":"other"])
    print("PASS 83 simulated credential cancellation, read-back mismatch, account-only migration")
    var narrow=multi
    narrow.revoke()
    var a=acct1,b=acct2
    a.autoApprove=false;b.autoApprove=false
    a.tasks=["chat","analysis"];b.tasks=a.tasks
    narrow.profiles=[a,b]
    narrow.grant83(a,scope:libA,tasks:["chat"])
    narrow.grant83(b,scope:libA,tasks:["analysis"])
    precondition(narrow.candidates(for:.chat,requireAutoAuth:true).map(\.id)==[a.id])
    precondition(narrow.candidates(for:.analysis,requireAutoAuth:true).map(\.id)==[b.id])
    var changed=narrow
    changed.profiles?[0].keyRevision58=UUID()
    precondition(changed.candidates(for:.chat,requireAutoAuth:true).isEmpty)
    changed.normalize83(libB)
    precondition(!changed.hasAutoAuthorization)
    narrow.revoke()
    try narrow.recordVerification58(a,ok:true)
    precondition(narrow.candidates(for:.chat,requireAutoAuth:true).isEmpty)
    precondition(a.usage83(libA) != b.usage83(libA) && a.usage83(libA) != a.usage83(libB))
    precondition(narrow.permitsBalance83(a,sharing:true) && !narrow.permitsBalance83(a,sharing:false))
    narrow.policy="local"
    precondition(!narrow.permitsBalance83(a,sharing:true))
    print("PASS 83 exact grants, legacy consent, verification after revoke, balance and account isolation")
    multi.autoMask=true
    // Persist & reload (restart simulation)
    let modeDir=sim.appendingPathComponent("multi-mode")
    try multi.write(modeDir)
    let reloaded=LibraryMode.read(modeDir)
    precondition(reloaded.sameRoute(multi) && reloaded.effectiveProfiles.count==4)
    precondition(!reloaded.usesAPI(.translation) && reloaded.usesAPI(.chat) && reloaded.usesAPI(.vision))
    precondition(reloaded.candidates(for:.chat).map(\.id)==["ds-1","ali-1"])
    precondition(reloaded.candidates(for:.vision).map(\.id)==["ali-1","glm-1"])
    precondition(reloaded.candidates(for:.vision,requireAutoAuth:true).map(\.id)==["ali-1"]) // glm-1 is NOT autoApprove!

    precondition(reloaded.routeSummary59(.chat,sharing:true)["ids"] as? [String]==["ds-1","ali-1"])
    precondition(reloaded.routeSummary59(.vision,sharing:true)["ids"] as? [String]==["ali-1"])
    precondition(reloaded.routeSummary59(.translation,sharing:true)["kind"] as? String=="local")
    precondition(reloaded.routeSummary59(.chat,sharing:false)["kind"] as? String=="private")
    var preview59=reloaded
    preview59.taskRoutes?["chat"]="ali-1"
    precondition(preview59.routeSummary59(.chat,sharing:true)["ids"] as? [String]==["ali-1","ds-1"])
    preview59.revoke()
    precondition(preview59.routeSummary59(.chat,sharing:true)["kind"] as? String=="confirm")
    precondition(preview59.routeSummary59(.chat,sharing:true)["ids"] as? [String]==["ali-1"])
    precondition(Set(LibraryMode.applicationPages59.values.compactMap{URL(string:$0)?.host})==Set(["bailian.console.aliyun.com","bigmodel.cn","platform.deepseek.com"]))
    precondition(LibraryMode.applicationPages59.values.allSatisfy{$0.hasPrefix("https://")})
    print("PASS 59 static provider destinations, real routing order, explicit preference, private, local and revoked states")
    // Authorized auto-route succeeds with masking and reports exact service
    var sentBodies=[String]()
    let syntheticAddr="demo"+"@example.invalid"
    let syntheticNum=String(repeating:"0",count:9)
    let okRes=try await LibraryMode.executeAutoRoute57(
        plan:reloaded,task:.chat,text:"联系 "+syntheticAddr+" 电话 "+syntheticNum,photo:nil,modelShare48:true,
        keyProvider:{_ in "synthetic-key"},
        sender:{req in sentBodies.append(String(decoding:req.httpBody!,as:UTF8.self));return "答复"}
    )
    precondition(okRes.reply=="答复" && okRes.profile.id=="ds-1")
    precondition(sentBodies[0].contains("[邮箱]") && sentBodies[0].contains("[号码]") && !sentBodies[0].contains(syntheticAddr))

    // Private materials hard block (modelShare48 == false)
    var callCount=0
    do {
        _=try await LibraryMode.executeAutoRoute57(plan:reloaded,task:.chat,text:"hello",photo:nil,modelShare48:false,keyProvider:{_ in "k"},sender:{_ in callCount+=1;return "x"})
        preconditionFailure()
    } catch is Problem {}
    precondition(callCount==0)

    // Local-only hard block
    var localOnly=reloaded; localOnly.strategy="local"
    do {
        _=try await LibraryMode.executeAutoRoute57(plan:localOnly,task:.chat,text:"hello",photo:nil,modelShare48:true,keyProvider:{_ in "k"},sender:{_ in callCount+=1;return "x"})
        preconditionFailure()
    } catch is Problem {}
    precondition(callCount==0)

    // Definite pre-execution rejection (401/429) falls back ONLY to next authorized candidate
    var tried=[String]()
    let fbRes=try await LibraryMode.executeAutoRoute57(
        plan:reloaded,task:.chat,text:"hello",photo:nil,modelShare48:true,
        keyProvider:{_ in "synthetic-key"},
        sender:{req in
            tried.append(req.url!.absoluteString)
            if tried.count==1 {throw APIFailure57.rejectedBeforeExecution(429,"限流")}
            return "备用成功"
        }
    )
    precondition(fbRes.reply=="备用成功" && fbRes.profile.id=="ali-1" && tried==[dsURL,aliURL])

    // Vision task: when authorized ali-1 returns 429, MUST NOT switch to unauthorized glm-1!
    var visionTried=[String]()
    do {
        _=try await LibraryMode.executeAutoRoute57(
            plan:reloaded,task:.vision,text:"看图",photo:Data([0xff,0xd8,0xff,0xd9]),modelShare48:true,
            keyProvider:{_ in "synthetic-key"},
            sender:{req in visionTried.append(req.url!.absoluteString);throw APIFailure57.rejectedBeforeExecution(429,"限流")}
        )
        preconditionFailure()
    } catch is Problem {}
    precondition(visionTried==[aliURL])

    // Uncertain execution (timeout / 500): MUST STOP immediately to prevent double billing!
    var timeoutCalls=0
    do {
        _=try await LibraryMode.executeAutoRoute57(
            plan:reloaded,task:.chat,text:"hello",photo:nil,modelShare48:true,
            keyProvider:{_ in "synthetic-key"},
            sender:{_ in timeoutCalls+=1;throw APIFailure57.uncertainExecution("超时")}
        )
        preconditionFailure()
    } catch is Problem {}
    precondition(timeoutCalls==1)

    // Revoking authorization immediately blocks auto-send
    var revoked=reloaded; revoked.autoAuthorize=false; revoked.authorizedTasks=[]
    precondition(revoked.candidates(for:.chat,requireAutoAuth:true).isEmpty)
    var conflicting=reloaded
    conflicting.policy="local"
    precondition(!conflicting.validPlan && !conflicting.usesAPI(.chat))
    let linked=sim.appendingPathComponent("link")
    try fm.createSymbolicLink(at:linked,withDestinationURL:q4Dir)
    precondition(!LocalModel.safeDirectory(linked))
    var revokedCalls=0
    let aborted=try? await LibraryMode.executeAutoRoute57(plan:reloaded,task:.chat,text:"fixture",photo:nil,modelShare48:true,
        recheck:{if revokedCalls>0{throw Problem("revoked")}},keyProvider:{_ in "synthetic"},
        sender:{_ in revokedCalls+=1;throw APIFailure57.rejectedBeforeExecution(429,"limited")})
    precondition(aborted==nil && revokedCalls==1)
    print("PASS 57 multi-API isolation, legacy migration, task routing, one-time auth, privacy blocks and anti-double-billing")
}

@MainActor func checkDocuments83(_ dir:URL)throws {
    let fm=FileManager.default
    let bad=ProjectWord.packDocx78(title:"",markdown:"Body\nReferences\nOriginal\nAppendix",references:[])
    do{_=try ProjectWord.citations83(bad);preconditionFailure()}catch{}
    var parts=try ProjectWord.unpack(ProjectWord.packDocx78(title:"",markdown:"Text {@RL_second} ok\nReferences\nOriginal\nAppendix",references:[]))
    let table="<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Table value</w:t></w:r></w:p></w:tc></w:tr></w:tbl>"
    parts["word/document.xml"]=Data(String(decoding:parts["word/document.xml"]!,as:UTF8.self).replacingOccurrences(of:"<w:sectPr>",with:table+"<w:sectPr>").utf8)
    parts["word/media/sample.png"]=Data([0,1,255])
    let original=ProjectWord.zipStore(parts.map{($0.key,$0.value)})
    let first=try ProjectWord.citations83(original,replacements:["RL_second":["id":"RL_second","inline":"(Author, 2026)"]],refs:["Second & only"]).output!
    let firstText=try ProjectWord.read(first).compactMap{$0["text"] as? String}
    precondition(firstText.contains("Text (Author, 2026) ok"))
    let second=try ProjectWord.citations83(first,replacements:["RL_second":["id":"RL_second","inline":"[1]"]],refs:["New"]).output!
    let reloaded=try ProjectWord.unpack(second,preserve:true)
    let xml=String(decoding:reloaded["word/document.xml"]!,as:UTF8.self)
    precondition(reloaded["word/media/sample.png"]==Data([0,1,255]) && xml.contains("superscript"))
    for text in ["References","Original","Appendix","Table value","New"] {precondition(xml.contains(text))}
    precondition(!xml.contains("Second") && xml.components(separatedBy:"参考文献").count==2)
    print("PASS 83 DOCX markers, APA, second reformat, table, media, appendix, unmanaged refs")
    let root=dir.appendingPathComponent("jsaddons")
    try fm.createDirectory(at:root,withIntermediateDirectories:true)
    let registry=root.appendingPathComponent("jsplugins.xml")
    for encoding in [String.Encoding.utf8,.utf16] {
        let declaration=encoding == .utf8 ? "UTF-8":"UTF-16"
        let old="<?xml version=\"1.0\" encoding=\""+declaration+"\"?><jsplugins><jsplugin name=\"existing\"/></jsplugins>"
        try old.write(to:registry,atomically:true,encoding:encoding)
        _=try WPSBridge78.writeAddinBundle(into:root)
        _=try WPSBridge78.writeAddinBundle(into:root)
        let merged=try XMLDocument(contentsOf:registry,options:[])
        let names=merged.rootElement()!.elements(forName:"jsplugin").compactMap{$0.attribute(forName:"name")?.stringValue}
        precondition(names==["existing","reflantern-wps"])
    }
    let damaged=Data("broken".utf8)
    try damaged.write(to:registry)
    do{_=try WPSBridge78.writeAddinBundle(into:root);preconditionFailure()}catch{}
    let retained=try Data(contentsOf:registry)
    precondition(retained==damaged)
    let code=UUID().uuidString
    var headers=["host":"127.0.0.1:17821","origin":"null"]
    precondition(!WPSBridge78.allowed83(headers,code:code,preflight:false))
    headers["x-reflantern"]=code
    precondition(WPSBridge78.allowed83(headers,code:code,preflight:false))
    headers["origin"]="https://example.invalid"
    precondition(!WPSBridge78.allowed83(headers,code:code,preflight:false))
    print("PASS 83 WPS session, XML UTF-8/16, repeat merge and preservation on failure")
}
