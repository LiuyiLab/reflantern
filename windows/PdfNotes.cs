using System.Windows.Ink;
using System.Windows.Controls.Primitives;
namespace Muse;
sealed record Highlight(string note,int page,string quote,string memo);
sealed class Notebook {
    public int Page {get;set;}=1;
    public List<Highlight> Notes {get;set;}=[];
    public Dictionary<int,string> Ink {get;set;}=[];
    public string Match(JsonElement a,string digest,int count){
        if(a.ValueKind!=JsonValueKind.Object||a.Str("digest")=="")return "page";
        if(!a.Str("digest").Equals(digest,StringComparison.OrdinalIgnoreCase)||!int.TryParse(a.GetProperty("page").ToString(),out var n)||n<1||n>count)throw new DeskError("附件版本或页序已变化，请重新核对。");
        if(a.Str("note")=="")return "page";
        if(!Notes.Any(x=>x.page==n&&x.note==a.Str("note")&&x.quote==a.Str("quote")))throw new DeskError("摘录已修改或删除。");
        return "quote";
    }
}
sealed partial class StudyWindow {
    string ZoteroPdf(string key){
        if(!Regex.IsMatch(key,@"\A[A-Z0-9]{8}\z")||state.Excludes(Storage)||check)throw new InvalidDataException();
        var folder=Guard.Local(Path.Combine(Storage,key));
        if(state.Excludes(folder))throw new InvalidDataException();
        return Guard.Local(Directory.EnumerateFiles(folder,"*.pdf").Single());
    }
    async Task<object> ReadPdf(string op,JsonElement q,CancellationToken ct){
        string? path=null;Book? book=null;
        if(op=="zPDF")path=ZoteroPdf(q.Str("key"));
        else{
            foreach(string id in q.Strings("ids")){
                if(!records.TryGetValue(id,out var found)||!found.File.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase))continue;
                book=Source(id);path=book.File;break;
            }
            if(path==null&&q.Strings("attachments") is [var key])path=ZoteroPdf(key);
        }
        if(path==null||state.Excludes(path)||state.Excluded.Contains(path,StringComparer.OrdinalIgnoreCase))throw new DeskError("请明确选择一份可读的本机 PDF 附件。");
        using var input=File.OpenRead(path);
        long limit=op=="pdfData67"?45000000:180L*1024*1024;
        if(input.Length>limit)throw new DeskError("文件过大，无法在此视图中读取。");
        string hash=Convert.ToHexStringLower(await SHA256.HashDataAsync(input,ct));
        if(book!=null&&!hash.Equals(book.Digest,StringComparison.OrdinalIgnoreCase))throw new DeskError("原件摘要已变化，请先刷新。");
        if(op=="pdfData67"){
            input.Position=0;var bytes=new byte[input.Length];await input.ReadExactlyAsync(bytes,ct);
            return new{data=Convert.ToBase64String(bytes),name=Path.GetFileName(path)};
        }
        var pages=book?.Pages??await Reader.Pages(path,ct);
        if(op=="zPDF")return pages.Select(p=>new{label=$"第{p.Number}页",text=p.Text,kind="body"});
        var file=Guard.Local(Path.Combine(Store.Home,"Annotations",scopeId.ToString("N"),hash+".json"));
        var notes=File.Exists(file)?JsonSerializer.Deserialize<Notebook>(File.ReadAllBytes(file))??throw new InvalidDataException():new Notebook();
        using var pdf=UglyToad.PdfPig.PdfDocument.Open(path);
        q.TryGetProperty("anchor",out var anchor);
        var match=notes.Match(anchor,hash,pdf.NumberOfPages);
        if(op=="projectExcerpts")return new{digest=hash,notes=notes.Notes,match};
        if(anchor.ValueKind==JsonValueKind.Object&&anchor.Str("digest")!="")notes.Page=int.Parse(anchor.GetProperty("page").ToString());
        return await PdfDialog(path,pdf.NumberOfPages,pages,notes,file,anchor.ValueKind==JsonValueKind.Object?anchor.Str("quote"):"");
    }
    async Task<bool> PdfDialog(string path,int count,List<PageText> pages,Notebook notes,string file,string focus){
        var host=new DockPanel{Margin=new Thickness(14)};
        var win=new Window{Owner=this,Title="原文批注 · "+Path.GetFileName(path),Width=1120,Height=800,MinWidth=780,MinHeight=520,Content=host,WindowStartupLocation=WindowStartupLocation.CenterOwner};
        var tools=new WrapPanel();DockPanel.SetDock(tools,Dock.Top);host.Children.Add(tools);
        var sidebar=new DockPanel{Width=310,Margin=new Thickness(14,8,0,0)};
        DockPanel.SetDock(sidebar,Dock.Right);host.Children.Add(sidebar);
        var ink=new InkCanvas{Width=900,EditingMode=InkCanvasEditingMode.None};
        ink.DefaultDrawingAttributes=new DrawingAttributes{Color=Colors.Gold,IsHighlighter=true,Width=12,Height=17};
        var scroll=new ScrollViewer{Content=ink,HorizontalScrollBarVisibility=ScrollBarVisibility.Auto};
        host.Children.Add(scroll);
        var page=new TextBox{Width=56,Margin=new Thickness(4),VerticalContentAlignment=VerticalAlignment.Center};
        var memo=new TextBox{Height=68,AcceptsReturn=true,TextWrapping=TextWrapping.Wrap,VerticalScrollBarVisibility=ScrollBarVisibility.Auto,ToolTip="笔记"};
        var original=new TextBox{IsReadOnly=true,TextWrapping=TextWrapping.Wrap,VerticalScrollBarVisibility=ScrollBarVisibility.Auto};
        var items=new ListBox{Height=150,DisplayMemberPath="quote"};
        var status=new TextBlock{TextWrapping=TextWrapping.Wrap,Margin=new Thickness(0,8,0,8)};
        Button Add(Panel panel,string name,Action action){
            var b=new Button{Content=name,Margin=new Thickness(3),Padding=new Thickness(9,5,9,5)};
            b.Click+=(_,_)=>{try{action();}catch{status.Text="操作未完成，请检查本机文件和存储空间。";}};
            panel.Children.Add(b);return b;
        }
        bool busy=false,changed=false;
        void Save(){
            if(ink.Strokes.Count==0)notes.Ink.Remove(notes.Page);
            else{using var ms=new MemoryStream();ink.Strokes.Save(ms);notes.Ink[notes.Page]=Convert.ToBase64String(ms.ToArray());}
            if(file!="")Guard.Write(file,JsonSerializer.SerializeToUtf8Bytes(notes));
            changed=true;
        }
        void FocusQuote(string quote){
            int pos=quote==""?-1:original.Text.IndexOf(quote,StringComparison.Ordinal);
            if(pos>=0){original.Select(pos,quote.Length);original.Focus();original.ScrollToLine(original.GetLineIndexFromCharacterIndex(pos));}
        }
        async Task Move(int number,string quote="",bool first=false){
            if(busy||number<1||number>count)return;
            busy=true;
            try{
                if(!first)Save();
                var image=await Reader.ShowPdf(path,number);
                var strokes=notes.Ink.TryGetValue(number,out var raw)?new StrokeCollection(new MemoryStream(Convert.FromBase64String(raw))):new StrokeCollection();
                ink.Height=900*image.Height/image.Width;ink.Background=new ImageBrush(image);ink.Strokes=strokes;
                notes.Page=number;page.Text=number.ToString();scroll.ScrollToTop();
                original.Text=pages.FirstOrDefault(p=>p.Number==number)?.Text??"";
                status.Text=$"第 {number} / {count} 页 · 选取下方原文，可添加摘录。荧光笔仅保存在本机。";
                items.ItemsSource=notes.Notes.ToArray();FocusQuote(quote);
            }catch{status.Text="该页未能读取，原批注已保留。";if(first)throw;}
            finally{busy=false;}
        }
        Add(tools,"上一页",()=>_=Move(notes.Page-1));tools.Children.Add(page);
        Add(tools,"跳转",()=>{if(int.TryParse(page.Text,out var n))_=Move(n);});Add(tools,"下一页",()=>_=Move(notes.Page+1));
        Add(tools,"荧光笔",()=>ink.EditingMode=InkCanvasEditingMode.Ink);
        Add(tools,"擦除",()=>ink.EditingMode=InkCanvasEditingMode.EraseByStroke);
        Add(tools,"浏览",()=>ink.EditingMode=InkCanvasEditingMode.None);
        double zoom=0.8;void Scale(double delta){zoom=Math.Clamp(zoom+delta,.4,3);ink.LayoutTransform=new ScaleTransform(zoom,zoom);}
        Scale(0);Add(tools,"缩小",()=>Scale(-.1));Add(tools,"放大",()=>Scale(.1));
        var bar=new WrapPanel();var filter=new TextBox{ToolTip="查找本页或后续页面",MinWidth=125};
        var search=new WrapPanel();search.Children.Add(filter);
        Add(search,"查找原文",()=>{
            if(filter.Text=="")return;
            var target=pages.OrderBy(p=>p.Number<notes.Page).FirstOrDefault(p=>p.Text.Contains(filter.Text,StringComparison.Ordinal));
            if(target!=null)_=Move(target.Number,filter.Text);else status.Text="未找到原文。";
        });
        foreach(var c in new FrameworkElement[]{items,memo,bar,search,status}){DockPanel.SetDock(c,Dock.Top);sidebar.Children.Add(c);}
        sidebar.Children.Add(original);
        items.SelectionChanged+=(_,_)=>{if(items.SelectedItem is Highlight h)memo.Text=h.memo;};
        items.MouseDoubleClick+=(_,_)=>{if(items.SelectedItem is Highlight h)_=Move(h.page,h.quote);};
        Add(bar,"保存选段",()=>{
            if(busy||original.SelectedText.Trim().Length is 0 or >6000){status.Text="请选取 1 至 6000 字原文。";return;}
            notes.Notes.Add(new(Guid.NewGuid().ToString(),notes.Page,original.SelectedText,memo.Text));
            Save();items.ItemsSource=notes.Notes.ToArray();memo.Clear();status.Text="摘录已保存，可在科研项目中关联。";
        });
        Add(bar,"删除选段",()=>{if(!busy&&items.SelectedItem is Highlight h&&MessageBox.Show(win,"删除后引用该摘录的结果需重新核对。","删除摘录",MessageBoxButton.OKCancel)==MessageBoxResult.OK){notes.Notes.Remove(h);Save();items.ItemsSource=notes.Notes.ToArray();}});
        await Move(Math.Clamp(notes.Page,1,count),focus,true);
        win.Closing+=(_,e)=>{if(busy){e.Cancel=true;return;}try{Save();}catch{e.Cancel=MessageBox.Show(win,"无法保存，仍要放弃更改？","批注",MessageBoxButton.YesNo)!=MessageBoxResult.Yes;}};
        win.ShowDialog();return changed;
    }
}
