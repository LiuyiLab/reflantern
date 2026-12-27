using System.Runtime.InteropServices;
using Microsoft.Win32;
using Microsoft.Win32.SafeHandles;

namespace Muse;
static class ResearchFile {
    [StructLayout(LayoutKind.Sequential)]
    struct Identity {public uint Attributes;public longCreation Creation;public longCreation Access;public longCreation Write;public uint Volume,High,Low,Links,IndexHigh,IndexLow;}
    [StructLayout(LayoutKind.Sequential)]struct longCreation {public uint Low,High;}
    [DllImport("kernel32.dll",SetLastError=true)]
    static extern bool GetFileInformationByHandle(SafeFileHandle file,out Identity identity);
    public static async Task<object> Proof(string path,CancellationToken ct){
        await using var stream=File.OpenRead(Guard.Local(path));
        if(!GetFileInformationByHandle(stream.SafeFileHandle,out var f)||f.Links!=1)throw new DeskError("无法核对该材料的唯一身份。");
        var identity=Guard.Hash($"{f.Volume}:{f.IndexHigh}:{f.IndexLow}:{f.Creation.High}:{f.Creation.Low}");
        var digest=Convert.ToHexStringLower(await SHA256.HashDataAsync(stream,ct));
        if(!GetFileInformationByHandle(stream.SafeFileHandle,out var after)||!after.Equals(f))throw new DeskError("核验期间文件发生变化。");
        return new{identity,digest};
    }
}
sealed partial class StudyWindow {
    (string token,string path,byte[] data)? selectedWord;
    async Task<object> DocumentAction(string op,JsonElement q,CancellationToken ct){
        if(op is "saveMarkdown67" or "exportDocx78"){
            string ext=op=="saveMarkdown67"?".md":".docx";
            string name=Path.GetFileNameWithoutExtension(q.Str("name"));
            var d=new SaveFileDialog{Title="另存文稿，不覆盖原件",FileName=(name==""?"文稿":name)+ext,DefaultExt=ext,Filter=$"{ext}|*{ext}"};
            if(d.ShowDialog(this)!=true)return false;
            var output=Guard.Local(d.FileName);
            if(!Path.GetExtension(output).Equals(ext,StringComparison.OrdinalIgnoreCase)||File.Exists(output))throw new DeskError("请另选未使用的文件名，已有文件未修改。");
            byte[] data;
            if(ext==".md")data=Encoding.UTF8.GetBytes(q.Str("content"));
            else{
                bool external=q.Str("source83")!="";
                ProjectDocument doc;
                if(external){
                    var picked=selectedWord??throw new InvalidDataException();
                    if(picked.token!=q.Str("source83")||state.Excludes(picked.path)||await Reader.Hash(Guard.Local(picked.path),ct)!=Convert.ToHexString(SHA256.HashData(picked.data)))throw new DeskError("源稿已变更，请重新选择。");
                    doc=new(picked.data);
                }else doc=new(q.Str("title"),q.Str("markdown"));
                data=doc.Write(q.GetProperty("markers83"),q.Strings("references"),external);
            }
            ct.ThrowIfCancellationRequested();
            await using(var file=new FileStream(output,FileMode.CreateNew,FileAccess.Write,FileShare.None))await file.WriteAsync(data,ct);
            return true;
        }
        var type=op switch{"readProjectBackup"=>"json","verifyResearchFile"=>"*",_=>"docx"};
        var pick=new OpenFileDialog{Title=type=="*"?"仅核验材料身份与摘要，不上传或执行":"选择本地文件",Filter=$"{type}|*.{type}",DereferenceLinks=false};
        if(pick.ShowDialog(this)!=true){
            if(op=="pickDocx78")return new{canceled=true};
            if(type=="json")return "";
            if(type=="*")return false;
            return Array.Empty<object>();
        }
        string path=Guard.Local(pick.FileName);
        if(state.Excludes(path)||Guard.Inside(Store.Home,path)||type!="*"&&!path.EndsWith("."+type,StringComparison.OrdinalIgnoreCase))throw new DeskError("受保护或不支持的文件。");
        if(type=="*")return await ResearchFile.Proof(path,ct);
        using var input=File.OpenRead(path);
        if(input.Length>(type=="json"?44999999:16000000))throw new DeskError("文件超出大小限制。");
        var bytes=new byte[input.Length];await input.ReadExactlyAsync(bytes,ct);
        if(type=="json")return new UTF8Encoding(false,true).GetString(bytes);
        var word=new ProjectDocument(bytes);
        if(op=="readProjectWord")return word.Lines();
        var paragraphs=word.Preview();
        string source83=Guid.NewGuid().ToString("N");selectedWord=(source83,path,bytes);
        return new{source83,paragraphs,name=Path.GetFileNameWithoutExtension(path)};
    }
}
