import Foundation
import AppKit
import PDFKit
import CryptoKit

// A disk inventory is never a source for research, indexing or cloud requests.
enum Center49 {
    struct Inventory:Sendable {
        var files=[String:LocalFile48]()
        var skipped=0
    }
    static func privateGroups(_ files:[String:FileTrace])throws->[String:Int] {
        let local=files.map{LocalFile48(id:$0.key,trace:$0.value,manual:true)}.filter{$0.url.pathExtension.lowercased()=="pdf"}
        var result=[String:Int](),number=0
        for group in Dictionary(grouping:local,by:{$0.size}).values where group.count>1 {
            var hashes=[String:[LocalFile48]]()
            for f in group{try Task.checkCancellation();if let sum=try? f.hash48(){hashes[sum,default:[]].append(f)}}
            for matches in hashes.values where matches.count>1 {
                let first=matches[0]
                guard matches.dropFirst().allSatisfy({first.identical($0)}) else{continue}
                number+=1;for item in matches{result[item.id]=number}
            }
        }
        return result
    }
    static func canonical(_ path:String)->String {
        guard let resolved=realpath(path,nil) else{return path}
        defer{free(resolved)}
        return String(cString:resolved)
    }
    static func roots(_ rules:DiscoveryRules)->[URL] {
        let fm=FileManager.default, home=fm.homeDirectoryForCurrentUser
        var dirs=[home,home.appendingPathComponent("Library/CloudStorage"),home.appendingPathComponent("Library/Mobile Documents"),URL(fileURLWithPath:"/Users/Shared")]
        dirs += rules.folders.map{URL(fileURLWithPath:$0)}
        for u in fm.mountedVolumeURLs(includingResourceValuesForKeys:[.volumeIsLocalKey,.volumeIsInternalKey],options:.skipHiddenVolumes) ?? [] where u.path.hasPrefix("/Volumes/") {
            if (try? u.resourceValues(forKeys:[.volumeIsLocalKey]).volumeIsLocal)==true{dirs.append(u)}
        }
        return Array(Set(dirs.filter{fm.fileExists(atPath:$0.path)})).sorted{$0.path<$1.path}
    }
    static func denied(_ p:String)->Bool {
        let path=p.lowercased()
        return ["/system","/private/var","/applications","/library","/usr","/bin","/sbin","/opt"].contains{DiscoveryRules.under(path,$0)} ||
            ["/library/application support/","/backups.backupdb/","/.timemachine/","/glimmer backups/"].contains{(path+"/").contains($0)} ||
            path.split(separator:"/").contains{$0.hasPrefix(".") || $0.hasSuffix(".app") || $0.hasSuffix(".backupbundle")}
    }
    static func collect(_ roots:[URL],initial:[String:LocalFile48],rules:DiscoveryRules,policy:FilePolicy48,
                        progress:(String)->Void)throws->Inventory {
        let fm=FileManager.default
        let library=fm.homeDirectoryForCurrentUser.appendingPathComponent("Library").path
        var result=Inventory(files:initial)
        var seen=Set(initial.values.map{$0.trace.key}),dirs=Set<String>()
        var failures=0,visited=0
        for root in roots {
            let r=root.standardizedFileURL.path
            guard !rules.blocked(r),!denied(r),r != "/",r==root.resolvingSymlinksInPath().path,
                  let iter=fm.enumerator(at:root,includingPropertiesForKeys:[.isDirectoryKey,.isSymbolicLinkKey],
                    options:[.skipsHiddenFiles,.skipsPackageDescendants],errorHandler:{_,_ in failures+=1;return true}) else{failures+=1;continue}
            while let u=iter.nextObject() as? URL {
                try Task.checkCancellation()
                visited+=1
                if visited%400==1{progress("正在扫描 "+root.lastPathComponent+" · 已查看 \(visited) 项 · 找到 \(result.files.count) 份 PDF")}
                guard let v=try? u.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey]),v.isSymbolicLink == false else{iter.skipDescendants();continue}
                if v.isDirectory==true {
                    if u.path==library || rules.blocked(u.path) || denied(u.path) || !dirs.insert(u.path).inserted {iter.skipDescendants()}
                    continue
                }
                guard u.pathExtension.lowercased()=="pdf",!rules.blocked(u.path),!denied(u.path),
                    !(rules.skipStorage==true && DiscoveryRules.under(u.path,DiscoveryRules.storage.path)) else{continue}
                guard let meta=try? u.resourceValues(forKeys:[.ubiquitousItemDownloadingStatusKey,.isAliasFileKey,.volumeIsLocalKey]),
                      meta.ubiquitousItemDownloadingStatus != .notDownloaded,meta.volumeIsLocal==true,meta.isAliasFile==false,
                      let t=try? FileTrace(u) else{failures+=1;continue}
                guard !policy.contains(t),seen.insert(t.key).inserted else{continue}
                let id="disk-"+t.key
                result.files[id]=LocalFile48(id:id,trace:t,manual:false)
            }
        }
        result.skipped=failures
        return result
    }
    static func kind(_ file:LocalFile48)->String {
        let fm=FileManager.default
        let p=file.trace.path.lowercased()
        var folder=file.url.deletingLastPathComponent()
        let cloudNames=["cloudstorage","icloud","mobile documents","googledrive","google drive","dropbox","onedrive","synology","同步","云盘","网盘","坚果云","nutstore","sync","/box/","/box drive/","微云","seafile","/desktop/","/documents/"]
        var sync=cloudNames.contains(where:{p.contains($0)}) || (try? file.url.resourceValues(forKeys:[.isUbiquitousItemKey]).isUbiquitousItem)==true
        if p.contains("zotero") || (p.contains("/storage/") && StudyLoopback.key(file.url.deletingLastPathComponent().lastPathComponent)) {return "Zotero"}
        while folder.path.count>1 {
            if fm.fileExists(atPath:folder.appendingPathComponent("zotero.sqlite").path){return "Zotero"}
            if !sync && [".dropbox",".sync",".stfolder",".synologyworkingdirectory",".owncloudsync.log",".driveupload"].contains(where:{fm.fileExists(atPath:folder.appendingPathComponent($0).path)}){sync=true}
            folder=folder.deletingLastPathComponent()
        }
        if sync{return "同步"}
        if (try? file.url.resourceValues(forKeys:[.volumeIsInternalKey]).volumeIsInternal)==false{return "外置"}
        return "本机"
    }
    static func mutable(_ file:LocalFile48)->Bool {
        guard !file.manual,file.valid(),file.size>0,file.url.pathExtension.lowercased()=="pdf",!denied(file.trace.path),kind(file) != "Zotero",
              let v=try? file.url.resourceValues(forKeys:[.isAliasFileKey,.volumeIsLocalKey,.ubiquitousItemDownloadingStatusKey]),
              v.isAliasFile==false,v.volumeIsLocal==true,v.ubiquitousItemDownloadingStatus != .notDownloaded,
              let attrs=try? FileManager.default.attributesOfItem(atPath:file.trace.path),
              attrs[.referenceCount] as? Int==1 else{return false}
        return true
    }
    // Derive permissions again on the native side. A preview never authorizes
    // moving additional files, even if a protected file has since become writable.
    static func actions50(_ op:String,copy:LocalFile48,keeper:LocalFile48,move:Set<String>)throws->(fold:Bool,trash:Bool){
        let library = !copy.id.hasPrefix("disk-") && !keeper.id.hasPrefix("disk-")
        let fold = library && (op=="smart" || op=="fold")
        let trash = op=="trash" || (op=="smart" && move.contains(copy.id))
        guard fold || trash, !trash || mutable(copy),copy.trace.key != keeper.trace.key,
              copy.size>0,copy.size==keeper.size,keeper.valid() else{throw Problem("保留项或副本已改变，请重新核对。")}
        return (fold,trash)
    }
    static func clean(_ raw:String)->String{
        let bad=CharacterSet(charactersIn:"/:\\*?<>|\"").union(.controlCharacters).union(.newlines)
        return String(raw.components(separatedBy:bad).joined(separator:" ").split(whereSeparator:{$0.isWhitespace}).joined(separator:" ").trimmingCharacters(in:CharacterSet(charactersIn:". ")).prefix(54))
    }
    struct Entry:Codable {
        var id=UUID().uuidString; var date=Date(); var old:FileTrace; var new:FileTrace?; var trash:Bool; var restored=false
        var intended:String?
    }
    static func history(_ ledger:URL)throws->[Entry] {
        guard ledger.standardizedFileURL.path==ledger.resolvingSymlinksInPath().path else{throw Problem("操作记录位置异常。")}
        if !FileManager.default.fileExists(atPath:ledger.path){return []}
        return try JSONDecoder().decode([Entry].self,from:Data(contentsOf:ledger))
    }
    static func destination(_ url:URL,from source:FileTrace)throws {
        let dir=url.deletingLastPathComponent()
        var attr=stat(),target=stat()
        guard dir.standardizedFileURL.path==dir.resolvingSymlinksInPath().path,
              stat(dir.path,&attr)==0,String(attr.st_dev)==source.key.split(separator:":").first.map(String.init),
              lstat(url.path,&target) != 0,errno==ENOENT else{throw Problem("目标已存在、目录已变更或跨磁盘，请换一个同盘位置。")}
    }
    static func move(_ file:LocalFile48,to dest:URL?,keeper:LocalFile48?,ledger:URL)throws {
        let fm=FileManager.default
        guard mutable(file) else{throw Problem("记录受保护或文件已变化。")}
        if let dest {
            guard !denied(dest.path),dest.pathExtension.lowercased()=="pdf",!dest.path.lowercased().contains("zotero"),!dest.path.lowercased().contains("/storage/") else{throw Problem("请使用普通归档目录。")}
            let dir=dest.deletingLastPathComponent()
            guard dir.resolvingSymlinksInPath().path==dir.standardizedFileURL.path else{throw Problem("不能使用替身或符号链接。")}
            try fm.createDirectory(at:dir,withIntermediateDirectories:true)
            try destination(dest,from:file.trace)
        }else{
            guard let keeper,file.identical(keeper) else{throw Problem("副本不再相同，已停止。")}
        }
        var events=try history(ledger)
        var event=Entry(old:file.trace,new:nil,trash:dest==nil,intended:dest?.path)
        events.append(event)
        try UnifiedDesk.save(events,ledger)
        guard file.valid(),keeper?.valid() != false else{throw Problem("文件已变化。")}
        let target:URL
        if let dest {try fm.moveItem(at:file.url,to:dest);target=dest}
        else{
            var output:NSURL?
            try fm.trashItem(at:file.url,resultingItemURL:&output)
            guard let output else{throw Problem("请在访达废纸篓核对操作。")}
            target=output as URL
        }
        event.new=try FileTrace(target)
        events[events.count-1]=event
        try UnifiedDesk.save(events,ledger)
    }
    static func restore(_ event:Entry,ledger:URL)throws {
        var entries=try history(ledger)
        guard let i=entries.firstIndex(where:{$0.id==event.id}),!entries[i].restored,
              let t=entries[i].new,let current=try? FileTrace(URL(fileURLWithPath:t.path)),current.sameFile(t),current.contentStamp==t.contentStamp,
              t.sameFile(entries[i].old),!denied(entries[i].old.path) else{throw Problem("目标已变化，请在访达中核对。")}
        let target=URL(fileURLWithPath:entries[i].old.path)
        try destination(target,from:t)
        try FileManager.default.moveItem(at:URL(fileURLWithPath:t.path),to:target)
        entries[i].restored=true;try UnifiedDesk.save(entries,ledger)
    }
}

