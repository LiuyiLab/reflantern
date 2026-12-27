import AppKit
import Foundation
import Compression
import Network
import CryptoKit

// Bounded, read-only OOXML. No extraction to disk, relationship resolution or field execution.
enum ProjectWord {
    static let limit=16_000_000
    static func unpack(_ bytes:Data,preserve:Bool=false)throws->[String:Data] {
        let bad=Problem("工作稿损坏、含不支持的内容或超过容量限制。")
        guard bytes.count>=22,bytes.count<=limit else{throw bad}
        func n(_ i:Int,_ size:Int=2)->Int {
            guard i>=0,i+size<=bytes.count else{return -1}
            return (0..<size).reduce(0){$0 | Int(bytes[i+$1]) << ($1*8)}
        }
        let end=bytes.count-22
        guard n(end,4)==0x06054b50,n(end+4,4)==0,n(end+20)==0,
              n(end+8)==n(end+10),(1...512).contains(n(end+8)) else{throw bad}
        var cursor=n(end+16,4),total=0
        let dir=cursor
        guard cursor+n(end+12,4)==end else{throw bad}
        var files=[String:Data](),seen=Set<String>()
        let table=(0..<256).map{(i:Int)->UInt32 in
            var v=UInt32(i)
            for _ in 0..<8 {v=(v>>1) ^ (v&1==1 ? 0xedb88320:0)}
            return v
        }
        for _ in 0..<n(end+8) {
            guard cursor+46<=end,n(cursor,4)==0x02014b50 else{throw bad}
            let method=n(cursor+10),compressed=n(cursor+20,4),size=n(cursor+24,4)
            let len=n(cursor+28),local=n(cursor+42,4),start=cursor+46
            total+=size
            guard n(cursor+8)&1==0,method==0 || method==8,size<=limit,total<=48_000_000,
                  len>0,len<=512,start+len<=end,local+30<=dir,n(local,4)==0x04034b50,
                  n(local+8)==method,n(local+26)==len,local+30+len<=dir,
                  bytes[start..<start+len]==bytes[local+30..<local+30+len],
                  let name=String(data:bytes[start..<start+len],encoding:.utf8),
                  !name.hasPrefix("/"),!name.contains(".."),!name.contains("\\"),!name.contains(":"),
                  !name.contains("%"),!name.contains("\0"),seen.insert(name.lowercased()).inserted else{throw bad}
            let pos=local+30+len+n(local+28)
            guard pos+compressed<=dir else{throw bad}
            let lower=name.lowercased()
            guard !lower.contains("vbaproject"),!lower.contains("embeddings/"),!lower.contains("activex/"),
                  !lower.hasSuffix(".bin") else{throw bad}
            let isXML=lower.hasSuffix(".xml") || lower.hasSuffix(".rels")
            if preserve && lower.contains("_xmlsignatures/"){throw bad}
            if preserve || isXML {
                let raw=Data(bytes[pos..<pos+compressed])
                var data=raw
                if method==8 {
                    guard compressed>0 else{throw bad}
                    var buf=[UInt8](repeating:0,count:size+1)
                    let count=raw.withUnsafeBytes{src in
                        compression_decode_buffer(&buf,size+1,src.bindMemory(to:UInt8.self).baseAddress!,compressed,nil,COMPRESSION_ZLIB)
                    }
                    guard count==size else{throw bad}
                    data=Data(buf.prefix(size))
                }
                var crc=UInt32.max
                for b in data {crc=(crc>>8) ^ table[Int((crc^UInt32(b))&255)]}
                guard data.count==size,Int(~crc)==n(cursor+16,4) else{throw bad}
                if isXML {
                guard let xml=String(data:data,encoding:.utf8),
                      !xml.contains("\0"),!xml.contains("<!DOCTYPE"),!xml.contains("<!ENTITY"),
                      !xml.lowercased().contains("macroenabled") else{throw bad}
                if lower.hasSuffix(".rels"){
                    let reader=XMLParser(data:data),checker=Relationships()
                    reader.delegate=checker;reader.shouldResolveExternalEntities=false
                    guard reader.parse(),!checker.external else{throw Problem("不读取外部关系或链接。")}
                }
                }
                files[name]=data
            }
            cursor=start+len+n(cursor+30)+n(cursor+32)
        }
        guard cursor==end,let types=files["[Content_Types].xml"],
              String(decoding:types,as:UTF8.self).contains("wordprocessingml.document.main+xml") else{throw bad}
        return files
    }
    final class Relationships:NSObject,XMLParserDelegate{
        var external=false
        func parser(_ parser:XMLParser,didStartElement name:String,namespaceURI:String?,qualifiedName:String?,attributes a:[String:String]=[:]){
            if a["TargetMode"]?.lowercased()=="external" || a["Target"]?.contains(":")==true {external=true}
        }
    }
    static func read(_ bytes:Data)throws->[[String:Any]]{
        guard let xml=try unpack(bytes)["word/document.xml"] else{throw Problem("没有找到文稿正文。")}
        let reader=XMLParser(data:xml),body=Body()
        reader.shouldResolveExternalEntities=false;reader.delegate=body
        guard reader.parse(),!body.lines.isEmpty,body.lines.count<=20000 else{throw Problem("文稿正文无法解析。")}
        guard body.stack.isEmpty else{throw Problem("书签不成对，请手工核对。")}
        return body.lines
    }
    final class Body:NSObject,XMLParserDelegate{
        var lines=[[String:Any]](),text="",tag="",inside=false,reading=false,closed=false,changed=false,removed=0
        // Word may leave an enclosing bookmark around a moved paragraph.
        // Resolve paired ends, then require an exact, unique permutation in the project.
        var stack=[(id:String,key:String,line:Int)]()
        var nested=false
        func parser(_ parser:XMLParser,didStartElement name:String,namespaceURI:String?,qualifiedName:String?,attributes a:[String:String]=[:]){
            if name=="w:p" {
                if inside{parser.abortParsing();return}
                inside=true;text="";tag="";closed=false;changed=false;nested = !stack.isEmpty
            }
            if ["w:del","w:moveFrom"].contains(name){removed+=1}
            if ["w:del","w:ins","w:moveTo","w:moveFrom","w:fldSimple","w:fldChar","w:instrText"].contains(name){changed=true}
            guard inside,removed==0 else{return}
            switch name {
            case "w:bookmarkStart":
                if let key=a["w:name"],key.hasPrefix("RL"){
                    guard let id=a["w:id"],!id.isEmpty,stack.count<100 else{parser.abortParsing();return}
                    if !text.isEmpty || closed {changed=true}
                    if !stack.isEmpty {nested=true}
                    stack.append((id,key,lines.count))
                }
            case "w:bookmarkEnd":
                if let id=a["w:id"],stack.contains(where:{$0.id==id}){
                    guard let open=stack.popLast(),open.id==id,!closed else{parser.abortParsing();return}
                    closed=true;tag=open.key
                    if open.line != lines.count {nested=true}
                }
            case "w:t":reading=true
            case "w:tab":text+="\t"
            case "w:br","w:cr":changed=true;text+="\n"
            default:break
            }
        }
        func parser(_ parser:XMLParser,foundCharacters string:String){
            if inside && reading && removed==0 {text+=string;if closed{changed=true}}
        }
        func parser(_ parser:XMLParser,didEndElement name:String,namespaceURI:String?,qualifiedName:String?){
            if name=="w:t"{reading=false}
            if ["w:del","w:moveFrom"].contains(name){removed-=1}
            if name=="w:p"{
                lines.append(["tag":tag,"text":text,"revision":changed,"nested":nested])
                inside=false
            }
        }
    }

