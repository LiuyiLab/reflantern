using Microsoft.Win32;
using Microsoft.VisualBasic.FileIO;
namespace Muse;
sealed record Operation(string key,string path,string to,string digest,long date,bool restored=false);
sealed partial class StudyWindow {
    string LocalData(string kind)=>Guard.Local(Path.Combine(Store.Home,kind,scopeId.ToString("N")+".json"));
    Dictionary<string,string> Folds()=>File.Exists(LocalData("Fold"))?JsonSerializer.Deserialize<Dictionary<string,string>>(File.ReadAllBytes(LocalData("Fold")))??throw new InvalidDataException():new();
    readonly Dictionary<string,Book> extraFiles=[];
    string preferred="",progress="";
    CancellationTokenSource? search;
    bool Protected(string file)=>Guard.Inside(Storage,file)||Regex.IsMatch(file,@"[\\/]zotero[\\/]storage[\\/]",RegexOptions.IgnoreCase)||state.Excludes(file)||Guard.Inside(Store.Home,file);
    static bool Show(string file,bool reveal){
        if(!Reader.Supported(file))throw new InvalidDataException();
        var info=reveal?new ProcessStartInfo("explorer.exe"){UseShellExecute=false}:new ProcessStartInfo(file){UseShellExecute=true};
        if(reveal)info.ArgumentList.Add("/select,"+file);
        Process.Start(info);return true;
    }
    async Task<object> FilesAction(string op,JsonElement q,CancellationToken ct){
        var action=q.Str("action");var ids=q.Strings("ids");
        if(op=="original")return Show(Source(q.Str("key")).File,q.Flag("reveal"));
        if(action=="progress")return progress;
        if(action=="stop"){search?.Cancel();return true;}
        if(search!=null||scanning)throw new DeskError("正在扫描，请稍后再试。");
        if(op=="undo48"){
            var folds=Folds();Guard.Write(LocalData("Fold"),"{}"u8.ToArray());return folds.Count;
        }
        if(action is "prefer" or "default"){
            if(action=="default")preferred="";
            else{var dlg=new OpenFolderDialog();if(dlg.ShowDialog(this)==true)preferred=Guard.Local(dlg.FolderName);}
            return true;
        }
        if(action is "list" or "hash" or "scan" or "folder" or "preview55"){
            if(action!="preview55")extraFiles.Clear();
            var roots=new List<string>();
            if(action is "scan" or "folder"){
                var d=new OpenFolderDialog{Title="选择扫描范围，目录内只读查重，不导入文件",Multiselect=true};
                if(d.ShowDialog(this)!=true)return false;
                roots.AddRange(d.FolderNames.Select(Guard.Local));
            }
            using var owner=CancellationTokenSource.CreateLinkedTokenSource(ct);search=owner;
            try{
                var rows=new List<object>();
                var all=records.ToDictionary();
                await Task.Run(async ()=>{
                    foreach(var dir in roots){
                        foreach(var file in Library.Files(dir).Where(f=>f.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase))){
                            owner.Token.ThrowIfCancellationRequested();
                            if(state.Excludes(file)||state.Excluded.Contains(file,StringComparer.OrdinalIgnoreCase)||lib.Books.ContainsKey(file)||Guard.Inside(Store.Home,file))continue;
                            var id="disk-"+Guard.Hash(file.ToUpperInvariant());
                            all[id]=extraFiles[id]=new Book(file,"",Library.Stamp(file),"",[]);
                        }
                    }
                    foreach(var (id,b) in all){
                        if(action=="preview55"&&!ids.Contains(id)||!b.File.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase))continue;
                        owner.Token.ThrowIfCancellationRequested();progress="已检查 "+rows.Count+" 份";
                        var file=Guard.Local(b.File);bool valid=Library.Current(b);var digest="";
                        if(valid&&action is not ("list" or "preview55")){
                            digest=await Reader.Hash(file,owner.Token);
                            valid=Library.Current(b)&&(b.Digest==""||b.Digest==digest);
                            if(extraFiles.ContainsKey(id))extraFiles[id]=b with{Digest=digest};
                        }
                        bool protect=Protected(file);
                        rows.Add(new{id,name=b.Title,parent=Path.GetDirectoryName(file),bytes=valid?new FileInfo(file).Length:0,digest,valid,@protected=protect,
                            kind=protect?"Zotero":extraFiles.ContainsKey(id)?"磁盘":"本库",preferred=preferred!=""&&Guard.Inside(preferred,file),notes=0});
                    }
                },owner.Token);
                if(action=="preview55")return rows;
                return new{rows,roots,preferred,merged=Folds().Count};
            }finally{search=null;}
        }
        Book Get(string id){
            if(!extraFiles.TryGetValue(id,out var b))return Source(id);
            if(!Library.Current(b)||state.Excludes(b.File))throw new DeskError("文件发生变化，请重新查重。");
            Guard.Local(b.File);return b;
        }
        var logFile=LocalData("FileHistory");
        var history=File.Exists(logFile)?JsonSerializer.Deserialize<List<Operation>>(File.ReadAllBytes(logFile))??throw new InvalidDataException():[];
        if(action=="history")return history.Select(r=>new{r.key,r.path,r.to,r.date,r.restored,available=!r.restored&&File.Exists(r.to)&&!File.Exists(r.path)});
        if(ids.Length is <1 or >10000||ids.Distinct().Count()!=ids.Length)throw new InvalidDataException();
        if(action=="restore"){
            var r=history.Single(x=>x.key==ids.Single()&&!x.restored);
            if(Protected(r.path)||Protected(r.to)||File.Exists(r.path)||await Reader.Hash(Guard.Local(r.to),ct)!=r.digest)throw new DeskError("文件已变化或目标存在，不能恢复。");
            if(!Consent("恢复到原位置？\n"+r.path))return false;
            File.Move(Guard.Local(r.to),Guard.Local(r.path));history[history.IndexOf(r)]=r with{restored=true};Guard.Write(logFile,JsonSerializer.SerializeToUtf8Bytes(history));return 1;
        }
        var books=ids.Select(Get).ToArray();
        if(action is "open" or "locate")return Show(books.Single().File,action=="locate");
        if(action=="zotero"){
            var keys=books.Select(b=>Path.GetFileName(Path.GetDirectoryName(b.File))!).ToArray();
            if(books.Any(b=>!Guard.Inside(Storage,b.File))||keys.Any(k=>!Regex.IsMatch(k,@"\A[A-Z0-9]{8}\z")))throw new InvalidDataException();
            foreach(var k in keys)Process.Start(new ProcessStartInfo("zotero://select/library/items/"+k){UseShellExecute=true});return true;
        }
        if(action=="protect"){
            if(!Consent("隔离选中文件并关闭当前库外发、检索联网、WPS 与 MCP 共享？保留原文件，旧聊天中的已有片段不会自动删除。"))return false;
            var mode=LibraryMode.Load(scopeId);mode.Policy=mode.Strategy="local";mode.Mcp=mode.Online=false;mode.Grants.Clear();mode.Save(scopeId);
            StopWps();
            state.PrivateFiles[scopeId]=(state.PrivateFiles.GetValueOrDefault(scopeId)??[]).Union(books.Select(b=>b.File),StringComparer.OrdinalIgnoreCase).ToList();state.Save();lib.HideBlocked(state);
            await Discover(JsonSerializer.SerializeToElement(new{key="rescan"}),ct);Catalog();return books.Length;
        }
        if(action is "fold" or "smart" or "trash"){
            var keep=q.Strings("keep");var move=action=="trash"?ids:action=="smart"?q.Strings("move"):[];
            if(keep.Length!=ids.Length||keep.Intersect(ids).Any()||move.Except(ids).Any())throw new InvalidDataException();
            var folds=Folds();
            var retained=keep.Select(Get).ToArray();
            if(!Consent($"合并或处理 {books.Length} 组副本，移入回收站 {move.Length} 份。请勿移除外部链接附件。\n"+string.Join("\n",move.Select(id=>Get(id).File))))return false;
            for(int i=0;i<books.Length;i++){
                var b=books[i];var other=retained[i];
                if(!b.File.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase)||!other.File.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase)||
                    b.File.Equals(other.File,StringComparison.OrdinalIgnoreCase)||b.Digest==""||await Reader.Hash(Guard.Local(b.File),ct)!=b.Digest||
                    await Reader.Hash(Guard.Local(other.File),ct)!=b.Digest)throw new DeskError("未确认相同副本，已停止。");
                if(move.Contains(ids[i])){
                    if(Protected(b.File))throw new DeskError("受保护文件不可移动。");
                    FileSystem.DeleteFile(b.File,UIOption.OnlyErrorDialogs,RecycleOption.SendToRecycleBin,UICancelOption.ThrowException);
                }else if(records.ContainsKey(ids[i])&&records.ContainsKey(keep[i]))folds[ids[i]]=keep[i];
            }
            Guard.Write(LocalData("Fold"),JsonSerializer.SerializeToUtf8Bytes(folds));return ids.Length;
        }
        if(action is not ("rename" or "archive"))throw new InvalidDataException();
        var names=q.Strings("names");var jobs=new List<Operation>();
        foreach(var (b,name) in books.Zip(names)){
            if(Protected(b.File)||!b.File.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase)||name.Length is 0 or >160||name.IndexOfAny(Path.GetInvalidFileNameChars())>=0||name.TrimEnd(' ','.')!=name)throw new DeskError("文件受保护或名称不合规。");
            var parent=Path.GetDirectoryName(b.File)!;
            var dest=Guard.Local(action=="archive"?Path.Combine(parent,name,b.Title):Path.Combine(parent,name.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase)?name:name+".pdf"));
            if(File.Exists(dest)||Protected(dest)||!Guard.Inside(parent,dest)||jobs.Any(j=>j.to.Equals(dest,StringComparison.OrdinalIgnoreCase)))throw new DeskError("目标已存在或受保护，未移动。");
            jobs.Add(new(Guid.NewGuid().ToString("N"),b.File,dest,b.Digest,DateTimeOffset.UtcNow.ToUnixTimeSeconds()));
        }
        if(jobs.Count!=books.Length||!Consent("以下操作实际改变文件路径，外部链接可能失效。请确认均非 Zotero 链接附件。\n"+string.Join("\n",jobs.Select(j=>j.path+" → "+j.to))))return false;
        foreach(var job in jobs){
            if(await Reader.Hash(Guard.Local(job.path),ct)!=job.digest)throw new DeskError("原件已变化，已停止。");
            Directory.CreateDirectory(Path.GetDirectoryName(job.to)!);
            history.Insert(0,job);Guard.Write(logFile,JsonSerializer.SerializeToUtf8Bytes(history));
            File.Move(job.path,Guard.Local(job.to));
        }
        return jobs.Count;
    }
}
