using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using Microsoft.Win32;
using System.Reflection;
namespace Muse;

public partial class Shell {
    void StudyClick(object sender,RoutedEventArgs args){
        if(task!=null||selecting){Warn("请等待当前操作结束。");return;}
        string tab=(sender as FrameworkElement)?.Tag as string??"read";
        timer.Stop();
        try{new StudyWindow(lib,engine,false,db,tab){Owner=this}.ShowDialog();}
        finally{if(!preview)timer.Start();RenderLibrary();}
        Inspect();
    }
}

sealed partial class StudyWindow:Window {
    static readonly HttpClient Local=new(new HttpClientHandler{UseProxy=false,UseCookies=false,AllowAutoRedirect=false}){
        Timeout=TimeSpan.FromSeconds(15),MaxResponseContentBufferSize=24000000
    };
    readonly WebView2 view=new();
    readonly Library lib;
    readonly Engine engine;
    readonly Dictionary<string,Book> records=new();
    readonly CancellationTokenSource stop=new();
    readonly string profile=Path.Combine(Path.GetTempPath(),"GlimmerStudy-"+Guid.NewGuid().ToString("N"));
    readonly bool check;
    public bool Passed;
    public StudyWindow(Library library,Engine model,bool test=false,Store? store=null,string tab="read"){
        state=store??new Store();scopeId=state.ActiveId;
        lib=library;engine=model;check=test;
        if(test)state.Folder=Path.Combine(Store.Home,"fixture-models");
        Title="卷中灯 reflantern  /  文献图谱    ·    本库科研项目与批注保存在本机";
        Width=1110;Height=780;MinWidth=850;MinHeight=530;
        WindowStartupLocation=WindowStartupLocation.CenterOwner;
        Content=view;
        Loaded+=async (_,_)=>{
            try{
                view.CreationProperties=new CoreWebView2CreationProperties{UserDataFolder=profile,IsInPrivateModeEnabled=true};
                await view.EnsureCoreWebView2Async();
                var core=view.CoreWebView2;
                core.Settings.AreDevToolsEnabled=false;
                core.Settings.AreDefaultContextMenusEnabled=false;
                core.Settings.AreHostObjectsAllowed=false;
                core.Settings.IsPasswordAutosaveEnabled=false;
                core.Settings.IsGeneralAutofillEnabled=false;
                core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                bool initialDocument=true;
                core.NavigationStarting+=(_,a)=>{
                    a.Cancel=!initialDocument||a.Uri!="about:blank"&&!a.Uri.StartsWith("data:text/html",StringComparison.OrdinalIgnoreCase);
                    if(!a.Cancel)initialDocument=false;
                };
                core.NewWindowRequested+=(_,a)=>{
                    a.Handled=true;
                    var url=a.Uri;
                    if(a.IsUserInitiated&&SearchSite(url)&&!check){
                        Dispatcher.BeginInvoke(new Action(()=>{
                            if(stop.IsCancellationRequested||scopeId!=state.ActiveId||!Consent("将使用默认浏览器访问检索网站，并发送网址中的检索词。\n"+Uri.UnescapeDataString(url)))return;
                            try{Process.Start(new ProcessStartInfo(url){UseShellExecute=true});}
                            catch{MessageBox.Show(this,"浏览器未能打开。");}
                        }));
                    }
                };
                core.DownloadStarting+=(_,a)=>a.Cancel=true;
                core.PermissionRequested+=(_,a)=>a.State=CoreWebView2PermissionState.Deny;
                core.WebMessageReceived+=Receive;
                var html=Html().Replace("__INITIAL_TAB__",tab);
                if(check)html=html.Replace("<head>","<head><script>window.onerror=(m,u,l,c)=>window.winError=[m,l,c];window.onunhandledrejection=e=>window.winError=String(e.reason)</script>");
                view.NavigateToString(html);
                if(check){
                    File.AppendAllText("checks.txt","WebView2 opened"+Environment.NewLine);
                    for(int i=0;i<150&&!stop.IsCancellationRequested;i++){
                        await Task.Delay(100,stop.Token);
                        if(await core.ExecuteScriptAsync("document.body.dataset.readyWindows==='true' && Array.isArray(localRows) && !!config.name && !!desk.state && typeof researchFigure==='function' && typeof guidedReading==='function' && typeof workbook==='function'")=="true"){
                            const string renameCheck = @"(()=>{
                              list=[{id:'z:TEST1234',key:'TEST1234',title:'本机文献显示名测试',year:'2024'}];
                              rebuildGroups();checked.add(list[0].id);results();
                              $('rename84').click();$('applyNames84').click();return true
                            })()";
                            if(await core.ExecuteScriptAsync(renameCheck)!="true")break;
                            for(int t=0;t<50&&await core.ExecuteScriptAsync("!local48.busy")!="true";t++)await Task.Delay(100,stop.Token);
                            if(!ReadNames().TryGetValue("z:TEST1234",out var savedName)||savedName!="2024 － 本机文献显示名测试")break;
                            if(await core.ExecuteScriptAsync("checked.clear();list[0].title==='本机文献显示名测试' && $('list').innerText.includes('2024 － 本机文献显示名测试')")!="true")break;
                            const string smoke = @"(()=>{
                              const d=assemble({title:'Demo',parts:[{kind:'body',label:'1',text:'共纳入36名患者。第2周与对照组相比，步行功能差异不显著（P = 0.751）。因素甲促进因素乙。'}]});
                              const a=assemble({id:'alpha',title:'运动训练',parts:[{kind:'body',text:'脊髓损伤与神经元。'}]});
                              const b=assemble({id:'beta',title:'步行训练',parts:[{kind:'body',text:'脊髓损伤与步态。'}]});
                              list=[a,b].map(d=>({id:d.id,title:d.title,sample:d.parts[0].text.slice(0,240)}));rebuildGroups();tab='modes';render();
                              if(!document.getElementById('remoteBox').hidden || document.getElementById('policy').value!=='local')return false;
                              tab='library';render();
                              if(directory.byId.size!==2 || !document.querySelector('[data-link]') || !document.getElementById('whyList').textContent.includes('脊髓损伤'))return false;
                              docs.set(a.id,a);docs.set(b.id,b);active=a;tab='network';render();
                              if(!document.querySelector('[data-edge]'))return false;
                              document.querySelector('[data-node]').dispatchEvent(new MouseEvent('click'));
                              if(!document.querySelector('[data-back]'))return false;
                              active=a;tab='map';render();
                              return document.querySelectorAll('[data-symbol]').length===13 && plate(a,'studio').includes('神经元') &&
                                linkedReport([a,b],network([a,b]),0,0).includes('#r1') && d.observations.length===1 && d.links.length===1 &&
                                researchFigure(d,'outcomes').includes('0.751') && researchFigure(d,'design').includes('36') &&
                                researchFigure(d,'map').includes('因素乙') && coverageFigure([d]).includes('R001') &&
                                workbook(evidence([d])).size>5000;
                            })()";
                            Passed=await core.ExecuteScriptAsync(smoke)=="true";
                            if(Passed){
                                Directory.CreateDirectory("workspace-shots");
                                foreach(var panel in new[]{"overview","modes","writing","search"}){
                                    string probe="(()=>{tab='"+panel+"';render();return tab==='"+panel+"'&&document.body.scrollWidth<=innerWidth+2&&document.body.innerText.trim().length>40&&!window.winError})()";
                                    if(await core.ExecuteScriptAsync(probe)!="true"){Passed=false;break;}
                                    await Task.Delay(350,stop.Token);
                                    using var file=File.Create("workspace-shots/"+panel+".png");
                                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
                                    if(file.Length<3000){Passed=false;break;}
                                }
                            }
                            if(Passed)File.AppendAllText("checks.txt","PASS: WebView2 offline display names, original title, networks and export"+Environment.NewLine);
                            break;
                        }
                    }
                    if(!Passed)File.WriteAllText("study-error.txt",await core.ExecuteScriptAsync("JSON.stringify({tab:typeof tab,ready:document.body.dataset.readyWindows,info:document.getElementById('status')?.textContent,mode:typeof config,dialogs:document.querySelectorAll('dialog').length,err:window.winError})"));
                    Close();
                }
            }catch(Exception e){
                if(stop.IsCancellationRequested)return;
                if(check)File.WriteAllText("study-error.txt",e.GetType().Name);
                else MessageBox.Show("无法加载离线工作区。请检查 Microsoft Edge WebView2 运行时。","卷中灯 reflantern");
                Close();
            }
        };
        Closed+=(_,_)=>{
            StopWps();stop.Cancel();view.Dispose();
            try{Directory.Delete(profile,true);}catch(IOException){}catch(UnauthorizedAccessException){}
        };
    }
    internal static bool SearchSite(string value)=>value.Length<4096&&Uri.TryCreate(value,UriKind.Absolute,out var uri)&&uri.Scheme=="https"&&uri.IsDefaultPort&&uri.UserInfo==""&&
        uri.Host is "pubmed.ncbi.nlm.nih.gov" or "scholar.google.com" or "europepmc.org" or "kns.cnki.net" or "www.cnki.net" or "www.yiigle.com" or
        "med.wanfangdata.com.cn" or "qikan.cqvip.com" or "www.ncpssd.cn" or "xueshu.baidu.com" or "www.semanticscholar.org" or "www.cochranelibrary.com" or "search.crossref.org";
    static string Html(){
        string Resource(string name){
            using var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("Study."+name)!;
            using var reader=new StreamReader(stream);
            return reader.ReadToEnd();
        }
        var html=Resource("study.html");
        foreach(var stem in "core research figures atlas network studio workspace library overview citations desk trace synthesis process review ideas reading unified writing app".Split(' ')){
            var text=Resource(stem+".js");
            if(stem=="app")text=Resource("desktop.js")+"\n"+text;
            html=html.Replace("/*"+stem.ToUpperInvariant()+"*/",text);
        }
        return html.Replace("所有 Mac WPS","Windows WPS").Replace("⌘","Ctrl+").Replace("全盘扫描","选择范围扫描")
            .Replace("if(!/^[a-zA-Z0-9_-]{1,41}$/.test(id)", "if(/^[A-F0-9]{64}$/.test(id))return 'RL_'+id.slice(0,32); if(!/^[a-zA-Z0-9_-]{1,41}$/.test(id)")
            .Replace("登录钥匙串","Windows 用户加密存储").Replace("钥匙串","加密存储")
            .Replace("Spotlight","已授权目录").Replace("macOS","Windows").Replace("废纸篓","回收站")
            .Replace("点击「授权读取」可将该账号的旧版密钥迁移到加密存储并清理对应旧项，系统可能要求确认。","点击「授权读取」可核对该账号的本机密钥。");
    }
    internal static Uri Endpoint(string path,int start){
        if(start is <0 or >50000||!Regex.IsMatch(path,@"\A(?:collections|(?:collections/[A-Z0-9]{8}/)?items/top|items/[A-Z0-9]{8}/(?:children|fulltext))\z"))
            throw new InvalidDataException();
        var api=new Uri("http://127.0.0.1:23119/api/");
        var personal=new Uri(api,"users/0/");
        return new Uri(personal,$"{path}?limit=100&start={start}");
    }
    internal static async Task<JsonElement> ZPage(string path,int start,CancellationToken ct,string server="",string query="",int since=-1,bool versions=false){
        if(!Regex.IsMatch(server,@"\A[A-Za-z0-9_-]{0,128}\z")||query.Length>300||since< -1)throw new InvalidDataException();
        var url=Endpoint(path,start).AbsoluteUri;
        if(path=="items/top"){
            if(query!="")url+="&qmode=everything&q="+Uri.EscapeDataString(query);
            if(since>=0)url+="&since="+since;
            if(versions)url+="&format=versions";
        }
        using var get=new HttpRequestMessage(HttpMethod.Get,url);
        get.Headers.Add("Zotero-API-Version","3");
        if(server!="")get.Headers.Add("Zotero-Server-ID",server);
        using var response=await Local.SendAsync(get,ct);
        response.EnsureSuccessStatusCode();
        string Header(string name)=>response.Headers.TryGetValues(name,out var a)?a.FirstOrDefault()??"":"";
        string sid=Header("Zotero-Server-ID");
        if(server!=""&&sid!=server)throw new InvalidDataException();
        var rows=JsonSerializer.Deserialize<JsonElement>(await response.Content.ReadAsByteArrayAsync(ct));
        return JsonSerializer.SerializeToElement(new {rows,server=sid,version=Header("Last-Modified-Version"),client=Header("X-Zotero-Version")});
    }
    async void Receive(object? sender,CoreWebView2WebMessageReceivedEventArgs args){
        if(stop.IsCancellationRequested||args.Source!="about:blank")return;
        int id=0;
        object reply;
        try{
            using var msg=JsonDocument.Parse(args.WebMessageAsJson);
            var request=msg.RootElement;id=request.GetProperty("id").GetInt32();
            reply=new {id,value=await Handle(request)};
        }catch(OperationCanceledException){reply=new {id,error="请求超时或已取消"};}
        catch(DeskError e){reply=new {id,error=e.Message};}
        catch(Exception){reply=new {id,error="操作未完成，请检查本库授权、接口、模型或保存位置。不会自动切换到其他服务。"};}
        if(!stop.IsCancellationRequested)view.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(reply));
    }
    string NamesFile()=>Path.Combine(Store.Home,"DisplayNames",scopeId.ToString("N")+".json");
    Dictionary<string,string> ReadNames()=>Shelf.Read(scopeId,NamesFile()).GetValueOrDefault("displayNames84") is { ValueKind:JsonValueKind.Object } names ? names.Deserialize<Dictionary<string,string>>()! : new();
    async Task<object> Handle(JsonElement req){
        string Field(string name)=>req.GetProperty(name).GetString()!;
        var ct=stop.Token;
        if(state.ActiveId!=scopeId)throw new InvalidDataException();
        switch(Field("op")){
            case "zSource":case "modes":case "preferences":case "remote":case "pair":case "compact":case "release":
                return await ModeAction(Field("op"),req);
            case "deskLoad":return Shelf.Read(scopeId,NamesFile());
            case "deskPatch":{
                var result=Shelf.Patch(scopeId,NamesFile(),req);
                // Require fresh pairing if the visible bibliography or excerpt set changed.
                if(wps!=null&&req.GetProperty("patch").EnumerateObject().Any(p=>Shelf.Paper(p.Name)||p.Name is "customCorpus67" or "hideSuspect62"))StopWps();
                return result;
            }
            case "list":case "deskFiles":return await Browse(ct);
            case "deskAction":
                if(Field("key")!="chat")throw new InvalidDataException();
                _=Dispatcher.BeginInvoke(new Action(Close));return true;
            case "discovery":case "pickPapers":return await Discover(req,ct);
            case "read":{
                if(onlineRows.TryGetValue(Field("key"),out var full))return full.parts;
                if(references.ContainsKey(Field("key")))return new[]{new{label="本地题录",text=BibText(Field("key")),kind="abstract"}};
                var b=records[Field("key")];
                if(!Allowed(b)||!Library.Current(b))throw new InvalidDataException();
                return Library.Pieces(b).Select(p=>new {text=p.Text,label=$"第 {p.Page} 页",kind="body"}).ToArray();
            }
            case "zPage":{
                var page=await ZPage(Field("path"),req.GetProperty("start").GetInt32(),ct,Field("server"),Field("query"),req.GetProperty("since").GetInt32(),req.GetProperty("versions").GetBoolean());
                if(state.ActiveId!=scopeId)throw new InvalidDataException();
                return page;
            }
            case "jump":{
                string key=Field("key");int page=req.GetProperty("page").GetInt32();
                if(!Regex.IsMatch(key,@"\A[A-Z0-9]{8}\z")||page is <0 or >1000000)throw new InvalidDataException();
                string mode=req.GetProperty("pdf").GetBoolean()?"open-pdf":"select";
                Process.Start(new ProcessStartInfo($"zotero://{mode}/library/items/{key}"+(page>0?"?page="+page:"")){UseShellExecute=true});
                return true;
            }
            case "translate":case "analyze":return await Generate(Field("op")=="translate"?"translation":"analysis",Field("text"),ct);
            case "save":{
                var ext=Field("format");
                if(ext is not ("xlsx" or "svg" or "png" or "pdf" or "html" or "json" or "docx" or "md" or "csv" or "txt" or "ris" or "bib" or "tsv")||Field("data").Length>64000000)throw new InvalidDataException();
                var bytes=Convert.FromBase64String(Field("data"));
                var dialog=new SaveFileDialog{Title="含原文或文献题名，请保存至私有目录",FileName=(ext=="xlsx"?"医学证据表":(ext=="html" ? "文献关系网" : "科研图"))+"."+ext,
                    Filter=$"{ext} |*.{ext}",DefaultExt="."+ext,AddExtension=true};
                if(dialog.ShowDialog(this)!=true)return false;
                if(!Path.GetExtension(dialog.FileName).Equals("."+ext,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
                var target=Guard.Local(dialog.FileName);
                if(Guard.Inside(Store.Home,target)||Guard.Inside(Storage,target)||state.Excludes(target))throw new DeskError("请选择未受保护的新文件。");
                await using(var output=new FileStream(target,FileMode.CreateNew,FileAccess.Write,FileShare.None))await output.WriteAsync(bytes,ct);
                return true;
            }
            default:return await Workspace(Field("op"),req,ct);
        }
    }
}
