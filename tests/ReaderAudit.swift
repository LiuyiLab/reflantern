import SwiftUI
import PDFKit
import WebKit

@main struct Audit {
 @MainActor static func main() {
    _=NSApplication.shared
    NSApp.setActivationPolicy(.prohibited)
    Task { @MainActor in
        do { try await run(); exit(0) } catch { print("TEST ERROR",type(of:error));exit(1) }
    }
    NSApp.run()
 }
 @MainActor static func run() async throws {
    _=NSApplication.shared
    let tmp=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).standardizedFileURL.resolvingSymlinksInPath()
    let engine=Engine(archive:Archive(tmp))
    defer{engine.shutdown();try? FileManager.default.removeItem(at:tmp)}
    let bridge=StudyView.Bridge(engine)
    let root=URL(fileURLWithPath:CommandLine.arguments[1])
    // Real PDFKit excerpts, reloaded from a synthetic library.
    let quotes=[(5,"膝伸峰力矩与舒适步速呈正相关（r = 0.34，95% CI 0.13 至 0.52）。"),(7,"调整年龄后，关联的置信区间跨过零（标准化 β = 0.08，95% CI −0.12 至 0.28）。")]
    for (page,quote) in quotes {
        let src=tmp.appendingPathComponent("fixture-\(page).pdf")
        var bounds=CGRect(x:0,y:0,width:1200,height:800)
        let pdf=CGContext(src as CFURL,mediaBox:&bounds,nil)!
        for i in 1...page {
            pdf.beginPDFPage(nil)
            NSGraphicsContext.saveGraphicsState()
            NSGraphicsContext.current=NSGraphicsContext(cgContext:pdf,flipped:false)
            let font=NSFont(name:"PingFangSC-Regular",size:14) ?? NSFont.systemFont(ofSize:14)
            NSAttributedString(string:"Repeat",attributes:[.font:font]).draw(at:NSPoint(x:45,y:600))
            if i==page {NSAttributedString(string:quote,attributes:[.font:font]).draw(at:NSPoint(x:45,y:500))}
            NSGraphicsContext.restoreGraphicsState()
            pdf.endPDFPage()
        }
        pdf.closePDF()
        let trace=try FileTrace(src),file=try ReaderFile.load(trace)
        var book=try SourceDoc("fixture.pdf",[("1","Synthetic research fixture.")]);book.original=trace
        let ids=[book.id.uuidString];engine.books=[book]
        let m=try PDFSession(engine,file:file,title:"Test",ids:ids)
        guard let hit=PDFSession.uniqueHit(m.pdf,quote,page),let raw=hit.string,
              PDFSession.anchorText(raw)==quote else{throw Problem("PDF layout")}
        m.viewer.setCurrentSelection(hit,animate:false);m.add()
        let stored=try await bridge.projectExcerpts(["ids":ids])
        let notes=stored["notes"] as! [[String:Any]]
        precondition(notes.count==1 && notes[0]["quote"] as? String==raw && notes[0]["comment"]==nil)
        let reader=try PDFSession(engine,file:file,title:"Test",ids:ids)
        var anchor:[String:Any]=["source":"PDF","page":String(page),"digest":file.digest,"quote":raw,"note":notes[0]["note"]!]
        let match=try reader.prepareAnchor(anchor)
        reader.begin()
        precondition(match=="exact" && reader.viewer.currentSelection?.string==raw && reader.viewer.currentSelection?.pages.first===reader.pdf.page(at:page-1))
        reader.finish()
        anchor.removeValue(forKey:"note")
        for text in ["Repeat",""]{
            anchor["quote"]=text
            let partial=try reader.prepareAnchor(anchor);precondition(partial=="page")
        }
        anchor["source"]="仅摘要"
        precondition((try? reader.prepareAnchor(anchor))==nil)
        anchor["source"]="PDF";anchor["digest"]="changed"
        precondition((try? reader.prepareAnchor(anchor))==nil)
        engine.books=[]
        precondition((try? bridge.readerTrace(ids,[]))==nil)
        print("PASS A04 PDFKit",page,"unique, duplicate, page, abstract, replaced, missing")
    }
    let isolated=tmp.appendingPathComponent("isolated"),other=tmp.appendingPathComponent("other")
    let names84=["z:ABCD1234":"2021 － 训练后步行能力的变化"]
    _=try DeskStore.patch(isolated,["displayNames84":names84],expectedNames84:[:])
    precondition(DeskStore.isOwnedSettings(DeskStore.file(isolated)))
    let loaded84=try DeskStore.read(isolated)
    precondition(loaded84["displayNames84"] as? [String:String] == names84)
    precondition((try? DeskStore.patch(isolated,["displayNames84":[:]],expectedNames84:[:]))==nil)
    precondition((try? DeskStore.patch(isolated,["displayNames84":["bad":123]],expectedNames84:names84))==nil)
    precondition((try? DeskStore.patch(isolated,["displayNames84":[:]],expectedNames84:names84,write:{_,_ in throw CocoaError(.fileWriteOutOfSpace)}))==nil)
    let unchanged84=try DeskStore.read(isolated)
    precondition(unchanged84["displayNames84"] as? [String:String] == names84)
    _=try DeskStore.patch(isolated,["displayNames84":[:]],expectedNames84:names84)
    print("PASS isolated display names, stale writes, failed saves and recovery")
    let initial:NSArray=[["id":"old"]]
    _=try DeskStore.patch(isolated,["reviews":initial],expectedReviews:[])
    let backup=try Data(contentsOf:DeskStore.file(isolated))
    _=try DeskStore.patch(isolated,["reviews":[["id":"new"]]],expectedReviews:initial)
    precondition((try? DeskStore.patch(isolated,["reviews":[]],expectedReviews:initial))==nil)
    let snapshot=try Data(contentsOf:DeskStore.file(isolated))
    precondition((try? DeskStore.patch(isolated,["site":String(repeating:"x",count:100_000_000)]))==nil)
    precondition((try? DeskStore.patch(isolated,["reviews":[]],write:{_,_ in throw CocoaError(.fileWriteOutOfSpace)}))==nil)
    print("PASS B19 out-of-space injection")
    let now=try Data(contentsOf:DeskStore.file(isolated))
    precondition(snapshot==now)
    let empty=try DeskStore.read(other);precondition(empty.isEmpty)
    _=try DeskStore.patch(other,[:])
    try backup.write(to:DeskStore.file(other),options:.atomic)
    let restored=try DeskStore.read(other)
    precondition(initial.isEqual(restored["reviews"]))
    _=try DeskStore.patch(isolated,["reviews":[]],expectedReviews:[["id":"new"]])
    print("PASS A08 A10 stale writer, size limit, retry, library isolation and rollback")

