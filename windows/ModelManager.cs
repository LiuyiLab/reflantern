using Microsoft.Win32;
using Microsoft.VisualBasic.FileIO;
namespace Muse;

sealed partial class StudyWindow {
    static readonly string[] ModelIds=["q4","q9","qwen","muse"];
    static string GroupId(string id)=>id switch{"muse"=>"gguf","q4" or "q9" or "qwen"=>id,_=>throw new InvalidDataException()};
    static string ModelName(string id)=>id switch{"q4"=>Engine.Small,"q9"=>Engine.Medium,"qwen"=>Engine.Qwen,"muse"=>Engine.Model,_=>throw new InvalidDataException()};
    Asset[] Assets(string id)=>Asset.Select(GroupId(id),id=="muse"&&state.Fast,state.Gpu);
    CancellationTokenSource? transfer;
    string downloading="",message="",method="";
    readonly HashSet<string> bad=[];
    bool retry;
    long done,total;
    object Progress()=>new {active=transfer!=null,modelId=downloading,percent=total==0?0:Math.Clamp(Interlocked.Read(ref done)*100/total,0,100),rate="",status=message,canRetry=retry};
    internal static bool Fits(Asset[] assets,string folder,bool offline=false){
        var needs=assets.GroupBy(a=>Path.GetPathRoot(a.Target(folder))!,StringComparer.OrdinalIgnoreCase);
        return needs.All(g=>new DriveInfo(g.Key).AvailableFreeSpace>=134217728L+g.Sum(a=>offline&&!File.Exists(a.Target(folder))?a.Bytes:a.Remaining(folder)));
    }
    object[] ModelRows()=>ModelIds.Select((id,i)=>{
        var files=Assets(id);
        var managed=files.Where(a=>a.Kind==GroupId(id)).ToArray();
        var vision=i>1;
        var active=engine.Ready&&engine.Active==ModelName(id);
        bool installed=!bad.Contains(id)&&Engine.Installed(GroupId(id),state.Folder,id=="muse"&&state.Fast,state.Gpu);
        bool corrupted=bad.Contains(id)||files.Any(a=>File.Exists(a.Target(state.Folder))&&new FileInfo(a.Target(state.Folder)).Length!=a.Bytes);
        bool partial=!installed&&managed.Any(a=>File.Exists(a.Target(state.Folder))||File.Exists(a.Target(state.Folder)+".part"));
        int minRamGB=i==0?8:i==1?12:20;
        return (object)new{id,label=ModelName(id),active,vision,installed,corrupted,partial,downloading=transfer!=null&&id==downloading,
            minRamGB,sizeText=$"{managed.Sum(a=>a.Bytes)/1e9:F2} GB",managedFiles=managed.Select(a=>a.Name),tasks=LibraryMode.Work.Take(vision?4:i==0?2:3),
            enoughSpace=Fits(files,state.Folder),canRun=GC.GetGCMemoryInfo().TotalAvailableMemoryBytes>=minRamGB*1073741824L,
            status=corrupted?"corrupted":installed?"installed":partial?"partial":"missing",issue=corrupted?"文件未通过校验，请检查权重和共享引擎。":""};
    }).ToArray();
    async Task Download(string id,string how,string? source,CancellationTokenSource owner){
        var folder=state.Folder;var assets=Assets(id);total=assets.Sum(x=>x.Bytes);
        Interlocked.Exchange(ref done,assets.Sum(a=>a.Bytes-a.Remaining(folder)));
        try{
            foreach(var file in assets){
                message="正在核验或安装 "+file.Name;
                if(source!=null)await file.InstallLocal(source,folder,owner.Token);
                else await file.Fetch(folder,n=>Interlocked.Add(ref done,n),owner.Token);
            }
            message="已完成安装和摘要校验。";bad.Remove(id);
        }catch(OperationCanceledException){message="已暂停，保留可续传部分。";retry=true;}
        catch{message="未通过下载或文件核验，请检查磁盘、共享引擎和下载源。";retry=true;}
        finally{owner.Dispose();transfer=null;}
    }
    async Task<object> Models(string op,JsonElement q,CancellationToken ct){
        if(op=="modelStatus")return Options();
        var id=q.Str("model");var how=q.Str("how");
        if(op=="modelCancel"){
            if(id==downloading)transfer?.Cancel();
            return Options();
        }
        if(transfer!=null||engine.InStudy)throw new DeskError("请等待当前模型任务结束。");
        if(op is "chooseModelDir67" or "resetModelDir67"){
            if(engine.Ready)throw new DeskError("请先释放运行中的模型。");
            string folder=new Store().Folder;
            if(op=="chooseModelDir67"){
                var dlg=new OpenFolderDialog{Title="选择模型目录，已有文件不移动"};
                if(dlg.ShowDialog(this)!=true)throw new OperationCanceledException();
                folder=Guard.Local(dlg.FolderName);
            }
            if(Guard.Inside(Store.Home,folder)||state.Roots.Any(r=>Guard.Inside(r.Path,folder)))throw new DeskError("模型请存放在应用数据和资料库之外。");
            var old=state.Folder;state.Folder=folder;
            try{state.Save();}catch{state.Folder=old;throw;}
            bad.Clear();message="";retry=false;return Options();
        }
        if(op=="modelRetry"&&retry){id=downloading;how=method;op="modelDownload";}
        if(op is "compact" or "removeCompact"){id=q.Str("choice");op=op=="compact"?"modelDownload":"modelRemove";}
        var files=Assets(id);var label=ModelName(id);
        if(op=="modelVerify"){
            bool success=true;
            foreach(var a in files)if(!File.Exists(a.Target(state.Folder))||!await a.Valid(a.Target(state.Folder),ct))success=false;
            if(success)bad.Remove(id);else bad.Add(id);
            return new {installed=success,label,issue=success?"":"模型或引擎摘要不匹配。"};
        }
        if(op=="modelRemove"){
            if(engine.Ready&&engine.Active==label)throw new DeskError("请先释放正在使用的模型。");
            var paths=Asset.All.Where(a=>a.Kind==GroupId(id)).SelectMany(a=>new[]{a.Target(state.Folder),Guard.Local(a.Target(state.Folder)+".part")}).Where(File.Exists).ToArray();
            if(paths.Length==0)throw new DeskError("没有可移除的受管权重。");
            if(!Consent("仅将 "+label+" 的下列受管文件移入回收站，之后使用需还原或重新下载。共享引擎保留。\n"+string.Join("\n",paths)))throw new OperationCanceledException();
            foreach(var path in paths)FileSystem.DeleteFile(Guard.Local(path),UIOption.OnlyErrorDialogs,RecycleOption.SendToRecycleBin,UICancelOption.ThrowException);
            retry=false;message="";bad.Remove(id);return Options();
        }
        if(op!="modelDownload"||how is not ("offline" or "download"))throw new InvalidDataException();
        if(!Fits(files,state.Folder,how=="offline"))throw new DeskError("磁盘可用空间不足。");
        string? source=null;
        if(how=="offline"){
            var d=new OpenFolderDialog{Title="选择原名权重和引擎压缩包所在的文件夹"};
            if(d.ShowDialog(this)!=true)throw new OperationCanceledException();
            source=Guard.Local(d.FolderName);
        }else if(!Consent("从 Hugging Face 和 GitHub 下载 "+label+" 及运行组件？请确认许可和流量。"))throw new OperationCanceledException();
        transfer=CancellationTokenSource.CreateLinkedTokenSource(ct);downloading=id;method=how;retry=false;
        _=Download(id,how,source,transfer);return Options();
    }
}
