using System.Net.Http.Headers;
using System.Text.Json.Serialization;

namespace Muse;

sealed record Provider(string Id,string Name,string Policy,string Address,string Model,bool Enabled,int Priority,string[] Tasks,bool Vision){
    public LibraryMode Endpoint()=>new(){Address=Address,Policy=Policy,RemoteModel=Model};
    public bool Valid()=>Regex.IsMatch(Id,@"\A(?:legacy|p-[a-f0-9]{32})\z")&&Name.Length is >0 and <=120&&!Name.Any(char.IsControl)&&
        Priority is >=1 and <=9999&&Tasks.Length is >=1 and <=4&&Tasks.Distinct().Count()==Tasks.Length&&Tasks.All(LibraryMode.Work.Contains)&&Endpoint().Allowed();
    public bool Supports(string task)=>Enabled&&Valid()&&Tasks.Contains(task)&&(task!="vision"||Vision);
    public string Identity(Guid library)=>Guard.Hash(JsonSerializer.Serialize(new{library,Id,Policy,Address}));
    string KeyFile(Guid library)=>Path.Combine(Store.Home,"Secrets",Identity(library)+".bin");
    public bool Saved(Guid library)=>File.Exists(Guard.Local(KeyFile(library)));
    public string Key(Guid library){
        if(!Saved(library))return "";
        var bytes=ProtectedData.Unprotect(File.ReadAllBytes(Guard.Local(KeyFile(library))),Encoding.UTF8.GetBytes(Identity(library)),DataProtectionScope.CurrentUser);
        try{return Encoding.UTF8.GetString(bytes);}finally{CryptographicOperations.ZeroMemory(bytes);}
    }
    public void Forget(Guid library)=>File.Delete(Guard.Local(KeyFile(library)));
    public void StoreKey(Guid library,string value){
        if(!Valid()||!Address.StartsWith("https://")||value.Length is 0 or >1024||value.Any(c=>c<=32||c>=127))throw new DeskError("密钥只能保存到有效的 HTTPS 配置。");
        var bytes=Encoding.UTF8.GetBytes(value);
        try{Guard.Write(KeyFile(library),ProtectedData.Protect(bytes,Encoding.UTF8.GetBytes(Identity(library)),DataProtectionScope.CurrentUser));}
        finally{CryptographicOperations.ZeroMemory(bytes);}
    }
    public string Stamp(Guid scope)=>Guard.Hash(JsonSerializer.Serialize(new{scope,profile=this,key=Saved(scope)?Convert.ToHexString(SHA256.HashData(File.ReadAllBytes(Guard.Local(KeyFile(scope))))):""}));
    public string Account=>Guard.Hash(JsonSerializer.Serialize(new{Id,Policy,Address,Model}));
}
sealed record Grant(string Stamp,string[] Tasks);
sealed record Usage(long Tokens=0,long Calls=0,string Balance="",long Verified=0);
sealed partial class LibraryMode {
    public static readonly string[] Work=["chat","translation","analysis","vision"];
    public string Strategy {get;set;}="local";
    public List<Provider>? Profiles {get;set;}
    public Dictionary<string,Grant> Grants {get;set;}=[];
    public Dictionary<string,string> Routes {get;set;}=[];
    public Dictionary<string,Usage> Statistics {get;set;}=[];
    public bool Mask {get;set;}=true;
    public bool Online {get;set;}
    public bool Scan {get;set;}=true;
    [JsonIgnore]public bool Locked {get;set;}
    [JsonIgnore]public List<Provider> All=>Profiles??=[];
    public void Migrate(Guid scope){
        if(Profiles==null){
            Profiles=[];Grants.Clear();Routes.Clear();
            if(Allowed()){
                All.Add(new("legacy","原有接口",Policy,Address,RemoteModel,true,10,["chat","translation","analysis"],false));
                Strategy="local"; // preserve the previous manual-only service
            }
        }
        if(All.Any(p=>!p.Valid())||All.DistinctBy(p=>p.Id).Count()!=All.Count||Policy is not ("cloud" or "lan" or "local")||Strategy is not ("api" or "smart" or "local"))throw new InvalidDataException();
        foreach(var id in Grants.Keys.ToArray()){
            if(All.Find(p=>p.Id==id&&p.Enabled) is not {} p||p.Stamp(scope)!=Grants[id].Stamp)Grants.Remove(id);
        }
        if(Policy=="local")Grants.Clear();
    }
    public bool External(string task)=>!Locked&&Work.Contains(task)&&Policy!="local"&&Strategy!="local"&&Routes.GetValueOrDefault(task,"auto") switch{
        "local"=>false,"auto"=>Strategy=="api"||task is "analysis" or "vision",_=>true};
    public bool Permits(Provider p)=>!Locked&&p.Enabled&&(Policy=="cloud"||Policy==p.Policy)&&Policy!="local";
    public (bool automatic,Provider[] providers) Plan(Guid scope,string task){
        if(!External(task))return(false,[]);
        var candidates=All.Where(p=>Permits(p)&&p.Supports(task)).OrderByDescending(p=>p.Id==Routes.GetValueOrDefault(task)).ThenBy(p=>p.Priority).ToArray();
        var auto=candidates.Where(p=>Grants.TryGetValue(p.Id,out var g)&&g.Tasks.Contains(task)&&g.Stamp==p.Stamp(scope)).ToArray();
        return auto.Length!=0?(true,auto):(false,candidates.Take(1).ToArray());
    }
    public static string MaskText(string value)=>Regex.Replace(value,@"[\w.+-]+@[\w.-]+\.[\w-]+|\d{7,}[Xx]?","[已遮盖]");
    public static bool Rejected(int status)=>status is 401 or 402 or 403 or 429;
    public string Revision()=>Guard.Hash(JsonSerializer.Serialize(new{Policy,Strategy,Profiles,Grants,Routes,Mask}));
    public static void Record(Guid scope,Provider p,long tokens=0,string? balance=null,bool verified=false,bool failed=false){
        var m=Load(scope);
        if(m.Locked||m.All.All(v=>v.Account!=p.Account))return;
        var u=m.Statistics.GetValueOrDefault(p.Account)??new();
        m.Statistics[p.Account]=u with{Calls=u.Calls+(balance==null?1:0),Tokens=u.Tokens+Math.Max(0,tokens),Balance=balance??u.Balance,Verified=failed?-DateTimeOffset.UtcNow.ToUnixTimeSeconds():verified?DateTimeOffset.UtcNow.ToUnixTimeSeconds():u.Verified};
        m.Save(scope);
    }
}
static class Api {
    internal static readonly HttpClient Client=new(new HttpClientHandler{UseCookies=false,UseProxy=false,AllowAutoRedirect=false}){
        Timeout=TimeSpan.FromSeconds(90),MaxResponseContentBufferSize=4000000
    };
    internal static async Task<(int status,string text,long tokens)> Post(Provider p,string key,object[] messages,CancellationToken ct,HttpClient? client=null){
        using var r=p.Endpoint().Request("probe",key);
        var json=JsonSerializer.Serialize(new{model=p.Model,messages,stream=false});
        if(json.Length>16000000)throw new DeskError("本次资料超出发送上限，请缩小范围。");
        r.Content!.Dispose();r.Content=new StringContent(json,Encoding.UTF8,"application/json");
        using var res=await (client??Client).SendAsync(r,ct);
        if((int)res.StatusCode!=200)return ((int)res.StatusCode,"",0);
        using var d=JsonDocument.Parse(await res.Content.ReadAsByteArrayAsync(ct));var root=d.RootElement;
        var result=root.GetProperty("choices")[0].GetProperty("message").Str("content");
        if(string.IsNullOrWhiteSpace(result))throw new DeskError("服务没有返回有效文字，未重发。");
        return (200,result,root.TryGetProperty("usage",out var usage)&&usage.ValueKind==JsonValueKind.Object&&usage.TryGetProperty("total_tokens",out var total)&&total.TryGetInt64(out var t)?t:0);
    }
    public static async Task<string> Send(Store db,string task,string text,List<string> images,Func<LibraryMode,string,bool> confirm,Action<string> status,CancellationToken ct,HttpClient? client=null){
        if(db.HasPrivate())throw new DeskError("本库登记了私密资料，外发已暂停。");
        var scope=db.ActiveId;var mode=LibraryMode.Load(scope);var plan=mode.Plan(scope,task);
        var revision=mode.Revision();
        if(images.Count>0&&task!="vision")throw new InvalidDataException();
        if(plan.automatic&&mode.Mask)text=LibraryMode.MaskText(text);
        foreach(var p in plan.providers){
            ct.ThrowIfCancellationRequested();
            string key;
            try{key=p.Key(scope);}catch(CryptographicException) when(plan.automatic){continue;}
            if(key==""&&p.Policy=="cloud"){if(plan.automatic)continue;throw new DeskError("请先保存该服务的密钥。");}
            if(!plan.automatic&&!confirm(p.Endpoint(),(images.Count==0?"":$"含 {images.Count} 张图片或视频帧，无法自动遮盖画面。\n")+text))throw new OperationCanceledException();
            if(db.HasPrivate()||db.ActiveId!=scope||LibraryMode.Load(scope).Revision()!=revision)throw new DeskError("本库授权已变更，请重新确认。");
            status("本次使用 "+p.Name+" · "+p.Model);
            object content=text;
            if(images.Count>0){
                var parts=images.Select(url=>(object)new {type="image_url",image_url=new {url}}).ToList();
                parts.Add(new {type="text",text});content=parts;
            }
            var r=await Post(p,key,[new {role="user",content}],ct,client);
            if(plan.automatic&&LibraryMode.Rejected(r.status))continue;
            if(r.status!=200)throw new DeskError($"服务返回 HTTP {r.status}，未重发。");
            if(db.HasPrivate()||db.ActiveId!=scope||LibraryMode.Load(scope).Revision()!=revision)throw new DeskError("请求已发送，授权发生变化，未重发。");
            LibraryMode.Record(scope,p,r.tokens);return r.text;
        }
        throw new DeskError("没有可用的已授权服务，请检查任务、密钥、额度与权限。");
    }
    public static string? Balance(Provider p)=>new Uri(p.Address).Host switch{
        "api.deepseek.com"=>"https://api.deepseek.com/user/balance",
        "api.moonshot.cn" or "api.moonshot.ai"=>$"https://{new Uri(p.Address).Host}/v1/users/me/balance",
        "api.siliconflow.cn" or "api.siliconflow.com"=>$"https://{new Uri(p.Address).Host}/v1/user/info",
        "openrouter.ai"=>"https://openrouter.ai/api/v1/auth/key",_=>null};
    public static async Task<string> Query(Provider p,Guid scope,CancellationToken ct){
        var url=Balance(p)??throw new InvalidDataException();
        var key=p.Key(scope);if(key=="")throw new DeskError("请先保存密钥。");
        using var msg=new HttpRequestMessage(HttpMethod.Get,url);
        msg.Headers.Authorization=new AuthenticationHeaderValue("Bearer",key);
        using var r=await Client.SendAsync(msg,ct);
        r.EnsureSuccessStatusCode();
        using var json=JsonDocument.Parse(await r.Content.ReadAsByteArrayAsync(ct));
        var obj=json.RootElement;
        if(obj.TryGetProperty("balance_infos",out var values))return string.Join(" / ",values.EnumerateArray().Select(x=>x.GetProperty("total_balance")+" "+x.Str("currency")));
        var data=obj.GetProperty("data");
        foreach(var field in new[]{"available_balance","totalBalance","balance","limit_remaining"})
            if(data.TryGetProperty(field,out var n)&&n.ValueKind is JsonValueKind.Number or JsonValueKind.String)return n.ToString();
        throw new DeskError("未能读取可用余额。");
    }
}
