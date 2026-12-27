namespace Muse;
static class ParityChecks {
    sealed class Simulated(params int[] codes):HttpMessageHandler {
        public int Calls;public readonly List<string> Bodies=[];
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage r,CancellationToken ct){
            var status=codes[Calls++];Bodies.Add(await r.Content!.ReadAsStringAsync(ct));
            if(status==-1)throw new TaskCanceledException();
            if(status==-2)throw new HttpRequestException();
            return new((System.Net.HttpStatusCode)status){Content=new StringContent("""{"choices":[{"message":{"content":"done"}}],"usage":{"total_tokens":15}}""")};
        }
    }
    static void Reject(Action action){
        try{action();}catch(Exception e) when(e is DeskError or InvalidDataException or System.Xml.XmlException){return;}
        throw new Exception("invalid input accepted");
    }
    public static async Task Run(Action<bool,string> ok){
        if(Environment.GetEnvironmentVariable("REFLANTERN_TEST_DOCX")=="1"){
            foreach(string name in new[]{"move","edit","plain","revision","RefLantern-C17-synthetic"}){
                string path=Path.Combine("research",name+".docx");
                var parsedLines=new ProjectDocument(File.ReadAllBytes(path)).Lines();
                ok(parsedLines.Length>0,"native research paragraphs "+name);
                Guard.Write(Path.GetFullPath(path+".json"),JsonSerializer.SerializeToUtf8Bytes(parsedLines));
            }
        }
        var db=new Store{ActiveId=Guid.NewGuid()};var id=db.ActiveId;
        var mode=new LibraryMode{Policy="cloud",Address="https://example.invalid/v1/chat/completions",RemoteModel="demo"};
        mode.Save(id);mode=LibraryMode.Load(id);
        ok(mode.All.Count==1&&!mode.External("chat")&&mode.Grants.Count==0,"legacy profile remains manual");
        var first=mode.All[0];var second=first with {Id="p-"+Guid.NewGuid().ToString("N"),Priority=2,Name="second"};
        first.StoreKey(id,"sample-A");second.StoreKey(id,"sample-B");
        ok(!first.Saved(Guid.NewGuid())&&!((first with{Address="https://other.invalid/chat/completions"}).Saved(id))&&first.Key(id)=="sample-A"&&second.Key(id)=="sample-B","DPAPI library, account and endpoint separation");
        mode.All.Add(second);mode.Strategy="api";mode.Grants[first.Id]=new(first.Stamp(id),["chat"]);mode.Grants[second.Id]=new(second.Stamp(id),["chat"]);mode.Save(id);
        ok(mode.Plan(id,"chat").providers.Length==2&&mode.Plan(id,"chat").automatic&&!mode.Plan(id,"analysis").automatic&&mode.Plan(id,"vision").providers.Length==0,"task scoped grants, no unsupported image");
        foreach(int status in new[]{401,402,403,429,500,-1,-2}){
            var stub=new Simulated(status,200);using var http=new HttpClient(stub);
            bool sent=false;
            try{sent=await Api.Send(db,"chat","12345678",[],(_,_)=>throw new Exception("unexpected prompt"),_=>{},default,http)=="done";}
            catch(Exception e) when(e is DeskError or TaskCanceledException or HttpRequestException){}
            bool retry=status is 401 or 402 or 403 or 429;
            ok(sent==retry&&stub.Calls==(retry?2:1)&&stub.Bodies.All(b=>!b.Contains("12345678")),"masked request and bounded failover "+status);
        }
        db.PrivateFiles[id]=[Path.Combine(Store.Home,"private.pdf")];
        var isolated=new Simulated(200);using var isolatedClient=new HttpClient(isolated);
        try{await Api.Send(db,"chat","private",[],(_,_)=>true,_=>{},default,isolatedClient);throw new Exception("private send accepted");}catch(DeskError){}
        ok(isolated.Calls==0&&db.Excludes(db.PrivateFiles[id][0]),"private material prevents all automatic sends");
        db.PrivateFiles.Clear();
        first.StoreKey(id,"replacement");
        ok(LibraryMode.Load(id).Plan(id,"chat").providers.Single()==second||LibraryMode.Load(id).Plan(id,"chat").providers.Single().Id==second.Id,"replacing key invalidates grant");
        mode.Policy="local";mode.Save(id);
        ok(LibraryMode.Load(id).Plan(id,"chat").providers.Length==0&&!mode.Mcp,"local hard boundary, independent MCP");
        first.Forget(id);ok(second.Saved(id)&&!first.Saved(id),"forget one profile");second.Forget(id);
        string legacy=Path.Combine(Store.Home,"old.json");
        Guard.Write(legacy,"{\"z:TEST1234\":\"old\"}"u8.ToArray());
        var patch=JsonSerializer.SerializeToElement(new{expectedReviews=Array.Empty<object>(),patch=new{reviews=new[]{new{id="a",revision=1}}}});
        Shelf.Patch(id,legacy,patch);Reject(()=>Shelf.Patch(id,legacy,patch));
        ok(Shelf.Read(id,legacy)["reviews"].GetArrayLength()==1&&Shelf.Read(id,legacy)["displayNames84"].Str("z:TEST1234")=="old","legacy display names and project compare-and-swap");
        var marks=JsonSerializer.SerializeToElement(new{demo=new{id="RL_demo",inline="[1]"}});
        var bytes=new ProjectDocument("标题","人数 104 {@demo}").Write(marks,["文献"]);
        var parsed=new ProjectDocument(bytes);
        ok(parsed.Preview().Contains("人数 104 {@RL_demo}"),"DOCX controls survive re-open");
        var next=new ProjectDocument(bytes).Write(JsonSerializer.SerializeToElement(new{RL_demo=new{id="RL_demo",inline="[1]"}}),["另一格式"],true);
        ok(new ProjectDocument(next).Preview().Contains("人数 104 {@RL_demo}"),"DOCX reformat without duplicate references");
        var note=new Notebook{Notes=[new("x",2,"quote","memo")]};
        var anchor=JsonSerializer.SerializeToElement(new{note="x",page=2,quote="quote",digest="abc"});
        ok(note.Match(anchor,"abc",3)=="quote","PDF quote anchored to page and digest");Reject(()=>note.Match(anchor,"def",3));note.Notes.Clear();Reject(()=>note.Match(anchor,"abc",3));
        ok(StudyWindow.References([new(1,"10.1111/xxxx\nReferences\n10.1000/abcd.")]).Single().Key=="10.1000/abcd","reference section isolation");
        ok(StudyWindow.SearchSite("https://kns.cnki.net/?kw=demo")&&!StudyWindow.SearchSite("https://kns.cnki.net.example.invalid/")&&!StudyWindow.SearchSite("file:///other"),"research site navigation requires trusted https");
        ok(StudyWindow.CiteKey("z:ABCD1234")=="RL_z_ABCD1234"&&StudyWindow.CiteKey(new string('C',64))=="RL_"+new string('C',32),"WPS and DOCX use shared cite keys");
        using(var changed=new MemoryStream()){
            changed.Write(bytes);
            using(var archive=new ZipArchive(changed,ZipArchiveMode.Update,true)){
                using var relation=new StreamWriter(archive.CreateEntry("word/_rels/test.rels").Open());
                relation.Write("<Relationships><Relationship TargetMode='External' Target='https://example.invalid/'/></Relationships>");
            }
            Reject(()=>new ProjectDocument(changed.ToArray()));
        }
        var header=new Dictionary<string,string>{{"host","127.0.0.1:17821"},{"x-reflantern","demo"}};
        ok(StudyWindow.Paired(header,"demo",false)&&!StudyWindow.Paired(header,"other",false)&&!StudyWindow.Paired(header,"",false),"WPS pairing");
        header["origin"]="https://example.invalid";ok(!StudyWindow.Paired(header,"demo",false),"reject remote WPS origin");
        string plugins=Path.Combine(Store.Home,"test-plugin");
        Guard.Write(Path.Combine(plugins,"jsplugins.xml"),"<jsplugins><jsplugin name=\"prior\"/></jsplugins>"u8.ToArray());
        var folder=StudyWindow.WriteAddin(plugins,true);
        ok(File.Exists(Path.Combine(folder,"main.js"))&&File.ReadAllText(Path.Combine(plugins,"jsplugins.xml")).Contains("prior"),"WPS keep prior registration");
        Reject(()=>StudyWindow.WriteAddin(plugins,true));
        ok(StudyWindow.Entries("TY  - JOUR\nTI  - Test paper\nPY  - 2020\nDO  - 10.1234/test\nER  -",false).Single().doi=="10.1234/test","RIS import");
        ok(StudyWindow.Entries("PMID- 123\nTI  - First\n      and second\nDP  - 2020",false).Single().title=="First and second","NBIB continuation");
        ok(StudyWindow.Entries("@article{test,title={My {PDF}}, author={Alice}, year=2024}",true).Single().year=="2024","BibTeX import");
        var article="<article><front><article-id pub-id-type='pmc'>123</article-id></front><body><sec><p>full text</p></sec></body></article>"u8.ToArray();
        ok(StudyWindow.Article(article,"PMC123").Single()=="full text","PMC article body with matching identifier");
        Reject(()=>StudyWindow.Article(article,"PMC321"));
        var alex=JsonSerializer.Deserialize<JsonElement>("""{"results":[{"title":"测试","authorships":[],"publication_year":2020,"cited_by_count":2,"best_oa_location":{"pdf_url":"file:///no"}}]}""");
        ok(JsonSerializer.SerializeToElement(StudyWindow.AlexRows(alex).Single()).Str("oaPdfUrl80")=="","OpenAlex public results exclude file schemes");
        var item=new{key="ABCD1234",target="TEST4567",version=3,before=new[]{"TEST1234"}};
        var rows=JsonSerializer.SerializeToElement(new[]{item});
        ok(StudyWindow.PlanZotero(rows,false).Single().After.Length==2&&StudyWindow.PlanZotero(rows,true).Single().After.Single()==item.target,"Zotero add vs replace without changing attachment");
        Reject(()=>StudyWindow.PlanZotero(JsonSerializer.SerializeToElement(new[]{item,item}),false));
        Reject(()=>StudyWindow.PlanZotero(JsonSerializer.SerializeToElement(new[]{item with{target="../bad"}}),false));
        var proof=Path.Combine(Store.Home,"sample.txt");File.WriteAllText(proof,"research");
        var info=JsonSerializer.SerializeToElement(await ResearchFile.Proof(proof,default));
        ok(info.Str("digest")==Guard.Hash("research")&&info.Str("identity").Length==64,"research artifact identity and digest");
    }
}
