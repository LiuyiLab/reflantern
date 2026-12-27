using System.Net;
using System.Net.Sockets;
using System.Xml.Linq;
using Microsoft.Win32;

namespace Muse;
sealed partial class StudyWindow {
    CancellationTokenSource? wps;
    string code="";
    const int Port=17821;
    void StopWps(){wps?.Cancel();wps?.Dispose();wps=null;code="";wpsAllow.Clear();}
    static Dictionary<string,string> Addin(){
        using var input=typeof(StudyWindow).Assembly.GetManifestResourceStream("Study.wps.json")!;
        return JsonSerializer.Deserialize<Dictionary<string,string>>(input)!;
    }
    internal static string WriteAddin(string root,bool install){
        string dir=Guard.Local(Path.Combine(root,"reflantern-wps_1.0.0"));
        if(Directory.Exists(dir))throw new DeskError("该位置已有插件，请先另存旧版或选择空目录。");
        var registry=Guard.Local(Path.Combine(root,"jsplugins.xml"));
        byte[]? before=null;
        XDocument doc=new(new XElement("jsplugins"));
        if(install&&File.Exists(registry)){
            if(new FileInfo(registry).Length>2000000)throw new InvalidDataException();
            before=File.ReadAllBytes(registry);
            using var reader=System.Xml.XmlReader.Create(new MemoryStream(before),new System.Xml.XmlReaderSettings{DtdProcessing=System.Xml.DtdProcessing.Prohibit,XmlResolver=null});
            doc=XDocument.Load(reader,LoadOptions.PreserveWhitespace);
            if(doc.Root?.Name!="jsplugins"||doc.Root.Elements("jsplugin").Any(e=>(string?)e.Attribute("name")=="reflantern-wps"))throw new DeskError("未覆盖已有 WPS 插件或注册项。");
        }
        Directory.CreateDirectory(dir);
        foreach(var (name,content) in Addin()){
            var path=Guard.Local(Path.Combine(dir,name));
            if(!Guard.Inside(dir,path))throw new InvalidDataException();
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            using var stream=new FileStream(path,FileMode.CreateNew);stream.Write(Encoding.UTF8.GetBytes(content));
        }
        if(install){
            doc.Root!.Add(new XElement("jsplugin",new XAttribute("name","reflantern-wps"),new XAttribute("type","wps"),new XAttribute("enable","enable"),
                new XAttribute("version","1.0.0"),new XAttribute("url",new Uri(dir+Path.DirectorySeparatorChar).AbsoluteUri)));
            if(before!=null){
                if(!File.ReadAllBytes(registry).SequenceEqual(before))throw new DeskError("插件登记发生变化，请先核对。");
                File.Copy(registry,registry+"."+Guid.NewGuid().ToString("N")+".bak");
            }else if(File.Exists(registry))throw new DeskError("插件登记发生变化。");
            using var ms=new MemoryStream();doc.Save(ms);Guard.Write(registry,ms.ToArray());
        }
        return dir;
    }
    Dictionary<string,JsonElement> wpsAllow=[];
    internal static string CiteKey(string id)=>id.StartsWith("z:")?"RL_z_"+id[2..]:"RL_"+id[..32];
    object WpsAction(JsonElement request){
        string action=request.Str("action");
        if(action is "install" or "export"){
            var d=new OpenFolderDialog{Title=action=="install"?"请选择 WPS 的 jsaddons 目录":"导出 WPS 插件到空目录"};
            if(d.ShowDialog(this)!=true)return new{ok=false,note="已取消"};
            if(action=="install"&&(!Path.GetFileName(d.FolderName).Equals("jsaddons",StringComparison.OrdinalIgnoreCase)||!Consent("在选中目录写入 WPS 加载项，并备份后合并登记文件？")))throw new OperationCanceledException();
            return new{ok=true,path=WriteAddin(d.FolderName,action=="install"),note=action=="install"?"安装完成，请重启 WPS。":"已导出插件文件夹。"};
        }
        if(action=="stop")StopWps();
        if(action=="start"&&wps==null&&Consent("允许已配对的 WPS 插件读取本库可见题录和关联摘录？关闭窗口或停止后配对失效。请勿分享配对码。")){
            bool custom=Consent("是否额外提供关联到本库可见文献的自建语料？取消则只提供精读摘录。");
            if(state.HasPrivate())throw new DeskError("请先核对本库私密保护。");
            wpsAllow=request.GetProperty("papers").EnumerateArray().Where(row=>Shelf.Paper(row.Str("id"))).ToDictionary(row=>row.Str("id"),row=>row.Clone());
            var server=new TcpListener(IPAddress.Loopback,Port);server.Start(6);
            code=Convert.ToHexString(RandomNumberGenerator.GetBytes(24));wps=CancellationTokenSource.CreateLinkedTokenSource(stop.Token);
            _=Listen(server,custom,wps.Token);
        }
        return new{running=wps!=null,port=Port,pairing=code};
    }
    async Task Listen(TcpListener server,bool custom,CancellationToken ct){
        try{
            while(!ct.IsCancellationRequested){
                using var client=await server.AcceptTcpClientAsync(ct);
                using var limit=CancellationTokenSource.CreateLinkedTokenSource(ct);limit.CancelAfter(5000);
                try{await ServeWps(client.GetStream(),custom,limit.Token);}catch(Exception){/* Discard invalid or incomplete calls. */}
            }
        }catch(OperationCanceledException){}catch(SocketException){if(!ct.IsCancellationRequested)StopWps();}
        finally{server.Stop();}
    }
    internal static bool Paired(Dictionary<string,string> headers,string pairing,bool options){
        if(pairing==""||headers.GetValueOrDefault("host")!="127.0.0.1:17821"||headers.GetValueOrDefault("origin","null")!="null"||headers.ContainsKey("transfer-encoding"))return false;
        if(options)return headers.ContainsKey("origin")&&headers.GetValueOrDefault("access-control-request-headers","").Split(',').Any(x=>x.Trim().Equals("x-reflantern",StringComparison.OrdinalIgnoreCase));
        return headers.GetValueOrDefault("x-reflantern")==pairing;
    }
    async Task ServeWps(NetworkStream stream,bool custom,CancellationToken ct){
        async Task Reply(string status,object? obj=null){
            var bytes=obj==null?Array.Empty<byte>():JsonSerializer.SerializeToUtf8Bytes(obj);
            var head=Encoding.ASCII.GetBytes($"HTTP/1.1 {status}\r\nContent-Type: application/json\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: null\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type, X-RefLantern\r\nContent-Length: {bytes.Length}\r\nConnection: close\r\n\r\n");
            await stream.WriteAsync(head,ct);await stream.WriteAsync(bytes,ct);
        }
        var buf=new byte[8192];int n=0,end;
        while((end=buf.AsSpan(0,n).IndexOf("\r\n\r\n"u8))<0){
            int read=await stream.ReadAsync(buf.AsMemory(n),ct);
            if(read==0)return;n+=read;
        }
        var rows=Encoding.ASCII.GetString(buf,0,end).Split("\r\n");
        var first=rows[0].Split(' ');
        if(first.Length!=3||first[2]!="HTTP/1.1"||!first[1].StartsWith('/')||first[1].StartsWith("//"))return;
        var h=rows.Skip(1).Select(line=>line.Split(':',2)).ToDictionary(a=>a[0].ToLowerInvariant(),a=>a[1].Trim());
        if(!Paired(h,code,first[0]=="OPTIONS")||state.ActiveId!=scopeId||state.HasPrivate()){await Reply("403 Forbidden");return;}
        if(first[0]=="OPTIONS"){await Reply("204 No Content");return;}
        int length=int.Parse(h.GetValueOrDefault("content-length","0"));
        if(length is <0 or >120000||n-end-4>length)return;
        byte[] payload=new byte[length];buf.AsSpan(end+4,n-end-4).CopyTo(payload);
        await stream.ReadExactlyAsync(payload.AsMemory(n-end-4),ct);
        if(ct.IsCancellationRequested||state.ActiveId!=scopeId||code=="")return;
        var url=new Uri("http://127.0.0.1:17821"+first[1]);string query=System.Web.HttpUtility.ParseQueryString(url.Query)["q"]??"";
        var shelf=Shelf.Read(scopeId,NamesFile());
        var corpus=new List<object>();
        var papers=wpsAllow.Where(k=>{
            if(k.Key.StartsWith("z:")||onlineRows.ContainsKey(k.Key))return true;
            if(references.ContainsKey(k.Key))return BibText(k.Key)!="";
            return records.TryGetValue(k.Key,out var book)&&Allowed(book)&&Library.Current(book);
        }).Select(k=>{
            var meta=shelf.GetValueOrDefault(k.Key);
            string Field(string name)=>meta.ValueKind==JsonValueKind.Object?meta.Str(name):"";
            string Value(string field,string fallback)=>Field(field)!=""?Field(field):k.Value.Str(fallback);
            string title=Value("manualTitle70","title");
            return new{id=k.Key,citeKey=CiteKey(k.Key),title,authors=Value("manualAuthors70","authors"),year=Value("manualYear70","year"),journal=Value("manualJournal70","journal"),doi=Value("manualDoi70","doi"),visible=Field("paper41") is not ("exclude" or "other")&&!(meta.ValueKind==JsonValueKind.Object&&meta.Flag("other55"))};
        }).Where(p=>p.visible).ToArray();
        foreach(var p in papers){
            void Add(JsonElement e){
                string text=e.Str("text");
                if(text!=""&&text.Contains(query,StringComparison.OrdinalIgnoreCase))corpus.Add(new{text,p.title,p.citeKey,p.id,p.year,p.authors,label=e.Str("label")});
            }
            if(shelf.TryGetValue(p.id,out var meta)&&meta.TryGetProperty("corpus47",out var c))foreach(var e in c.EnumerateArray())Add(e);
            if(custom&&shelf.TryGetValue("customCorpus67",out var own))foreach(var e in own.EnumerateArray().Where(x=>x.Str("paperId")==p.id))Add(e);
        }
        switch(first[0]+" "+url.AbsolutePath){
            case "GET /ping":await Reply("200 OK",new{ok=true,papers=papers.Length,corpus=corpus.Count});break;
            case "GET /corpus":await Reply("200 OK",new{rows=corpus.Take(150)});break;
            case "GET /search":await Reply("200 OK",new{rows=papers.Where(p=>(p.title+p.authors+p.journal+p.doi).Contains(query,StringComparison.OrdinalIgnoreCase)).Take(150)});break;
            case "POST /format":{
                var body=JsonSerializer.Deserialize<JsonElement>(payload);
                var keys=body.Strings("keys");
                if(keys.Length is 0 or >2000)return;
                var references=new List<string>();var inlines=new List<string>();
                foreach(var key in keys){
                    var hits=papers.Where(p=>p.citeKey==key).ToArray();
                    if(hits.Length!=1){await Reply("409 Conflict");return;}
                    var p=hits[0];int i=references.Count+1;var style=body.Str("style");
                    string a=p.authors==""?"佚名":p.authors,y=p.year==""?"n.d.":p.year,t=p.title,j=p.journal==""?"期刊":p.journal;
                    string doi=p.doi==""?"":". https://doi.org/"+p.doi;
                    inlines.Add(style=="apa"?$"({Regex.Split(a,"[,;，； ]")[0]}, {y})":$"[{i}]");
                    references.Add(style switch{
                        "apa"=>$"{a} ({y}). {t}. {j}{doi}.","cell"=>$"{i}. {a} ({y}). {t}. {j}{doi}.",
                        "nature"=>$"{i}. {a}. {t}. {j} ({y}){doi}.","lancet"=>$"{i} {a}. {t}. {j} {y}{doi}.",
                        "ieee"=>$"[{i}] {a}, \"{t},\" {j}, {y}{doi}.","vancouver"=>$"{i}. {a}. {t}. {j}. {y}{doi}.",
                        _=>$"[{i}] {a}. {t}[J]. {j}, {y}{doi}."});
                }
                await Reply("200 OK",new{inlines,references});break;
            }
            default:await Reply("404 Not Found");break;
        }
    }
}
