using Microsoft.Win32;
namespace Muse;

public partial class Shell {
    void PrivateClick(object sender,RoutedEventArgs args){
        if(task!=null||selecting)return;
        timer.Stop();
        var panel=new DockPanel{Margin=new Thickness(20)};
        var dialog=new Window{Owner=this,Title="私密沙盒 · 仅本机",Width=920,Height=700,Content=panel,WindowStartupLocation=WindowStartupLocation.CenterOwner};
        var tools=new WrapPanel();
        var notice=new TextBlock{Text="仅本机阅读与翻译。登记期间当前库暂停外部模型及 MCP 共享。已保存的历史片段及原文件同步设置不变。",TextWrapping=TextWrapping.Wrap,Margin=new Thickness(4,12,4,12)};
        var list=new ListBox{Height=104};
        var pages=new ComboBox{Margin=new Thickness(0,8,0,8),DisplayMemberPath="Number"};
        var source=new TextBox{IsReadOnly=true,TextWrapping=TextWrapping.Wrap,VerticalScrollBarVisibility=ScrollBarVisibility.Auto};
        var translation=new TextBox{IsReadOnly=true,TextWrapping=TextWrapping.Wrap,Height=145,VerticalScrollBarVisibility=ScrollBarVisibility.Auto,Margin=new Thickness(0,12,0,0)};
        foreach(var x in new FrameworkElement[]{tools,notice,list,pages,translation}){
            DockPanel.SetDock(x,x==translation?Dock.Bottom:Dock.Top);panel.Children.Add(x);
        }
        panel.Children.Add(source);
        using var lifetime=new CancellationTokenSource();
        CancellationTokenSource? action=null;
        string[] files=[];
        void Refresh(){
            files=db.PrivateFiles.GetValueOrDefault(db.ActiveId)?.ToArray()??[];
            list.ItemsSource=files.Select(Path.GetFileName).ToArray();
            source.Clear();translation.Clear();pages.ItemsSource=null;
        }
        void Persist(List<string> next){
            var mode=LibraryMode.Load(db.ActiveId);
            mode.Mcp=mode.Online=false;mode.Strategy=mode.Policy="local";mode.Grants.Clear();mode.Save(db.ActiveId);
            var old=db.PrivateFiles.GetValueOrDefault(db.ActiveId)??[];
            db.PrivateFiles[db.ActiveId]=next;
            try{db.Save();}catch{db.PrivateFiles[db.ActiveId]=old;throw;}
            lib.HideBlocked(db);Refresh();Interlocked.Exchange(ref dirty,1);
        }
        void ButtonFor(string label,Func<CancellationToken,Task> run){
            var button=new Button{Content=label,Padding=new Thickness(12,6,12,6),Margin=new Thickness(3)};
            button.Click+=async (_,_)=>{
                if(action!=null)return;
                action=CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token);
                tools.IsEnabled=list.IsEnabled=pages.IsEnabled=false;
                try{await run(action.Token);}
                catch(OperationCanceledException){notice.Text="已取消。";}
                catch(Exception){notice.Text="本机操作未完成，请检查文件、模型与存储权限。没有外发。";}
                finally{action.Dispose();action=null;tools.IsEnabled=list.IsEnabled=pages.IsEnabled=true;}
            };
            tools.Children.Add(button);
        }
        ButtonFor("添加私密文件",ct=>{
            var pick=new OpenFileDialog{Title="选择私密文件，不移动原件",Multiselect=true,DereferenceLinks=false};
            if(pick.ShowDialog(dialog)==true){
                var next=files.Union(pick.FileNames.Select(Guard.Local),StringComparer.OrdinalIgnoreCase).ToList();
                if(next.Any(p=>!Reader.Supported(p)||Guard.Inside(Store.Home,p)))throw new InvalidDataException();
                Persist(next);
            }
            return Task.CompletedTask;
        });
        ButtonFor("本机阅读",async ct=>{
            if(list.SelectedIndex<0)return;
            var path=Guard.Local(files[list.SelectedIndex]);source.Clear();translation.Clear();
            pages.ItemsSource=await Task.Run(()=>Reader.Pages(path,ct),ct);
            pages.SelectedIndex=0;
        });
        pages.SelectionChanged+=(_,_)=>{source.Text=(pages.SelectedItem as PageText)?.Text??"";translation.Clear();};
        ButtonFor("翻译选段或当前页",async ct=>{
            string text=source.SelectedText==""?source.Text:source.SelectedText;
            if(text.Length is <1 or >3500){notice.Text="请选择 1 至 3500 字。";return;}
            try{
                await engine.Route(db,Engine.Qwen,_=>{},ct);
                translation.Text=await engine.Ask([new{role="user",content="请只输出简体中文译文，保留单位和数字。\n"+text}],_=>{},ct);
            }finally{engine.Stop();}
        });
        ButtonFor("解除隔离",ct=>{
            if(list.SelectedIndex>=0&&MessageBox.Show(dialog,"解除后授权目录中的文件可重新进入检索，自动外发权限不会恢复。","解除隔离",MessageBoxButton.OKCancel,MessageBoxImage.Warning,MessageBoxResult.Cancel)==MessageBoxResult.OK)
                Persist(files.Where((_,i)=>i!=list.SelectedIndex).ToList());
            return Task.CompletedTask;
        });
        var cancel=new Button{Content="停止",Margin=new Thickness(4)};cancel.Click+=(_,_)=>action?.Cancel();
        DockPanel.SetDock(cancel,Dock.Bottom);panel.Children.Insert(0,cancel);
        dialog.Closing+=(_,e)=>{if(action!=null){e.Cancel=true;action.Cancel();}};
        try{Refresh();dialog.ShowDialog();}
        finally{lifetime.Cancel();source.Clear();translation.Clear();pages.ItemsSource=null;timer.Start();RenderLibrary();Inspect();}
    }
}
