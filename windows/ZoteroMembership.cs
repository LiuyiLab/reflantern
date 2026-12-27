namespace Muse;
sealed partial class StudyWindow {
    internal record Membership(string Key,int Version,string[] Before,string[] After);
    sealed record Revision(string Server,Membership[] Changes);
    static bool ValidKey(string key)=>Regex.IsMatch(key,@"\A[A-Z0-9]{8}\z");
    internal static Membership[] PlanZotero(JsonElement rows,bool replace){
        var changes=rows.EnumerateArray().Select(row=>{
            string key=row.Str("key"),target=row.Str("target");
            var before=row.Strings("before").Order(StringComparer.Ordinal).ToArray();
            string[] after=replace?[target]:before.Append(target).Distinct().Order(StringComparer.Ordinal).ToArray();
            int version=row.GetProperty("version").GetInt32();
            if(!ValidKey(key)||!ValidKey(target)||!before.All(ValidKey)||version<0||before.SequenceEqual(after))throw new InvalidDataException();
            return new Membership(key,version,before,after);
        }).ToArray();
        if(changes.Length is <1 or >50||changes.DistinctBy(c=>c.Key).Count()!=changes.Length)throw new InvalidDataException();
        return changes;
    }
    bool writingZotero;
    async Task<object> MembershipAction(JsonElement q,CancellationToken ct){
        var action=q.Str("action");var server=q.Str("server");
        if(check||writingZotero||!Regex.IsMatch(server,@"\A[a-zA-Z0-9_-]{1,128}\z")||action is not ("add" or "replace" or "undo"))throw new InvalidDataException();
        writingZotero=true;
        try{
            var undo=LocalData("ZoteroUndo");
            var change=action=="undo"?JsonSerializer.Deserialize<Revision>(File.ReadAllBytes(undo))!:new Revision(server,PlanZotero(q.GetProperty("changes"),action=="replace"));
            var items=change.Changes;
            if(change.Server!=server||items.Length is <1 or >50||items.Any(x=>!ValidKey(x.Key)||!x.Before.All(ValidKey)||!x.After.All(ValidKey)))throw new InvalidDataException();
            var remove=items.Count(x=>x.Before.Except(x.After).Any());
            if(!Consent($"写回 Zotero 个人库中的分类归属，共 {items.Length} 篇，其中 {remove} 篇将移除部分原分类。更改可能同步。不改附件或题录。建议在 Zotero 选择仅允许一次。"))return new{cancelled=true};
            var conflict=new DeskError("Zotero 归属或版本不一致，请刷新核对。没有自动重发。");
            async Task<JsonElement> Request(string path,object? value=null,string token="",int version=-1){
                if(state.ActiveId!=scopeId)throw conflict;
                using var r=new HttpRequestMessage(value==null?HttpMethod.Get:HttpMethod.Post,"http://127.0.0.1:23119/api/"+path);
                r.Headers.Add("Zotero-API-Version","3");r.Headers.Add("Zotero-Server-ID",server);
                if(value!=null)r.Content=new StringContent(JsonSerializer.Serialize(value),Encoding.UTF8,"application/json");
                if(value!=null&&path=="users/0/items"){
                    if(!Regex.IsMatch(token,@"\A[a-zA-Z0-9]{32}\z")||version<0)throw conflict;
                    r.Headers.Add("Zotero-API-Key",token);r.Headers.Add("If-Unmodified-Since-Version",version.ToString());
                }
                using var response=await Local.SendAsync(r,ct);
                if((int)response.StatusCode!=200||!response.Headers.TryGetValues("Zotero-Server-ID",out var h)||h.Single()!=server)throw conflict;
                return JsonSerializer.Deserialize<JsonElement>(await response.Content.ReadAsByteArrayAsync(ct));
            }
            async Task<Dictionary<string,(int version,string[] groups)>> Read(){
                var data=await Request("users/0/items?itemKey="+string.Join(",",items.Select(c=>c.Key))+"&limit=50");
                var rows=new Dictionary<string,(int,string[])>();
                foreach(var entry in data.EnumerateArray()){
                    var d=entry.GetProperty("data");
                    if(d.Str("itemType") is "" or "attachment" or "annotation" or "note"||d.TryGetProperty("parentItem",out _)||d.TryGetProperty("deleted",out var deleted)&&deleted.ToString()!="0")continue;
                    rows.Add(entry.Str("key"),(entry.GetProperty("version").GetInt32(),d.Strings("collections").Order(StringComparer.Ordinal).ToArray()));
                }
                return rows;
            }
            async Task<int> Check(){
                int version=-1;var groups=new HashSet<string>();
                for(int start=0;start<=50000;start+=100){
                    var data=await ZPage("collections",start,ct,server);
                    if(!int.TryParse(data.Str("version"),out int v)||v<0||version>=0&&v!=version)throw conflict;
                    version=v;
                    var collections=data.GetProperty("rows");
                    foreach(var entry in collections.EnumerateArray())groups.Add(entry.Str("key"));
                    if(collections.GetArrayLength()<100)break;
                }
                var rows=await Read();
                if(items.Any(c=>!rows.TryGetValue(c.Key,out var row)||row.version!=c.Version||!row.groups.SequenceEqual(c.Before)||!c.After.All(groups.Contains)))throw conflict;
                return version;
            }
            await Check();
            var auth=await Request("local/authorize",new{appName="卷中灯 reflantern"});
            int revision=await Check();
            Guard.Write(Path.Combine(Store.Home,"ZoteroHistory",scopeId.ToString("N"),Guid.NewGuid().ToString("N")+".json"),JsonSerializer.SerializeToUtf8Bytes(change));
            var result=await Request("users/0/items",items.Select(c=>new{key=c.Key,version=c.Version,collections=c.After}),auth.Str("key"),revision);
            var current=await Read();var reverse=new List<Membership>();
            foreach(var (c,i) in items.Select((c,i)=>(c,i))){
                if(current.TryGetValue(c.Key,out var row)&&row.version>c.Version&&row.groups.SequenceEqual(c.After)&&
                  result.GetProperty("successful").TryGetProperty(i.ToString(),out var ok)&&ok.Str("key")==c.Key&&ok.GetProperty("version").GetInt32()==row.version)
                    reverse.Add(new(c.Key,row.version,c.After,c.Before));
            }
            if(reverse.Count>0)Guard.Write(undo,JsonSerializer.SerializeToUtf8Bytes(new Revision(server,reverse.ToArray())));
            return new{count=reverse.Count,total=items.Length};
        }finally{writingZotero=false;}
    }
}
