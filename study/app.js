'use strict';
const $=id=>document.getElementById(id), esc=escapeXML;
let token=0,working=false,mode='local',tab='overview',list=[],visible=[],limit=80,active=null;
const pending=new Map(),docs=new Map(),checked=new Set();
const aiBusy69={active:0,ops:new Set()};

function fmtTokens77(n){
 n=Number(n)||0;
 if(n>=1e6)return (n/1e6).toFixed(1)+'M';
 if(n>=1e3)return (n/1e3).toFixed(1)+'k';
 return String(n);
}
function renderStatusLights69(){
 const box=$('statusLights69');if(!box)return;
 const c=typeof config==='object'&&config?config:{};
 const profiles=Array.isArray(c.profiles57)?c.profiles57:[];
 const pills=[];
 const hasLocal=!!(c.q4||c.q9||c.qwen||c.muse);
 const localOn=c.choice!=='off';
 const localReady=hasLocal&&localOn&&!/中断|失败/.test(String(c.state||''));
 const localBusy=localOn&&(aiBusy69.active>0&&(!profiles.some(p=>p.enabled&&p.savedKey)||c.strategy==='local')||/正在准备|正在加载|正在连接|正在释放/.test(String(c.state||'')));
 const localCls=!localOn?'lightErr69':localBusy?'lightWarn69 lightPulse69':localReady?'lightOk69':'lightErr69';
 const localName=c.choice==='q4'?'本机 4B':c.choice==='q9'?'本机 9B':hasLocal?'本机模型':'本机未装';
 pills.push('<button type="button" class="lightPill69'+(localOn?'':' lightMuted75')+'" data-toggle-local75="1" title="点击直接'+(localOn?'停用':'启用')+'本机模型（'+(localOn?'绿灯=使用中':'红灯=已停用')+'）"><i class="lightDot69 '+localCls+'"></i>'+esc(localName)+'</button>');
 for(const p of profiles){
   const ok=!!p.savedKey;
   const isOn=!!p.enabled;
   const isBusy=isOn&&aiBusy69.active>0&&ok&&(c.strategy!=='local');
   const cls=!isOn?'lightErr69':isBusy?'lightWarn69 lightPulse69':ok?'lightOk69':'lightWarn69';
   const u=p.usage77||{};
   const balStr=u.balanceText?(' · '+u.balanceText):'';
   const tokStr=u.totalTokens?(' · 本机累计 '+fmtTokens77(u.totalTokens)+' tokens ('+u.calls+'次)'):'';
   const title=esc(p.name)+' ('+esc(p.model)+')'+esc(balStr+tokStr)+' · '+(!isOn?'已停用（红灯 · 点击重新启用）':isBusy?'正在调用…':ok?'已启用（绿灯 · 点击停用）':'已启用，密钥待核对（点击停用或点右侧调参图标配置）');
   pills.push('<button type="button" class="lightPill69'+(isOn?'':' lightMuted75')+'" data-toggle-prof75="'+esc(p.id)+'" title="'+title+'"><i class="lightDot69 '+cls+'"></i>'+esc(p.name)+(u.balanceText?'<span style="opacity:.82;font-weight:600">'+esc(balStr)+'</span>':'')+'</button>');
 }
 const tuneIcon='<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="2" y1="4" x2="14" y2="4"/><circle cx="6" cy="4" r="1.8" fill="var(--card)"/><line x1="2" y1="8" x2="14" y2="8"/><circle cx="11" cy="8" r="1.8" fill="var(--card)"/><line x1="2" y1="12" x2="14" y2="12"/><circle cx="5" cy="12" r="1.8" fill="var(--card)"/></svg>';
 pills.push('<button type="button" class="lightPill69 lightTune75" data-go-modes="1" title="打开模型与 API 详细设置" aria-label="模型与 API 设置">'+tuneIcon+'</button>');
 box.innerHTML=pills.join('');
 box.querySelectorAll('[data-toggle-local75]').forEach(b=>b.onclick=async()=>{
   b.disabled=true;
   try{
     config=await nativeRequest('quickToggle75',{kind:'local'});
     renderStatusLights69();
     msg(config.choice==='off'?'已关闭本机模型':'已开启本机模型');
   }catch(e){msg(e.message||'切换失败')}finally{b.disabled=false}
 });
 box.querySelectorAll('[data-toggle-prof75]').forEach(b=>b.onclick=async()=>{
   const pid=b.dataset.toggleProf75;b.disabled=true;
   try{
     config=await nativeRequest('quickToggle75',{kind:'profile',profileId:pid});
     renderStatusLights69();
     const hit=(config.profiles57||[]).find(x=>x.id===pid);
     if(hit)msg((hit.enabled?'已启用 ':'已停用 ')+hit.name);
   }catch(e){msg(e.message||'切换失败')}finally{b.disabled=false}
 });
 box.querySelectorAll('[data-go-modes]').forEach(b=>b.onclick=()=>{tab='modes';render()});
}
function nativeRequest(op,data={}){
 const id=++token;
 const isAI=op==='analyze'||op==='translate'||op==='verifyProfile57'||op==='verify56';
 if(isAI){aiBusy69.active++;aiBusy69.ops.add(id);renderStatusLights69()}
 return new Promise((resolve,reject)=>{
    pending.set(id,{resolve,reject,isAI});
    const message={...data,op,id};
    if(/Profile|Routing57|Auto57|verify56/.test(op)){
      const timer=setTimeout(()=>{if(pending.delete(id)){if(isAI){aiBusy69.active=Math.max(0,aiBusy69.active-1);aiBusy69.ops.delete(id);renderStatusLights69()}reject(Error('请求超时，请刷新核对结果，不会自动重发'))}},180000);
      pending.get(id).timer=timer
    }
    if(window.webkit?.messageHandlers?.study)window.webkit.messageHandlers.study.postMessage(message);
    else if(window.chrome?.webview)window.chrome.webview.postMessage(message);
    else{if(isAI){aiBusy69.active=Math.max(0,aiBusy69.active-1);aiBusy69.ops.delete(id);renderStatusLights69()}reject(Error('请在 卷中灯 reflantern 中打开文献研究'))}
 });
}
function receive(res){
 const item=pending.get(res.id);if(!item)return;
 if(item.timer)clearTimeout(item.timer);pending.delete(res.id);
 if(item.isAI){aiBusy69.active=Math.max(0,aiBusy69.active-1);aiBusy69.ops.delete(res.id);renderStatusLights69()}
 if(res.error)item.reject(Error(res.error));else item.resolve(res.value);
}
window.chrome?.webview?.addEventListener('message',event=>receive(event.data));
const msg=s=>$('status').textContent=s;
async function run(label,fn){
 if(working)return;
 working=true;document.body.setAttribute('aria-busy','true');$('work').inert=true;$('list').inert=true;msg(label);
 try{await fn()}catch(e){msg(e.message||'未完成，请重试')}
 finally{working=false;$('work').inert=false;$('list').inert=false;document.body.removeAttribute('aria-busy')}
}
let groups=groupCatalog([],new Map(),'local'),anchor=null;
function rebuildGroups(selected='all'){
 groups=groupCatalog(list,paths,mode);
 const el=$('collection');
 el.replaceChildren(new Option('全部分类 · '+list.length,'all'));
 for(const k of groups.order)el.add(new Option(groups.labels.get(k)+' · '+groups.totals.get(k),k));
 el.hidden=!list.length;
 lastCollection=groups.labels.has(selected)?selected:'all';el.value=lastCollection;
 directory=null;anchor=null;stopOverview();
 const ids=new Set(list.map(r=>r.id));
 for(const id of checked)if(!ids.has(id))checked.delete(id);
}
function selectGroup(key){
 if(working){$('collection').value=lastCollection||'all';return}
 if(initial==='desk'&&!desk.reading&&tab==='overview'){
   if(graphLayout!=='library')graphLayout=key==='all'?'groups':'network';
   if(key==='all')dense51=false;
   document.body.classList.remove('matches53');
 }
 resetExploration();lastCollection=key;$('collection').value=key;limit=80;anchor=null;onlyChecked=false;
 if(initial!=='desk'&&mode!=='local'&&catalog)scopeSuggestions();
 $('list').scrollTop=0;results();
 if(initial==='desk'&&typeof oneDesk!=='undefined')oneDesk.refreshScope60();
}
function openPaper(d){
 run('正在读取文献…',async()=>{
   if(tab==='library'){centerId=d.id;pageNo=0;libraryGraph();msg('已切换中心文档');return}
   active=await read(d);tab='read';render();if(initial==='desk')await desk.note(d,{read47:Date.now()/1000});msg('摘录仅保留在本窗口，关闭前请导出。')
 });
}
function mark(ids,on){
 for(const id of ids)if(on)checked.add(id);else checked.delete(id);
 for(const el of $('list').querySelectorAll('input'))el.checked=checked.has(el.dataset.id);
 counts();
 if(tab==='overview')overview();
}
function togglePaper(id,on,extend=false){
 const i=visible.findIndex(d=>d.id===id),j=visible.findIndex(d=>d.id===anchor);
 mark(extend&&i>=0&&j>=0?visible.slice(Math.min(i,j),Math.max(i,j)+1).map(d=>d.id):[id],on);
 anchor=id;
}
function results(){
 if(typeof windowsNames84==='function')windowsNames84();
 if(tab!=='modes'&&document.body.classList.contains('modeScreen59')){
   document.body.classList.remove('modeScreen59');$('settingsNav59')?.remove();stopModelPoll57();msg('')
 }
 const home=initial==='desk';
 const q=$('filter').value.trim().toLowerCase();
 const accept56=home?focus56.scope():()=>true;
 visible=list.filter(d=>accept56(d)&&(!lastCollection||lastCollection==='all'||groups.members.get(d.id)?.includes(lastCollection))&&
   (!q||fullHits.has(d.key)||fullHits.has(d.aliasKey)||d.aliases?.some(k=>fullHits.has(k))||[d.displayName84,d.aliasTitle,d.abstract,d.sample,d.title,d.fileLabel,d.authors,d.year,d.tags,d.journal,d.doi,d.category,d.zh,d.zhAbs,d.suggestion].join(' ').toLowerCase().includes(q)));
 if(home&&(desk.reading||tab!=='overview'))visible=library55.sort(visible);
 const root=$('list');root.replaceChildren();
 for(const d of visible.slice(0,limit)){
   const el=document.createElement('div');el.className='entry'+(d.id===active?.id?' active':'');
   el.innerHTML='<input type="checkbox" aria-label="勾选文献" '+(checked.has(d.id)?'checked':'')+'><button><span>'+esc(d.displayName84||d.title)+'</span><small>'+esc([docs.has(d.id)?'已提取':'',d.key?'Zotero':'',d.year,d.authors||d.category].filter(Boolean).join(' · ')||'已收录')+'</small>'+(d.suggestion?'<small class="recommend">建议 · '+esc(d.suggestion)+'</small>':'')+'</button>';
   el.querySelector('button').onclick=()=>openPaper(d);
   if(home){
     const b=el.querySelector('button');
     b.querySelector('span').textContent=(d.star?'★ ':'')+(d.displayName84||d.zh||d.title);
     b.querySelector('small').textContent=[lab47.metric(d),d.category,publication55(lab47.meta(d)),d.rate?d.rate+' 分':''].filter(Boolean).join(' · ');
     bilingual48.label(b.querySelector('span'),d,d.star?'★ ':'');
     original55(b.querySelector('span'),d);
     desk.bindRow(b,d);el.oncontextmenu=b.oncontextmenu;b.oncontextmenu=null;
   }
   const input=el.querySelector('input');input.dataset.id=d.id;
   input.setAttribute('aria-label','勾选 '+d.title);
   input.onclick=e=>togglePaper(d.id,input.checked,e.shiftKey);
   el.title=groups.members.get(d.id).map(k=>groups.labels.get(k)).join(' · ');
   el.dataset.paper=d.id;
   if(tab==='overview'){
     const pin=document.createElement('button');pin.className='pin';
     pin.title='以此文献为起点';pin.setAttribute('aria-label','探索关联 · '+d.title);
     pin.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 9l6-4M6 11l7 4"/><circle cx="4" cy="10" r="2.6"/><circle cx="15" cy="4" r="2.6"/><circle cx="15" cy="16" r="2.6"/></svg>';
     pin.onclick=()=>{
       if(onlyChecked&&!checked.has(d.id)){onlyChecked=false;resetExploration();overview()}
       overviewSession?.focus(d.id);
     };
     el.append(pin);
   }
   root.append(el);
 }
 $('next').hidden=limit>=visible.length;counts();
 $('paperCount').hidden=!list.length;
 $('filter').hidden=!list.length&&!q;
 if(tab==='overview')overview();
 else stopOverview();
 const mac=!!window.webkit?.messageHandlers?.study;
 $('paperTabs').hidden=mac&&!active&&!['library','modes'].includes(tab);
 for(const btn of document.querySelectorAll('[data-tab]')){
   const t=btn.dataset.tab;
   btn.hidden=(!active&&['read','map','network','table'].includes(t))||(mac&&['library','modes'].includes(t)&&tab!==t);
 }
 if(home)desk.layout();
}
function batchPlan(){
 const done=new Set(Array.from(docs.values(),identity)),ids=new Set(),todo=[];
 let remaining=0;
 for(const row of list){
   if(!checked.has(row.id)||docs.has(row.id))continue;
   const key=identity(row);
   if(done.has(key)||ids.has(key))continue;
   ids.add(key);remaining++;
   if(todo.length<Math.min(50,100-docs.size))todo.push(row);
 }
 return {todo,remaining};
}
function counts(){
 const n=visible.reduce((v,d)=>v+Number(checked.has(d.id)),0);
 $('checkAll').disabled=!visible.length;
 $('checkAll').checked=!!n&&n===visible.length;
 $('checkAll').indeterminate=n>0&&n<visible.length;
 $('allLabel').title='勾选当前结果全部 '+visible.length+' 篇，包含未展开的页面';
 $('count').textContent=visible.length+' 篇'+(checked.size?' · 已选 '+checked.size:'');
 $('paperActions').hidden=!checked.size;
 $('xlsx').hidden=!docs.size;
 $('xlsx').textContent='导出 Excel · '+docs.size;$('xlsx').disabled=!docs.size;
 const {todo,remaining}=checked.size?batchPlan():{todo:[],remaining:0};
 $('batch').disabled=!todo.length;
 $('batch').textContent=!remaining?'已提取':!todo.length?'工作区已满':remaining>todo.length?'提取 '+todo.length+' / '+remaining:'批量提取 '+todo.length;
 $('batch').title=todo.length?'本批读取 '+todo.length+' 篇，已提取的文献会跳过':'最多保留 100 篇，导出后刷新工作区';
}
function welcome(){
 const root=$('work'),local=mode==='local';
 const kind=mode+(catalog&&mode!=='local'?'-online':'');
 if(root.firstElementChild?.dataset.blank===kind)return;
 const title=local?'从文献开始探索图谱':catalog?'当前范围暂无文献':'Zotero 未连接';
 root.innerHTML='<section class="paperBlank" data-blank="'+kind+'"><svg viewBox="0 0 80 72" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="12" width="39" height="49" rx="5" transform="rotate(-12 33 36)" fill="currentColor" fill-opacity=".09" stroke-opacity=".45"/><path d="M32 8H51L64 21V56Q64 62 58 62H32Q26 62 26 56V14Q26 8 32 8Z" fill="currentColor" fill-opacity=".08"/><path d="M51 8V18Q51 21 54 21H64M35 30H54M35 39H54M35 48H47"/></svg><h2>'+title+'</h2><div class="row"></div></section>';
 const add=(label,fn)=>{
   const btn=document.createElement('button'),actions=root.querySelector('.row');
   btn.textContent=label;btn.onclick=fn;if(!actions.children.length)btn.className='primary';
   actions.append(btn);
 };
 if(initial==='desk'){
   if(desk.starred){add('返回全部资料',()=>$('stars').click());return}
   if(window.webkit)add('引用网络',()=>citationDesk52([]));
   add('设置扫描范围',()=>oneDesk.manage());add('导入资料',()=>$('deskImport').click());return
 }
 if(local&&window.webkit?.messageHandlers?.study)add('导入文档',()=>run('',async()=>{await nativeRequest('pickPapers')}));
 if(local)add('打开 Zotero 图谱',()=>change('zot',true));
 else {
   add(catalog?'查看全部文献':'重新连接',()=>change('zot',true));
   add('返回本库',()=>change('local'));
 }
}
function refreshEmptyShelf(){
 if(!working&&!active&&!docs.size&&!list.length&&mode==='local'&&['overview','read'].includes(tab))change('local',true);
}
function reset(){
 resetExploration();directory=null;centerId='';pageNo=0;graphFilter='all';docs.clear();relationType="all";selectedEdge=-1;graphPage=0;checked.clear();list=[];active=null;$('filter').value='';limit=80;tab='overview';onlyChecked=false;rebuildGroups();render();
}
// Only the source preference persists. In-memory catalogues belong to this window.
let catalog=null,localRows=[],lastCollection='',revision=0,fullHits=new Set(),searchTimer;
const zpage=(path,start=0,{server=catalog?.server||'',query='',since=-1,versions=false}={})=>
 nativeRequest('zPage',{path,start,server,query,since,versions});