    // Pure-Swift OOXML (.docx) writer with true Word/WPS superscript citations & hanging-indent references.
    static func packDocx78(title:String,markdown:String,references:[String])->Data {
        func xesc(_ s:String)->String {
            s.replacingOccurrences(of:"&",with:"&amp;")
             .replacingOccurrences(of:"<",with:"&lt;")
             .replacingOccurrences(of:">",with:"&gt;")
             .replacingOccurrences(of:"\"",with:"&quot;")
        }
        func makeRuns(_ line:String)->String {
            // Split inline bold (**...**), italic (*...*), and numeric superscript citations ([1], [1,2], [1-3]).
            let pattern = #"(\*\*[^*]+\*\*|\*[^*]+\*|\[\d+(?:[\s,\-–—]+\d+)*\])"#
            guard let rx = try? NSRegularExpression(pattern: pattern) else {
                return "<w:r><w:t xml:space=\"preserve\">\(xesc(line))</w:t></w:r>"
            }
            let ns = line as NSString
            let matches = rx.matches(in: line, range: NSRange(location: 0, length: ns.length))
            var out = "", cursor = 0
            for m in matches {
                if m.range.location > cursor {
                    let plain = ns.substring(with: NSRange(location: cursor, length: m.range.location - cursor))
                    out += "<w:r><w:t xml:space=\"preserve\">\(xesc(plain))</w:t></w:r>"
                }
                let tok = ns.substring(with: m.range)
                if tok.hasPrefix("**") && tok.hasSuffix("**") && tok.count > 4 {
                    let inner = String(tok.dropFirst(2).dropLast(2))
                    out += "<w:r><w:rPr><w:b/></w:rPr><w:t xml:space=\"preserve\">\(xesc(inner))</w:t></w:r>"
                } else if tok.hasPrefix("*") && tok.hasSuffix("*") && tok.count > 2 {
                    let inner = String(tok.dropFirst(1).dropLast(1))
                    out += "<w:r><w:rPr><w:i/></w:rPr><w:t xml:space=\"preserve\">\(xesc(inner))</w:t></w:r>"
                } else if tok.hasPrefix("[") && tok.hasSuffix("]") {
                    out += "<w:r><w:rPr><w:vertAlign w:val=\"superscript\"/></w:rPr><w:t xml:space=\"preserve\">\(xesc(tok))</w:t></w:r>"
                } else {
                    out += "<w:r><w:t xml:space=\"preserve\">\(xesc(tok))</w:t></w:r>"
                }
                cursor = m.range.location + m.range.length
            }
            if cursor < ns.length {
                let tail = ns.substring(from: cursor)
                out += "<w:r><w:t xml:space=\"preserve\">\(xesc(tail))</w:t></w:r>"
            }
            return out.isEmpty ? "<w:r><w:t xml:space=\"preserve\"></w:t></w:r>" : out
        }
        var bodyXML = ""
        let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let lines = markdown.replacingOccurrences(of: "\r\n", with: "\n").components(separatedBy: "\n")
        var wroteTitle = false
        for raw in lines {
            let line = raw.trimmingCharacters(in: .whitespaces)
            if line.isEmpty { continue }
            if line == "---" || line == "***" { continue }
            if line.hasPrefix("### ") {
                let t = String(line.dropFirst(4))
                bodyXML += "<w:p><w:pPr><w:pStyle w:val=\"Heading3\"/></w:pPr><w:r><w:t xml:space=\"preserve\">\(xesc(t))</w:t></w:r></w:p>"
            } else if line.hasPrefix("## ") {
                let t = String(line.dropFirst(3))
                bodyXML += "<w:p><w:pPr><w:pStyle w:val=\"Heading2\"/></w:pPr><w:r><w:t xml:space=\"preserve\">\(xesc(t))</w:t></w:r></w:p>"
            } else if line.hasPrefix("# ") {
                wroteTitle = true
                let t = String(line.dropFirst(2))
                bodyXML += "<w:p><w:pPr><w:pStyle w:val=\"Heading1\"/></w:pPr><w:r><w:t xml:space=\"preserve\">\(xesc(t))</w:t></w:r></w:p>"
            } else if line.hasPrefix("> ") {
                let t = String(line.dropFirst(2))
                bodyXML += "<w:p><w:pPr><w:ind w:left=\"480\"/></w:pPr>\(makeRuns(t))</w:p>"
            } else if line.hasPrefix("- ") || line.hasPrefix("* ") {
                let t = "• " + String(line.dropFirst(2))
                bodyXML += "<w:p><w:pPr><w:ind w:left=\"360\" w:hanging=\"200\"/></w:pPr>\(makeRuns(t))</w:p>"
            } else {
                bodyXML += "<w:p><w:pPr><w:spacing w:after=\"120\" w:line=\"300\" w:lineRule=\"auto\"/></w:pPr>\(makeRuns(line))</w:p>"
            }
        }
        if !wroteTitle && !trimmedTitle.isEmpty {
            bodyXML = "<w:p><w:pPr><w:pStyle w:val=\"Heading1\"/></w:pPr><w:r><w:t xml:space=\"preserve\">\(xesc(trimmedTitle))</w:t></w:r></w:p>" + bodyXML
        }
        if !references.isEmpty {
            bodyXML += "<w:p><w:pPr><w:pStyle w:val=\"Heading2\"/><w:spacing w:before=\"280\" w:after=\"120\"/></w:pPr><w:r><w:t>参考文献</w:t></w:r></w:p>"
            for ref in references {
                bodyXML += "<w:p><w:pPr><w:ind w:left=\"420\" w:hanging=\"420\"/><w:spacing w:after=\"80\" w:line=\"276\" w:lineRule=\"auto\"/></w:pPr>\(makeRuns(ref))</w:p>"
            }
        }
        let docXML = """
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>\(bodyXML)<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>
        """
        let stylesXML = """
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
          <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="SimSun"/><w:sz w:val="24"/></w:rPr></w:rPrDefault></w:docDefaults>
          <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
          <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:spacing w:before="240" w:after="140"/></w:pPr><w:rPr><w:b/><w:sz w:val="36"/></w:rPr></w:style>
          <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:pPr><w:spacing w:before="200" w:after="100"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/></w:rPr></w:style>
          <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:pPr><w:spacing w:before="160" w:after="80"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
        </w:styles>
        """
        let contentTypes = """
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
          <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
          <Default Extension="xml" ContentType="application/xml"/>
          <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
          <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
        </Types>
        """
        let rootRels = """
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
        </Relationships>
        """
        let docRels = """
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
        </Relationships>
        """
        return zipStore([
            ("[Content_Types].xml", Data(contentTypes.utf8)),
            ("_rels/.rels", Data(rootRels.utf8)),
            ("word/document.xml", Data(docXML.utf8)),
            ("word/styles.xml", Data(stylesXML.utf8)),
            ("word/_rels/document.xml.rels", Data(docRels.utf8))
        ])
    }