    let script=tmp.appendingPathComponent("synthetic.sh"),moved=tmp.appendingPathComponent("renamed.sh")
    let sentinel=tmp.appendingPathComponent("sentinel")
    try Data("touch \"$(dirname \"$0\")/sentinel\"".utf8).write(to:script)
    let proof=try LocalResearchFile.verify(FileTrace(script))
    try FileManager.default.moveItem(at:script,to:moved)
    let same=try LocalResearchFile.verify(FileTrace(moved))
    precondition(proof==same && proof.count==2)
    try Data("changed".utf8).write(to:moved,options:.atomic)
    let changed=try LocalResearchFile.verify(FileTrace(moved))
    precondition(proof["digest"] != changed["digest"] && !FileManager.default.fileExists(atPath:sentinel.path))
    print("PASS C06 C07 synthetic rename, replace, no script execution")
    let f=tmp.appendingPathComponent("demo.pdf")
    var rect=CGRect(x:0,y:0,width:612,height:792)
    let ctx=CGContext(f as CFURL,mediaBox:&rect,nil)!
    for line in ["Research notes","Study design","Results"] {
        ctx.beginPDFPage(nil)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current=NSGraphicsContext(cgContext:ctx,flipped:false)
        NSAttributedString(string:line,attributes:[.font:NSFont.boldSystemFont(ofSize:25)]).draw(at:NSPoint(x:35,y:705))
        for (i,s) in ["Rehabilitation and physical activity","A review of outcome measures and study designs.","A total of 26 studies were included.","Individual outcomes were assessed at 12 weeks."].enumerated(){
            NSAttributedString(string:s,attributes:[.font:NSFont.systemFont(ofSize:16)]).draw(at:NSPoint(x:35,y:640-i*36))
        }
        NSGraphicsContext.restoreGraphicsState()
        ctx.endPDFPage()
    }
    ctx.closePDF()
    let attachment84=tmp.appendingPathComponent("Zotero/storage/ABCD1234/2021-17-2747.pdf")
    try FileManager.default.createDirectory(at:attachment84.deletingLastPathComponent(),withIntermediateDirectories:true)
    try FileManager.default.copyItem(at:f,to:attachment84)
    let bytes84=try Data(contentsOf:attachment84),trace84=try FileTrace(attachment84)
    var linked84=try SourceDoc("2021-17-2747.pdf",[("1","Synthetic test")])
    linked84.original=trace84
    engine.books=[linked84]
    let id84=linked84.id.uuidString
    let scanned84=LocalFile48(id:id84,trace:trace84,manual:false)
    precondition(Center49.kind(scanned84)=="Zotero" && !Center49.mutable(scanned84))
    let protected84=try await bridge.centerAction(["action":"preview55","ids":[id84]]) as? [[String:Any]]
    precondition(protected84?.isEmpty==true)
    _=try await bridge.desktop(["op":"deskPatch","patch":["displayNames84":[id84:"2021 － Synthetic study"]],"expectedNames84":[String:String]()],"")
    let stillLinked84=try bridge.readerTrace([id84],[])
    let after84=try Data(contentsOf:attachment84)
    precondition(stillLinked84==trace84 && bytes84==after84)
    print("PASS synthetic Zotero attachment retains original path, PDF bytes and reader link")
    let original=try FileTrace(f)
    var doc=try SourceDoc("Test.pdf",[("1","Research notes about exercise and physical activity.")])
    doc.original=original
    let id=doc.id.uuidString
    engine.books=[doc]
    let trace=try bridge.readerTrace([id],[])

