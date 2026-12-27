using Microsoft.Win32;
using System.Xml.Linq;
namespace Muse;
sealed partial class StudyWindow {
    const string Europe="https://www.ebi.ac.uk/europepmc/webservices/rest/";
    const string OpenBucket="https://pmc-oa-opendata.s3.amazonaws.com/";
    static readonly HttpClient Papers=new(new HttpClientHandler{AllowAutoRedirect=false,UseCookies=false,UseProxy=false}){Timeout=TimeSpan.FromSeconds(40),MaxResponseContentBufferSize=60000000};
    static readonly Regex Doi=new(@"\A10\.\d{4,9}/[a-zA-Z0-9._;()/:+-]{1,190}\z");
    static bool Pmid(string key)=>Regex.IsMatch(key,@"\A[1-9]\d{0,9}\z");
    static bool Pmc(string key)=>Regex.IsMatch(key,@"\APMC[1-9]\d{0,11}\z");
    internal static string[] Article(byte[] data,string pmc){
        if(data.Length>12000000||!Pmc(pmc))throw new InvalidDataException();
        using var stream=new MemoryStream(data);
        using var xml=System.Xml.XmlReader.Create(stream,new(){DtdProcessing=System.Xml.DtdProcessing.Ignore,XmlResolver=null,MaxCharactersInDocument=12000000});
        var root=XDocument.Load(xml).Root;
        if(root?.Name.LocalName!="article"||!root.Descendants().Any(e=>e.Name.LocalName=="article-id"&&(string?)e.Attribute("pub-id-type") is "pmc" or "pmcid"&&(e.Value.Trim()==pmc||"PMC"+e.Value.Trim()==pmc)))throw new InvalidDataException();
        var body=root.Elements().First(e=>e.Name.LocalName=="body");
        var parts=body.Descendants().Where(e=>e.Name.LocalName=="p").Select(e=>e.Value.Trim()).Where(t=>t.Length>0).ToArray();
        if(parts.Length==0||parts.Sum(s=>s.Length)>1000000)throw new InvalidDataException();
        return parts;
    }
    internal static IEnumerable<object> AlexRows(JsonElement data){
        foreach(var item in data.GetProperty("results").EnumerateArray()){
            var title=item.Str("title");
            if(title.Length is 0 or >2000)continue;
            var doi=item.Str("doi").Replace("https://doi.org/","",StringComparison.OrdinalIgnoreCase);
            string authors=string.Join("; ",item.GetProperty("authorships").EnumerateArray().Take(15).Select(a=>a.GetProperty("author").Str("display_name")));
            string pdf=item.TryGetProperty("best_oa_location",out var oa)&&oa.ValueKind==JsonValueKind.Object?oa.Str("pdf_url"):"";
            string journal=item.TryGetProperty("primary_location",out var l)&&l.ValueKind==JsonValueKind.Object&&l.TryGetProperty("source",out var s)&&s.ValueKind==JsonValueKind.Object?s.Str("display_name"):"";
            yield return new{id=item.Str("id"),title,doi,authors,journal,oaPdfUrl80=pdf.StartsWith("https://",StringComparison.Ordinal)?pdf:"",
                year=item.GetProperty("publication_year").ToString(),cited=item.GetProperty("cited_by_count").ToString(),pmcid="",pmid="",@abstract="",pdf47=""};
        }
    }
    static async Task<object[]> Alex(string query,bool hot,string lang,CancellationToken ct){
        string filter=hot?"from_publication_date:2023-01-01,type:article|review":"type:article|review";
        if(lang!="both")filter+=",language:"+lang;
        string url="https://api.openalex.org/works?search="+Uri.EscapeDataString(query)+"&filter="+filter+"&per-page=15&sort="+(hot?"cited_by_count":"publication_year")+":desc&select=id,title,publication_year,cited_by_count,doi,authorships,best_oa_location,primary_location";
        var bytes=await Papers.GetByteArrayAsync(url,ct);
        return AlexRows(JsonSerializer.Deserialize<JsonElement>(bytes)).ToArray();
    }
    string grant="";
    readonly HashSet<string> allowedQueries=[];
    static async Task<JsonElement> FetchPapers(string endpoint,CancellationToken ct){
        var bytes=await Papers.GetByteArrayAsync(Europe+endpoint,ct);
        if(bytes.Length>15000000)throw new InvalidDataException();
        return JsonSerializer.Deserialize<JsonElement>(bytes);
    }
    static string Query(string key)=>Doi.IsMatch(key)?"DOI:\""+key+"\"":Pmid(key)?"EXT_ID:"+key:key;
    static string SearchPath(string query)=>"search?format=json&resultType=core&pageSize=100&query="+Uri.EscapeDataString(query);
    internal static Dictionary<string,int> References(IEnumerable<PageText> pages){
        var refs=new Dictionary<string,int>();bool body=false;
        foreach(var p in pages.TakeLast(12)){
            string text=p.Text;
            if(!body){
                var h=Regex.Match(text,@"(?im)^\s*(?:\d+\.?\s*)?(references(?: cited)?|bibliography|参考文献|參考文獻)\s*[:：]?\s*$");
                if(!h.Success)continue;
                text=text[(h.Index+h.Length)..];body=true;
            }
            foreach(Match m in Regex.Matches(text,@"(?i)\b10\.\d{4,9}/[a-z0-9._;()/:+-]+")){
                var doi=m.Value.TrimEnd('.',';',':').ToLowerInvariant();
                if(!doi.Contains('('))doi=doi.TrimEnd(')');
                if(Doi.IsMatch(doi))refs.TryAdd(doi,p.Number);
            }
        }
        return refs;
    }
    static async Task<string> FullUrl(string pmc,CancellationToken ct){
        if(!Pmc(pmc))throw new InvalidDataException();
        var xml=await Papers.GetStringAsync(OpenBucket+"?list-type=2&prefix="+pmc+".&delimiter=%2F",ct);
        if(xml.Length>2000000)throw new InvalidDataException();
        var n=Regex.Matches(xml,"<Prefix>"+pmc+@"\.(\d{1,6})/</Prefix>").Select(m=>int.Parse(m.Groups[1].Value)).DefaultIfEmpty(1).Max();
        return $"{OpenBucket}{pmc}.{n}/{pmc}.{n}.pdf";
    }
    async Task<object> Reference(JsonElement q,CancellationToken ct){
        var key=q.Str("key");var kind=q.Str("kind");bool doi=Doi.IsMatch(key)&&!key.Contains("..");
        string enc=Uri.EscapeDataString(key);
        if(kind is "oa" or "xml"){
            if(!doi&&!Pmc(key))throw new InvalidDataException();
            if(!Consent("向 Europe PMC 和 PMC 开放仓库查询并下载此公开编号？\n"+key))return false;
            if(doi){
                var doc=await FetchPapers(SearchPath(Query(key)+" AND OPEN_ACCESS:Y"),ct);
                key=doc.GetProperty("resultList").GetProperty("result").EnumerateArray().Single(r=>r.Str("doi").Equals(key,StringComparison.OrdinalIgnoreCase)&&Pmc(r.Str("pmcid"))).Str("pmcid");
            }
        }
        string url=kind switch{
            "pubmed" when Pmid(key)=>"https://pubmed.ncbi.nlm.nih.gov/"+key+"/",
            "pubmed" when doi=>"https://pubmed.ncbi.nlm.nih.gov/?term="+enc,
            "doi" when doi=>"https://doi.org/"+key,
            "custom" or "direct" when doi&&q.Str("site").Contains("{doi}")=>q.Str("site").Replace("{doi}",enc),
            "oaUrl80"=>q.Str("url"),"oa"=>await FullUrl(key,ct),"xml"=>Europe+key+"/fullTextXML",_=>throw new InvalidDataException()};
        var target=new Uri(url);
        if(target.Scheme!="https"||target.UserInfo!=""||target.HostNameType!=UriHostNameType.Dns||!target.Host.Contains('.')||target.IsLoopback||!target.IsDefaultPort)throw new InvalidDataException();
        if(kind is not ("oa" or "xml")&&!Consent("仅本次访问下列站点？\n"+target))return false;
        if(kind is "custom" or "doi" or "pubmed"){Process.Start(new ProcessStartInfo(url){UseShellExecute=true});return true;}
        var bytes=await Papers.GetByteArrayAsync(target,ct);string ext=kind=="xml"?".xml":".pdf";
        if(kind=="xml")_=Article(bytes,key);
        else if(!bytes.AsSpan().StartsWith("%PDF-"u8))throw new DeskError("未取得有效 PDF。请在期刊网站核对。");
        var dlg=new SaveFileDialog{FileName=(Pmc(key)?key:"Article")+ext,Filter=ext+"|*"+ext,Title="将开放全文另存到授权目录"};
        if(dlg.ShowDialog(this)!=true)return false;
        if(!dlg.FileName.EndsWith(ext,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
        using(var f=new FileStream(Guard.Local(dlg.FileName),FileMode.CreateNew))f.Write(bytes);
        if(ext==".pdf"&&state.Roots.Any(r=>Guard.Inside(r.Path,dlg.FileName)))await Discover(JsonSerializer.SerializeToElement(new{key="rescan"}),ct);
        return true;
    }
    async Task<object> Literature(string op,JsonElement q,CancellationToken ct){
        var kind=q.Str("kind");var key=q.Str("key");
        if(op=="reference"||op=="citation52"&&kind=="pubmed")return await Reference(q,ct);
        if(op=="searchTranslate83"){
            if(LibraryMode.Load(scopeId).External("translation"))return "";
            return await Generate("analysisLocal","只输出以下研究主题的英文检索词\n"+q.Str("query"),ct);
        }
        if(op=="citation52"&&kind=="local"){
            var ids=q.Strings("ids");if(ids.Length>32)throw new InvalidDataException();
            return ids.Where(id=>records.ContainsKey(id)&&Allowed(records[id])&&Library.Current(records[id])).Select(id=>new{id,refs=References(records[id].Pages)}).ToArray();
        }
        var topics=new Dictionary<string,string>{{"康复","rehabilitation"},{"脑卒中","stroke"},{"脊髓损伤","spinal cord injury"},{"运动","exercise"},{"步态","gait"},{"疼痛","pain"},{"吞咽","dysphagia"},{"认知","cognition"},{"肥胖","obesity"},{"肌少症","sarcopenia"},{"训练","training"}}
            .Where(k=>q.Str("text").Contains(k.Key)||q.Str("text").Contains(k.Value,StringComparison.OrdinalIgnoreCase)).Take(3).Select(k=>k.Value).ToArray();
        bool cite=op=="citation52",follow=cite&&kind!="search",auto=op=="supplement";
        int page=q.TryGetProperty("page",out var num)?num.GetInt32():1;
        bool single=Pmid(key)||Doi.IsMatch(key);
        if(auto&&(!LibraryMode.Load(scopeId).Online||topics.Length==0))return new{added=Array.Empty<object>(),topics=Array.Empty<string>()};
        bool online=op=="onlineSearch65";
        string lang=q.Str("lang"),english=q.Str("enQuery").Trim(),original=q.Str("query").Trim();
        if(online&&lang is not ("en" or "zh" or "both"))throw new InvalidDataException();
        if(auto&&state.HasPrivate())throw new DeskError("私密资料禁止联网补充。");
        string path;
        if(follow){
            if(!Pmid(key)||page is <1 or >5||kind is not ("citations" or "references")||grant==""||grant!=q.Str("grant")||!allowedQueries.Remove($"{key}:{kind}:{page}"))throw new DeskError("请重新确认引用检索。");
            path=$"MED/{key}/{kind}?format=json&pageSize=200&page={page}";
        }else{
            string query=cite?key:online?original:q.Flag("exact")?q.Str("text"):string.Join(" AND ",topics);
            if(query.Length<2||query.Length>240||!Doi.IsMatch(query)&&!Pmc(query)&&!Pmid(query)&&(!Regex.IsMatch(query,@"\A[\p{L}\p{N} ""()*-]+\z")||Regex.IsMatch(query,@"\d{7,}")))throw new DeskError("请使用公开主题词或文献编号。");
            if(!Regex.IsMatch(english,@"\A[a-zA-Z0-9 ""()*-]{1,160}\z")||Regex.IsMatch(english,@"\d{7,}")||lang=="zh")english="";
            string scope=online?"Europe PMC 与 OpenAlex":"Europe PMC";
            if(!auto&&!Consent("仅向 "+scope+" 查询以下内容及返回的公开文献编号？\n"+query+(online&&english!=""&&english!=query?"\n英文扩展词 "+english:"")))throw new OperationCanceledException();
            if(online&&english!="")query=english;
            if(cite){grant=Guid.NewGuid().ToString("N");allowedQueries.Clear();}
            path=SearchPath("("+Query(query)+")"+(cite?" AND SRC:MED":auto?" AND OPEN_ACCESS:Y":op=="research47"&&!q.Flag("exact")?$" AND OPEN_ACCESS:Y AND FIRST_PDATE:[{DateTime.UtcNow.AddYears(-1):yyyy-MM-dd} TO {DateTime.UtcNow:yyyy-MM-dd}]":online&&lang!="both"?" AND LANG:"+(lang=="zh"?"zho":"eng"):""));
        }
        string active=grant;
        object[] alex=[];
        bool unavailable=false;
        if(online){
            bool zh=lang=="zh"||lang=="both"&&Regex.IsMatch(original,@"[\u4e00-\u9fff]");
            try{alex=await Alex(zh||english==""?original:english,q.Flag("hot"),zh?"zh":lang,ct);}
            catch(Exception)when(!ct.IsCancellationRequested){unavailable=true;}
        }
        JsonElement response;
        try{response=await FetchPapers(path,ct);}
        catch(Exception)when(online&&alex.Length>0&&!ct.IsCancellationRequested&&state.ActiveId==scopeId){return alex;}
        if(state.ActiveId!=scopeId||active!=grant||auto&&!LibraryMode.Load(scopeId).Online)throw new DeskError("查询权限已变化。");
        var stem=follow?kind=="references"?"reference":"citation":"result";
        int total=response.GetProperty("hitCount").GetInt32();
        var rows=new List<object>();var known=q.Strings("known").ToHashSet(StringComparer.OrdinalIgnoreCase);
        int tried=0;
        if(total>0)foreach(var r in response.GetProperty(stem+"List").GetProperty(stem).EnumerateArray()){
            string pmid=r.Str("id"),doi=r.Str("doi"),title=r.Str("title"),pmcid=r.Str("pmcid");
            if(cite&&(r.Str("source")!="MED"||!Pmid(pmid)||r.Str("match")=="N"||!follow&&single&&pmid!=key&&!doi.Equals(key,StringComparison.OrdinalIgnoreCase)))continue;
            if(cite&&!follow){allowedQueries.Add(pmid+":references:1");if(single)allowedQueries.Add(pmid+":citations:1");}
            string Plain(string s)=>System.Net.WebUtility.HtmlDecode(Regex.Replace(s,"<[^>]*>"," "));
            string summary=Plain(r.Str("abstractText"));
            if(auto&&(!Pmc(pmcid)||r.Str("isOpenAccess")!="Y"||known.Contains(doi)))continue;
            string id=auto?Guard.Hash(pmid+"|"+doi+"|"+title).ToUpperInvariant():pmid;
            string Val(string k)=>r.TryGetProperty(k,out var v)?v.ToString():"";
            var row=new{id,pmid,title=Plain(title),doi,authors=r.Str("authorString"),year=Val("pubYear"),journal=r.Str("journalTitle"),issn=r.Str("issn"),date=r.Str("firstPublicationDate"),
                @abstract=summary,pmcid,pmc=pmcid,cited=Val("citedByCount"),pdf47=r.Str("isOpenAccess")=="Y"&&Pmc(pmcid)?pmcid:"",paperType="oa",sample=summary,
                types=r.TryGetProperty("pubTypeList",out var list)&&list.TryGetProperty("pubType",out var types)?string.Join(";",types.EnumerateArray().Select(x=>x.ToString())):""};
            if(auto){
                if(onlineRows.ContainsKey(id))continue;
                if(++tried>8||onlineRows.Count>=100)break;
                if(!LibraryMode.Load(scopeId).Online||state.HasPrivate()||scopeId!=state.ActiveId)throw new OperationCanceledException();
                string[] text;
                try{text=Article(await Papers.GetByteArrayAsync(Europe+pmcid+"/fullTextXML",ct),pmcid);}
                catch(Exception)when(!ct.IsCancellationRequested){continue;}
                if(!LibraryMode.Load(scopeId).Online||state.HasPrivate()||scopeId!=state.ActiveId)throw new OperationCanceledException();
                var parts=text.Select((s,i)=>new{label=pmcid+" · "+(i+1),text=s,kind="body"}).ToArray();
                if(!onlineRows.TryAdd(id,(row,parts)))continue;
                if(doi!="")known.Add(doi);
            }
            rows.Add(row);
            if(auto&&rows.Count==6)break;
        }
        if(follow&&page<5&&total>page*200)allowedQueries.Add($"{key}:{kind}:{page+1}");
        if(cite)return new{rows,total,grant,single};
        if(auto)return new{added=rows,topics};
        if(online){
            if(rows.Count==0&&unavailable)throw new DeskError("OpenAlex 暂不可用，Europe PMC 无结果。");
            return ((lang=="zh"||q.Flag("hot"))?alex.Concat(rows):rows.Concat(alex)).DistinctBy(o=>{
                var x=JsonSerializer.SerializeToElement(o);return (x.Str("doi")!=""?x.Str("doi"):x.Str("title")).ToLowerInvariant();
            }).ToArray();
        }
        return rows;
    }
    readonly Dictionary<string,(object row,object[] parts)> onlineRows=[];
}