    // Only edit recognized citation controls or complete placeholders in simple text runs.
    // The same pass produces the preview and validates the exported document.
    static func citations83(_ bytes:Data, replacements:[String:[String:String]]?=nil,
                            refs:[String]=[])throws->(paragraphs:[String],output:Data?) {
        let bad=Problem("引用标记不完整、被拆分、区域被修改或文档结构不支持。请核对后再试，原件未改动。")
        var files=try unpack(bytes,preserve:true)
        guard let xml=files["word/document.xml"] else{throw bad}
        let opts:XMLNode.Options=[.nodePreserveAll,.nodeLoadExternalEntitiesNever]
        let doc=try XMLDocument(data:xml,options:opts)
        let ns="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
        guard let root=doc.rootElement(),root.name=="w:document",root.uri==ns,
              let body=root.elements(forName:"w:body").first else{throw bad}
        func nodes(_ parent:XMLNode,_ name:String)throws->[XMLElement] {
            try parent.nodes(forXPath:".//*[name()='w:\(name)']").compactMap{$0 as? XMLElement}
        }
        func textOf(_ parent:XMLNode)throws->String {
            try nodes(parent,"t").compactMap(\.stringValue).joined()
        }
        func digest(_ value:String)->String {
            SHA256.hash(data:Data(value.utf8)).prefix(8).map{String(format:"%02x",$0)}.joined()
        }
        func element(_ fragment:String)throws->XMLElement {
            let wrapper=try XMLDocument(xmlString:"<root xmlns:w=\"\(ns)\">\(fragment)</root>",options:opts)
            guard let e=wrapper.rootElement()?.children?.first as? XMLElement else{throw bad}
            return e.copy() as! XMLElement
        }
        func replace(_ old:XMLElement,_ new:XMLElement)throws {
            guard let parent=old.parent as? XMLElement else{throw bad}
            let index=old.index
            old.detach()
            parent.insertChild(new,at:index)
        }
        func plain(_ value:String)throws->XMLElement {
            let run=try element("<w:r><w:t xml:space=\"preserve\"/></w:r>")
            run.elements(forName:"w:t").first?.stringValue=value
            return run
        }
        var refIndex:Int?
        let controls=try nodes(body,"sdt")
        for sdt in controls {
            guard let tag=sdt.elements(forName:"w:sdtPr").first?.elements(forName:"w:tag").first?.attribute(forName:"w:val")?.stringValue,
                  tag.hasPrefix("RL83:") else{continue}
            guard let content=sdt.elements(forName:"w:sdtContent").first else{throw bad}
            let parts=tag.components(separatedBy:":")
            let visible=try textOf(content)
            guard parts.count==3,parts[2]==digest(visible),
                  try content.nodes(forXPath:".//*[name()='w:drawing' or name()='w:tbl' or name()='w:fldChar' or name()='w:sdt' or name()='w:object' or name()='w:ins' or name()='w:del']").isEmpty else{throw bad}
            if parts[1]=="refs" {
                guard refIndex==nil,sdt.parent===body else{throw bad}
                refIndex=sdt.index
                sdt.detach()
            } else {
                guard sdt.parent?.name=="w:p",parts[1].hasPrefix("RL_") else{throw bad}
                try replace(sdt,plain("{@"+parts[1]+"}"))
            }
        }
        let pattern=try NSRegularExpression(pattern:#"\{@([^{}\s]{1,160})\}"#)
        let paras=try nodes(body,"p")
        guard paras.count<=20000 else{throw bad}
        let preview=try paras.map{text in try textOf(text)}
        let expected=try textOf(body).components(separatedBy:"{@").count-1
        guard expected>0 else{throw Problem("未发现卷中灯引用标记。请先插入占位符，原文及附录保持不变。")}
        guard expected<=5000 else{throw bad}
        var used=Set<String>(),count=0
        for t in try nodes(body,"t") {
            let value=t.stringValue ?? ""
            guard value.contains("{@") else{continue}
            guard let run=t.parent as? XMLElement,run.name=="w:r",let para=run.parent as? XMLElement,para.name=="w:p",
                  run.elements(forName:"w:t").count==1,
                  (run.children ?? []).allSatisfy({$0.kind == .text || ["w:t","w:rPr"].contains($0.name ?? "")}),
                  try run.nodes(forXPath:"ancestor::*[name()='w:del' or name()='w:ins' or name()='w:sdt' or name()='w:fldSimple']").isEmpty else{throw bad}
            let str=value as NSString
            let matches=pattern.matches(in:value,range:NSRange(location:0,length:str.length))
            count+=matches.count
            guard let replacements else{continue}
            var index=run.index,offset=0
            func insert(_ item:XMLElement){para.insertChild(item,at:index);index+=1}
            func literal(to end:Int)throws {
                guard end>offset else{return}
                let original=run.copy() as! XMLElement
                guard let txt=original.elements(forName:"w:t").first else{throw bad}
                txt.stringValue=str.substring(with:NSRange(location:offset,length:end-offset))
                if txt.attribute(forName:"xml:space")==nil {
                    txt.addAttribute(XMLNode.attribute(withName:"xml:space",stringValue:"preserve") as! XMLNode)
                } else {txt.attribute(forName:"xml:space")?.stringValue="preserve"}
                insert(original)
            }
            for m in matches {
                try literal(to:m.range.location)
                let key=str.substring(with:m.range(at:1))
                guard let item=replacements[key],let id=item["id"],id.range(of:#"\ARL_[A-Za-z0-9_-]{1,41}\z"#,options:.regularExpression) != nil,
                      let label=item["inline"],!label.isEmpty,label.count<=1000 else{throw bad}
                used.insert(id)
                let superscript=label.range(of:#"^\[\d+\]$"#,options:.regularExpression) != nil
                let fmt=superscript ? "<w:rPr><w:vertAlign w:val=\"superscript\"/></w:rPr>":""
                let control=try element("<w:sdt><w:sdtPr><w:tag w:val=\"RL83:\(id):\(digest(label))\"/></w:sdtPr><w:sdtContent><w:r>\(fmt)<w:t/></w:r></w:sdtContent></w:sdt>")
                try nodes(control,"t").first?.stringValue=label
                insert(control)
                offset=NSMaxRange(m.range)
            }
            try literal(to:str.length)
            run.detach()
        }
        guard count==expected else{throw bad}
        guard replacements != nil else{return (preview,nil)}
        guard refs.count==used.count,!refs.isEmpty else{throw bad}
        let entries=["参考文献"]+refs
        let bibliography=try element("<w:sdt><w:sdtPr><w:tag w:val=\"RL83:refs:\(digest(entries.joined()))\"/></w:sdtPr><w:sdtContent/></w:sdt>")
        guard let content=bibliography.elements(forName:"w:sdtContent").first else{throw bad}
        for value in entries {
            let p=try element("<w:p><w:pPr><w:ind w:left=\"420\" w:hanging=\"420\"/></w:pPr></w:p>")
            p.addChild(try plain(value));content.addChild(p)
        }
        body.insertChild(bibliography,at:refIndex ?? body.elements(forName:"w:sectPr").first?.index ?? body.childCount)
        files["word/document.xml"]=doc.xmlData(options:.nodePreserveAll)
        let result=zipStore(files.sorted{$0.key<$1.key}.map{($0.key,$0.value)})
        let checked=try citations83(result)
        guard checked.paragraphs.count==preview.count else{throw bad}
        return (preview,result)
    }

    static func zipStore(_ entries:[(String,Data)])->Data {
        let table=(0..<256).map{(i:Int)->UInt32 in
            var v=UInt32(i)
            for _ in 0..<8 {v=(v>>1) ^ (v&1==1 ? 0xedb88320:0)}
            return v
        }
        func crc32(_ d:Data)->UInt32 {
            var c=UInt32.max
            for b in d {c=(c>>8) ^ table[Int((c^UInt32(b))&255)]}
            return ~c
        }
        func u16(_ v:Int)->Data { Data([UInt8(v & 0xff), UInt8((v >> 8) & 0xff)]) }
        func u32(_ v:UInt32)->Data { Data([UInt8(v & 0xff), UInt8((v >> 8) & 0xff), UInt8((v >> 16) & 0xff), UInt8((v >> 24) & 0xff)]) }
        var body=Data(), cd=Data()
        for (name, data) in entries {
            let nameData=Data(name.utf8), crc=crc32(data), sz=UInt32(data.count), offset=UInt32(body.count)
            body.append(u32(0x04034b50)); body.append(u16(20)); body.append(u16(0)); body.append(u16(0))
            body.append(u16(0)); body.append(u16(0)); body.append(u32(crc)); body.append(u32(sz)); body.append(u32(sz))
            body.append(u16(nameData.count)); body.append(u16(0)); body.append(nameData); body.append(data)
            cd.append(u32(0x02014b50)); cd.append(u16(20)); cd.append(u16(20)); cd.append(u16(0)); cd.append(u16(0))
            cd.append(u16(0)); cd.append(u16(0)); cd.append(u32(crc)); cd.append(u32(sz)); cd.append(u32(sz))
            cd.append(u16(nameData.count)); cd.append(u16(0)); cd.append(u16(0)); cd.append(u16(0)); cd.append(u16(0))
            cd.append(u32(0)); cd.append(u32(offset)); cd.append(nameData)
        }
        let cdOffset=UInt32(body.count), cdSize=UInt32(cd.count)
        body.append(cd)
        body.append(u32(0x06054b50)); body.append(u16(0)); body.append(u16(0))
        body.append(u16(entries.count)); body.append(u16(entries.count))
        body.append(u32(cdSize)); body.append(u32(cdOffset)); body.append(u16(0))
        return body
    }
}

// Opt-in loopback-only (127.0.0.1:17821) bridge & full-featured JS add-in generator for WPS Office Writer.
@MainActor final class WPSBridge78 {
    static let shared = WPSBridge78()
    static let port: UInt16 = 17821
    private var listener: NWListener?
    private let queue = DispatchQueue(label: "org.museglimmer.mac.wpsbridge")
    var provider: ((String) -> [[String: Any]])?
    var corpusProvider: ((String) -> [[String: Any]])?
    var allProvider: (() -> [[String: Any]])?
    var running: Bool { listener != nil }

    static func formatRef(_ style: String, n: Int, m: [String: Any]) -> (inline: String, ref: String) {
        let au = (m["authors"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? "佚名"
        let ti = (m["title"] as? String) ?? "未命名文献"
        let jr = (m["journal"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? "期刊"
        let yr = (m["year"] as? String) ?? ""
        let doi = (m["doi"] as? String) ?? ""
        let firstAu = au.components(separatedBy: CharacterSet(charactersIn: ",;，； ")).first(where: { !$0.isEmpty }) ?? "Anon"
        switch style {
        case "cma":
            return ("[\(n)]", "[\(n)] \(au). \(ti)[J]. \(jr)\(yr.isEmpty ? "" : ", \(yr)")\(doi.isEmpty ? "" : ". DOI: \(doi)").")
        case "vancouver":
            return ("[\(n)]", "\(n). \(au). \(ti). \(jr). \(yr.isEmpty ? "n.d." : yr)\(doi.isEmpty ? "" : "; doi:\(doi)").")
        case "lancet":
            return ("[\(n)]", "\(n) \(au). \(ti). \(jr) \(yr.isEmpty ? "n.d." : yr)\(doi.isEmpty ? "" : "; https://doi.org/\(doi)").")
        case "nature":
            return ("[\(n)]", "\(n). \(au). \(ti). \(jr) (\(yr.isEmpty ? "n.d." : yr))\(doi.isEmpty ? "" : ". https://doi.org/\(doi)").")
        case "cell":
            return ("[\(n)]", "\(n). \(au) (\(yr.isEmpty ? "n.d." : yr)). \(ti). \(jr)\(doi.isEmpty ? "" : ". https://doi.org/\(doi)").")
        case "apa":
            return ("(\(firstAu), \(yr.isEmpty ? "n.d." : yr))", "\(au) (\(yr.isEmpty ? "n.d." : yr)). \(ti). \(jr)\(doi.isEmpty ? "" : ". https://doi.org/\(doi)").")
        case "ieee":
            return ("[\(n)]", "[\(n)] \(au), \"\(ti),\" \(jr), \(yr.isEmpty ? "n.d." : yr)\(doi.isEmpty ? "" : ", doi: \(doi)").")
        default: // gbt
            return ("[\(n)]", "[\(n)] \(au). \(ti)[J]. \(jr)\(yr.isEmpty ? "" : ", \(yr)")\(doi.isEmpty ? "" : ". DOI: \(doi)").")
        }
    }

    private(set) var owner:UUID?
    private(set) var pairing=""
    private var active:()->Bool={false}
    private var clients=[UUID:NWConnection]()
    nonisolated static func key83(_ id:String)->String {
        "RL_"+SHA256.hash(data:Data(id.utf8)).prefix(12).map{String(format:"%02x",$0)}.joined()
    }
    static func allowed83(_ headers:[String:String],code:String,preflight:Bool)->Bool {
        guard !code.isEmpty,headers["host"]=="127.0.0.1:\(port)",
              headers["origin"]==nil || headers["origin"]=="null" else{return false}
        if preflight {return headers["origin"]=="null" && (headers["access-control-request-headers"] ?? "").lowercased().split(separator:",").contains{$0.trimmingCharacters(in:.whitespaces)=="x-reflantern"}}
        return headers["x-reflantern"]==code
    }
    func start(owner:UUID,active:@escaping ()->Bool) throws {
        stop()
        guard active() else{throw Problem("当前库不可共享。")}
        let params=NWParameters.tcp
        params.requiredLocalEndpoint = .hostPort(host:.ipv4(.loopback),port:NWEndpoint.Port(rawValue:Self.port)!)
        let l=try NWListener(using:params)
        self.owner=owner
        self.active=active
        let code=UUID().uuidString.replacingOccurrences(of:"-",with:"")
        pairing=code
        l.stateUpdateHandler={ state in
            if case .failed=state {Task { @MainActor in
                if Self.shared.pairing==code {Self.shared.stop()}
            }}
        }
        l.newConnectionHandler={conn in
            Task { @MainActor in
                let server=Self.shared
                guard server.pairing==code,server.clients.count<12 else{conn.cancel();return}
                let id=UUID()
                server.clients[id]=conn
                conn.start(queue:server.queue)
                server.receive(id,Data())
                try? await Task.sleep(nanoseconds:10_000_000_000)
                server.close(id)
            }
        }
        listener=l
        l.start(queue:queue)
    }
    private func close(_ id:UUID){clients.removeValue(forKey:id)?.cancel()}
    private func receive(_ id:UUID,_ partial:Data) {
        guard let conn=clients[id],partial.count<131072 else{close(id);return}
        conn.receive(minimumIncompleteLength:1,maximumLength:131072-partial.count){chunk,_,_,_ in
            Task { @MainActor in
                guard let chunk,!chunk.isEmpty else{Self.shared.close(id);return}
                Self.shared.handle(id,partial+chunk)
            }
        }
    }
    private func handle(_ id:UUID,_ data:Data) {
        guard let conn=clients[id] else{return}
        func reply(_ status:String,_ obj:Any?=nil){
            let body=obj.flatMap{try? JSONSerialization.data(withJSONObject:$0)} ?? Data()
            let header="HTTP/1.1 \(status)\r\nContent-Type: application/json\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: null\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type, X-RefLantern\r\nContent-Length: \(body.count)\r\nConnection: close\r\n\r\n"
            conn.send(content:Data(header.utf8)+body,completion:.contentProcessed{_ in
                Task { @MainActor in Self.shared.close(id) }
            })
        }
        guard let sep=data.range(of:Data("\r\n\r\n".utf8)) else{
            if data.count>8192 {close(id)} else {receive(id,data)}
            return
        }
        guard sep.lowerBound<=8192, let head=String(data:data[..<sep.lowerBound],encoding:.utf8) else{close(id);return}
        let lines=head.components(separatedBy:"\r\n")
        let fields=lines[0].components(separatedBy:" ")
        var h=[String:String]()
        for line in lines.dropFirst(){
            let pair=line.split(separator:":",maxSplits:1)
            guard pair.count==2,h[pair[0].lowercased()]==nil else{close(id);return}
            h[pair[0].lowercased()]=pair[1].trimmingCharacters(in:.whitespaces)
        }
        guard fields.count==3,fields[2]=="HTTP/1.1",h["transfer-encoding"]==nil,
              let n=Int(h["content-length"] ?? "0"),(0...120000).contains(n),
              Self.allowed83(h,code:pairing,preflight:fields[0]=="OPTIONS") else{reply("403 Forbidden");return}
        guard active() else{stop();return}
        let body=Data(data[sep.upperBound...])
        if body.count<n {receive(id,data);return}
        guard body.count==n,let url=URLComponents(string:fields[1]),url.host==nil,url.scheme==nil else{close(id);return}
        let q=url.queryItems?.first(where:{$0.name=="q"})?.value ?? ""
        switch (fields[0],url.path) {
        case ("OPTIONS",_): reply("204 No Content")
        case ("GET","/ping"):reply("200 OK",["ok":true,"papers":allProvider?().count ?? 0,"corpus":corpusProvider?("").count ?? 0] as [String:Any])
        case ("GET","/search"):reply("200 OK",["rows":provider?(q) ?? []])
        case ("GET","/corpus"):reply("200 OK",["rows":corpusProvider?(q) ?? []])
        case ("POST","/format"):
            guard let obj=try? JSONSerialization.jsonObject(with:body) as? [String:Any],
                  let keys=obj["keys"] as? [String],!keys.isEmpty,keys.count<=2000 else{reply("400 Bad Request");return}
            let all=allProvider?() ?? []
            var lookup=[String:[[String:Any]]]()
            for row in all {
                guard let key=row["citeKey"] as? String,let paper=row["id"] as? String else{continue}
                lookup[key,default:[]].append(row)
                let old="RL_"+String(paper.replacingOccurrences(of:"-",with:"").prefix(10)).replacingOccurrences(of:":",with:"_")
                lookup[old,default:[]].append(row)
            }
            var inlines=[String](),refs=[String]()
            for k in keys {
                guard let matches=lookup[k],matches.count==1 else{reply("409 Conflict");return}
                let result=Self.formatRef(obj["style"] as? String ?? "gbt",n:refs.count+1,m:matches[0])
                inlines.append(result.inline);refs.append(result.ref)
            }
            reply("200 OK",["inlines":inlines,"references":refs])
        default:reply("404 Not Found")
        }
    }
    func stop() {
        listener?.cancel();listener=nil
        for conn in clients.values {conn.cancel()}
        clients.removeAll()
        pairing="";owner=nil;active={false}
        allProvider=nil;corpusProvider=nil;provider=nil
    }

    static func addinFiles() -> [String: String] {
        let ribbon = """
        <customUI xmlns="http://schemas.microsoft.com/office/2006/01/customui" onLoad="OnAddinLoad">
          <ribbon startFromScratch="false">
            <tabs>
              <tab id="tabRefLantern" label="卷中灯" getImage="GetIcon">
                <group id="grpInsert" label="文献与语料">
                  <button id="btnInsertCite" label="插入文献" onAction="OnInsertCite" getImage="GetIcon" size="large"/>
                  <button id="btnInsertCorpus" label="插入语料" onAction="OnInsertCorpus" getImage="GetIcon" size="large"/>
                </group>
                <group id="grpFormat" label="角标与参考文献">
                  <button id="btnRefreshCite" label="刷新排序" onAction="OnRefreshCite" getImage="GetIcon" size="large"/>
                  <button id="btnPickStyle" label="切换格式" onAction="OnPickStyle" getImage="GetIcon" size="large"/>
                </group>
                <group id="grpStatus" label="卷中灯连接">
                  <button id="btnCheckStatus" label="连接状态" onAction="OnCheckStatus" getImage="GetIcon" size="large"/>
                </group>
              </tab>
            </tabs>
          </ribbon>
        </customUI>
        """
        let iconInsert = """
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="4" y="4" width="18" height="24" rx="3" fill="#eef2ff" stroke="#4f46e5" stroke-width="2"/><line x1="8" y1="11" x2="18" y2="11" stroke="#4f46e5" stroke-width="2" stroke-linecap="round"/><line x1="8" y1="16" x2="16" y2="16" stroke="#6366f1" stroke-width="2" stroke-linecap="round"/><circle cx="23" cy="23" r="6.5" fill="#4f46e5"/><path d="M23 19.5v7M19.5 23h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>
        """
        let iconCorpus = """
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="3" y="5" width="26" height="22" rx="4" fill="#ecfdf5" stroke="#059669" stroke-width="2"/><path d="M9 13c0-2 1.5-3.5 3.5-3.5v2.2c-.8 0-1.3.5-1.3 1.3h1.8v4H9v-4zm8.5 0c0-2 1.5-3.5 3.5-3.5v2.2c-.8 0-1.3.5-1.3 1.3h1.8v4h-4v-4z" fill="#059669"/><line x1="9" y1="21.5" x2="23" y2="21.5" stroke="#10b981" stroke-width="2" stroke-linecap="round"/></svg>
        """
        let iconRefresh = """
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/><path d="M21.5 14A6 6 0 1 0 20 20.2" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round"/><polygon points="22.5,10 23.5,15.5 18.5,14.5" fill="#2563eb"/></svg>
        """
        let iconStyle = """
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="4" y="4" width="24" height="24" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="2"/><text x="16" y="21" text-anchor="middle" font-size="13" font-weight="700" fill="#b45309" font-family="sans-serif">[1]</text></svg>
        """
        let iconStatus = """
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="11" y="4" width="10" height="3" rx="1.5" fill="#b45309"/><rect x="8" y="7" width="16" height="17" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="2"/><path d="M16 11c2 2.4 2.5 4.2 2.5 5.4a2.5 2.5 0 1 1-5 0c0-1.2.5-3 2.5-5.4z" fill="#f59e0b"/><rect x="11" y="24" width="10" height="3" rx="1.5" fill="#b45309"/></svg>
        """
        let mainJS = """
        const RL_API = 'http://127.0.0.1:17821';
        let rlCode = '';
        async function rlFetch(path, options = {}) {
          if (!rlCode) rlCode = (prompt('粘贴卷中灯 WPS 联动窗口中的本次配对码') || '').trim();
          if (!rlCode) throw Error('未配对');
          const res = await fetch(RL_API + path, { ...options, redirect:'error', cache:'no-store',
            credentials:'omit', headers:{ ...options.headers, 'X-RefLantern':rlCode } });
          if (!res.ok) {
            if (res.status === 403) rlCode = '';
            if (res.status === 409) alert('存在重复或失效的引用，请先核对。未改动参考文献。');
            throw Error('请检查配对与引用');
          }
          return res;
        }
        const RL_STYLES = [
          ['gbt','GB/T 7714-2015（国标）'],
          ['cma','中华医学会系列杂志'],
          ['vancouver','Vancouver / JAMA / NEJM'],
          ['lancet','The Lancet（柳叶刀）'],
          ['nature','Nature / Nature Medicine'],
          ['cell','Cell / Science'],
          ['apa','APA 7th（著者-年份）'],
          ['ieee','IEEE 格式']
        ];
        let RL_CUR_STYLE = (typeof localStorage !== 'undefined' && localStorage.getItem('rl_wps_style')) || 'gbt';
        function OnAddinLoad(ribbonUI) { return true; }
        function GetIcon(ctrl) {
          const id = (ctrl && ctrl.Id) || '';
          const map = { tabRefLantern:'images/status.svg', btnInsertCite:'images/insert.svg', btnInsertCorpus:'images/corpus.svg', btnRefreshCite:'images/refresh.svg', btnPickStyle:'images/style.svg', btnCheckStatus:'images/status.svg' };
          return map[id] || 'images/status.svg';
        }
        function rlBaseUrl() {
          const href = (typeof location !== 'undefined' && location.href) ? location.href : '';
          return href.replace(/[^/]*$/, '');
        }
        function rlInsertBookmark(key, quoteText) {
          const app = wps.WpsApplication();
          const sel = app.Selection;
          const doc = app.ActiveDocument;
          if (quoteText) sel.TypeText(quoteText);
          const safeKey = String(key).replace(/[^A-Za-z0-9_]/g, '_');
          let serial = Date.now() % 100000, bmName;
          do { bmName = 'RLCITE_' + safeKey + '_' + serial; serial = (serial + 1) % 100000; } while (doc.Bookmarks.Exists(bmName));
          const start = sel.Range.Start;
          sel.TypeText('[?]');
          const rng = doc.Range(start, sel.Range.End);
          rng.Font.Superscript = true;
          doc.Bookmarks.Add(bmName, rng);
          OnRefreshCite(true);
        }
        function OnInsertCite() {
          try {
            if (typeof wps !== 'undefined' && wps.ShowDialog) {
              wps.ShowDialog(rlBaseUrl() + 'picker.html?mode=cite', '卷中灯 · 选择文献插入角标', 640, 520, false);
              return;
            }
          } catch (e) {}
          const q = prompt('输入文献标题、作者或关键词（留空显示全部）：', '');
          if (q === null) return;
          rlFetch('/search?q=' + encodeURIComponent(q)).then(r => r.json()).then(d => {
            const rows = d.rows || [];
            if (!rows.length) { alert('未找到匹配文献。'); return; }
            const list = rows.slice(0, 10).map((x, i) => (i + 1) + '. ' + x.title + ' (' + (x.authors || '佚名') + ', ' + (x.year || '') + ')').join('\\n');
            const idx = parseInt(prompt('输入序号插入：\\n' + list, '1'), 10) - 1;
            if (!isNaN(idx) && rows[idx]) rlInsertBookmark(rows[idx].citeKey, '');
          }).catch(() => alert('请先在卷中灯「学术写作 → WPS 联动」开启本机桥接。'));
        }
        function OnInsertCorpus() {
          try {
            if (typeof wps !== 'undefined' && wps.ShowDialog) {
              wps.ShowDialog(rlBaseUrl() + 'picker.html?mode=corpus', '卷中灯 · 选择语料插入正文与参考文献', 640, 520, false);
              return;
            }
          } catch (e) {}
          rlFetch('/corpus?q=').then(r => r.json()).then(d => {
            const rows = d.rows || [];
            if (!rows.length) { alert('语料库暂无内容，请先在卷中灯精读中添加语料。'); return; }
            const list = rows.slice(0, 8).map((x, i) => (i + 1) + '. ' + x.text.slice(0, 42) + '…').join('\\n');
            const idx = parseInt(prompt('输入序号插入语料及角标：\\n' + list, '1'), 10) - 1;
            if (!isNaN(idx) && rows[idx]) rlInsertBookmark(rows[idx].citeKey, rows[idx].text);
          }).catch(() => alert('请先在卷中灯开启本机桥接。'));
        }
        function OnPickStyle() {
          const msg = RL_STYLES.map((s, i) => (i + 1) + '. ' + s[1] + (s[0] === RL_CUR_STYLE ? '  ✓' : '')).join('\\n');
          const ans = prompt('选择参考文献格式（输入 1-' + RL_STYLES.length + '）：\\n' + msg, '1');
          const idx = parseInt(ans, 10) - 1;
          if (!isNaN(idx) && RL_STYLES[idx]) {
            RL_CUR_STYLE = RL_STYLES[idx][0];
            try { localStorage.setItem('rl_wps_style', RL_CUR_STYLE); } catch (e) {}
            OnRefreshCite(false);
          }
        }
        function OnRefreshCite(silent) {
          const app = wps.WpsApplication();
          const doc = app.ActiveDocument;
          const bms = [];
          for (let i = 1; i <= doc.Bookmarks.Count; i++) {
            const bm = doc.Bookmarks.Item(i);
            if (bm.Name.indexOf('RLCITE_') === 0) {
              const key = bm.Name.replace(/^RLCITE_/, '').replace(/_\\d+$/, '');
              bms.push({ name: bm.Name, start: bm.Range.Start, key });
            }
          }
          if (!bms.length) { if (!silent) alert('当前文档尚未插入卷中灯文献角标。'); return; }
          bms.sort((a, b) => a.start - b.start);
          const order = [];
          for (const b of bms) { if (order.indexOf(b.key) < 0) order.push(b.key); }
          rlFetch('/format', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keys: order, style: RL_CUR_STYLE })
          }).then(r => r.json()).then(res => {
            const inlines = res.inlines || [], refs = res.references || [];
            if (inlines.length !== order.length || refs.length !== order.length || app.ActiveDocument !== doc) return;
            for (const b of bms) {
              const idx = order.indexOf(b.key);
              const txt = inlines[idx] || ('[' + (idx + 1) + ']');
              const r = doc.Bookmarks.Item(b.name).Range;
              r.Text = txt;
              r.Font.Superscript = (RL_CUR_STYLE !== 'apa');
              doc.Bookmarks.Add(b.name, r);
            }
            const refBlock = '\\r参考文献\\r' + refs.join('\\r') + '\\r';
            if (doc.Bookmarks.Exists('RL_REFS_BLOCK')) {
              const rr = doc.Bookmarks.Item('RL_REFS_BLOCK').Range;
              rr.Text = refBlock;
              doc.Bookmarks.Add('RL_REFS_BLOCK', rr);
            } else {
              const endPos = Math.max(0, doc.Content.End - 1);
              const rr = doc.Range(endPos, endPos);
              rr.Text = refBlock;
              doc.Bookmarks.Add('RL_REFS_BLOCK', rr);
            }
            if (!silent) {
              const stName = (RL_STYLES.find(x => x[0] === RL_CUR_STYLE) || [,'当前格式'])[1];
              alert('已按正文顺序刷新 ' + bms.length + ' 处角标并更新 ' + refs.length + ' 条参考文献（' + stName + '）。');
            }
          }).catch(() => alert('无法连接卷中灯本机桥接（127.0.0.1:17821），请先在卷中灯「学术写作 → WPS 联动」开启桥接。'));
        }
        function OnCheckStatus() {
          rlFetch('/ping').then(r => r.json()).then(d => {
            const stName = (RL_STYLES.find(x => x[0] === RL_CUR_STYLE) || [,'国标'])[1];
            alert('✓ 已连接 ' + (d.app || '卷中灯 reflantern') + '\\n当前库文献：' + (d.papers || 0) + ' 篇 · 语料：' + (d.corpus || 0) + ' 条\\n当前格式：' + stName);
          }).catch(() => alert('未检测到卷中灯本机桥接。\\n请打开卷中灯 → 学术写作 → 🔗 WPS 联动 → 点击「开启本机桥接」。'));
        }
        """
        let pickerHTML = """
        <!doctype html><meta charset="utf-8"><title>卷中灯 reflantern</title>
        <style>
          body{margin:0;font:13px/1.5 -apple-system,BlinkMacSystemFont,sans-serif;background:#f7f8fc;color:#1e293b;display:flex;flex-direction:column;height:100vh}
          header{padding:10px 14px;background:#fff;border-bottom:1px solid #e2e8f0;display:flex;flex-direction:column;gap:8px}
          .row{display:flex;gap:8px;align-items:center}
          input,select{padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12.5px;background:#fff}
          input{flex:1}
          button{padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:12.5px}
          button.pri{background:#4f46e5;color:#fff;border-color:#4f46e5}
          .tabs{display:flex;gap:6px}
          .tabs button.on{background:#eef2ff;color:#4f46e5;border-color:#a5b4fc;font-weight:600}
          main{flex:1;overflow:auto;padding:10px 14px;display:flex;flex-direction:column;gap:8px}
          .card{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;display:flex;justify-content:space-between;gap:10px;align-items:center}
          .card b{display:block;font-size:13px;margin-bottom:3px;line-height:1.4}
          .card small{color:#64748b;font-size:11.5px}
          .tag{display:inline-block;padding:1px 6px;border-radius:6px;background:#eef2ff;color:#4338ca;font-size:11px;margin-right:6px}
          .empty{text-align:center;color:#64748b;padding:40px 16px}
        </style>
        <header>
          <div class="row" style="justify-content:space-between">
            <div class="tabs"><button id="tCite">📄 文献列表</button><button id="tCorp">📚 语料库</button></div>
            <select id="cat"><option value="all">全部分类</option></select>
          </div>
          <div class="row"><input id="q" placeholder="搜索题名、作者、分类或语料关键词…" autofocus><button class="pri" id="go">筛选</button></div>
        </header>
        <main id="list"><div class="empty">正在读取卷中灯文献库…</div></main>
        <script src="main.js"></script>
        <script>
          const params = new URLSearchParams(location.search);
          let mode = params.get('mode') === 'corpus' ? 'corpus' : 'cite';
          let allRows = [];
          const $q = document.getElementById('q'), $cat = document.getElementById('cat'), $list = document.getElementById('list');
          const $tCite = document.getElementById('tCite'), $tCorp = document.getElementById('tCorp');
          function syncTabs() { $tCite.className = mode === 'cite' ? 'on' : ''; $tCorp.className = mode === 'corpus' ? 'on' : ''; }
          function render() {
            const c = $cat.value, kw = $q.value.trim().toLowerCase();
            const shown = allRows.filter(x => (c === 'all' || (x.category || '未分类') === c) && (!kw || [x.title, x.text, x.sourceTitle, x.authors, x.journal, x.year, x.category].join(' ').toLowerCase().includes(kw)));
            if (!shown.length) { $list.innerHTML = '<div class="empty">' + (mode === 'corpus' ? '语料库暂无匹配条目（可在卷中灯精读页点「＋ 加入语料库」添加）。' : '当前分类或关键词下暂无匹配文献。') + '</div>'; return; }
            $list.innerHTML = shown.slice(0, 100).map((x, i) => '<div class="card"><div><b>' + (mode === 'corpus' ? x.text.slice(0, 120) : x.title).replace(/</g,'&lt;') + '</b><small><span class="tag">' + (x.category || '未分类').replace(/</g,'&lt;') + '</span>' + (mode === 'corpus' ? (x.sourceTitle || '') : [x.authors, x.year, x.journal].filter(Boolean).join(' · ')).replace(/</g,'&lt;') + '</small></div><button class="pri" data-i="' + i + '">插入</button></div>').join('');
            $list.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
              const it = shown[Number(b.dataset.i)];
              rlInsertBookmark(it.citeKey, mode === 'corpus' ? it.text : '');
              window.close();
            });
          }
          function load() {
            syncTabs();
            const ep = mode === 'corpus' ? '/corpus?q=' : '/search?q=';
            rlFetch(ep).then(r => r.json()).then(d => {
              allRows = d.rows || [];
              const counts = {};
              for (const x of allRows) { const k = x.category || '未分类'; counts[k] = (counts[k] || 0) + 1; }
              const cats = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
              $cat.innerHTML = '<option value="all">全部分类 (' + allRows.length + ')</option>' + cats.map(k => '<option value="' + k.replace(/"/g,'&quot;') + '">' + k.replace(/</g,'&lt;') + ' (' + counts[k] + ')</option>').join('');
              render();
            }).catch(() => { $list.innerHTML = '<div class="empty">无法连接卷中灯本机桥接（127.0.0.1:17821）。<br>请先在卷中灯「学术写作 → 🔗 WPS 联动」开启桥接。</div>'; });
          }
          $tCite.onclick = () => { mode = 'cite'; load(); };
          $tCorp.onclick = () => { mode = 'corpus'; load(); };
          $cat.onchange = render;
          $q.oninput = render;
          document.getElementById('go').onclick = render;
          load();
        </script>
        """
        let indexHTML = """
        <!doctype html><meta charset="utf-8"><title>卷中灯 reflantern WPS 加载项</title>
        <script src="main.js"></script>
        <body><p>卷中灯 reflantern WPS JS 加载项已就绪（本机回路 127.0.0.1:17821）。</p></body>
        """
        let readme = """
        卷中灯 reflantern · WPS Office JS 加载项使用说明
        ================================================
        1. 在卷中灯「学术写作 → 🔗 WPS 联动」开启「本机桥接（127.0.0.1:17821）」。
        2. 点「⚡ 一键安装 WPS 插件」并重启 WPS，顶部菜单栏即出现「卷中灯」选项卡（含插入文献、插入语料、刷新排序、切换格式、连接状态 5 个图标按钮）。
        """
        return [
            "ribbon.xml": ribbon, "main.js": mainJS, "picker.html": pickerHTML,
            "index.html": indexHTML, "README_WPS.txt": readme,
            "images/insert.svg": iconInsert, "images/corpus.svg": iconCorpus,
            "images/refresh.svg": iconRefresh, "images/style.svg": iconStyle,
            "images/status.svg": iconStatus
        ]
    }

    static func writeAddinBundle(into base: URL) throws -> URL {
        let fm = FileManager.default
        let targetBase = base.lastPathComponent == "jsaddons" ? base : base.appendingPathComponent("jsaddons", isDirectory: true)
        let bad=Problem("原插件登记无法安全合并或已变化。请保留原件，核对 jsplugins.xml。")
        let dir=targetBase.appendingPathComponent("reflantern-wps_1.0.0",isDirectory:true)
        let xml=targetBase.appendingPathComponent("jsplugins.xml")
        func exists(_ url:URL)throws->Bool {
            var st=stat()
            if lstat(url.path,&st) != 0 {guard errno==ENOENT else{throw bad};return false}
            guard st.st_mode & S_IFMT != S_IFLNK else{throw bad}
            return true
        }
        _=try exists(base)
        _=try exists(targetBase)
        let hadDir=try exists(dir)
        if hadDir {guard (try dir.resourceValues(forKeys:[.isDirectoryKey])).isDirectory==true else{throw bad}}
        func original()throws->Data? {
            guard try exists(xml) else{return nil}
            let attrs=try xml.resourceValues(forKeys:[.fileSizeKey,.isRegularFileKey])
            guard attrs.isRegularFile==true,(attrs.fileSize ?? Int.max)<2_000_000 else{throw bad}
            return try Data(contentsOf:xml)
        }
        let old=try original()
        func parse(_ data:Data)throws->XMLDocument {
            guard !data.filter({$0 != 0}).contains(Data("<!DOCTYPE".utf8)) else{throw bad}
            let doc=try XMLDocument(data:data,options:[.nodePreserveAll,.nodeLoadExternalEntitiesNever])
            guard doc.rootElement()?.name=="jsplugins",doc.dtd==nil else{throw bad}
            return doc
        }
        let doc=try parse(old ?? Data("<jsplugins/>".utf8))
        let root=doc.rootElement()!
        let name="reflantern-wps"
        let plugins=root.elements(forName:"jsplugin").filter{$0.attribute(forName:"name")?.stringValue==name}
        guard plugins.count<=1 else{throw bad}
        let node=plugins.first ?? XMLElement(name:"jsplugin")
        if plugins.isEmpty {root.addChild(node)}
        for (key,value) in ["name":name,"type":"wps","url":dir.absoluteString,"version":"1.0.0","enable":"enable"] {
            node.removeAttribute(forName:key)
            node.addAttribute(XMLNode.attribute(withName:key,stringValue:value) as! XMLNode)
        }
        doc.characterEncoding="UTF-8"
        let merged=doc.xmlData(options:[.nodePreserveAll])
        let reread=try parse(merged)
        guard reread.rootElement()?.canonicalXMLStringPreservingComments(true)==root.canonicalXMLStringPreservingComments(true) else{throw bad}
        try fm.createDirectory(at:targetBase,withIntermediateDirectories:true)
        let backup=targetBase.appendingPathComponent(".RefLantern-"+UUID().uuidString)
        try fm.createDirectory(at:backup,withIntermediateDirectories:false)
        if let old {try old.write(to:backup.appendingPathComponent("jsplugins.xml"),options:.withoutOverwriting)}
        let stage=backup.appendingPathComponent("stage"),previous=backup.appendingPathComponent("previous")
        for (name,content) in addinFiles() {
            let file=stage.appendingPathComponent(name)
            try fm.createDirectory(at:file.deletingLastPathComponent(),withIntermediateDirectories:true)
            try content.write(to:file,atomically:true,encoding:.utf8)
        }
        guard try original()==old else{throw bad}
        if hadDir {try fm.moveItem(at:dir,to:previous)}
        var installed=false,wrote=false
        do {
            try fm.moveItem(at:stage,to:dir);installed=true
            guard try original()==old else{throw bad}
            try merged.write(to:xml,options:old==nil ? .withoutOverwriting:.atomic);wrote=true
            guard try original()==merged else{throw bad}
        } catch {
            if wrote,try original()==merged {
                if let old {try old.write(to:xml,options:.atomic)}
                else {try fm.moveItem(at:xml,to:backup.appendingPathComponent("failed.xml"))}
            }
            if installed {try fm.moveItem(at:dir,to:stage)}
            if hadDir {try fm.moveItem(at:previous,to:dir)}
            throw error
        }
        return dir
    }

    static func installToWPS() -> [String: Any] {
        let fm = FileManager.default
        let home = fm.homeDirectoryForCurrentUser
        let candidates = [
            home.appendingPathComponent("Library/Containers/com.kingsoft.wpsoffice.mac/Data/.kingsoft/wps/jsaddons"),
            home.appendingPathComponent(".kingsoft/wps/jsaddons")
        ]
        let preferred = candidates.first(where: { fm.fileExists(atPath: $0.deletingLastPathComponent().path) }) ?? candidates[0]
        do {
            let dir = try writeAddinBundle(into: preferred)
            return ["ok": true, "path": dir.path, "note": "已将 WPS 插件及 jsplugins.xml 写入本机目录，重启 WPS 后可见「卷中灯」选项卡（若 App Store 沙盒版 WPS 屏蔽了本地加载项，请直接使用「导出/格式化 .docx」双向联动）。"]
        } catch let e as CocoaError where e.code == .fileWriteNoPermission || e.code == .fileReadNoPermission {
            // Ask for the directory only for permission failures.
        } catch {return ["ok":false,"note":"未安装。请核对登记文件或目录权限，保留现有备份。"]}
        // Container directory protected by macOS TCC: ask user for explicit folder grant via native NSOpenPanel.
        let panel = NSOpenPanel()
        panel.message = "macOS 保护 WPS 容器目录，请直接点右下角「授权并安装」授予本次写入权限（将自动写入 reflantern-wps_1.0.0 与 jsplugins.xml）"
        panel.prompt = "授权并安装"
        panel.canChooseDirectories = true
        panel.canChooseFiles = false
        panel.canCreateDirectories = true
        panel.showsHiddenFiles = true
        var startDir = preferred
        while !fm.fileExists(atPath: startDir.path) && startDir.path != home.path {
            startDir = startDir.deletingLastPathComponent()
        }
        panel.directoryURL = startDir
        guard panel.runModal() == .OK, let chosen = panel.url else {
            return ["ok": false, "path": preferred.path, "note": "已取消授权。你也可点「导出插件文件夹」手动保存，或直接使用「导出/格式化 .docx」双向联动。"]
        }
        do {
            let dir = try writeAddinBundle(into: chosen)
            return ["ok": true, "path": dir.path, "note": "授权成功！已写入插件与 jsplugins.xml，重启 WPS 后可见「卷中灯」选项卡（若 App Store 版 WPS 仍不显示，请直接使用方案一 .docx 双向联动）。"]
        } catch {
            return ["ok": false, "path": chosen.path, "note": "写入失败：\(error.localizedDescription)。可改用「导出插件文件夹」或方案一 .docx 双向联动。"]
        }
    }
}