const zget=async(path,start=0)=>(await zpage(path,start)).rows;
async function syncZot(previous,current=()=>true){
 const probe=await zpage('collections',0,{server:''});
 const {server,version,client}=probe;
 if(!Array.isArray(probe.rows))throw Error('无法读取 Zotero 分类');
 const same=server&&server===previous?.server&&/^\d+$/.test(version)&&/^\d+$/.test(previous.version);
 const delta=same&&Number(version)>=Number(previous.version);
 async function pull(path,options={}){
   const rows=[],seen=new Set();
   for(let start=0;start<=50000;start+=100){
     if(!current())throw Error('已切换来源');
     const res=path==='collections'&&!start?probe:await zpage(path,start,{server,...options});
     if(server&&(res.server!==server||res.version!==version))throw Error('文献库正在变化，请稍后刷新');
     const batch=options.versions?Object.entries(res.rows).map(([key,v])=>({key,v:Number(v)})):res.rows;
     if(!Array.isArray(batch))throw Error('Zotero 返回格式异常');
     for(const x of batch){
       if(!keyOK(x.key)||seen.has(x.key))throw Error('Zotero 分页发生变化，请刷新');
       seen.add(x.key);
     }
     rows.push(...batch);
     if(batch.length<100)return rows;
   }
   throw Error('个人库超过当前分页上限');
 }
 // Moving a record to Trash can change membership without advancing the
 // library version. Check the small map of active keys even on equal revisions.
 const live=new Map();
 if(server)for(const {key,v} of await pull('items/top',{versions:true})){
   if(!Number.isSafeInteger(v)||v<0)throw Error('Zotero 条目版本异常');
   live.set(key,v);
 }
 let since=delta?Number(previous.version):-1;
 let fetchRows=!delta;
 if(delta){
   for(const [key,v] of live)if(previous.live.get(key)!==v){
     // An item restored from Trash can retain an older object version.
     since=Math.min(since,v-1);fetchRows=true;
   }
   if(!fetchRows&&live.size===previous.live.size&&version===previous.version)return previous;
 }
 const sets=await pull('collections');
 const entries=new Map(delta?previous.entries:[]);
 for(const k of entries.keys())if(!live.has(k))entries.delete(k);
 const changes=fetchRows?await pull('items/top',{since}):[];
 if(server){
   const keys=new Set(changes.map(r=>r.key));
   for(const [key,v] of live)if((!delta||previous.live.get(key)!==v)&&!keys.has(key))throw Error('题录正在更新，请稍后重试');
 }
 for(const row of changes){
   if(server&&!live.has(row.key))continue;
   if(!row.data)throw Error('题录缺少必要字段');
   if(['annotation','note'].includes(row.data.itemType)){entries.delete(row.key);continue}
   const item=zotMeta(row);
   item.groups=row.data.collections||[];item.sample=item.abstract.slice(0,360);
   entries.set(row.key,item);
 }
 return {server,version,client,sets,entries,live};
}
function combine(local,items){
 const known=new Map(local.map((d,i)=>[d.sample?.match(/\b10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i)?.[0].replace(/[.,;]+$/,'').toLowerCase(),i]).filter(([doi])=>doi));
 const out=[...local];
 for(const d of items){
   const doi=identity(d).slice(4);
   if(d.doi&&known.has(doi)){
     const i=known.get(doi),existing=out[i];
     const meta=existing.key||existing.aliasKey?{}:{aliasKey:d.key,year:d.year,doi:d.doi,abstract:d.abstract,authors:d.authors,tags:d.tags,aliasTitle:d.title};
     out[i]={...existing,...meta,groups:[...new Set([...(existing.groups||[]),...d.groups||[]])],
       aliases:[...(existing.aliases||[]),d.key],related:[...new Set([...(existing.related||[]),...d.related||[]])]};

     continue;
   }
   if(d.doi)known.set(doi,out.length);
   out.push(d);
 }
 return out;
}
// Leave each paper out of its own neighbourhood. Never use annotations, PDF text
// or external requests. Common terms have bounded posting lists for large libraries.
function zotSuggestions(papers,sets){
 const skip=new Set('the and for are with from that into study studies results patients trial effect effects using after review randomized group treatment analysis'.split(' '));
 const features=(d)=>{
   const f=new Map();
   for(const [s,w,n] of [[d.title,4,300],[d.tags,4,240],[d.journal,1,120],[d.abstract,1,800]]){
     for(const part of (s||'').slice(0,n).normalize('NFKC').toLowerCase().match(/[\u3400-\u9fff]+|[a-z][a-z0-9-]{2,}/g)||[]){
       if(skip.has(part))continue;
       if(/^[a-z]/.test(part))f.set(part,Math.max(w,f.get(part)||0));
       else for(let i=1;i<part.length;i++){const word=part.slice(i-1,i+1);f.set(word,Math.max(w,f.get(word)||0))}
     }
   }
   return f;
 };
 const index=new Map(),docs=[],out=new Map(),names=new Map(sets.map(x=>[x.key,x.data.name]));
 for(const d of papers){
   const labels=d.groups.filter(k=>names.has(k));
   if(!labels.length)continue;
   const doc={key:d.key,labels,f:features(d),norm:0};
   docs.push(doc);
   for(const t of doc.f.keys()){
     if(!index.has(t))index.set(t,[]);
     const hits=index.get(t);if(hits.length<=180)hits.push(doc);
   }
 }
 const weights=new Map();
 for(const [t,rows] of index)if(rows.length<=180)weights.set(t,(1+Math.log((docs.length+1)/(1+rows.length)))**2);
 for(const doc of docs){
   for(const [t,v] of doc.f)doc.norm+=v*v*(weights.get(t)||0);
   doc.norm=Math.sqrt(doc.norm);
 }
 for(const d of papers){
   const f=features(d),hits=new Map(),votes=new Map();
   let norm=0;
   for(const [t,v] of f){
     const w=weights.get(t);
     if(!w)continue;
     norm+=w*v*v;
     for(const r of index.get(t)){
       if(r.key===d.key)continue;
       const h=hits.get(r)||{dot:0,n:0};
       h.dot+=w*v*r.f.get(t);h.n++;hits.set(r,h);
     }
   }
   const nearest=[];
   for(const [r,h] of hits){
     const sim=h.dot/(Math.sqrt(norm)*r.norm);
     if(h.n>=2&&sim>=.19)nearest.push({sim,labels:r.labels});
   }
   for(const {sim,labels} of nearest.sort((a,b)=>b.sim-a.sim).slice(0,6)){
     for(const k of labels){
       const a=votes.get(k)||{key:k,score:0,n:0,best:0};
       a.n++;a.best=Math.max(a.best,sim);a.score+=sim**2/Math.sqrt(labels.length);votes.set(k,a);
     }
   }
   const [best,next]=[...votes.values()].sort((x,y)=>y.score-x.score);
   if(best&&/bladder|膀胱/i.test(names.get(best.key))&&!/bladder|膀胱|排尿|urinary/i.test([d.title,d.abstract,d.tags].join(' ')))continue;
   if(best&&(best.n>=2&&best.best>=.29||best.best>=.62)&&(!next||best.score>1.35*next.score))out.set(d.key,best);
 }
 return out;
}
function applyCatalog(selected){
 paths=new Map();
 const names=new Map(catalog.sets.map(x=>[x.key,x.data]));
 for(const [key,data] of names){
   let label=data.name,parent=data.parentCollection,depth=0;
   while(names.has(parent)&&depth++<12){const up=names.get(parent);label=up.name+' / '+label;parent=up.parentCollection}
   paths.set(key,label);
 }
 const rows=[...catalog.entries.values()];
 list=combine(mode==='both'?localRows:[],rows);
 rebuildGroups(selected);prepareClasses(rows);fullHits.clear();results();
 if(tab==='library')libraryGraph();
 $('zState').textContent='Zotero '+(catalog.client||'API v3')+' · '+rows.length+' 条题录';
}
async function updateCatalog(){
 if(initial==='desk')return;
 if(review.open||writing||working||!config.zSource||config.zSource==='off'||mode==='local'||checked.size||docs.size||$('filter').value)return;
 const r=revision,old=catalog;
 try{
   const next=await syncZot(old,()=>r===revision);
   if(next===old||review.open||writing||r!==revision||working||checked.size||docs.size||$('filter').value)return;
   catalog=next;applyCatalog(lastCollection);
 }catch{if(r===revision)$('zState').textContent='暂未连接 · 列表可能过期，稍后重试'}
}
setInterval(updateCatalog,120000);
function change(next,refresh=false,remember=false){
 if(working){$('autoZ').checked=mode!=='local';return}
 const collection=$('collection').value;
 if(docs.size){
   $('collection').value=lastCollection;$('autoZ').checked=mode!=='local';
   $('status').innerHTML='切换或刷新会清空本窗口的摘录和修改。请先导出。 <button id="confirm" class="tiny">确认清空并切换</button> <button id="stay" class="tiny">取消</button>';
   $('stay').onclick=()=>msg('保留当前工作区');
   $('confirm').onclick=()=>{docs.clear();$('collection').value=collection;change(next,refresh,remember)};
   return;
 }
 run('正在加载目录…',async()=>{
   ++revision;clearTimeout(searchTimer);
   if(next==='initial'){
     if(typeof windowsSetup84==='function')await windowsSetup84();
     config=await nativeRequest('modes');config.zSource||='off';scopeTagLabel();
     next=initial==='zot'?'zot':'local';
     if(initial==='zot')initial='';
   }
   if(remember){
     config=await nativeRequest('zSource',{source:next});
     if(next==='off'){catalog=null;next='local'}
   }
   $('autoZ').checked=next!=='local';
   $('chatZ').hidden=next==='local';$('chatZ').value=next;
   classButton.hidden=true;papers=[];paths.clear();proposals.clear();
   mode=next;reset();fullHits.clear();results();
   for(const id of ['local','both','zot'])$(id).classList.toggle('on',mode===id);

   $('zState').textContent=mode==='local'?'':'正在连接本机 Zotero…';
   if(mode!=='zot'){localRows=await nativeRequest('list');list=localRows;rebuildGroups();results()}
   if(['library','modes'].includes(initial)){tab=initial;initial='';render()}
   if(mode!=='local'){
     try{
       if(refresh||!catalog)catalog=await syncZot(catalog);
       applyCatalog(refresh?'all':collection);
     }catch{
       catalog=null;results();$('zState').textContent='未连接 · 启动 Zotero 后刷新';
       msg('请在 Zotero 设置 → 高级中允许本机应用访问。未改动任何文献。');return;
     }
   }else lastCollection='all';
   msg(window.chrome?.webview?'已读取 '+list.length+' 条目录记录':'')
 });
}
function filterLibrary(){
 resetExploration();clearTimeout(searchTimer);fullHits.clear();limit=80;anchor=null;onlyChecked=false;$('list').scrollTop=0;results();
 const q=$('filter').value.trim(),r=revision;
 if(catalog&&mode!=='local')$('zState').textContent='Zotero '+(catalog.client||'API v3')+' · 本机题录';
 if(q.length<2||q.length>160||mode==='local'||!catalog)return;
 $('zState').textContent='正在补查 Zotero 全文索引…';
 searchTimer=setTimeout(async()=>{
   const current=()=>revision===r&&$('filter').value.trim()===q;
   try{
     const hits=await pages(async(p,start)=>{
       if(!current())return [];
       return (await zpage(p,start,{query:q})).rows;
     },'items/top');
     if(!current())return;
     fullHits=new Set(hits.map(x=>x.key));results();
     $('zState').textContent='已补查 Zotero 本机全文索引 · 仅限已索引内容';
   }catch{if(current())$('zState').textContent='全文检索不可用 · 仅显示目录匹配'}
 },350);
}
async function read(item){
 if(docs.has(item.id))return docs.get(item.id);
 const dup=Array.from(docs.values()).find(x=>identity(x)===identity(item));
 if(dup)return dup;
 if(docs.size>=100)throw Error('工作区已达 100 篇，请先导出再刷新。');
 let doc;
 try{
   doc=item.key?await readZot(zget,item):assemble({...item,parts:await nativeRequest('read',{key:item.id})});
 }catch(err){
   if(!item.abstract&&!item.sample)throw err;
   doc=assemble({...item,parts:partsFor(item.abstract||item.sample,item.abstract?'摘要':'目录片段','abstract'),issues:['未取得全文，当前仅显示摘要或已保存片段。']})
 }
 if(!doc.parts.some(p=>p.kind==='body')&&item.aliasKey){
   try{
     const alt=await readZot(zget,{...item,key:item.aliasKey});
     if(alt.parts.some(p=>p.kind==='body'))doc=alt
   }catch{}
 }
 if(!doc.parts.length)doc.issues=['暂无可用正文或摘要'];
 docs.set(item.id,doc);return doc;
}
$('local').onclick=()=>change('local');$('zot').onclick=()=>change('zot',true);
$('collection').onchange=e=>selectGroup(e.target.value);
$('both').onclick=()=>change('both',true);
$('helpOpen').onclick=()=>$('studyHelp').showModal();
$('helpDone').onclick=()=>$('studyHelp').close();
$('prefsOpen').onclick=()=>$('sourcePrefs').showModal();
$('prefsDone').onclick=()=>$('sourcePrefs').close();
$('autoZ').onchange=e=>{$('sourcePrefs').close();change(e.target.checked?'both':'off',true,true)};
$('chatZ').onchange=e=>{$('sourcePrefs').close();const v=e.target.value;e.target.value=config.zSource;change(v,true,true)};
$('filter').oninput=filterLibrary;
$('refresh').onclick=()=>change(mode,true);
$('next').onclick=()=>{limit+=80;results()};
$('checkAll').onchange=e=>{anchor=null;mark(visible.map(d=>d.id),e.target.checked)};
$('clear').onclick=()=>{anchor=null;mark([...checked],false)};
$('batch').onclick=()=>run('正在提取…',async()=>{
 const {todo}=batchPlan();
 if(!todo.length)return;
 let failed=0,n=0;
 for(const item of todo){
   msg('正在核对 '+(++n)+' / '+todo.length);
   try{active=await read(item)}catch{failed++}
 }
 if(active)tab='table';
 render();const rest=batchPlan().remaining;
 msg('本批已提取 '+(n-failed)+' 篇 · 失败 '+failed+' 篇 · 剩余 '+rest+' 篇。'+(rest&&docs.size>=100?'工作区已满，请先导出。':'已按条目或 DOI 去重。'))
});
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(working)return;if(b.dataset.tab==='modes'){openSettings59();return}tab=b.dataset.tab;if(tab==='library'){centerId=active?.id||centerId;pageNo=0;}selectedEdge=-1;graphPage=0;render()});
function render(){
 results();$('work').scrollTop=0;
 document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 if(tab==='overview')return;
 if(tab==='modes'){modePanel();return} if(tab==='writing'){writingStudio67.draw();return} if(tab==='search'){searchHub79.draw();return} if(tab==='library'){libraryGraph();return} if(!active){tab='overview';render();return}
 const d=active;
 $('work').innerHTML='<section class="card"><div class="row split"><span class="tag">'+(initial==='desk'?esc(d.category):d.key?'Zotero':'本机知识库')+' · '+d.parts.length+' 段</span>'+(d.key?'<button id="jump" class="tiny">在 Zotero 中定位</button>':'')+'</div><h2>'+esc(d.title)+'</h2><small>'+esc([d.authors,d.journal,d.year,initial==='desk'?lab47.metric(d):'',d.doi,d.tags].filter(Boolean).join('  /  '))+'</small><p class="warn">'+esc(d.issues?.join(' · '))+'</p></section><div id="content"></div>';
 if(d.key)$('jump').onclick=()=>jump(d.key,0,false);
 if(tab==='network')showNetwork(d);else if(tab==='read'){reading(d);backlinks(d);if(initial==='desk'&&window.webkit?.messageHandlers?.study)readingPanel(d)}else if(tab==='table')table(d);else drawing(d);
}
function jump(key,page,pdf=true){run('正在定位…',async()=>{await nativeRequest('jump',{key,page,pdf});msg('已请求 Zotero 定位原文')})}
function reading(d){
 $('content').innerHTML='<section class="card evCard63"><div class="row split"><h3>AI 选读原句与结构化字段</h3><button id="ai" class="primary">✦ AI 选读证据</button></div><p class="evGuide63">用途：点击「AI 选读证据」让模型从原文中挑选最关键的原句并标出段号，不改写原文；下方自动提取的研究要素、分析人群与结局比较可点段号直达原文核对，并同步至「医学证据表」。</p><p id="summary"></p><div id="quotes"></div></section>'+
 '<section class="card evCard63"><div class="evGrid63"><div><h3>分析人群与时点</h3><div id="population"></div></div><div><h3>结局比较</h3><div id="observations"></div></div></div></section>'+
 '<section class="card"><div class="row"><h3>原文与批注</h3><input class="grow" type="search" id="find" placeholder="查找文本或输入 [段号]"><select id="kind" style="width:96px"><option value="">全部</option><option value="note">笔记批注</option></select></div><div id="parts"></div></section>';
 $('summary').textContent=d.summary||readingOverview(d);
 $('population').innerHTML=d.population.map(r=>'<div class="extra"><button class="tiny" data-pos="'+r.index+'">'+locator(r)+'</button> '+esc(r.text)+'</div>').join('')||'<small>没有匹配的补充说明。</small>';
 $('observations').innerHTML=d.observations.map(r=>'<div class="finding"><b>'+esc(r.scope)+'</b><span>'+esc([r.name,r.time,r.dir,r.stat].join(' · '))+'</span><button class="tiny" data-pos="'+r.index+'">'+locator(r)+'</button></div>').join('')||'<small>未提取到可定位的比较，建议回查全文。</small>';
 $('quotes').innerHTML=d.cells.map((c,i)=>c.value?'<div class="excerpt"><b>'+fields[i][0]+'</b> <button data-pos="'+c.index+'">['+(c.index+1)+']</button>'+esc(c.value)+'</div>':'').join('')||'<p>没有明确匹配的研究字段。可在证据表中手工填写。</p>';
 $('ai').disabled=!d.parts.some(p=>p.kind!=='note');
 $('ai').onclick=()=>run('正在精读选段，请稍候…',async()=>{
   const answer=await nativeRequest('analyze',{text:promptFor(d)});
   d.summary=guidedReading(d,answer);
   $('summary').textContent=d.summary;
   msg('选读原句单独导出，不覆盖证据字段或原文。')
 });
 const bodyCount=d.parts.filter(p=>p.kind==='body').length;
 const reader=$('parts').closest('section');reader.id='fullReader';
 reader.querySelector('h3').textContent=bodyCount?'原文 · '+bodyCount+' 段':d.parts.some(p=>p.kind==='abstract')?'仅有摘要或片段':'暂缺原文';
 if(initial==='desk'){
   const jump=desk.button('打开原件',()=>desk.original(d));reader.querySelector('.row').append(jump);
   if(!bodyCount){
     const notice=document.createElement('p');notice.className='warn';
     notice.textContent='未取得完整正文。请确认本机已下载附件或添加论文 PDF 所在的文件夹。';reader.querySelector('.row').after(notice)
   }
   const sections=document.createElement('select');sections.setAttribute('aria-label','跳转原文章节');
   sections.add(new Option('跳至段落',''));
   const seen=new Set();
   d.parts.forEach((p,i)=>{
     const label=p.label?.split(' · ')[0]||'';
     const heading=p.text.match(/^(?:摘要|目的|背景|方法|结果|结论|讨论|abstract|introduction|methods|results|conclusion|discussion)\b/i)?.[0];
     const tag=heading||label;
     if(!tag||seen.has(tag)||sections.length>150)return;
     seen.add(tag);sections.add(new Option(tag,String(i)))
   });
   if(sections.length>1){sections.style.maxWidth='135px';sections.onchange=()=>{if(sections.value!=='')focusPart(Number(sections.value))};reader.querySelector('.row').append(sections)}
 }
 let max=50;
 function show(){
   const q=$('find').value.toLowerCase().trim(),kind=$('kind').value;
   const cleaned=initial==='desk'&&!q&&!$('raw41')?.checked ? bodyParts(d.parts):d.parts;
   const filtered=cleaned.map((p,i)=>({p,i})).filter(({p})=>p.text?.trim()).filter(({p,i})=>(!kind||p.kind===kind)&&(!q||(/^\[\d+\]$/.test(q)?q==='['+(i+1)+']':p.text.toLowerCase().includes(q))));
   $('parts').innerHTML=filtered.slice(0,max).map(({p,i})=>'<div class="line"><b>['+(i+1)+'] '+esc(p.label)+'</b> '+(p.key?'<button data-jump="'+i+'" class="tiny">打开 PDF</button>':'')+'<p>'+esc(initial==='desk'?readingClean(p.text):p.text)+'</p></div>').join('')+(filtered.length>max?'<button id="more">继续显示</button>':'');
   if(initial==='desk'&&window.webkit?.messageHandlers?.study)$('parts').querySelectorAll('.line').forEach((line,j)=>readingParagraph(line,filtered[j].p));
   if(!filtered.length)$('parts').textContent=q?'没有匹配的原文段落。':'当前没有可读内容。';
   if($('more'))$('more').onclick=()=>{max+=50;show()};
   document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{const p=d.parts[b.dataset.jump];jump(p.key,p.page)});
 }
 if(initial==='desk'){
   const toggle=document.createElement('label');toggle.innerHTML='<input type="checkbox" id="raw41"> 显示原始段落';
   reader.querySelector('.row').append(toggle);$('raw41').onchange=show
 }
 $('find').oninput=$('kind').onchange=()=>{max=50;show()};show();
 document.querySelectorAll('[data-pos]').forEach(b=>b.onclick=()=>focusPart(+b.dataset.pos));
}
function focusPart(i){
 tab='read';render();$('find').value='['+(i+1)+']';$('find').oninput();$('parts').scrollIntoView({block:'center'});
}
function chooser(d){
 return '<select id="pick" class="grow" aria-label="工作区文献">'+Array.from(docs.values()).map((x,i)=>'<option '+(x===d?'selected':'')+' value="'+i+'">'+(i+1)+' · '+esc(x.title)+'</option>').join('')+'</select>';
}
function choose(){
 $('pick').onchange=e=>{active=Array.from(docs.values())[+e.target.value];render()};
}
function table(d){
 $('content').innerHTML='<section class="card"><div class="row"><h3>工作区</h3>'+chooser(d)+'<button id="remove" class="tiny">移出本表</button></div><p class="muted">每篇一行。更多时点、样本与原句见导出表。空白表示未提取。右侧数字为出处段号。</p><div class="grid" id="fields"></div><label><input type="checkbox" id="review"> 我已核对本篇证据字段与出处</label></section>';
 choose();
 $('remove').onclick=()=>{docs.delete(d.id);checked.delete(d.id);active=docs.values().next().value;render()};
 $('review').checked=d.reviewed;$('review').onchange=e=>d.reviewed=e.target.checked;
 d.cells.forEach((cell,i)=>{
   const div=document.createElement('div');div.className='field';
   div.innerHTML='<div class="row"><b class="grow">'+fields[i][0]+'</b><input style="width:65px" class="tiny" type="number" min="1" placeholder="段号" max="'+d.parts.length+'"><button class="tiny">原文</button></div><textarea maxlength="1800" placeholder="未提取，可手动填写"></textarea>';
   const input=div.querySelector('textarea'),pos=div.querySelector('input'),open=div.querySelector('button');
   function changed(){cell.edited=true;cell.end=undefined;d.summary='';d.reviewed=false;$('review').checked=false}
   input.value=cell.value;input.oninput=()=>{cell.value=input.value;changed()};
   pos.value=cell.index<0?'':cell.index+1;open.disabled=cell.index<0;
   pos.oninput=()=>{cell.index=pos.validity.valid&&pos.value?Number(pos.value)-1:-1;open.disabled=cell.index<0;changed()};
   open.onclick=()=>focusPart(cell.index);
   $('fields').append(div);
 });
}
function drawing(d){
 $('content').innerHTML='<section class="card"><div class="row">'+chooser(d)+'<select id="plot" aria-label="图形类型"></select><button id="svg">导出 SVG</button><button id="png">PNG</button><button id="pdf">PDF</button></div><div id="art"></div><div id="tools"></div><div id="editor"><input id="title" style="width:100%" maxlength="30" aria-label="图题"><p class="muted">自动线索逐句显示。手工关系可按相同节点连接。依次填写起点、作用、终点和原文段号。推测关系用「假设」，请核对方向和否定词。</p><div id="links"></div><div class="row"><button id="add">＋ 添加关系</button><span class="muted">最多 8 条 · 同句仅表示原句出现两个概念，不代表因果</span></div><div id="source" class="excerpt" hidden></div></div><small>跨文献机制图和矩阵包含工作区所有文献，点机制图连线跳转出处，导出前请核对范围。结局比较来自索引原句，不随手工改表而改变。</small></section>';
 choose();
 const redraw=()=>{
   $('editor').hidden=d.figure!=='map';
   $('art').innerHTML=researchFigure(d);
   studioControls(d);
   if(d.figure==='synthesis')bindProof($('art'),[...docs.values()]);
   $('svg').disabled=$('pdf').disabled=$('png').disabled=d.figure==='map'?!d.links.some(l=>l.a&&l.b&&l.rel):d.figure==='outcomes'&&!d.observations.length;
 };
 for(const [key,title] of Object.entries(plotNames))$('plot').add(new Option(title,key));
 $('plot').value=d.figure;$('plot').onchange=e=>{d.figure=e.target.value;redraw()};
 function edit(){
   $('links').replaceChildren();
   $('add').disabled=d.links.length>=8;
   d.links.forEach((l,i)=>{
     const row=document.createElement('div');row.className='edit';
     row.innerHTML='<input maxlength="28" placeholder="起点"><select aria-label="关系"></select><input maxlength="28" placeholder="终点"><input type="number" min="1" placeholder="段号" max="'+d.parts.length+'"><button aria-label="删除关系">×</button>';
     const [a,rel,b,n,del]=row.children;
     function source(){
       $('source').hidden=false;
       $('source').textContent=d.parts[l.index]?'['+(l.index+1)+'] '+d.parts[l.index].label+' · '+d.parts[l.index].text:'未绑定来源，输入原文段号可关联证据。';
     }
     for(const label of new Set([l.rel,'同句','关联','促进','抑制','激活','上调','下调','诱导','假设']))rel.add(new Option(label,label));
     a.value=l.a;b.value=l.b;n.value=l.index<0?'':l.index+1;
     for(const input of [a,rel,b,n]){
       input.onfocus=source;input.oninput=()=>{
         Object.assign(l,{text:'',end:undefined,a:a.value.trim(),rel:rel.value,b:b.value.trim(),index:n.validity.valid&&n.value?Number(n.value)-1:-1});
         source();redraw();
       };
     }
     del.onclick=()=>{d.links.splice(i,1);$('source').hidden=true;edit()};
     $('links').append(row);
   });redraw();
 }
 $('title').value=d.mapTitle;$('title').oninput=e=>{d.mapTitle=e.target.value;redraw()};
 $('add').onclick=()=>{d.links.push({a:'',b:'',rel:'关联',index:-1});edit()};
 $('svg').onclick=()=>save('svg',new Blob([researchFigure(d)],{type:'image/svg+xml'}));
 for(const fmt of ['png','pdf'])$(fmt).onclick=async()=>{
   const img=new Image(),url=URL.createObjectURL(new Blob([researchFigure(d)],{type:'image/svg+xml'}));
   try{
     img.src=url;await img.decode();
     const c=document.createElement('canvas');const scale=Math.min(2,12000/img.height);c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
     save(fmt,fmt==='pdf'?imagePDF(c):await new Promise(resolve=>c.toBlob(resolve,'image/png')));
   }catch{msg('无法生成图片，请导出 SVG')}finally{URL.revokeObjectURL(url)}
 };
 edit();
}
function save(format,blob){
 return run('请选择保存位置。导出含原文，可能包含敏感信息。',async()=>{
   const data=await new Promise((resolve,reject)=>{
     const r=new FileReader();r.onerror=reject;r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob);
   });
   msg(await nativeRequest('save',{format,data})?'已保存到你选择的位置':'已取消导出');
 });
}
$('xlsx').onclick=()=>save('xlsx',workbook(evidence([...docs.values()])));
const review=$('zReview'),classButton=$('zClassify');
let proposals=new Map(),papers=[],paths=new Map(),sectionPage=0,writing=false;
function prepareClasses(rows){
 classButton.hidden=true;
 if(!window.webkit?.messageHandlers?.study||!catalog.server||!catalog.sets.length)return;

 papers=rows.filter(d=>!['attachment','annotation','note'].includes(d.type));
 proposals=zotSuggestions(papers,catalog.sets);
 for(const d of papers){
   const best=proposals.get(d.key);
   d.suggestion=best&&!d.groups.includes(best.key)?paths.get(best.key):'';
 }
 scopeSuggestions();
}
function scopeSuggestions(){
 if(!window.webkit?.messageHandlers?.study||!catalog.server||!catalog.sets.length)return;
 const key=lastCollection;
 papers=[...catalog.entries.values()].filter(d=>!['attachment','annotation','note'].includes(d.type)&&
   (!key||key==='all'||(key==='none'?!d.groups.length:d.groups.includes(key))));
 const count=papers.filter(d=>d.suggestion).length;
 if(!papers.length){classButton.hidden=true;return}
 classButton.textContent='智能分类'+(count?' · '+count+' 条建议':'');
 classButton.hidden=false;
}
function changesForPage(){
 const changes=[];
 for(const row of $('zPapers').children){
   const box=row.querySelector('input');
   if(!box?.checked||box.disabled)continue;
   const key=row.dataset.key;
   changes.push({key,version:catalog.live.get(key),before:catalog.entries.get(key).groups,target:row.querySelector('select').value});
 }
 return changes;
}
function selectionCount(){
 const n=changesForPage().length;
 $('zWrite').textContent='写回 Zotero · '+n;
 $('zWrite').disabled=!n;
}
function showPage(page=0){
 sectionPage=page;
 const q=$('zQuery').value.trim().toLowerCase(),filter=$('zFilter').value,replace=$('zAction').value==='replace';
 const rows=papers.filter(d=>(filter==='all'||(filter==='new'?!d.groups.length:!!d.suggestion))&&
   (!q||[d.title,d.authors,d.doi,d.tags,d.suggestion,...d.groups.map(k=>paths.get(k))].join(' ').toLowerCase().includes(q)));
 const start=page*20,root=$('zPapers');
 root.replaceChildren();root.scrollTop=0;
 $('zPage').textContent=(rows.length?start+1:0)+'–'+Math.min(start+20,rows.length)+' / '+rows.length;
 $('zPrev').disabled=!page;$('zNext').disabled=start+20>=rows.length;
 $('zEffect').textContent=replace?'覆盖后仅保留目标分类，其他原归属将移除。':'追加会保留原有分类。';
 $('zEffect').className=replace?'warn':'muted';
 const options=document.createElement('select');
 options.add(new Option('请选择分类',''));
 for(const [key,label] of paths)options.add(new Option(label,key));
 for(const d of rows.slice(start,start+20)){
   const best=proposals.get(d.key),v=Number.isSafeInteger(catalog.live.get(d.key));
   const row=document.createElement('div');row.className='zPaper';row.dataset.key=d.key;
   const box=document.createElement('input');box.type='checkbox';box.setAttribute('aria-label','选择 '+d.title);
   const title=document.createElement('div'),name=document.createElement('strong'),old=document.createElement('small');
   name.textContent=d.title;
   old.textContent='原分类 · '+(d.groups.map(k=>paths.get(k)||k).join('、')||'未分类');
   title.append(name,old);
   const dest=document.createElement('div'),select=options.cloneNode(true),note=document.createElement('small');
   select.setAttribute('aria-label','目标分类');select.value=best?.key||'';
   function update(){
     const k=select.value,unchanged=d.groups.includes(k)&&(!replace||d.groups.length===1);
     box.disabled=!k||unchanged||!v;
     if(box.disabled)box.checked=false;
     row.dataset.suggested=String(!box.disabled&&best?.key===k&&!d.groups.includes(k));
     note.textContent=!v?'版本不可用，请先刷新':!k?'待核对 · 可手选分类':unchanged?'归属不变':
       (k===best?.key?'参考 '+best.n+' 篇相似文献':'手动指定')+(replace&&d.groups.length?' · 仅保留此分类':'');
     const after=k?(replace?[paths.get(k)]:[...new Set([...d.groups.map(g=>paths.get(g)||g),paths.get(k)])]):[];
     let final=title.querySelector('.move');
     if(!final){final=document.createElement('small');final.className='move';title.append(final)}
     final.textContent=k?'→ '+(replace?'替换后':'追加后')+' · '+after.join('、'):'→ 尚未指定目标分类';
     select.title=paths.get(k)||'';selectionCount();
   }
   box.onchange=selectionCount;select.onchange=()=>{box.checked=false;update()};
   dest.append('目标分类',select,note);row.append(box,title,dest);root.append(row);update();
 }
 if(!rows.length)root.textContent='没有符合条件的文献。可切换到「全部文献」手动选择分类。';
 selectionCount();
}
classButton.onclick=()=>{
 if(working||writing||!catalog)return;
 ++revision;
 $('zQuery').value='';$('zAction').value='add';
 $('zFilter').value=papers.some(d=>d.suggestion)?'suggest':'all';
 $('zInfo').textContent='按已有分类和相似题录在本机推荐。切换筛选、模式或翻页会清空勾选。';
 $('zScope').textContent=groups.labels.get(lastCollection)||'全部个人文献';
 showPage();review.showModal();
};
$('zFilter').onchange=$('zQuery').oninput=$('zAction').onchange=()=>showPage();
$('zPrev').onclick=()=>showPage(sectionPage-1);
$('zNext').onclick=()=>showPage(sectionPage+1);
$('zSelect').onclick=()=>{
 const boxes=[...$('zPapers').querySelectorAll('[data-suggested=true] input')];
 const pick=boxes.some(x=>!x.checked);for(const b of boxes)b.checked=pick;selectionCount();
};
$('zClose').onclick=()=>{if(!writing)review.close()};
review.oncancel=e=>{if(writing)e.preventDefault()};
review.onclose=()=>{$('zPapers').replaceChildren();$('zQuery').value=''};
async function commitClasses(action){
 if(writing||working||!review.open||!catalog)return;
 const changes=action==='undo'?[]:changesForPage(),server=catalog.server;
 if(!changes.length&&action!=='undo')return;
 writing=true;review.inert=true;
 const info=$('zInfo');
 info.textContent='请确认系统提示。Zotero 如请求授权，建议仅允许一次。';
 let message='';
 try{
   const result=await nativeRequest('zClass',{action,server,changes});
   if(result.cancelled){info.textContent='已取消，未写入。';return}
   message='已回读确认 '+result.count+' / '+result.total+' 篇。'+(result.count===result.total?'':'部分结果未确认，请在 Zotero 核对。');
 }catch(e){message=e.message+' 请先核对 Zotero，再决定是否重试。'}
 finally{if(!message){writing=false;review.inert=false}}
 try{
   const next=await syncZot(null);
   if(next.server!==server)throw Error();
   catalog=next;applyCatalog(lastCollection);showPage();
   info.textContent=message;msg(message);
 }catch{
   review.close();classButton.hidden=true;
   msg(message+' 目录已过期，请先导出工作区再刷新列表。');
 }finally{writing=false;review.inert=false}
}
$('zWrite').onclick=()=>commitClasses($('zAction').value);
$('zUndo').onclick=()=>commitClasses('undo');
if(typeof oneDesk!=='undefined' && window.webkit?.messageHandlers?.study){
 const target=initial;initial='desk';
 desk.start().then(()=>{
   if(['library','modes'].includes(target)){tab=target;render()}
   if(target==='read')desk.switch(true)
 }).catch(e=>msg(e.message))
}else if(initial==='desk')desk.start();else change('initial',true);
