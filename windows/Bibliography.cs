namespace Muse;
sealed partial class StudyWindow {
    internal record Entry(string title,string authors,string year,string journal,string doi,string @abstract);
    internal static IEnumerable<Entry> Entries(string text,bool bib){
        if(text.Length>4000000)throw new InvalidDataException();
        string[] chunks=Regex.Split(text,bib?@"(?im)^\s*@\w+\s*[{(][^,\n]*,":@"(?m)^(?:TY  - |(?=PMID- ))");
        foreach(string chunk in chunks.Take(5001)){
            var fields=new Dictionary<string,List<string>>(StringComparer.OrdinalIgnoreCase);
            if(chunk.Length>200000)continue;
            void Add(string key,string val){
                string v=Regex.Replace(val.Replace("{","").Replace("}",""),@"\s+"," ").Trim();
                if(!fields.TryGetValue(key,out var a))fields.Add(key,a=[]);
                if(v!="")a.Add(v);
            }
            if(bib){
                foreach(Match field in Regex.Matches(chunk,"(?i)(?:^|,)\\s*(\\w+)\\s*=\\s*(?:\\{((?:[^{}]|\\{[^{}]*\\})*)\\}|\"([^\"]*)\"|(\\d+))",RegexOptions.None,TimeSpan.FromMilliseconds(250))){
                    Add(field.Groups[1].Value,field.Groups[2].Value+field.Groups[3].Value+field.Groups[4].Value);
                }
            }else{
                string field="",value="";
                foreach(var line in chunk.Split('\n')){
                    var match=Regex.Match(line,@"^([A-Z0-9]{2,4}) *- (.*)");
                    if(match.Success){
                        if(field!="")Add(field,value);
                        field=match.Groups[1].Value;value=match.Groups[2].Value;
                    }else if(line.StartsWith("      "))value+=" "+line.Trim();
                }
                if(field!="")Add(field,value);
            }
            string Get(params string[] names)=>names.Where(fields.ContainsKey).Select(n=>string.Join("; ",fields[n])).FirstOrDefault()??"";
            string title=Get("title","TI","T1");
            if(title.Length is 0 or >2048)continue;
            string doi=Regex.Match(Get("doi","DO","AID","LID"),@"10\.\d{4,9}/[^;\s]+").Value;
            yield return new(title,Get("author","FAU","AU","A1"),Regex.Match(Get("year","PY","DP","Y1"),@"\d{4}").Value,
                Get("journal","JT","JO","TA","JF","T2"),doi,Get("abstract","AB","N2"));
        }
    }
    readonly System.Collections.Concurrent.ConcurrentDictionary<string,(string path,string stamp,string body)> references=new();
    IEnumerable<object> BibFiles(Root[] roots,CancellationToken ct){
        var files=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var options=new EnumerationOptions{RecurseSubdirectories=true,IgnoreInaccessible=true,AttributesToSkip=FileAttributes.ReparsePoint|FileAttributes.Hidden|FileAttributes.System};
        foreach(var root in roots){
            if(!Directory.Exists(root.Path)||state.Excludes(root.Path))continue;
            IEnumerable<string> paths;
            try{paths=Directory.EnumerateFiles(Guard.Local(root.Path),"*",options).Where(p=>Path.GetExtension(p).ToLowerInvariant() is ".ris" or ".bib" or ".nbib").Take(5000).ToArray();}
            catch(Exception e)when(e is IOException or UnauthorizedAccessException or DeskError){continue;}
            foreach(var path in paths){
                ct.ThrowIfCancellationRequested();
                if(!files.Add(path)||state.Excludes(path)||state.Excluded.Contains(path,StringComparer.OrdinalIgnoreCase))continue;
                Entry[] entries;string stamp;
                try{
                    var info=new FileInfo(Guard.Local(path));if(info.Length>4000000)continue;
                    stamp=info.Length+"/"+info.LastWriteTimeUtc.Ticks;
                    using var stream=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read);
                    using var reader=new StreamReader(stream);
                    entries=Entries(reader.ReadToEnd(),path.EndsWith(".bib",StringComparison.OrdinalIgnoreCase)).ToArray();
                }catch(Exception e)when(e is DeskError or UnauthorizedAccessException or IOException or RegexMatchTimeoutException){continue;}
                foreach(var item in entries){
                    if(references.Count>=20000)yield break;
                    var id=Guard.Hash("bib|"+path.ToUpperInvariant()+"|"+item.title+"|"+item.doi).ToUpperInvariant();
                    string body=string.Join("\n",item.title,item.authors,item.journal,item.year,item.doi,item.@abstract);
                    if(!references.TryAdd(id,(path,stamp,body)))continue;
                    yield return new{id,item.title,item.authors,item.journal,item.year,item.doi,item.@abstract,sample=body[..Math.Min(2400,body.Length)],paperType="bib",category=root.Category};
                }
            }
        }
    }
    string BibText(string key){
        var (path,stamp,body)=references[key];
        if(!state.Roots.Any(r=>Guard.Inside(r.Path,path))||state.Excludes(path)||state.Excluded.Contains(path,StringComparer.OrdinalIgnoreCase))throw new InvalidDataException();
        var info=new FileInfo(Guard.Local(path));
        if(stamp!=info.Length+"/"+info.LastWriteTimeUtc.Ticks)throw new DeskError("题录文件已变化，请刷新。");
        return body;
    }
}
