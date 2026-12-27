using Microsoft.Win32;
namespace Muse;

sealed class DeskError(string message):Exception(message);
static class Guard {
    public static bool Inside(string folder,string file){
        var root=Path.TrimEndingDirectorySeparator(Path.GetFullPath(folder));
        return file.Equals(root,StringComparison.OrdinalIgnoreCase)||file.StartsWith(Path.EndsInDirectorySeparator(root)?root:root+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase);
    }
    public static string Local(string path){
        string full=Path.GetFullPath(path);
        if(!Path.IsPathFullyQualified(path)||full.StartsWith(@"\\")||full.AsSpan(2).Contains(':'))throw new DeskError("请选择本机普通文件。");
        for(string? item=full;item!=null;item=Path.GetDirectoryName(item)){
            try{if(File.GetAttributes(item).HasFlag(FileAttributes.ReparsePoint))throw new DeskError("不可通过链接操作文件。");}
            catch(FileNotFoundException){}catch(DirectoryNotFoundException){}
        }
        return full;
    }
    public static string Hash(string text)=>Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(text)));
    public static void Write(string path,byte[] bytes){
        Local(path);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temp=path+"."+Guid.NewGuid().ToString("N");
        try{
            using(var stream=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){stream.Write(bytes);stream.Flush(true);}
            File.Move(temp,Local(path),true);
        }finally{File.Delete(temp);}
    }
    public static string Str(this JsonElement r,string name)=>r.TryGetProperty(name,out var v)&&v.ValueKind==JsonValueKind.String?v.GetString()!:"";
    public static bool Flag(this JsonElement r,string name)=>r.TryGetProperty(name,out var v)&&v.ValueKind==JsonValueKind.True;
    public static string[] Strings(this JsonElement r,string name)=>r.TryGetProperty(name,out var v)?v.EnumerateArray().Select(x=>x.GetString()??throw new InvalidDataException()).ToArray():[];
}
static class Shelf {
    static readonly object Gate=new();
    static string FileFor(Guid scope)=>Path.Combine(Store.Home,"Workspace",scope.ToString("N")+".json");
    static readonly HashSet<string> Fields=new(("writingDoc73 writingBackups83 customCorpus67 searchRecent81 columns61 customFolders64 corpusCats67 hideSuspect62 colWidths62 previewWidth62 folderColors65 corpusItemCat67 sorted auto localAuto site home metrics47 appraisal52 directions56 sources46 reviews layout41 translationJob displayNames84").Split(' '));
    public static bool Paper(string id)=>Regex.IsMatch(id,@"\A(?:[A-F0-9]{64}|z:[A-Z0-9]{8})\z");
    public static Dictionary<string,JsonElement> Read(Guid scope,string legacy){
        var file=Guard.Local(FileFor(scope));
        var rows=new Dictionary<string,JsonElement>();
        if(File.Exists(file)){
            if(new FileInfo(file).Length>=100000000)throw new DeskError("整理记录过大，原件保留。");
            return JsonSerializer.Deserialize<Dictionary<string,JsonElement>>(File.ReadAllBytes(file))??throw new InvalidDataException();
        }
        if(File.Exists(Guard.Local(legacy)))rows.Add("displayNames84",JsonSerializer.Deserialize<JsonElement>(File.ReadAllBytes(legacy)));
        return rows;
    }
    public static bool Patch(Guid scope,string legacy,JsonElement request){
        lock(Gate){
            var prior=Read(scope,legacy);
            var patch=request.GetProperty("patch");
            foreach(var p in patch.EnumerateObject()){
                if(!Fields.Contains(p.Name)&&!Paper(p.Name))throw new InvalidDataException();
                var v=p.Value;
                if(p.Name is "reviews" or "displayNames84"){
                    bool names=p.Name=="displayNames84";
                    var expected=request.GetProperty(names?"expectedNames84":"expectedReviews");
                    var before=prior.TryGetValue(p.Name,out var old)?old:JsonSerializer.Deserialize<JsonElement>(names?"{}":"[]");
                    if(!JsonElement.DeepEquals(before,expected))throw new DeskError("其他窗口已修改本库，请保留输入，刷新后重试。");
                    if(names){
                        if(v.EnumerateObject().Count()>50000||v.EnumerateObject().Any(k=>!Paper(k.Name)||k.Value.GetString() is not {Length:>0 and <=400} s||string.IsNullOrWhiteSpace(s)||s.Any(char.IsControl)))throw new InvalidDataException();
                    }else if(v.ValueKind!=JsonValueKind.Array)throw new InvalidDataException();
                }
                if(v.ValueKind==JsonValueKind.Null){prior.Remove(p.Name);continue;}
                if(Paper(p.Name)&&v.ValueKind!=JsonValueKind.Object)throw new InvalidDataException();
                if(p.Name is "writingDoc73" or "writingBackups83"){
                    static bool Draft(JsonElement d)=>d.GetProperty("md").ValueKind==JsonValueKind.String&&d.GetProperty("html").ValueKind==JsonValueKind.String&&
                        d.GetProperty("citeMap").EnumerateObject().All(k=>int.TryParse(k.Name,out var n)&&n>0&&k.Value.GetString() is {Length:>0 and <=400});
                    if(p.Name=="writingDoc73"?!Draft(v):!v.EnumerateArray().All(Draft))throw new InvalidDataException();
                }
                prior[p.Name]=v.Clone();
            }
            var bytes=JsonSerializer.SerializeToUtf8Bytes(prior,new JsonSerializerOptions{Encoder=System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping});
            if(bytes.Length>=100000000)throw new DeskError("整理记录达到上限，请分库。");
            Guard.Write(FileFor(scope),bytes);return true;
        }
    }
}
sealed partial class StudyWindow {
    string Storage=>Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),"Zotero","storage");
    bool Allowed(Book b)=>state.ActiveId==scopeId&&!state.Excludes(b.File)&&!state.Excluded.Contains(b.File,StringComparer.OrdinalIgnoreCase)&&lib.Books.TryGetValue(b.File,out var current)&&current.Digest==b.Digest&&state.Roots.Any(r=>Guard.Inside(r.Path,b.File));
    Book Source(string id){
        if(!records.TryGetValue(id,out var b)||!Allowed(b)||!Library.Current(b))throw new DeskError("原件或授权范围已变化，请刷新。");
        Guard.Local(b.File);return b;
    }
    object Catalog(){
        records.Clear();
        foreach(var b in lib.Books.Values.Where(Allowed))records.Add(Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(b.File.ToUpperInvariant()))),b);
        var folds=Folds();
        return records.Where(k=>!folds.TryGetValue(k.Key,out var primary)||!records.ContainsKey(primary)).Select(k=>{
            string text=k.Value.Pages.FirstOrDefault()?.Text??"";
            return new {id=k.Key,merged48=string.Join(",",folds.Where(x=>x.Value==k.Key).Select(x=>x.Key)),title=k.Value.Title,category=k.Value.Category,sample=text[..Math.Min(2400,text.Length)],
                paperType=Path.GetExtension(k.Value.File).Equals(".pdf",StringComparison.OrdinalIgnoreCase)?"pdf":"shelf",fileLabel=k.Value.Title};
        }).ToArray();
    }
    bool listing;
    async Task<object> Browse(CancellationToken ct){
        if(listing||scanning)throw new DeskError("文献目录正在刷新。");
        listing=true;
        try{
            var local=(object[])Catalog();
            references.Clear();
            var roots=state.Roots.ToArray();
            var rows=await Task.Run(()=>BibFiles(roots,ct).ToArray(),ct);
            if(scopeId!=state.ActiveId)throw new DeskError("当前库已切换。");
            return local.Concat(rows).Concat(onlineRows.Values.Select(p=>p.row)).ToArray();
        }finally{listing=false;}
    }
    int revision;
    bool scanning;
    bool Consent(string message)=>!check&&MessageBox.Show(this,message,"卷中灯 reflantern",MessageBoxButton.OKCancel,MessageBoxImage.Question,MessageBoxResult.Cancel)==MessageBoxResult.OK;
    async Task<object> Discover(JsonElement q,CancellationToken ct){
        var key=q.Str("op")=="pickPapers"?"add":q.Str("key");
        var m=LibraryMode.Load(scopeId);
        var roots=state.Roots.ToList();var blocked=(state.Blocked.GetValueOrDefault(scopeId)??[]).ToList();
        int i=q.TryGetProperty("index",out var index)?index.GetInt32():-1;
        if(key!=""&&(scanning||listing))throw new DeskError("正在刷新索引，请稍候。");
        switch(key){
        case "network":
            if(state.HasPrivate()&&!m.Online)throw new DeskError("登记私密资料期间无法启用联网补充。");
            if(m.Online||Consent("允许本库向 Europe PMC 自动发送匹配到的固定主题词，下载开放全文？不发送原问题。此授权与外部模型及 MCP 分开。")){m.Online=!m.Online;m.Save(scopeId);}
            break;
        case "add":case "exclude":{
            var d=new OpenFolderDialog{Title=key=="add"?"选择授权扫描的文件夹":"选择本库不再索引的文件夹"};
            if(d.ShowDialog(this)!=true){key="";break;}
            var path=Guard.Local(d.FolderName);
            if(key=="exclude"){if(!blocked.Contains(path,StringComparer.OrdinalIgnoreCase))blocked.Add(path);}
            else if(!roots.Any(r=>r.Path.Equals(path,StringComparison.OrdinalIgnoreCase)))roots.Add(new Root(path,"文献"));
            break;
        }
        case "storage":
            if(roots.Any(r=>r.Path==Storage))roots.RemoveAll(r=>r.Path==Storage);
            else if(Directory.Exists(Guard.Local(Storage))&&Consent("只读索引本机 Zotero 附件目录。"))roots.Add(new Root(Storage,"Zotero"));
            break;
        case "restore":blocked.RemoveAt(i);break;
        case "remove":roots.RemoveAt(i);break;
        case "toggle":m.Scan=!m.Scan;m.Save(scopeId);break;
        case "":case "rescan":break;
        default:throw new InvalidDataException();
        }
        if(key!=""&&key!="network"){
            var old=state.Roots;var oldBlock=state.Blocked.GetValueOrDefault(scopeId)??[];
            state.Roots=roots;state.Blocked[scopeId]=blocked;
            try{state.Save();}catch{state.Roots=old;state.Blocked[scopeId]=oldBlock;throw;}
            scanning=true;
            try{
                await Task.Run(()=>lib.Refresh(roots.ToArray(),false,ct,state.Excluded,blocked:state.Omit()),ct);
                CategoryChoice.Restore(state,lib);revision++;
            }finally{scanning=false;}
        }
        return new {revision,automatic=m.Scan,online=m.Online,connected=System.Net.NetworkInformation.NetworkInterface.GetIsNetworkAvailable(),
            folders=roots.Select(r=>r.Path),excluded=blocked,status=scanning?"正在索引":"本机索引",hasStorage=!check&&Directory.Exists(Storage),storageBlocked=state.Excludes(Storage),storageEnabled=roots.Any(r=>r.Path==Storage)};
    }
    async Task<object> Workspace(string op,JsonElement q,CancellationToken ct){
        switch(op){
            case "zClass":return await MembershipAction(q,ct);
            case "wpsBridge78":return WpsAction(q);
            case "projectScope":return Guard.Hash("project-local-"+scopeId.ToString().ToUpperInvariant());
            case "projectHash":return Guard.Hash(q.Str("text"));
            case "readProjectBackup":case "readProjectWord":case "verifyResearchFile":case "saveMarkdown67":case "pickDocx78":case "exportDocx78":return await DocumentAction(op,q,ct);
            case "zPDF":case "projectExcerpts":case "pdfData67":case "pdfReader":return await ReadPdf(op,q,ct);
            case "original":case "center49":case "undo48":return await FilesAction(op,q,ct);
            case "reference":case "supplement":case "citation52":case "onlineSearch65":case "research47":case "searchTranslate83":return await Literature(op,q,ct);
            default:return await Settings(op,q,ct);
        }
    }
}
