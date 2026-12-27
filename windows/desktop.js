// Adapt the shared workspace transport to WebView2. The host still checks
// message origin, library and operation permissions on every request.
window.webkit={messageHandlers:{study:{postMessage:m=>{
 if(m.op==='wpsBridge78'&&m.action==='start')m.papers=desk.all.filter(d=>!d.graphSkip50).map(d=>({
   id:d.id,title:d.aliasTitle||d.title||'',authors:d.authors||'',year:String(d.year||''),journal:d.journal||'',doi:d.doi||''
 }));
 window.chrome.webview.postMessage(m)
}}}};
function windowsNames84(){
 for(const d of list)d.displayName84=desk.state.displayNames84?.[d.id]||''
}
const startWindows=desk.start.bind(desk);
desk.start=async function(){
 await startWindows();
 const controls=document.createElement('div');
 controls.className='row';controls.id='sourcesWindows';
 for(const value of ['local','both','zot']){
   const btn=$(value);
   controls.append(btn);
   btn.onclick=async()=>{
     if(working||desk.running||docs.size)return msg('请先导出精读内容并刷新后再切换来源。');
     await run('正在切换文献来源…',async()=>{
       const next=value==='local'?null:await syncZot(null);
       localRows=value==='zot'?[]:await nativeRequest('deskFiles');
       catalog=next;mode=value;active=null;checked.clear();revision++;
       $('filter').value='';fullHits.clear();desk.index();desk.switch(true);
       if(catalog)prepareClasses([...catalog.entries.values()]);else classButton.hidden=true;
       msg('已读取 '+list.length+' 篇文献');
     });
   }
 }
 $('deskFind').prepend(controls);
 $('deskTools').append(classButton);
 const source=document.createElement('select');
 source.setAttribute('aria-label','主对话检索来源');
 for(const [value,label] of [['off','对话 · 只查本库'],['both','对话 · 本库与 Zotero'],['zot','对话 · 只查 Zotero']])source.add(new Option(label,value));
 source.value=config.zSource==='local'?'off':config.zSource;
 source.onchange=async()=>{try{config=await nativeRequest('zSource',{source:source.value})}catch(e){source.value=config.zSource;msg(e.message)}};
 $('deskTools').append(source);
 const rename=desk.button('一键重命名',()=>{
   if(working)return;
   const picks=list.filter(d=>checked.has(d.id));
   if(!picks.length||picks.length>10000)return msg('每次请勾选 1 至 10000 篇文献。');
   library55.names84(picks.map(d=>({...d,name:d.title,protected:true,frontTitle84:d.key?'':frontTitle84(d.sample)})))
 });
 rename.id='rename84';
 $('paperActions').after(rename);
 const sync=()=>rename.hidden=$('paperActions').hidden;
 sync();new MutationObserver(sync).observe($('paperActions'),{attributes:true,attributeFilter:['hidden']});
 document.body.dataset.readyWindows='true';
};
document.addEventListener('keydown',e=>{
 if(e.ctrlKey&&!e.altKey&&e.key==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();$('filter').focus()}
});
