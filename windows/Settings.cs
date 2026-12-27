namespace Muse;
sealed partial class StudyWindow {
    string lastService="";
    object FullOptions(LibraryMode m){
        var profiles=m.All.Select(p=>{
            var u=m.Statistics.GetValueOrDefault(p.Account)??new();
            return new {id=p.Id,name=p.Name,model=p.Model,address=p.Address,policy=p.Policy,enabled=p.Enabled,priority=p.Priority,tasks=p.Tasks,vision=p.Vision,
                savedKey=p.Saved(scopeId),autoApprove=m.Grants.ContainsKey(p.Id),probe58=u.Verified>0?"passed":u.Verified<0?"failed":"",probeTime58=Math.Abs(u.Verified),
                usage77=new {balanceText=u.Balance,balanceSupported=Api.Balance(p)!=null,totalTokens=u.Tokens,calls=u.Calls}};
        }).ToArray();
        var routes=LibraryMode.Work.ToDictionary(t=>t,t=>{
            var (auto,selected)=m.Plan(scopeId,t);
            return new {kind=state.HasPrivate()?"privateLocal":!m.External(t)?m.Choice=="off"?"off":"local":selected.Length==0?"missing":auto?"auto":"confirm",ids=selected.Select(p=>p.Id)};
        });
        bool Has(string group)=>Engine.Installed(group,state.Folder,group=="gguf"&&state.Fast,state.Gpu);
        return new {name=state.ActiveName,policy=m.Policy,address=m.Address,remoteModel=m.RemoteModel,mcp=m.Mcp,mcpBin74=Environment.ProcessPath,
            zSource=m.ZSource,choice=m.Choice,idle=m.Idle,links=m.Links,state=engine.Ready?engine.Active:"本机 · 按需加载",
            strategy=m.Strategy,q4=Has("q4"),q9=Has("q9"),qwen=Has("qwen"),muse=Has("gguf"),big=Has("gguf")||Has("qwen"),
            models57=ModelRows(),download57=Progress(),modelDir67=state.Folder,modelDirCustom67=state.Folder!=new Store().Folder,
            taskRoutes57=m.Routes,routeSummary59=routes,profiles57=profiles,autoAuthorize57=m.Grants.Count!=0,authorizedTasks57=m.Grants.Values.SelectMany(g=>g.Tasks).Distinct(),
            autoMask57=m.Mask,lastService57=lastService,modelShare48=!m.Locked&&!state.HasPrivate(),public48=!m.Locked};
    }
    async Task<object> Settings(string op,JsonElement q,CancellationToken ct){
        if(op.StartsWith("model")||op is "chooseModelDir67" or "resetModelDir67" or "compact" or "removeCompact")return await Models(op,q,ct);
        var m=LibraryMode.Load(scopeId);string F(string k)=>q.Str(k);
        var id=F("profileId");var existing=m.All.Find(p=>p.Id==id);
        Provider Current()=>existing??throw new DeskError("请重新选择配置。");
        if(state.HasPrivate()&&(op is "verify56" or "verifyProfile57" or "remote" or "authorizeAuto57" or "checkBalance77"||
            op=="preferences"&&(F("strategy")!="local"||q.Flag("mcp"))))throw new DeskError("本库含私密资料，已暂停外部模型和 MCP 共享。");
        if(m.Locked)throw new DeskError("原设置不可读，已暂停写入及外发。");
        void Check(){
            ct.ThrowIfCancellationRequested();
            if(scopeId!=state.ActiveId)throw new DeskError("当前库已改变。");
        }
        void Replace(Provider p,string key){
            if(!p.Valid())throw new DeskError("请核对名称、完整地址、模型、优先级和任务能力。");
            var prior=m.All.Find(x=>x.Id==p.Id);
            if(prior!=null)m.All[m.All.IndexOf(prior)]=p;
            else if(m.All.Count<50)m.All.Add(p);
            else throw new DeskError("每个库最多 50 个配置。");
            m.Grants.Remove(p.Id);
            if(key!=""||prior?.Account!=p.Account)m.Statistics.Remove(p.Account);
            // Invalidate grants on disk before changing a credential, even if the vault write fails.
            m.Save(scopeId);
            if(prior!=null&&prior.Identity(scopeId)!=p.Identity(scopeId)&&prior.Saved(scopeId))prior.Forget(scopeId);
            if(key!="")p.StoreKey(scopeId,key);
        }
        switch(op){
        case "preferences":{
            var choice=F("choice");var strategy=F("strategy");var policy=F("policy");
            var idle=q.GetProperty("idle").GetInt32();
            if(choice is not ("off" or "auto" or "q4" or "q9")||strategy is not ("api" or "smart" or "local")||policy is not ("cloud" or "lan" or "local")||
                idle is not (1 or 5 or 15 or 30)||strategy=="smart"&&choice=="off"||strategy!="local"&&policy=="local")throw new InvalidDataException();
            if(m.Choice!=choice||strategy=="api"){if(engine.InStudy)throw new DeskError("请等当前任务完成。");engine.Stop();}
            if(policy!=m.Policy||strategy!=m.Strategy||policy=="local"||strategy=="local")m.Grants.Clear();
            m.Policy=policy;m.Strategy=strategy;m.Idle=idle;m.Choice=choice;
            m.Address=policy=="local"?"":F("address");m.RemoteModel=policy=="local"?"":F("remoteModel");
            m.Mcp=policy=="cloud"&&q.Flag("mcp");
            if(policy!="local"){
                var matches=m.All.Where(p=>p.Address==m.Address&&p.Policy==policy&&p.Model==m.RemoteModel).ToArray();
                if(m.All.Count==0||F("saveKey55")!=""){
                    if(matches.Length>1)throw new DeskError("同址有多个账号，请从独立配置修改密钥。");
                    Replace(matches.FirstOrDefault()??new("p-"+Guid.NewGuid().ToString("N"),m.RemoteModel,policy,m.Address,m.RemoteModel,true,10,["chat","analysis","translation"],false),F("saveKey55"));
                }
                if(!m.All.Any(m.Permits))throw new DeskError("请先启用本库权限范围内的接口。");
            }
            break;
        }
        case "saveProfile57":{
            var p=new Provider(id==""?"p-"+Guid.NewGuid().ToString("N"):Current().Id,F("name"),F("policy"),F("address"),F("model"),q.Flag("enabled"),q.GetProperty("priority").GetInt32(),q.Strings("tasks"),q.Flag("vision"));
            Replace(p,F("saveKey57"));
            if(q.Flag("afterProbe83")&&lastProbe==(p.Address,p.Model,Guard.Hash(F("saveKey57")))){
                m.Statistics[p.Account]=new(Verified:DateTimeOffset.UtcNow.ToUnixTimeSeconds());lastProbe=default;
            }
            break;
        }
        case "quickToggle75":
            if(F("kind")=="local"){
                if(engine.InStudy)throw new DeskError("请等当前任务完成。");
                m.Choice=m.Choice=="off"?"auto":"off";if(m.Choice=="off")engine.Stop();
            }else Replace(Current() with{Enabled=!Current().Enabled},"");
            break;
        case "forgetKey55":case "forgetProfileKey57":case "deleteProfile57":{
            var p=op=="forgetKey55"?m.All.Single(x=>x.Policy==F("policy")&&x.Address==F("address")):Current();
            m.Grants.Remove(p.Id);m.Statistics.Remove(p.Account);
            if(op=="deleteProfile57"){
                m.All.Remove(p);
                foreach(var t in m.Routes.Keys.Where(t=>m.Routes[t]==p.Id).ToArray())m.Routes[t]="local";
                if(!m.All.Any(m.Permits)){m.Policy=m.Strategy="local";m.Mcp=false;m.Address=m.RemoteModel="";m.Grants.Clear();}
            }
            m.Save(scopeId);if(p.Saved(scopeId))p.Forget(scopeId);break;
        }
        case "saveRouting57":{
            var next=q.GetProperty("taskRoutes").Deserialize<Dictionary<string,string>>()!;
            if(next.Any(k=>!LibraryMode.Work.Contains(k.Key)||k.Value is not ("auto" or "local")&&!m.All.Any(p=>p.Id==k.Value&&p.Supports(k.Key))))throw new InvalidDataException();
            m.Routes=next;m.Grants.Clear();m.Mask=q.Flag("autoMask");break;
        }
        case "authorizeAuto57":{
            var tasks=q.Strings("tasks");var profiles=q.Strings("profileIds").Select(pid=>m.All.Single(x=>x.Id==pid)).ToArray();
            if(tasks.Length==0||profiles.Length==0||tasks.Any(t=>!m.External(t)||!profiles.Any(p=>p.Supports(t)))||
                profiles.Any(p=>!m.Permits(p)||!tasks.Any(p.Supports)||p.Policy=="cloud"&&!p.Saved(scopeId)))throw new DeskError("请先保存适用的任务、服务及密钥，选中的每项任务必须有可用接口。");
            var details=string.Join("\n",profiles.Select(p=>p.Name+" · "+p.Model+" · "+p.Address+"\n"+string.Join("、",tasks.Where(p.Supports))));
            if(!Consent("允许以下服务按指定任务自动接收本库内容，不再逐次确认？服务可能记录内容并计费。图片不会自动脱敏。仅拒绝或限流可自动切换。MCP 和文献检索单独授权。\n"+details+(q.Flag("autoMask")?"\n尝试遮盖邮箱及长号码。":"\n不遮盖文字。")))throw new OperationCanceledException();
            m.Mask=q.Flag("autoMask");m.Grants=profiles.ToDictionary(p=>p.Id,p=>new Grant(p.Stamp(scopeId),tasks.Where(p.Supports).ToArray()));break;
        }
        case "revokeAuto57":m.Grants.Clear();break;
        case "unlockProfile58":return Current().Key(scopeId)!="";
        case "verify56":case "verifyProfile57":case "remote":{
            bool probe=op!="remote";
            var model=op=="verifyProfile57"?F("model"):F("remoteModel");
            var p=new Provider("legacy","单次验证",F("policy"),F("address"),model,true,1,["chat"],false);
            if(!p.Valid())throw new DeskError("请核对服务地址和模型。");
            if(id!="")existing=Current();
            if(existing!=null&&(existing.Address!=p.Address||existing.Policy!=p.Policy||existing.Model!=model))existing=null;
            if(!probe){
                existing??=id==""?m.All.SingleOrDefault(v=>v.Address==p.Address&&v.Policy==p.Policy&&v.Model==model):null;
                if(existing==null||!m.Permits(existing))throw new DeskError("本库未启用该接口。");
                p=existing;
            }
            var key=F(probe?"testKey56":"secret");
            if(key==""&&existing!=null)key=existing.Key(scopeId);
            if(key==""&&p.Policy=="cloud")throw new DeskError("未找到匹配的密钥。");
            var text=probe?"请只回复 OK":F("text");
            if(!probe&&(text.Length is 0 or >6000||!Confirm(p.Endpoint(),text)))throw new OperationCanceledException();
            Check();
            if(m.Revision()!=LibraryMode.Load(scopeId).Revision())throw new DeskError("授权已改变。");
            (int status,string text,long tokens) r;
            var stamp=existing?.Stamp(scopeId);
            bool Same()=>scopeId==state.ActiveId&&existing!=null&&existing.Stamp(scopeId)==stamp&&m.Revision()==LibraryMode.Load(scopeId).Revision();
            if(probe)lastProbe=default;
            try{
                r=await Api.Post(p,key,[new {role="user",content=text}],ct);Check();
                if(r.status!=200)throw new DeskError($"服务返回 HTTP {r.status}，未重发。");
            }catch{
                if(probe&&F("testKey56")==""&&Same()&&!ct.IsCancellationRequested)LibraryMode.Record(scopeId,existing!,failed:true);
                throw;
            }
            if(existing!=null&&!Same())throw new DeskError("配置已改变，请重新核对。");
            if(existing!=null&&F(probe?"testKey56":"secret")=="")LibraryMode.Record(scopeId,existing,r.tokens,verified:probe);
            if(probe){lastProbe=(p.Address,p.Model,Guard.Hash(key));return true;}
            return r.text;
        }
        case "apiGuide56":{
            var apply=q.Flag("apply59");
            string url=F("provider") switch{
                "ali"=>apply?"https://bailian.console.aliyun.com/cn-beijing/model/settings/api-key":"https://help.aliyun.com/zh/model-studio/get-api-key/",
                "deep"=>apply?"https://platform.deepseek.com/api_keys":"https://api-docs.deepseek.com/zh-cn/",
                "glm"=>apply?"https://bigmodel.cn/usercenter/proj-mgmt/apikeys":"https://docs.bigmodel.cn/cn/guide/start/quick-start",_=>throw new InvalidDataException()};
            Process.Start(new ProcessStartInfo(url){UseShellExecute=true});return true;
        }
        case "checkBalance77":{
            var p=Current();if(!m.Permits(p)||m.Strategy=="local"||p.Policy!="cloud")throw new DeskError("请先启用云端接口。");
            var balance=await Api.Query(p,scopeId,ct);Check();
            if(LibraryMode.Load(scopeId).Revision()!=m.Revision())throw new DeskError("授权已改变。");
            LibraryMode.Record(scopeId,p,balance:balance);return Options();
        }
        default:throw new InvalidDataException();
        }
        Check();m.Save(scopeId);return Options();
    }
    (string address,string model,string digest) lastProbe;
    async Task<string> Generate(string kind,string text,CancellationToken ct){
        if(text.Length is 0 or >32000||engine.InStudy)throw new DeskError("文本过长或模型忙，请稍后再试。");
        if(kind=="translation")text="请翻译成简体中文，只输出译文。保留数字、单位与文献编号。\n"+text;
        engine.InStudy=true;
        try{
            if(LibraryMode.Load(scopeId).External(kind))return await Api.Send(state,kind,text,[],Confirm,s=>{lastService=s;Title="卷中灯 reflantern · "+s;},ct);
            await engine.Route(state,Engine.Model,_=>{},ct);
            return await engine.Ask([new {role="user",content=text}],_=>{},ct,1800);
        }finally{engine.Touch();engine.InStudy=false;}
    }
}
