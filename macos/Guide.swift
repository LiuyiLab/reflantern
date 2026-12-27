import SwiftUI
import Metal

struct Inspection {
    static let files:[(String,Int64)] = [
        (model+"-INT4-Q4_K.gguf",15686273440),
        ("mmproj-"+model+"-INT4.gguf",1664293760),
        ("dflash-"+model+"-INT4-Q4_K.gguf",1883980192)
    ]
    var issues:[String] = []
    var missing:Int64 = 0
    let ram = ProcessInfo.processInfo.physicalMemory >> 30
    let free:Int64
    let metal = MTLCreateSystemDefaultDevice()?.name
    static func preferFast(ram:UInt64,free:Int64,remaining:Int64)->Bool {
        ram>=32 && free>=remaining+2_000_000_000
    }
    var recommendedFast:Bool {
        let bytes=Edition.gguf.assets(fast:true).reduce(Int64(0)){$0+$1.size-$1.available(folder)}
        return Self.preferFast(ram:ram,free:free,remaining:bytes)
    }
    static func fast(at dir:URL)->Bool {
        ProcessInfo.processInfo.physicalMemory >> 30 >= 32 &&
        (UserDefaults.standard.object(forKey:"useDFlash") as? Bool ?? (length(dir.appendingPathComponent(files[2].0))==files[2].1))
    }
    static var fast:Bool {fast(at:folder)}
    init(at dir:URL = folder,fast:Bool = Inspection.fast,runtime:URL?=nil) {
        let fm = FileManager.default
        var root = dir
        while !fm.fileExists(atPath:root.path) && root.path != "/" { root.deleteLastPathComponent() }
        free = (try? fm.attributesOfFileSystem(forPath:root.path)[.systemFreeSize] as? Int64) ?? 0
        if metal == nil { issues.append("未检测到 Metal 设备") }
        if ram < 20 { issues.append("此配置内存不足，建议使用 32 GB 或以上的 Mac") }
        if !fm.isExecutableFile(atPath:(runtime ?? dir).appendingPathComponent("llama-b13526/llama-server").path) {
            issues.append("缺少可执行的 llama.cpp b13526")
        }
        for (name,size) in Self.files.prefix(fast ? 3:2) {
            let url = dir.appendingPathComponent(name)
            guard let f = try? FileHandle(forReadingFrom:url) else {
                issues.append("缺少或无法读取 "+name)
                missing += size
                continue
            }
            defer {try? f.close()}
            if (try? f.seekToEnd()) != UInt64(size) || (try? f.seek(toOffset:0)) == nil || (try? f.read(upToCount:4)) != Data("GGUF".utf8) {
                issues.append("文件异常，请移走后重装 "+name)
                missing += size
            }
        }
        if missing > 0 && free < Edition.gguf.assets(fast:fast).reduce(Int64(0),{$0+$1.size-$1.available(dir)}) + 2_000_000_000 { issues.append("请腾出更多磁盘空间，安装需额外预留 2 GB") }
    }
}

