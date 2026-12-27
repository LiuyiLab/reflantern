import Foundation

struct ModelInspection57 {
    let model:LocalModel
    let status:String // "installed", "corrupted", "partial", "missing"
    let installed:Bool
    let corrupted:Bool
    let partial:Bool
    let totalBytes:Int64
    let installedBytes:Int64
    let remainingBytes:Int64
    let freeBytes:Int64
    let enoughSpace:Bool
    let ramGB:UInt64
    let canRun:Bool
    let issue:String
    let managedFiles:[String]
    let sharedEngine:Bool
    func dict(active:Bool,downloading:Bool)->[String:Any] {
        ["id":model.rawValue,"label":model.label,"alias":model.alias,"purpose":model.purpose,
         "tasks":model.tasks,"vision":model.vision,"minRamGB":Int(model.minRamGB),
         "sizeBytes":totalBytes,"sizeText":gb(totalBytes),"installedBytes":installedBytes,
         "remainingBytes":remainingBytes,"freeBytes":freeBytes,"enoughSpace":enoughSpace,
         "ramGB":Int(ramGB),"canRun":canRun,"status":status,"installed":installed,
         "corrupted":corrupted,"partial":partial,"issue":issue,"managedFiles":managedFiles,
         "sharedEngine":sharedEngine,"active":active,"downloading":downloading]
    }
}

