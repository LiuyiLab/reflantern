using Microsoft.Win32;
using System.Net.Http.Headers;
namespace Muse;

sealed partial class LibraryMode {
    public string Policy {get;set;}="local";
    public string Address {get;set;}="";
    public string RemoteModel {get;set;}="";
    public string ZSource {get;set;}="off";
    public bool Mcp {get;set;}
    public string Choice {get;set;}="auto";
    public int Idle {get;set;}=5;
    public List<string[]> Links {get;set;}=[];
    public bool Compact=>Choice is "q4" or "q9";
    static string FileFor(Guid scope)=>Path.Combine(Store.Home,"Modes",scope.ToString("N")+".settings");
    public static LibraryMode Load(Guid scope){
        try{
            var m=JsonSerializer.Deserialize<LibraryMode>(File.ReadAllBytes(Guard.Local(FileFor(scope))))??new();
            m.Migrate(scope);return m;
        }
        catch(FileNotFoundException){return new();}
        catch(DirectoryNotFoundException){return new();}
        catch(Exception){return new(){Locked=true};}
    }
    public void Save(Guid scope){
        if(Locked)throw new DeskError("原配置损坏，已禁止外发及覆盖。");
        Guard.Write(FileFor(scope),JsonSerializer.SerializeToUtf8Bytes(this));
    }
    public bool Allowed(){
        if(Policy is not ("lan" or "cloud")||Address.Length>400||
            !Regex.IsMatch(RemoteModel,@"\A[A-Za-z0-9][A-Za-z0-9_./:+-]{0,119}\z"))return false;
        var match=Regex.Match(Address,@"\A(https?)://([A-Za-z0-9.-]+)(:[0-9]{1,5})?(/[a-zA-Z0-9_-]+)*/chat/completions\z");
        if(!match.Success||!Uri.TryCreate(Address,UriKind.Absolute,out var uri)||uri.Port<1)return false;
        var host=match.Groups[2].Value;
        if(Policy=="cloud")return uri.Scheme=="https"&&Regex.IsMatch(host,@"\.[A-Za-z]{2,63}$")&&uri.HostNameType==UriHostNameType.Dns;
        if(!System.Net.IPAddress.TryParse(host,out var ip)||ip.ToString()!=host)return false;
        var b=ip.GetAddressBytes();
        return b.Length==4&&(host=="127.0.0.1"||b[0]==10||(b[0]==172&&b[1]>=16&&b[1]<=31)||(b[0]==192&&b[1]==168));
    }
    public HttpRequestMessage Request(string text,string secret){
        if(!Allowed()||Encoding.UTF8.GetByteCount(text) is 0 or >24000||secret.Length>1024||
           secret.Any(c=>c<=32||c>=127)||(secret.Length>0&&!Address.StartsWith("https://")))throw new InvalidDataException();
        var json=JsonSerializer.Serialize(new {model=RemoteModel,messages=new[]{new{role="user",content=text}},stream=false});
        var r=new HttpRequestMessage(HttpMethod.Post,Address){Content=new StringContent(json,Encoding.UTF8,"application/json")};
        if(secret!="")r.Headers.Authorization=new AuthenticationHeaderValue("Bearer",secret);
        return r;
    }
}

sealed partial class StudyWindow {
    readonly Store state;
    readonly Guid scopeId;
    object Options(){
        var m=LibraryMode.Load(scopeId);
        return FullOptions(m);
    }
    bool Confirm(LibraryMode m,string text)=>ConfirmOnce(this,state.ActiveName,m,text);
    internal static bool ConfirmOnce(Window owner,string name,LibraryMode m,string text){
        var window=new Window{Title="仅向此服务发送一次？",Owner=owner,Width=610,Height=510,WindowStartupLocation=WindowStartupLocation.CenterOwner};
        var panel=new DockPanel{Margin=new Thickness(16)};
        window.Content=panel;
        var warning=new TextBlock{TextWrapping=TextWrapping.Wrap,Text="当前库："+name+"\n"+m.Address+"\n模型："+m.RemoteModel+
            (m.Address.StartsWith("http:")?"\nHTTP 为明文，局域网服务也可能转发。":"\n对方可能保留内容。请勿发送敏感信息。")};
        DockPanel.SetDock(warning,Dock.Top);panel.Children.Add(warning);
        var buttons=new StackPanel{Orientation=Orientation.Horizontal,HorizontalAlignment=HorizontalAlignment.Right};
        DockPanel.SetDock(buttons,Dock.Bottom);panel.Children.Add(buttons);
        buttons.Children.Add(new Button{Content="取消",IsCancel=true,IsDefault=true,Padding=new Thickness(12,6,12,6)});
        var yes=new Button{Content="确认发送一次",Padding=new Thickness(12,6,12,6)};
        yes.Click+=(_,_)=>window.DialogResult=true;buttons.Children.Add(yes);
        panel.Children.Add(new TextBox{Text=text,IsReadOnly=true,TextWrapping=TextWrapping.Wrap,VerticalScrollBarVisibility=ScrollBarVisibility.Auto,Margin=new Thickness(0,10,0,10)});
        return window.ShowDialog()==true;
    }
    async Task<object> ModeAction(string op,JsonElement req){
        string Field(string name)=>req.GetProperty(name).GetString()!;
        var m=LibraryMode.Load(scopeId);
        var ct=stop.Token;
        ct.ThrowIfCancellationRequested();
        switch(op){
          case "modes":return Options();
          case "zSource":
            if(Field("source") is not ("off" or "zot" or "both" or "local"))break;
            m.ZSource=Field("source");m.Save(scopeId);return Options();
          case "pair":{
            var a=Field("a");var b=Field("b");
            bool Valid(string id)=>records.ContainsKey(id)||references.ContainsKey(id)||onlineRows.ContainsKey(id)||Regex.IsMatch(id,@"\Az:[A-Z0-9]{8}\z");
            if(!Valid(a)||!Valid(b)||a==b)break;
            m.Links.RemoveAll(x=>x.Contains(a)&&x.Contains(b));
            if(req.GetProperty("add").GetBoolean())m.Links.Add([a,b]);
            m.Save(scopeId);return m.Links;
          }
          case "release":if(engine.InStudy)throw new DeskError("模型正在使用。");engine.Stop();return Options();
          default:return await Settings(op,req,ct);
        }
        throw new InvalidDataException();
    }
}
