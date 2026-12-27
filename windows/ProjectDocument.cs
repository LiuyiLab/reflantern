using System.Xml;
using System.Xml.Linq;
namespace Muse;

sealed class ProjectDocument {
    const int Limit=16000000;
    const string Main="word/document.xml";
    static readonly XNamespace W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    static readonly Regex Marker=new(@"\{@([^{}\s]{1,160})\}");
    static void Require(bool ok){if(!ok)throw new DeskError("文稿结构、引用或签名不完整，或有不支持的外部关系。原件未修改。");}
    readonly Dictionary<string,byte[]> files=new(StringComparer.OrdinalIgnoreCase);
    readonly XElement body;
    static XDocument Parse(byte[] bytes){
        using var reader=XmlReader.Create(new MemoryStream(bytes),new XmlReaderSettings{DtdProcessing=DtdProcessing.Prohibit,XmlResolver=null,MaxCharactersInDocument=Limit});
        var doc=XDocument.Load(reader,LoadOptions.PreserveWhitespace);
        Require(!doc.Descendants().Any(x=>x.Ancestors().Take(101).Count()>100));
        return doc;
    }
    static uint Crc(byte[] bytes){
        uint crc=uint.MaxValue;
        foreach(var b in bytes){crc^=b;for(int i=0;i<8;i++)crc=(crc>>1)^((crc&1)==1?0xedb88320u:0);}
        return ~crc;
    }
    public ProjectDocument(byte[] bytes){
        Require(bytes.Length is >=22 and <=Limit);
        using var zip=new ZipArchive(new MemoryStream(bytes));
        Require(zip.Entries.Count is >0 and <=512);
        long total=0;
        foreach(var e in zip.Entries){
            string key=e.FullName;
            Require(key.Length is >0 and <=512&&e.Length<=Limit&&(total+=e.Length)<=48000000&&
                !Regex.IsMatch(key,@"^/|\.\.|[\\:%\x00]|vbaproject|activex/|embeddings/|_xmlsignatures/|\.bin$",RegexOptions.IgnoreCase));
            using var input=e.Open();var data=new byte[e.Length];input.ReadExactly(data);
            Require(input.ReadByte()==-1&&Crc(data)==e.Crc32&&files.TryAdd(key,data));
            if(Regex.IsMatch(key,@"\.(xml|rels)$",RegexOptions.IgnoreCase)){
                var xml=Parse(data);
                Require(!xml.Descendants().Any(x=>x.Name.LocalName is "altChunk" or "object" or "control" ||
                    x.Attributes().Any(a=>a.Value.Contains("macroEnabled",StringComparison.OrdinalIgnoreCase)||
                    a.Name.LocalName=="TargetMode"&&!a.Value.Equals("Internal",StringComparison.OrdinalIgnoreCase)||
                    a.Name.LocalName=="Target"&&(a.Value.Contains(':')||a.Value.StartsWith("//")||a.Value.Contains('\\')))));
            }
        }
        Require(Encoding.UTF8.GetString(files["[Content_Types].xml"]).Contains("wordprocessingml.document.main+xml"));
        var doc=Parse(files[Main]);Require(doc.Root?.Name==W+"document");
        body=doc.Root!.Elements(W+"body").Single();
        Require(body.Descendants(W+"p").Count() is >0 and <=20000);
    }
    public ProjectDocument(string title,string markdown){
        body=new XElement(W+"body");
        _=new XDocument(new XElement(W+"document",new XAttribute(XNamespace.Xmlns+"w",W),body));
        if(title!="")body.Add(Paragraph(title,true));
        foreach(var line in markdown.Replace("\r","").Split('\n'))body.Add(Paragraph(Regex.Replace(line,@"^#{1,6} ",""),line.StartsWith('#')));
        body.Add(new XElement(W+"sectPr"));
        files["[Content_Types].xml"]=Encoding.UTF8.GetBytes("""<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>""");
        files["_rels/.rels"]=Encoding.UTF8.GetBytes("""<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>""");
    }
    public record Line(string text,string tag,bool revision,bool nested);
    public Line[] Lines(){
        var stack=new Stack<(string id,string label,int line)>();var lines=new List<Line>();
        foreach(var p in body.Descendants(W+"p")){
            Require(!p.Descendants(W+"p").Any());
            bool nested=stack.Count!=0,changed=false,closed=false;string tag="";
            var text=new StringBuilder();
            foreach(var e in p.Descendants().Where(e=>e.Name.Namespace==W)){
                var k=e.Name.LocalName;
                if(k is "del" or "ins" or "moveFrom" or "moveTo" or "fldSimple" or "instrText" or "fldChar")changed=true;
                if(e.Ancestors().Any(a=>a.Name==W+"del"||a.Name==W+"moveFrom"))continue;
                string id=(string?)e.Attribute(W+"id")??"",name=(string?)e.Attribute(W+"name")??"";
                if(k=="bookmarkStart"&&name.StartsWith("RL")){
                    Require(id!=""&&stack.Count<100);
                    changed|=text.Length!=0||closed;nested|=stack.Count!=0;stack.Push((id,name,lines.Count));
                }else if(k=="bookmarkEnd"&&stack.Any(x=>x.id==id)){
                    var open=stack.Pop();Require(open.id==id&&!closed);closed=true;tag=open.label;nested|=open.line!=lines.Count;
                }else if(k=="t"){changed|=closed;text.Append(e.Value);}
                else if(k=="tab")text.Append('\t');
                else if(k is "br" or "cr"){changed=true;text.Append('\n');}
            }
            lines.Add(new(text.ToString(),tag,changed,nested));
        }
        Require(stack.Count==0);return lines.ToArray();
    }
    static string Text(XElement e)=>string.Concat(e.Descendants(W+"t").Select(t=>t.Value));
    static XElement Run(string s)=>new(W+"r",new XElement(W+"t",new XAttribute(XNamespace.Xml+"space","preserve"),s));
    static XElement Paragraph(string s,bool bold=false){
        var run=Run(s);
        if(bold)run.AddFirst(new XElement(W+"rPr",new XElement(W+"b")));
        return new(W+"p",run);
    }
    static XElement Control(string id,string value,object content)=>new(W+"sdt",new XElement(W+"sdtPr",new XElement(W+"tag",new XAttribute(W+"val","RL83:"+id+":"+Guard.Hash(value)[..16]))),new XElement(W+"sdtContent",content));
    XElement? placeholder;
    public string[] Preview(){
        foreach(var c in body.Descendants(W+"sdt").ToArray()){
            var tag=(string?)c.Element(W+"sdtPr")?.Element(W+"tag")?.Attribute(W+"val");
            if(tag==null||!tag.StartsWith("RL83:"))continue;
            var parts=tag.Split(':');var content=c.Elements(W+"sdtContent").Single();
            Require(parts.Length==3&&Guard.Hash(Text(content))[..16]==parts[2]&&!content.Descendants().Any(n=>n.Name.LocalName is "drawing" or "tbl" or "fldChar" or "sdt" or "ins" or "del"));
            if(parts[1]=="refs"){
                Require(c.Parent==body&&placeholder==null);placeholder=new XElement(W+"sdt");c.ReplaceWith(placeholder);
            }else{
                Require(c.Parent?.Name==W+"p"&&Regex.IsMatch(parts[1],@"\ARL_[a-zA-Z0-9_-]{1,41}\z"));
                c.ReplaceWith(Run("{@"+parts[1]+"}"));
            }
        }
        var expected=Regex.Count(Text(body),@"\{@");
        Require(expected<=5000&&expected==body.Descendants(W+"t").Sum(t=>Marker.Count(t.Value)));
        return body.Descendants(W+"p").Select(Text).ToArray();
    }
    public byte[] Write(JsonElement markers,string[] refs,bool external=false){
        Preview();
        var used=new HashSet<string>();
        foreach(var t in body.Descendants(W+"t").Where(t=>t.Value.Contains("{@")).ToArray()){
            var run=t.Parent!;
            Require(run.Name==W+"r"&&run.Parent?.Name==W+"p"&&run.Elements(W+"t").Count()==1&&run.Elements().All(n=>n.Name==W+"t"||n.Name==W+"rPr")&&
                !run.Ancestors().Any(a=>a.Name.LocalName is "del" or "ins" or "sdt" or "fldSimple"));
            var value=t.Value;int pos=0;
            void Literal(int end){
                if(end<=pos)return;
                var own=new XElement(run);var part=own.Element(W+"t")!;part.Value=value[pos..end];part.SetAttributeValue(XNamespace.Xml+"space","preserve");run.AddBeforeSelf(own);
            }
            foreach(Match match in Marker.Matches(value)){
                Literal(match.Index);
                var entry=markers.GetProperty(match.Groups[1].Value);string id=entry.Str("id"),label=entry.Str("inline");
                Require(Regex.IsMatch(id,@"\ARL_[A-Za-z0-9_-]{1,41}\z")&&label.Length is >0 and <=1000);
                used.Add(id);var rendered=Run(label);
                if(Regex.IsMatch(label,@"^\[\d+\]$"))rendered.AddFirst(new XElement(W+"rPr",new XElement(W+"vertAlign",new XAttribute(W+"val","superscript"))));
                run.AddBeforeSelf(Control(id,label,rendered));pos=match.Index+match.Length;
            }
            Literal(value.Length);run.Remove();
        }
        Require(refs.Length==used.Count&&(!external||refs.Length>0));
        if(refs.Length>0){
            var values=new[]{"参考文献"}.Concat(refs).ToArray();
            var bib=Control("refs",string.Concat(values),values.Select(v=>{
                var p=Paragraph(v);p.AddFirst(new XElement(W+"pPr",new XElement(W+"ind",new XAttribute(W+"left",420),new XAttribute(W+"hanging",420))));return p;
            }));
            if(placeholder!=null)placeholder.ReplaceWith(bib);
            else if(body.Element(W+"sectPr") is {} section)section.AddBeforeSelf(bib);else body.Add(bib);
        }
        using var xml=new MemoryStream();body.Document!.Save(xml,SaveOptions.DisableFormatting);files[Main]=xml.ToArray();
        using var ms=new MemoryStream();
        using(var zip=new ZipArchive(ms,ZipArchiveMode.Create,true)){
            foreach(var pair in files){using var output=zip.CreateEntry(pair.Key).Open();output.Write(pair.Value);}
        }
        Require(ms.Length<=Limit);return ms.ToArray();
    }
}