    precondition(trace==original)
    let file=try ReaderFile.load(trace)
    _=try DeskStore.patch(engine.libraryDir,[id:["star":true,"rate":3,"source":"preserve"]])
    let m=try PDFSession(engine,file:file,title:"康复研究 · 阅读记录",ids:[id])
    precondition(m.rate==3 && m.star)
    let window=NSWindow(contentRect:NSRect(x:0,y:0,width:1110,height:700),styleMask:[.titled,.resizable],backing:.buffered,defer:false)
    window.isReleasedWhenClosed=false
    let view=NSHostingView(rootView:ReaderPane(model:m))
    window.contentView=view
    view.layoutSubtreeIfNeeded()
    try await Task.sleep(nanoseconds:300_000_000)
    m.begin()
    let p=m.pdf.page(at:0)!
    let text=(p.string ?? "") as NSString
    let range=text.range(of:"A total of 26 studies were included.")
        precondition(range.location != NSNotFound)
        guard let sel=p.selection(for:range) else { fatalError("no selection") }
    let before=p.annotations.count
    m.viewer.setCurrentSelection(sel,animate:false)
    m.hue="证据"
    m.add()
    guard let note=m.log.notes.first, p.annotations.count>before else {fatalError("highlight failed")}
    m.edit(note.id,"示例批注 · 核查结局指标")
    m.setRating(star:false, rate:5)
    let meta=try DeskStore.read(engine.libraryDir)[id] as! [String:Any]
    precondition(meta["source"] as? String=="preserve" && meta["star"] as? Bool==false && meta["rate"] as? Int==5)
    m.setRating(star:true)
    // A fixed translation checks note persistence without invoking a model.
    var translated=note;translated.translation="共纳入 26 项研究。";translated.segments=[translated.translation];m.add(translated);m.comparison=translated
    let image=p.thumbnail(of:NSSize(width:612,height:792),for:.mediaBox)
    guard let pixels=image.tiffRepresentation,let png=NSBitmapImageRep(data:pixels)?.representation(using:.png,properties:[:]) else {exit(3)}
    precondition(!window.isVisible && png.count>5000)
    try png.write(to:root.appendingPathComponent("reader.png"))
    precondition(m.log.notes.count==1 && !m.log.notes[0].translation.isEmpty && m.notebook.contains("示例批注"))
    let dest=tmp.appendingPathComponent("notes.md")
    try m.notebook.write(to:dest,atomically:true,encoding:.utf8)
    let md=try String(contentsOf:dest)
    precondition(md.contains("第 1 页") && md.contains("**译文**"))
    m.add(pageNote:true)
    let id2=m.log.notes[0].id
    m.remove(id2)
    let page=min(2,m.pdf.pageCount)
    m.go(page)
    try await Task.sleep(nanoseconds:350_000_000)
    m.pageChanged()
    print("progress",m.log.page,"of",m.pdf.pageCount,"annotations",p.annotations.count-before)
    precondition(m.save())
    m.finish();window.orderOut(nil);window.contentView=nil
    let again=try PDFSession(engine,file:ReaderFile.load(original),title:"Recall",ids:[id])
    precondition(again.log.notes==m.log.notes && again.log.seconds==m.log.seconds && again.rate==5 && again.star)
    precondition(again.log.page==page && again.pdf.page(at:0)!.annotations.count==p.annotations.count)
    again.remove(note.id)
    precondition(again.pdf.page(at:0)!.annotations.count==before)
    let unchanged=try ReaderFile.load(trace)
    precondition(unchanged.digest==file.digest)
    print("PASS","highlights edit bilingual notes export rating favorite reopen delete read-only")
 }
}