extension Center49 {
    static func rows(_ files:[String:LocalFile48],metadata:[String:PaperRecord],preferred:String,reader:URL,hash:Bool,
                     progress:(String)->Void)throws->[[String:Any]] {
        let preferredRoot=preferred.isEmpty ? "":canonical(preferred)
        let sizes=Dictionary(grouping:files.values,by:{$0.size})
        var list=[[String:Any]]()
        for (i,f) in files.values.enumerated(){
            try Task.checkCancellation()
            if i%20==0{progress("核对文件 \(i+1) / \(files.count)")}
            let valid=f.valid(),kind=kind(f),check=valid && (try? f.url.resourceValues(forKeys:[.ubiquitousItemDownloadingStatusKey]).ubiquitousItemDownloadingStatus) != .notDownloaded && hash && (sizes[f.size]?.count ?? 0)>1
            let digest=check ? ((try? f.hash48()) ?? ""):""
            var record=metadata[f.id]
            var notes=0,read=0.0,stage="",author="",year="",journal=""
            if hash,valid,f.size>0,f.size<200_000_000, (try? f.url.resourceValues(forKeys:[.ubiquitousItemDownloadingStatusKey]).ubiquitousItemDownloadingStatus) != .notDownloaded {
                if !digest.isEmpty,let data=try? Data(contentsOf:reader.appendingPathComponent(digest+".json")),
                   let log=try? JSONDecoder().decode(ReadingLog.self,from:data){notes=log.notes.count;read=log.seconds}
                if record==nil || record?.authors.isEmpty==true {
                    autoreleasepool {
                        guard let pdf=PDFDocument(url:f.url),!pdf.isLocked,pdf.allowsCopying else{return}
                        let attributes=pdf.documentAttributes
                        author=attributes?[PDFDocumentAttribute.authorAttribute] as? String ?? ""
                        let title=attributes?[PDFDocumentAttribute.titleAttribute] as? String ?? ""
                        let text=String((pdf.page(at:0)?.string ?? "").prefix(4000))
                        if record==nil {record=PaperRecord(title:title.isEmpty ? f.url.lastPathComponent:title,sample:text)}
                        if record?.doi.isEmpty==true,let r=text.range(of:#"(?i)\b10\.[0-9]{4,9}/[-._;()/:a-z0-9]+"#,options:.regularExpression){record?.doi=String(text[r]).trimmingCharacters(in:CharacterSet(charactersIn:".,;"))}
                    }
                }
                let sample=String((record?.sample ?? "").prefix(3000))
                if let r=sample.range(of:#"\b(?:19|20)\d{2}\b"#,options:.regularExpression){year=String(sample[r])}
                if let r=sample.range(of:#"(?im)^(?:Journal of |International Journal of |BMC |Frontiers in |中华)[^\n,0-9]{2,65}"#,options:.regularExpression){journal=String(sample[r])}
                if sample.range(of:#"(?i)version of record|published online|正式发表|正式出版"#,options:.regularExpression) != nil &&
                    sample.range(of:#"(?i)preprint|accepted manuscript|预印本"#,options:.regularExpression)==nil {stage="published"}
            }
            var row:[String:Any]=["id":f.id,"name":f.url.lastPathComponent,"parent":f.url.deletingLastPathComponent().path,
                "bytes":f.size,"valid":valid,"checked":check,"digest":digest,"kind":kind,"protected": !mutable(f),
                "preferred": !preferred.isEmpty && DiscoveryRules.under(canonical(f.trace.path),preferredRoot),"stage":stage,"notes":notes,"read":read]
            row["cloud"]=(try? f.url.resourceValues(forKeys:[.isUbiquitousItemKey]).isUbiquitousItem)==true
            row["title"]=record?.title ?? f.url.deletingPathExtension().lastPathComponent
            row["doi"]=record?.doi ?? "";row["year"]=record?.year.isEmpty==false ? record?.year:year
            row["authors"]=record?.authors.isEmpty==false ? record?.authors:author
            row["journal"]=journal;row["category"]=record?.category ?? ""
            list.append(row)
        }
        return list.sorted{($0["name"] as? String ?? "")<($1["name"] as? String ?? "")}
    }
    static func parents(_ rows:[[String:Any]],keys:Set<String>)throws->[String] {
        var found=Set<String>(),parents=Set<String>()
        for row in rows {
            guard let k=row["key"] as? String,keys.contains(k),found.insert(k).inserted,
                  let d=row["data"] as? [String:Any],d["itemType"] as? String=="attachment",
                  let parent=d["parentItem"] as? String,StudyLoopback.key(parent) else{throw ZoteroMembership.conflict}
            parents.insert(parent)
        }
        guard found==keys else{throw ZoteroMembership.conflict}
        return parents.sorted()
    }
}

@MainActor extension StudyView.Bridge {
    var ledger49:URL {engine.archive.dir.appendingPathComponent("FileCenter49/operations.json")}
    func available49()throws->[String:LocalFile48]{
        let state=try engine.papers.policy48()
        var all=try engine.papers.files48(engine)
        let known=Set(all.values.map{$0.trace.key})
        for (id,f) in disk49 where !known.contains(f.trace.key) && !state.contains(f.trace) && !engine.papers.rules.blocked(f.trace.path){all[id]=f}
        return all
    }
    func choose49(_ title:String)->URL?{
        let p=NSOpenPanel();p.canChooseFiles=false;p.canChooseDirectories=true;p.prompt=title
        guard p.runModal() == .OK else{return nil}
        return p.url?.resolvingSymlinksInPath().standardizedFileURL
    }
    func confirm49(_ title:String,_ message:String,_ lines:[String],_ action:String)->Bool {
        let a=NSAlert();a.alertStyle = .warning;a.messageText=title;a.informativeText=message
        let scroll=NSScrollView(frame:NSRect(x:0,y:0,width:540,height:220))
        let v=NSTextView(frame:scroll.bounds);v.isEditable=false;v.string=lines.joined(separator:"\n\n")
        scroll.documentView=v;scroll.hasVerticalScroller=true;a.accessoryView=scroll
        a.addButton(withTitle:"取消");a.addButton(withTitle:action)
        return a.runModal() == .alertSecondButtonReturn && !ended && scope==engine.libraries.selected && !engine.inPrivate48
    }
    func centerAction(_ body:[String:Any])async throws->Any {
        let op=body["action"] as? String ?? ""
        if op=="progress"{return progress49}
        if op=="stop"{scan49?.cancel();hash49?.cancel();return true}
        guard !active49,!ended,!engine.inPrivate48,!engine.busy,!engine.changingLibrary,!engine.syncing,!engine.papers.fetching else{throw Problem("请等待当前任务完成。")}
        active49=true
        defer{active49=false;progress49="";scan49=nil;hash49=nil}
        let store=engine.papers,policy=try store.policy48(),rules=store.rules
        let ids=body["ids"] as? [String] ?? []
        if op=="preview55" {
            guard ids.count<=10000 else{throw Problem("每次最多预览 10000 份，请分批选择。")}
            let papers=try store.files48(engine)
            return ids.compactMap{id -> [String:Any]? in
                guard let f=papers[id],!f.manual,Center49.kind(f) != "Zotero" else{return nil}
                return ["id":id,"name":f.url.lastPathComponent,"protected":!Center49.mutable(f)]
            }
        }
        if op=="prefer" {if let dir=choose49("优先保留此处的文件"){preferred49=dir.path};return preferred49}
        if op=="default"{preferred49="";return true}
        if op=="history" {
            return try Center49.history(ledger49).reversed().filter{!policy.contains($0.old) && !policy.contains($0.new)}.map{e -> [String:Any] in
                ["key":e.id,"date":e.date.timeIntervalSince1970,"path":e.old.path,"to":e.trash ? "废纸篓":e.intended ?? "",
                 "restored":e.restored,"available":e.new != nil && !e.restored]
            }
        }
        if op=="restore" {
            guard let event=try Center49.history(ledger49).first(where:{$0.id==ids.first}),!policy.contains(event.new),!policy.contains(event.old) else{throw Problem("记录不可用。")}
            guard confirm49("恢复文件到原位置？","不会覆盖同名文件。同步文件夹的变化可能传播到其他设备。",[event.old.path],"恢复") else{return false}
            try Center49.restore(event,ledger:ledger49);disk49=[:];range49=[];skip49=0;store.start();return true
        }
        if ["scan","folder","list","hash"].contains(op){
            let initial=try store.files48(engine).filter{!rules.blocked($0.value.trace.path)}
            let notify:@Sendable (String)->Void={ [weak self] text in Task{@MainActor in self?.progress49=text} }
            if op=="scan" || op=="folder"{
                var roots=Center49.roots(rules)
                if op=="folder" {
                    guard let dir=choose49("仅核对此目录和库内文件") else{return false}
                    roots=[dir]
                }else if !confirm49("扫描可访问的 PDF？","包括本机用户目录、同步目录与已挂载本地磁盘。跳过私密、排除和系统目录。仅本机核对，不加入文献库。",roots.map(\.path),"开始扫描"){return false}
                let paths=roots
                let work=Task.detached(priority:.utility){try Center49.collect(paths,initial:initial,rules:rules,policy:policy,progress:notify)}
                scan49=work
                let result=try await work.value
                guard !ended,!engine.inPrivate48,scope==engine.libraries.selected else{throw CancellationError()}
                disk49=result.files.filter{initial[$0.key]==nil};range49=roots.map(\.path);skip49=result.skipped
            }
            let files=try available49(),preferred=preferred49,reader=engine.archive.dir.appendingPathComponent("Reader27")
            var meta=[String:PaperRecord]()
            for entry in store.scans.values{for r in entry.records {meta[r.id]=r}}
            for book in engine.books {meta[book.id.uuidString]=PaperRecord.shelf(book,category:engine.categories.name(book))}
            let records=meta
            let job=Task.detached(priority:.utility){try Center49.rows(files,metadata:records,preferred:preferred,reader:reader,hash:op != "list",progress:notify)}
            hash49=job
            let rows=try await job.value
            guard !ended,!engine.inPrivate48,scope==engine.libraries.selected,try store.policy48().privateFiles==policy.privateFiles else{throw CancellationError()}
            return ["rows":rows,"merged":policy.folds.count,"preferred":preferred49,"roots":range49,"skipped":skip49] as [String:Any]
        }
        let files=try available49()
        let selected=ids.compactMap{files[$0]}.filter{!rules.blocked($0.trace.path)}
        guard !ids.isEmpty,ids.count==selected.count,Set(ids).count==ids.count,selected.allSatisfy({$0.valid()}) else{throw Problem("文件已变更，请重新扫描。")}
        if op=="evict" {
            let f=selected[0]
            guard Center49.mutable(f),let meta=try? f.url.resourceValues(forKeys:[.isUbiquitousItemKey,.ubiquitousItemIsUploadedKey,.ubiquitousItemIsUploadingKey,.ubiquitousItemHasUnresolvedConflictsKey]),
                  meta.isUbiquitousItem==true,meta.ubiquitousItemIsUploaded==true,meta.ubiquitousItemIsUploading==false,meta.ubiquitousItemHasUnresolvedConflicts==false else{throw Problem("请先确认 iCloud 文件已完成上传且无冲突。")}
            guard confirm49("仅移除本机下载？","保留 iCloud 云端文件。需要时可在访达重新下载。",[f.trace.path],"移除下载"),f.valid() else{return false}
            try FileManager.default.evictUbiquitousItem(at:f.url)
            disk49=[:];range49=[];return true
        }
        if op=="locate"{NSWorkspace.shared.activateFileViewerSelecting([selected[0].url]);return true}
        if op=="open"{return NSWorkspace.shared.open(selected[0].url)}
        if op=="protect"{try store.protect48(selected.map(\.url));disk49=[:];range49=[];return true}
        if op=="zotero"{
            let keys=selected.map{$0.url.deletingLastPathComponent().lastPathComponent}
            guard keys.count<=50,keys.allSatisfy(StudyLoopback.key),Set(keys).count==keys.count,selected.allSatisfy({Center49.kind($0)=="Zotero"}) else{throw Problem("请在 Zotero 的重复条目中核对。")}
            let page=try await StudyLoopback.page("collections")
            guard let server=page["server"] as? String,let data=try await ZoteroMembership.request(.items,server:server,keys:keys) as? [[String:Any]] else{throw ZoteroMembership.conflict}
            let parents=try Center49.parents(data,keys:Set(keys))
            guard !ended,!engine.inPrivate48,parents.count>1,let url=URL(string:"zotero://select/library/items?itemKey="+parents.joined(separator:",")) else{throw Problem("附件属于同一条题录，请在 Zotero 中核对。")}
            return NSWorkspace.shared.open(url)
        }
        return try await apply49(body,selected,files)
    }
}

@MainActor extension StudyView.Bridge {
    func apply49(_ body:[String:Any],_ selected:[LocalFile48],_ files:[String:LocalFile48])async throws->Any {
        let op=body["action"] as? String ?? "",smart=op=="smart",trash=op=="trash",fold=op=="fold"
        guard ["archive","rename","trash","fold","smart"].contains(op),selected.count<=10000 else{throw Problem("不支持的操作。")}
        let rules=engine.papers.rules
        let keep=body["keep"] as? [String] ?? [],names=body["names"] as? [String] ?? []
        var dir:URL?
        if op=="archive"{
            guard let d=choose49("选择同一磁盘上的归档根目录") else{return false}
            dir=d
        }
        var lines=[String](),destinations=Set<String>()
        var work=[(LocalFile48,LocalFile48?,URL?)]()
        let copies=Set(selected.map(\.id))
        let requested=Set(body["move"] as? [String] ?? [])
        var merging=Set<String>(),moving=Set<String>()
        guard !smart || requested.isSubset(of:copies) else{throw Problem("预览范围已变化。")}
        for (i,f) in selected.enumerated() {
            if trash || fold || smart {
                guard keep.count==selected.count,let k=files[keep[i]],!copies.contains(k.id),
                      !rules.blocked(k.trace.path) else{throw Problem("保留项或副本已改变。")}
                let plan=try Center49.actions50(op,copy:f,keeper:k,move:requested)
                if plan.fold{merging.insert(f.id)}
                if plan.trash{moving.insert(f.id)}
                let label=plan.trash ? (plan.fold ? "合并并移入废纸篓":"移入废纸篓"):"仅合并记录，保留文件"
                lines.append("保留　"+k.trace.path+"\n"+label+"　"+f.trace.path)
                work.append((f,k,nil))
            }else{
                guard names.indices.contains(i),Center49.mutable(f) else{throw Problem("请选择可整理的 PDF。")}
                let field=Center49.clean(names[i])
                guard !field.isEmpty else{throw Problem("请核对文件名或归档名称。")}
                let target=dir?.appendingPathComponent(field).appendingPathComponent(f.url.lastPathComponent) ??
                    f.url.deletingLastPathComponent().appendingPathComponent(field+".pdf")
                if target.path==f.trace.path{continue}
                guard !rules.blocked(target.path),!Center49.denied(target.path),!FileManager.default.fileExists(atPath:target.path),
                      destinations.insert(target.path.lowercased()).inserted else{throw Problem("归档目标已存在、重名或受保护，请缩小选择范围。")}
                lines.append("原件　"+f.trace.path+"\n改为　"+target.path)
                work.append((f,nil,target))
            }
        }
        guard !work.isEmpty else{throw Problem("没有需要变更的文件。")}
        if smart && (merging.isEmpty || moving.isEmpty){throw Problem("请单独选择合并或清理。")}
        if fold {
            guard confirm49("合并 \(merging.count) 条重复记录？","仅折叠库内记录，不移动文件，不释放空间。可在文件管理中心撤销。",lines,"确认合并") else{return false}
        }else{
            let title=smart ? "合并 \(merging.count) 条记录，同时移走 \(moving.count) 个文件？" : trash ? "将 \(moving.count) 份相同副本移入废纸篓？":"整理 \(work.count) 份 PDF？"
            let risk=work.contains{Center49.kind($0.0)=="同步"} ? "包含同步目录，操作可能同时删除或更改云端、共享成员及其他设备上的文件。":"请核对自定义同步目录与外部引用，操作可能影响其他设备或链接。"
            let recovery=smart ? " 合并和文件恢复分开撤销。操作中断时请检查操作记录。":""
            guard confirm49(title,risk+recovery+" 请勿清空废纸篓，恢复需要原路径可用。",lines,smart ? "确认合并并移入废纸篓" : trash ? "确认移入废纸篓":"确认整理") else{return false}
        }
        let pairs=work
        let valid=await Task.detached(priority:.utility){
            pairs.allSatisfy{f,k,_ in k.map{f.identical($0)} ?? ((try? f.hash48()) != nil)}
        }.value
        guard valid,!ended,!engine.busy,!engine.syncing,!engine.changingLibrary,!engine.inPrivate48,scope==engine.libraries.selected else{throw Problem("文件或工作区已变化，未执行。")}
        var state=try engine.papers.policy48()
        let current=try available49()
        let ledger=ledger49
        var done=0
        // Persist the reversible view before starting moves. If a move fails,
        // keep the ledger and separately reversible folds, never retry implicitly.
        if !merging.isEmpty{
            for (f,k,_) in work where merging.contains(f.id){
                guard let k,current[f.id]?.trace==f.trace,current[k.id]?.trace==k.trace,
                      f.valid(),k.valid(),!engine.papers.rules.blocked(f.trace.path),
                      !engine.papers.rules.blocked(k.trace.path) else{throw Problem("文件已变化，未执行。")}
                // Reversing the keeper of an already merged pair must not create a cycle.
                state.folds.removeValue(forKey:k.id)
                state.folds[f.id] = .init(keeper:k.id,copy:f.trace,original:k.trace)
            }
            try state.save(engine.papers.root48)
            engine.papers.rebuild()
            if fold{return merging.count}
        }
        defer{if done>0 || smart {disk49=[:];range49=[];skip49=0;engine.papers.start()}}
        for (f,k,d) in work where !smart || moving.contains(f.id){
            guard f.valid(),current[f.id]?.trace==f.trace,k.map({current[$0.id]?.trace==$0.trace && $0.valid() && !engine.papers.rules.blocked($0.trace.path)}) ?? true,
                  !engine.papers.rules.blocked(f.trace.path),d.map({target in !state.privateFiles.values.contains(where:{$0.path.lowercased()==target.path.lowercased()})}) ?? true,!ended,!engine.inPrivate48 else{throw Problem("文件已变化，请刷新。已处理 \(done) 份。")}
            do{try Center49.move(f,to:d,keeper:k,ledger:ledger)}
            catch{throw Problem("已合并 \(merging.count) 条，已移动 \(done) 份，操作中断。请核对操作记录和废纸篓。"+error.localizedDescription)}
            done+=1
        }
        return done
    }
}