enum LocalModel:String,CaseIterable {
    case q4, q9, qwen, muse
    var light:Asset? { lightAssets[rawValue] }
    var alias:String {self == .muse ? model:(self == .q4 ? "Qwen3.5-4B":self == .q9 ? "Qwen3.5-9B":"Qwen3.5-27B")}
    var label:String {self == .muse ? "Muse Glimmer 30B":alias}
    var vision:Bool {self == .muse || self == .qwen}
    var minRamGB:UInt64 {self == .q4 ? 8:(self == .q9 ? 12:20)}
    var tasks:[String] {
        switch self {
        case .q4:return ["chat","translation"]
        case .q9:return ["chat","translation","analysis"]
        case .qwen:return ["chat","translation","analysis","vision"]
        case .muse:return ["chat","translation","analysis","vision"]
        }
    }
    var purpose:String {
        switch self {
        case .q4:return "轻量纯文本模型（2.74 GB）。适合快速翻译、日常问答与低内存设备，不支持图片。"
        case .q9:return "均衡纯文本模型（5.68 GB）。适合常规文献摘要、翻译与日常对话，不支持图片。"
        case .qwen:return "大参数图文模型（17.7 GB，需 20 GB+ 内存）。适合通用文本分析与图表解读。"
        case .muse:return "精读图文旗舰模型（17.4–19.2 GB，需 20 GB+ 内存）。适合深度文献精读、多篇对读与扫描件图表分析。"
        }
    }
    var managedWeights:[Asset] {
        if let a=light {return [a]}
        if self == .qwen {return catalog.filter{$0.edition == .qwen}}
        return catalog.filter{$0.edition == .gguf && !$0.engine}
    }
    var requiredWeights:[Asset] {
        if self == .muse {
            return catalog.filter{$0.edition == .gguf && !$0.engine && (Inspection.fast(at:root) || !$0.name.hasPrefix("dflash-"))}
        }
        return managedWeights
    }
    static func executable(_ root:URL)->Bool {
        let dir=root.appendingPathComponent("llama-b13526")
        let exe=dir.appendingPathComponent("llama-server")
        return safeDirectory(dir) && notLink(exe) && FileManager.default.isExecutableFile(atPath:exe.path)
    }
    static let customDirKey67 = "RefLanternModelBaseDir67"
    static var defaultBaseFolder:URL { folder.deletingLastPathComponent() }
    static var baseFolder:URL {
        if let raw = UserDefaults.standard.string(forKey:customDirKey67), !raw.isEmpty {
            let u = URL(fileURLWithPath:raw,isDirectory:true)
            if safeDirectory(u) { return u }
        }
        return defaultBaseFolder
    }
    static func setBaseFolder(_ url:URL?)throws {
        guard let url else { UserDefaults.standard.removeObject(forKey:customDirKey67); return }
        guard safeDirectory(url) else { throw Problem("所选模型文件夹路径含不安全链接，请重新选择。") }
        try FileManager.default.createDirectory(at:url,withIntermediateDirectories:true)
        let probe = url.appendingPathComponent(".write-probe-\(UUID().uuidString)")
        guard FileManager.default.createFile(atPath:probe.path,contents:Data()) else { throw Problem("所选文件夹不可写入，请检查权限。") }
        try? FileManager.default.removeItem(at:probe)
        UserDefaults.standard.set(url.path,forKey:customDirKey67)
    }
    var root:URL {
        let base = Self.baseFolder
        if light != nil {return base.appendingPathComponent(alias+"-GGUF")}
        return self == .muse ? base.appendingPathComponent("\(model)-GGUF"):base.appendingPathComponent("Qwen3.5-27B-GGUF")
    }
    func rootDir(_ baseDir:URL?=nil)->URL {
        guard let baseDir else{return root}
        return self == .muse ? baseDir:baseDir.appendingPathComponent(alias+"-GGUF")
    }
    var runtime:URL {
        let base = Self.baseFolder
        if Self.executable(base.appendingPathComponent("\(model)-GGUF")) { return base.appendingPathComponent("\(model)-GGUF") }
        if Self.executable(folder) { return folder }
        if Self.executable(base) { return base }
        return root
    }
    func runtimeDir(_ baseDir:URL?=nil)->URL {
        guard let baseDir else{return runtime}
        let target=rootDir(baseDir)
        return Self.executable(baseDir) ? baseDir:target
    }
    func installAssets(baseDir:URL?=nil)->[Asset] {
        let rt=runtimeDir(baseDir)
        return requiredWeights + (Self.executable(rt) ? []:catalog.filter{$0.engine})
    }
    static func freeDiskBytes(at dir:URL)->Int64 {
        let fm=FileManager.default
        var probe=dir
        while !fm.fileExists(atPath:probe.path) && probe.path != "/" {probe.deleteLastPathComponent()}
        return (try? fm.attributesOfFileSystem(forPath:probe.path)[.systemFreeSize] as? Int64) ?? 0
    }
    static func notLink(_ url:URL)->Bool {
        (try? FileManager.default.destinationOfSymbolicLink(atPath:url.path)) == nil
    }
    static func safeDirectory(_ dir:URL)->Bool {
        var u=dir
        while u.path != "/" && !u.path.isEmpty {
            if !notLink(u) && !["/tmp","/var"].contains(u.path){return false}
            u.deleteLastPathComponent()
        }
        return true
    }
    func verifyWeights(fast:Bool=false)throws {
        guard Self.executable(runtime) else{throw Problem("请检查共享引擎及目录链接")}
        for asset in requiredWeights {
            let u=root.appendingPathComponent(asset.name)
            guard Self.isSafeManagedFile(u,in:root,expectedName:asset.name) else{throw Problem("校验失败，请检查或重新安装 "+asset.name)}
            if fast && asset.isCachedValid(u) && (!asset.name.hasSuffix(".gguf") || Self.hasGGUFMagic(u)) { continue }
            guard try asset.valid(u) else{throw Problem("校验失败，请检查或重新安装 "+asset.name)}
        }
    }
    static func isSafeManagedFile(_ file:URL,in dir:URL,expectedName:String)->Bool {
        guard safeDirectory(dir),file.lastPathComponent==expectedName,
              !expectedName.contains("/"),!expectedName.contains(".."),
              let vals=try? file.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey]),
              vals.isRegularFile==true,vals.isSymbolicLink==false else{return false}
        let resolvedDir=dir.resolvingSymlinksInPath().standardizedFileURL.path
        let resolvedFile=file.resolvingSymlinksInPath().standardizedFileURL
        return resolvedFile.deletingLastPathComponent().path==resolvedDir && resolvedFile.lastPathComponent==expectedName
    }
    static func hasGGUFMagic(_ file:URL)->Bool {
        guard let f=try? FileHandle(forReadingFrom:file) else{return false}
        defer{try? f.close()}
        return (try? f.read(upToCount:4))==Data("GGUF".utf8)
    }
    func inspect(baseDir:URL?=nil,ramOverride:UInt64?=nil,freeOverride:Int64?=nil)->ModelInspection57 {
        let fm=FileManager.default
        let dir=rootDir(baseDir)
        let rt=runtimeDir(baseDir)
        let req=requiredWeights
        let ram=ramOverride ?? (ProcessInfo.processInfo.physicalMemory >> 30)
        let free=freeOverride ?? Self.freeDiskBytes(at:dir)
        let total=req.reduce(Int64(0)){$0+$1.size}
        var installedBytes:Int64=0
        var issues=[String]()
        var corrupted=false
        var partial=false
        var presentCount=0
        var managed=[String]()
        for a in managedWeights {
            let u=dir.appendingPathComponent(a.name)
            if fm.fileExists(atPath:u.path) {managed.append(a.name)}
        }
        for a in req {
            let u=dir.appendingPathComponent(a.name)
            let part=u.appendingPathExtension("part")
            if fm.fileExists(atPath:u.path) {
                guard Self.isSafeManagedFile(u,in:dir,expectedName:a.name) else {
                    corrupted=true;issues.append("检测到异常链接或路径越界 · "+a.name);continue
                }
                let sz=length(u)
                if sz != a.size || (a.name.hasSuffix(".gguf") && !Self.hasGGUFMagic(u)) || a.lastCheck(u)==false {
                    corrupted=true;issues.append("文件损坏或大小不符 · "+a.name)
                } else {
                    presentCount+=1;installedBytes+=a.size
                }
            } else if fm.fileExists(atPath:part.path) {
                if Self.isSafeManagedFile(part,in:dir,expectedName:part.lastPathComponent) {
                    let psz=length(part)
                    if psz>a.size {corrupted=true;issues.append("临时文件异常 · "+part.lastPathComponent)}
                    else {partial=true;installedBytes+=psz}
                } else {
                    corrupted=true;issues.append("临时文件链接异常 · "+part.lastPathComponent)
                }
            }
        }
        if !managed.isEmpty && presentCount<req.count && !corrupted {partial=true}
        let hasEngine=Self.executable(rt)
        let weightsReady=presentCount==req.count && !corrupted
        let isInstalled=weightsReady && hasEngine
        if weightsReady && !hasEngine {partial=true;issues.append("缺少可执行引擎 llama-b13526")}
        let needAssets=installAssets(baseDir:baseDir)
        let remaining=max(Int64(0),needAssets.reduce(Int64(0)){$0+$1.size-$1.available(dir)})
        let enough=remaining==0 || free>=remaining+2_000_000_000
        if !enough && !isInstalled {issues.append("磁盘空间不足（需 "+gb(remaining+2_000_000_000)+"，可用 "+gb(free)+"）")}
        let canRun=ram>=minRamGB
        if !canRun {issues.append("内存不足（需 \(minRamGB) GB+，当前 \(ram) GB）")}
        let status:String = corrupted ? "corrupted" : isInstalled ? "installed" : partial ? "partial" : "missing"
        let otherInstalled=LocalModel.allCases.filter{$0 != self && $0.isInstalled(baseDir:baseDir)}.count
        return ModelInspection57(model:self,status:status,installed:isInstalled,corrupted:corrupted,partial:partial,
                                 totalBytes:total,installedBytes:installedBytes,remainingBytes:remaining,
                                 freeBytes:free,enoughSpace:enough,ramGB:ram,canRun:canRun,
                                 issue:issues.first ?? "",managedFiles:managed,sharedEngine:otherInstalled>0)
    }
    func isInstalled(baseDir:URL?=nil)->Bool {
        let dir=rootDir(baseDir),rt=runtimeDir(baseDir)
        guard Self.executable(rt) else{return false}
        return requiredWeights.allSatisfy{a in
            let u=dir.appendingPathComponent(a.name)
            return Self.isSafeManagedFile(u,in:dir,expectedName:a.name) && length(u)==a.size
        }
    }
    func removableFiles(baseDir:URL?=nil)->[URL] {
        let fm=FileManager.default,dir=rootDir(baseDir)
        var urls=[URL]()
        for a in managedWeights {
            for candidate in [dir.appendingPathComponent(a.name),dir.appendingPathComponent(a.name+".part")] {
                if fm.fileExists(atPath:candidate.path),
                   Self.isSafeManagedFile(candidate,in:dir,expectedName:candidate.lastPathComponent) {
                    urls.append(candidate)
                }
            }
        }
        return urls
    }
    func removeManagedWeights(baseDir:URL?=nil,activeModel:LocalModel?=nil,downloading:Bool=false,canRelease:Bool=true,trash:((URL)throws->Void)?=nil)throws->[URL] {
        guard !downloading else{throw Problem("下载进行中，请先取消下载后再移除模型。")}
        if activeModel==self && !canRelease {throw Problem("当前模型正在使用中，请先停止任务或释放模型后再移除。")}
        let targets=removableFiles(baseDir:baseDir)
        guard !targets.isEmpty else{throw Problem("未找到可移除的受管模型文件。")}
        let fm=FileManager.default
        let dir=rootDir(baseDir)
        for u in targets {
            guard Self.isSafeManagedFile(u,in:dir,expectedName:u.lastPathComponent) else{
                throw Problem("拒绝移除：检测到路径越界或符号链接 · "+u.lastPathComponent)
            }
        }
        for u in targets {
            if let trash {try trash(u)}
            else {try fm.trashItem(at:u,resultingItemURL:nil)}
        }
        return targets
    }
    var available:Bool {
        guard Self.safeDirectory(root),isInstalled() else{return false}
        if let a=light {return Self.executable(runtime) && length(root.appendingPathComponent(a.name))==a.size}
        if self == .muse {return Inspection(at:root,fast:Inspection.fast(at:root),runtime:runtime).issues.isEmpty}
        guard ProcessInfo.processInfo.physicalMemory >> 30 >= 20, Self.executable(runtime) else{return false}
        return catalog.filter{$0.edition == .qwen}.allSatisfy{length(root.appendingPathComponent($0.name))==$0.size}
    }
    static func prefer(_ prompt:String,visual:Bool,review:Bool)->LocalModel {
        if visual || review || Compute.has(prompt,"精读|看图|图片|图表|扫描|影像|逐页|文献|论文|研究方法|样本量|临床试验|系统评价|循证|交叉核对|跨文档|全文") {return .muse}
        return .qwen
    }
    static func autoText(_ desired:LocalModel)->LocalModel {
        if q9.available{return .q9}
        if desired.light != nil && desired.available{return desired}
        if muse.available || qwen.available{return desired.light == nil ? desired.installedChoice:muse.installedChoice}
        return q4.available ? .q4:.q9
    }
    var installedChoice:LocalModel {
        if light != nil{return self}
        let other:LocalModel=self == .muse ? .qwen:.muse
        return !available && other.available ? other:self
    }
    var options:[String:Any] {self == .muse ? ["reasoning_effort":"low"]:["enable_thinking":false]}
    var arguments:[String] {
        if let a=light {return ["--offline","--host","127.0.0.1","--port","18751","--cors-origins","localhost","--no-webui","-m",a.name,"--alias",alias,"-ngl","999","-fa","on","-c","8192","-np","1","--reasoning","off"]}
        let weights=self == .muse ? model+"-INT4-Q4_K.gguf":"Qwen3.5-27B-Q4_K_M.gguf"
        let vision=self == .muse ? "mmproj-"+model+"-INT4.gguf":"mmproj-F16.gguf"
        var args=["--offline","--host","127.0.0.1","--port","18751","--cors-origins","localhost","--no-webui","-m",weights,"--mmproj",vision,"--alias",alias,"--image-max-tokens","4096","-ngl","999","-fa","on","-c","8192","-np","1"]
        if self == .qwen {return args+["--reasoning","off","--image-min-tokens","1024"]}
        args += ["--chat-template-kwargs","{\"reasoning_effort\":\"low\"}"]
        if Inspection.fast(at:root) {args += ["--model-draft","dflash-"+model+"-INT4-Q4_K.gguf","--spec-type","draft-dflash","--spec-draft-n-max","15","-ngld","999"]}
        return args
    }
}

let lightAssets:[String:Asset]=[
 "q4":Asset(.qwen,"Qwen3.5-4B-Q4_K_M.gguf",2740937888,"00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4","https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf"),
 "q9":Asset(.qwen,"Qwen3.5-9B-Q4_K_M.gguf",5680522464,"03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8","https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/3885219b6810b007914f3a7950a8d1b469d598a5/Qwen3.5-9B-Q4_K_M.gguf"),
]