struct Guide:View {
    @ObservedObject var engine:Engine
    @Environment(\.dismiss) var dismiss
    @ObservedObject private var download=Downloads.shared
    @State private var edition=Edition.gguf
    @State private var fast=Inspection(fast:false).recommendedFast && (UserDefaults.standard.object(forKey:"useDFlash") as? Bool ?? true)
    @State private var report=Inspection(fast:false)
    @State private var parallel=true
    @State private var accepted=false
    var files:[Asset]{edition.assets(fast:fast)}
    var total:Int64{files.reduce(0){$0+$1.size}}
    var remaining:Int64{files.reduce(0){$0+$1.size-$1.available(edition.directory)}}
    var canRun:Bool{report.ram>=20 && report.metal != nil}
    var recommendation:String {
        if report.free<remaining+2_000_000_000 && remaining>0 {return "所选版本磁盘空间不足，需额外预留 2 GB。"}
        if edition == .qwen {return "需要在本机读图表、扫描件时，可选 27B。若已装 30B，通常不必再装。"}
        if !canRun {return "不建议在本机加载 30B。可连接已有服务。"}
        return report.recommendedFast ? "推荐 GGUF 加速版 · 图文对话 + DFlash":"推荐 GGUF 标准版 · 图文对话，关闭 DFlash 以节省资源"
    }
    func refresh(){report=Inspection(fast:fast)}
    func reveal(){
        do {try FileManager.default.createDirectory(at:edition.directory,withIntermediateDirectories:true)
            NSWorkspace.shared.open(edition.directory)
        } catch {download.status=error.localizedDescription}
    }
    func manual(){
        let picker=NSOpenPanel()
        picker.canChooseFiles=false;picker.canChooseDirectories=true
        picker.prompt="校验并安装"
        picker.message="选择已下载的模型与视觉组件所在文件夹。首次安装需同时放入 Mac 引擎压缩包。只在本机复制，不覆盖已有文件。"
        if picker.runModal() == .OK,let src=picker.url {
            download.start(files,dir:edition.directory,limit:1,offline:src){refresh()}
        }
    }
    var choices:some View {
        VStack(alignment:.leading,spacing:10){
            ForEach(Edition.allCases,id:\.self){ item in
                Button{
                    edition=item;download.status="";accepted=false;refresh()
                } label:{
                    HStack(spacing:12){
                        Image(systemName:edition==item ? "largecircle.fill.circle":"circle").foregroundStyle(accent)
                        Text(item.rawValue).bold().frame(width:100,alignment:.leading)
                        Text(item == .gguf ? gb(totalGGUF):item.sizeText).monospacedDigit().frame(width:78,alignment:.leading)
                        Text(item == .gguf || item == .qwen ? "内置引擎 · 可直接运行":(item == .bf16 && report.ram<60 ? "内存不足 · 仅下载，需另配引擎":"Safetensors · 仅下载，需另配引擎"))
                            .foregroundStyle(.secondary)
                        Spacer()
                    }.padding(10).background(edition==item ? accent.opacity(0.12):Color.secondary.opacity(0.06),in:RoundedRectangle(cornerRadius:9))
                }.buttonStyle(.plain)
            }
            if edition == .gguf {
                Toggle("DFlash 加速（额外 1.88 GB，建议 32 GB 及以上）",isOn:$fast)
                    .disabled(report.ram<32).onChange(of:fast){_,_ in refresh();download.status=""}
            } else if edition == .qwen {
                Text("Qwen3.5-27B · Q4_K_M · 含视觉组件，自动关闭思考，不使用 DFlash。")
            } else {
                Text("此版本供其他推理环境使用。下载完成后在模型目录中查看，不会切换聊天引擎。").foregroundStyle(.orange)
            }
        }.disabled(download.active)
    }
    var totalGGUF:Int64{Edition.gguf.assets(fast:fast).reduce(0){$0+$1.size}}
    var body:some View {
        VStack(alignment:.leading,spacing:13){
            HStack{
                Label("模型与下载",systemImage:"sparkles").font(.title.bold()).foregroundStyle(accent)
                Spacer()
                Menu("手动安装"){
                    Link("下载清单与安装说明",destination:URL(string:"https://github.com/LiuyiLab/reflantern/blob/main/docs/models.md")!)
                    Button("从文件夹安装…"){manual()}.disabled(!accepted || download.active || engine.busy)
                    if !accepted {Text("请先勾选同意模型许可")}
                }
                Button("模型目录"){reveal()}
                Button("重新检测"){refresh()}.disabled(download.active)
            }
            Text("\(report.metal ?? "无 Metal")   ·   内存 \(report.ram) GB   ·   可用 \(gb(report.free))").foregroundStyle(.secondary)
            Text(recommendation).font(.headline)
            choices
            if edition == .gguf {
                Text(report.issues.first ?? "组件初检通过。切换加速模式后，已运行的服务需退出再启动。").foregroundStyle(report.issues.isEmpty ? Color.green:Color.orange)
            }
            Divider()
            HStack{
                Text(remaining>0 && remaining<100_000_000 ? "还需下载 "+ByteCountFormatter.string(fromByteCount:remaining,countStyle:.file):"还需下载 "+gb(remaining)).monospacedDigit()
                Spacer()
                Toggle("并行下载（最多 3 个文件）",isOn:$parallel).disabled(download.active)
            }
            HStack{
                Toggle("我已阅读并同意",isOn:$accepted).disabled(download.active)
                Link("模型许可与使用政策",destination:URL(string:edition == .qwen ? "https://huggingface.co/unsloth/Qwen3.5-27B-GGUF" : "https://huggingface.co/meta-models/"+edition.directory.lastPathComponent+"/tree/main")!)
                Spacer()
                if download.active {Button("暂停"){download.pause()}}
                else {
                    Button(remaining==0 ? "校验文件":(remaining<total ? "继续下载":"开始下载")){
                        refresh()
                        guard remaining==0 || report.free>=remaining+2_000_000_000 else{download.status="空间不足，需额外预留 2 GB";return}
                        download.start(files,dir:edition.directory,limit:parallel ? 3:1){refresh()}
                    }.buttonStyle(.borderedProminent).disabled(!accepted || ((edition == .gguf || edition == .qwen) && !canRun && remaining>0))
                }
            }
            if download.active {
                ProgressView(value:Double(download.done),total:Double(total))
                Text("\(gb(download.done)) / \(gb(total))   \(download.rate)").monospacedDigit()
            }
            if !download.status.isEmpty {Text(download.status).textSelection(.enabled).lineLimit(3)}
            Divider()
            Text("只做检索或全部使用 API 可跳过下载。日常离线问答和翻译可用 9B，需在本机读图时再选 27B 或 30B。").foregroundStyle(.secondary)
            HStack{
                Button("暂不下载，返回主界面"){dismiss()}.disabled(download.active).help("整理、检索、文献图谱和证据表均可直接使用")
                Spacer()
                if edition == .qwen {
                    Button("连接 Qwen"){dismiss();Task{await engine.connect(.qwen)}}.disabled(!LocalModel.qwen.available || download.active || engine.busy)
                } else if edition == .gguf {
                    Button(report.issues.isEmpty ? "连接模型":"尝试连接已有服务"){
                        if report.issues.isEmpty {UserDefaults.standard.set(fast,forKey:"useDFlash")}
                        dismiss();Task{await engine.connect(.muse)}
                    }.disabled(download.active || engine.busy).buttonStyle(.borderedProminent)
                }
            }
        }.padding(24).frame(width:602).onAppear{download.status="";refresh()}.interactiveDismissDisabled(download.active)
    }
}
