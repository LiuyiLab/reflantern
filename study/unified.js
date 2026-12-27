'use strict';
// The native bridge alone controls persistence, permissions and outbound requests.
const oneDesk={
  settings:null, hints:[], cursor:0, seen:-1, loading:false, revision:0, last:'',
  init(){
    $('sources').hidden=true;
    $('rememberDesk').textContent='扫描文件夹';
    $('rememberDesk').onclick=()=>this.manage();
    $('deskFind').insertAdjacentHTML('afterend',`<section id="inspire" aria-label="研究灵感">
      <div id="askRow"><b>✦ AI 对话</b><small id="askScope60" class="badge57" hidden></small><input id="idea" autocomplete="off" maxlength="1500" aria-label="提问或输入研究想法"><button id="acceptIdea" title="采纳推荐问题">Tab</button><button id="rotateIdea" title="换个研究方向" aria-label="换个研究方向">↻</button>
        <button id="online44" role="switch" aria-checked="false" disabled title="本地依据不足时用固定主题词检索开放全文。与单篇下载、模型联网无关。">联网补充</button>
        <button id="front47">追踪前沿</button><button id="askIdea">查依据</button><button class="primary" id="answer44" title="基于检索片段，按模型设置回答">提问</button>
        <button id="deskChat" aria-label="打开完整对话和历史记录" title="打开完整对话和历史记录">对话记录</button>
      </div>
      <div id="topics47" hidden></div><div id="clues" hidden><div class="row"><b id="ideaTitle" class="grow"></b><button id="ideaBack">回到图谱</button></div>
      <div id="reply44" role="status" hidden></div><small id="ideaNote" role="status"></small><div id="ideaList"></div></div>
    </section>`);
    $('deskSummary').insertAdjacentHTML('afterend','<button id="scanLine"></button>');
    $('scanLine').onclick=()=>this.manage();
    const input=$('idea');
    const accept=()=>{
      if(!lab47.continueThread&&this.hints.length && !input.value.trim()){input.value=this.hints[this.cursor];this.hint();input.focus();return true}
      return false
    };
    input.onkeydown=e=>{
      if(e.isComposing||e.keyCode===229)return;
      if(e.key==='Tab'&&!e.shiftKey&&accept()){e.preventDefault();return}
      if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();accept();this.send(true)}
    };
    input.oninput=()=>this.hint();
    $('acceptIdea').onclick=accept;
    $('rotateIdea').onclick=()=>{this.cursor=(this.cursor+1)%Math.max(this.hints.length,1);this.hint();input.focus()};
    $('askIdea').onclick=()=>{accept();this.send()};
    $('answer44').onclick=()=>{accept();this.send(true)};
    $('deskChat').onclick=()=>nativeRequest('deskAction',{key:'chat'}).catch(e=>msg(e.message));
    $('online44').onclick=()=>this.network44();
    $('ideaBack').onclick=()=>{lab47.reset();this.dismiss();this.hint()};
    lab47.setup();this.hint();
  },
  status44(s){
    const prevDisc=this.settings?.discovered68?.length||0;
    this.settings=s;lab47.connect(s.connected);
    const b=$('online44');if(!b)return;
    b.setAttribute('aria-checked',String(!!s.online));b.disabled=this.toggling===true;
    b.textContent=s.online?'联网补充 · 开':'联网补充 · 关';
    $('scanLine').textContent=s.status+' · 文献库 '+desk.all.length+' 篇　·　'+(s.online&&s.connected?'开放全文自动补充':'本机检索')+'　›';
    if((s.discovered68?.length||0)!==prevDisc&&tab==='overview'&&graphLayout==='library'&&overviewSession)overviewSession.syncChecks()
  },
  async network44(){
    if(this.toggling)return;
    this.toggling=true;$('online44').disabled=true;
    try{
      const next=await nativeRequest('discovery',{key:'network'});
      this.status44(next);
      if(!next.online)msg('自动补充未开启。已发出的请求无法撤回。');
      else msg('已开启开放全文补充。下次检索依据不足时只发送固定主题词和公开编号。')
    }catch(e){msg(e.message)}
    finally{this.toggling=false;$('online44').disabled=false}
  },
  dismiss(){this.revision++;$('clues').hidden=true;document.body.classList.remove('asking')},
  hint(){
    const prompt=lab47.continueThread?'':this.hints[this.cursor];
    $('idea').placeholder=prompt||(lab47.continueThread?'继续追问，或点「新话题」更换方向…':'输入研究想法，查找文献依据…');
    $('acceptIdea').hidden=!prompt||!!$('idea').value;
    $('rotateIdea').hidden=lab47.continueThread||this.hints.length<2||!!$('idea').value
  },
  suggest(){
    this.hints=lab47.suggest();this.cursor=0;this.hint();
  },
  async pulse(){
    if(this.loading)return;
    this.loading=true;
    try{
      const state=await nativeRequest('discovery');
      this.status44(state)
      if(this.seen===state.revision||working||desk.running||docs.size||checked.size||tab!=='overview'||$('deskDialog').open||!$('clues').hidden||$('filter').value)return;
      await this.update(state.revision)
    }catch(e){$('scanLine').textContent='索引刷新失败 · 点击检查'}finally{this.loading=false}
  },
  async update(rev){
    const res=await nativeRequest('deskFiles');
    if(working||desk.running||tab!=='overview'||docs.size||checked.size)return;
    localRows=res;this.seen=rev;desk.index()
  },
  folderDirty69:false,
  async manage(key='',index=-1,extra=null){
    if(key&&key!=='network'&&(working||desk.running)){
      $('deskErr').textContent='请等待当前操作结束或暂停翻译。';return
    }
    try{
      const payload=extra?{key,index,...extra}:{key,index};
      const s=this.settings=await nativeRequest('discovery',payload);
      this.status44(s);
      const isFastToggle=key==='toggleFolder68'||key==='setAllFolders68';
      if(isFastToggle){
        this.folderDirty69=true;
      }else if(key&&key!=='network'){
        this.dismiss();desk.starred=false;tab='overview';$('filter').value='';fullHits.clear();
        localRows=await nativeRequest('deskFiles');this.seen=s.revision;desk.index();
        const keep=new Set(desk.all.map(d=>d.id));
        for(const id of docs.keys())if(!keep.has(id))docs.delete(id);
        if(active&&!keep.has(active.id))active=null;
        counts();
      }
      const rows=(values,action)=>values.map((path,i)=>'<div class="row"><span class="grow">'+esc(path)+'</span><button data-key="'+action+'" data-index="'+i+'">'+(action==='restore'?'取消排除':'移除')+'</button></div>').join('');
      const discovered=Array.isArray(s.discovered68)?s.discovered68:[];
      const incCount=discovered.filter(f=>f.included).length;
      const discoveredHTML=discovered.length?`<div class="scanDisc68">
        <div class="row split"><b>全盘扫描发现的文献文件夹（${discovered.length} 个 · 已纳入 ${incCount} 个）</b><div class="row" style="gap:5px"><button type="button" class="tiny" id="discAllOn68">全选</button><button type="button" class="tiny" id="discAllOff68">全不选</button></div></div>
        <small class="muted">勾选即时生效，关闭窗口后自动同步刷新文献库列表；勾选的文件夹自动启用实时监控。</small>
        <div class="scanDiscList68">${discovered.map(f=>`<label class="scanDiscRow68">
          <input type="checkbox" data-disc-path="${esc(f.path)}"${f.included?' checked':''}>
          <span class="grow"><b>${esc(f.name)}</b> <small class="muted">${esc(f.display||f.path)}</small></span>
          <span class="badge57">${f.count} 篇</span>
          ${f.watched?'<span class="watchTag68" title="已启用 macOS 实时文件监控，新增/修改 PDF 自动更新">● 监控中</span>':''}
        </label>`).join('')}</div>
      </div>`:'';
      desk.dialog('扫描文件夹 · 选择纳入文献库',`${discoveredHTML}
      <div class="row"><b class="grow">Spotlight 自动扫描 · ${s.automatic?'已开启':'已关闭'}</b><button data-key="toggle">${s.automatic?'关闭自动扫描':'开启自动扫描'}</button></div>
      <small>查找已建立系统索引且可读取的论文 PDF 和 RIS、BibTeX、NBIB 题录。未建立索引的目录可手动添加。只建立本机索引，不移动原件。</small>
      <div class="row"><b class="grow">Zotero 附件目录 · ${!s.hasStorage?'未检测到':s.storageBlocked?'已排除':s.storageEnabled?'已纳入':'未纳入'}</b>${s.hasStorage&&!s.storageBlocked?'<button data-key="storage">'+(s.storageEnabled?'停止扫描附件':'纳入附件目录')+'</button>':''}</div>
      <small>直接识别本机 Zotero/storage 中的 PDF，无需启动 Zotero。不读数据库、标签和笔记。自定义位置或链接附件请手动添加所在目录。</small>
      <div class="row"><b class="grow">排除文件夹</b><button data-key="exclude">＋ 排除文件夹</button></div>${rows(s.excluded,'restore')}
      <small>排除包含所有子目录，优先于添加。只影响文件发现，不改原件与独立题录。</small>
      <details open><summary>手动添加的目录 · ${s.folders.length}</summary>${rows(s.folders,'remove')}
      <button data-key="add">＋ 添加文件夹</button></details>
      <div class="row"><small class="grow">${esc(s.status)}</small><button data-key="rescan">重新扫描</button></div>`,[]);
      $('deskBody').querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>this.manage(b.dataset.key,Number(b.dataset.index??-1)));
      $('deskBody').querySelectorAll('[data-disc-path]').forEach(cb=>cb.onchange=()=>this.manage('toggleFolder68',-1,{path:cb.dataset.discPath,include:cb.checked}));
      if($('discAllOn68'))$('discAllOn68').onclick=()=>this.manage('setAllFolders68',-1,{include:true});
      if($('discAllOff68'))$('discAllOff68').onclick=()=>this.manage('setAllFolders68',-1,{include:false});
      $('deskDialog').addEventListener('close',async()=>{
        if(!this.folderDirty69)return;
        this.folderDirty69=false;
        try{
          localRows=await nativeRequest('deskFiles');
          this.seen=this.settings?.revision??this.seen;
          desk.index();
        }catch{}
      },{once:true});
    }catch(e){msg(e.message);$('deskErr').textContent=e.message}
  },
  display(hits,q){
    $('ideaTitle').textContent='相关文献 · '+hits.length+' 篇';
    const root=$('ideaList');root.replaceChildren();
    $('clues').scrollTop=0;
    hits.forEach(({row,snippet},i)=>root.append(lab47.card(row,snippet,i)));
    if(!hits.length)root.textContent='没有直接匹配。试试疾病、干预或结局关键词。'
  },
  scopePool60(){
    const key=$('collection')?.value||'all';
    const filtered=key!=='all'||(typeof focus56!=='undefined'&&focus56.selected.length)||!!$('filter')?.value?.trim();
    const base=filtered?visible:desk.all;
    const clean=base.filter(d=>!d.graphSkip50);
    return clean.length?clean:base;
  },
  refreshScope60(){
    if(!$('idea'))return;
    const key=$('collection')?.value||'all';
    const badge=$('askScope60');
    if(badge){
      const label=key!=='all'?(groups.labels.get(key)||'当前分类'):(typeof focus56!=='undefined'&&focus56.selected.length?'当前方向':$('filter')?.value?.trim()?'搜索结果':'');
      badge.hidden=!label;
      if(label)badge.textContent=label+' · '+visible.length+' 篇';
    }
    this.hints=lab47.suggest();this.cursor=0;this.hint();
  },
  async send(answer=false){
    if(working||this.sending)return;
    const q=$('idea').value.trim();if(!q){$('idea').focus();return}
    const autoAllowed=this.settings?.online!==false&&this.settings?.connected!==false;
    const prev=lab47.turns.at(-1);
    const follow=!!(prev&&lab47.continueThread);
    const query=follow?(q+' '+prev.topic).slice(0,1500):q;
    this.sending=true;$('askIdea').disabled=true;
    const panel=$('reply44');
    if(panel){panel.hidden=true;panel.textContent='';$('answer44').disabled=true;$('idea').readOnly=true}
    const session=++this.revision;
    const note=$('ideaNote');
    $('clues').hidden=false;document.body.classList.add('asking');
    try{
      const keys=ideaKeys(query);
      const local=ideaRank(this.scopePool60(),query);
      const direct=local.filter(({row,snippet})=>snippet&&keys.every(k=>ideaTerms[k].test([row.title,row.abstract,row.sample].join(' '))));
      this.display(local,q);
      note.textContent='本机匹配 '+local.length+' 篇。片段供查证，不能单凭相关性判断疗效。';
      if(direct.length>=3)return;
      const settings=await nativeRequest('discovery');
      if(session!==this.revision)return;
      if(!autoAllowed||!settings.online){
        note.textContent='本机匹配 '+local.length+' 篇 · 直接依据不足 3 篇。可开启「联网补充」后重新提问。';
        return
      }
      note.textContent='本地依据不足，正在检索开放全文…';
      const {added,topics}=await nativeRequest('supplement',{text:query,known:desk.all.map(d=>d.doi).filter(Boolean)});
      if(session!==this.revision)return;
      if(!topics.length){note.textContent='未识别到可安全发送的固定主题词，未联网。';return}
      if(added.length){
        localRows.push(...added);
        if(tab==='overview'&&!working&&!docs.size&&!checked.size&&!desk.running){desk.index()}
        else{desk.all=visibleLiterature([...localRows,...catalog?.entries.values()||[]])}
        this.display(ideaRank(desk.all.filter(d=>!d.graphSkip50),query),q)
      }
      note.textContent='仅检索 '+topics.join(' · ')+'。'+(added.length?'已保存 '+added.length+' 篇开放全文，可点击精读。':'未取得新的开放全文。')
    }catch(e){note.textContent='保留本地结果。'+e.message}
    finally{
      try{
        if(answer&&panel&&session===this.revision)await this.answer44(q,panel,session,query,follow)
      }catch(e){if(panel&&session===this.revision){panel.hidden=false;panel.textContent='本机问答未完成。'+e.message}}
      finally{
        this.sending=false;$('askIdea').disabled=false;
        if(panel){$('answer44').disabled=false;$('idea').readOnly=false}
      }
    }
  },
  async answer44(q,panel,session,query=q,follow=false){
    panel.hidden=false;
    const evidence=ideaRank(this.scopePool60(),query).map(hit=>{
      const body=evidence48(hit.row,hit.row.abstract||hit.row.sample||'',!hit.row.abstract);
      const i=body.indexOf(hit.snippet);
      const excerpt=i>=0&&hit.snippet?body.slice(Math.max(0,i-110),i+335):evidence48(hit.row,hit.snippet||'',true);
      return {row:hit.row,snippet:excerpt}
    });
    const context=follow?lab47.turns.slice(-2).map(t=>t.q+' '+t.text.slice(0,350).replace(/\[\d+\]/g,'')).join('\n'):'';
    const {prompt,sources}=question44(context?('上文仅供理解，不作证据。'+context+'\n追问 '+q).slice(-1500):q,evidence);
    if(!prompt){
      panel.textContent='缺少可核对的文献片段。';
      if(!readingLocal.enabled())return;
      await readingLocal.tail;
      if(session!==this.revision)return;
      const plan=await nativeRequest('analyze',{text:'仅从研究设计角度提出待验证的假设和检索建议，不得声称有证据、提供诊疗意见、生成文献或引用。\n'+context+'\n研究想法：'+q});
      if(session===this.revision){
        panel.textContent+='下列为待验证的研究设想。\n'+plan;
        lab47.remember(q,query,plan,follow)
      }
      return
    }
    if(!readingLocal.enabled()){panel.textContent='模型未启用，以下文献可直接查阅。';return}
    panel.textContent='正在根据 '+sources.length+' 篇文献的片段作答…';
    await readingLocal.tail;
    if(session!==this.revision)return;
    const text=await nativeRequest('analyze',{text:prompt});
    if(session!==this.revision)return;
    const ids=Array.from(String(text).matchAll(/\[(\d+)\]/g),m=>Number(m[1]));
    if(!ids.length||ids.some(i=>i<1||i>sources.length)){
      panel.textContent='回答缺少有效的文献编号，请直接核对下方原文。';return
    }
    const caption=document.createElement('b');caption.textContent=(lab47.connected&&['api','smart'].includes(config.strategy)?'API 回答':'本机回答')+' · 依据片段，请核对原文';
    const body=document.createElement('p');body.textContent=text;
    panel.replaceChildren(caption,body);lab47.remember(q,query,text,follow);
    sources.forEach(({row},i)=>{
      const prefix='['+(i+1)+'] ',link=desk.button(prefix+(row.zh||row.title),()=>{this.dismiss();openPaper(row)});
      panel.append(link);bilingual48.label(link,row,prefix)
    })
  }
};

function guard43(d){
  d=d||{}
  const t=String(d.title||'').slice(0,500),f=String(d.fileLabel||'').slice(0,500),s=String(d.sample||'').slice(0,500)
  function core(x){return String(x).normalize('NFKC').replace(/\.[A-Za-z0-9]{1,5}$/,"").trim()}
  function bad(x){
    const y=core(x).replace(/[_\s]+/g,' ');if(!y)return false
    if(/^(?:effects? of|impact of|analysis of|evaluation of|a study of|association between)\b/i.test(y))return false
    if(/meeting minutes|minutes of (the )?(meeting|session)|attendance (sheet|list|record|roll)|sign[ -]?in sheet|student roster|class roster|thesis defen[cs]e|defen[cs]e (notice|committee|group)|instructions? for authors|author guidelines|application form|registration form|approval form|(^|[\s_])template$|^template([\s_]|$)|manuscript template|paper template/i.test(y))return true
    if(/会议纪要|开题报告表|研究生答辩分组表|毕业论文格式模板|会议记录|考勤表|签到表|出勤表|花名册|学生名册|投稿须知|作者须知|稿约|申请表|审批表|登记表|报名表|论文模板|写作模板|文档模板|(^|[\s_])模板$|答辩.{0,8}(通知|公告|委员会|小组|安排)/.test(y))return true
    return false
  }
  if(bad(t)||bad(f))return false
  var n=s.replace(/[^A-Za-z0-9\u4e00-\u9fff]+/g," ").replace(/ +/g," ")
  if(/student (?:id|number) name department(?: supervisor)?/i.test(n)||/序号 ?学号 ?姓名 ?导师/.test(n))return false
  if(/^(table of contents|contents|目录|目次)$/i.test(core(t))||/^(table of contents|contents|目录|目次)$/i.test(core(f)))return null
  const ls=s.split(/\n/);let hits=0,prose=0,u=0,L
  for(let i=0;i<ls.length;i++){
    L=ls[i].trim();if(!L)continue;u++
    if(L.length>80||/[.。].+\S/.test(L))prose++
    if(L.length<80&&/^(.{0,60}?)(\.{2,}|\s)\d{1,3}$/.test(L))hits++
  }
  if(u>=3&&!prose&&hits>=3&&hits/u>=.7)return null
}
function summary43(visible, total, hidden) {
  function n(x) { x = +x; return x === x && x > 0 ? Math.floor(x) : 0; }
  var bag = {'待确认': 0, '非文献': 0, '已排除': 0}, list = hidden || [], i, k;
  for (i = 0; i < list.length; i++) {
    k = list[i] && list[i].kind;
    if (Object.prototype.hasOwnProperty.call(bag, k)) bag[k]++;
  }
  return {
    scope: (visible===total?'共 '+n(total):n(visible)+' / '+n(total))+' 篇',
    review: bag['待确认'] ? ('筛选记录 · '+bag['待确认']+' 待确认') : '筛选记录',
    detail: '非文献' + bag['非文献'] + ' 已排除' + bag['已排除'] + ' 待确认' + bag['待确认']
  };
}
// Only confirmed literature feeds the graph, suggestions, reviews and quick picks.
function front50(value){
 if(typeof value!=='string')return false;
 const t=value.slice(0,500).normalize('NFKC').trim().replace(/\.pdf$/i,'').replace(/\(\d+\)$/,'')
   .replace(/[_\s]+/g,' ').replace(/^[\d. -]+/,'').replace(/(?:[, :.-]+(?:vol(?:ume)?|issue|no)\.? *\d+| *[(（]?(?:19|20)\d{2}[）)]?)$/i,'').trim();
 return /^(?:table of contents|contents|(?:front |back )?cover|front matter|editorial board|author guidelines|instructions for authors|journal information|目录|封面|封底|编委会|稿约|投稿须知)$/i.test(t)
}
function screening50(d){
 const norm=s=>String(s||'').slice(0,4500).normalize('NFKC').replace(/([一-鿿])\s+(?=[一-鿿])/g,'$1');
 const t=norm(d.title).trim(),f=norm(d.fileLabel),s=norm(d.abstract||d.sample),head=s.slice(0,680);
 const title=t.replace(/\.pdf$/i,'').trim();
 const labelled=/摘\s*要|abstract\b|key\s*words?\b|关键词/i.test(s);
 const body=/方法[】:\s]|结果[】:\s]|研究对象|结果显示|结论[】:\s]|\b(?:methods?|conclusions?|results?|participants?|patients?)\b/i.test(s);
 const convincing=labelled&&body&&s.length>180;
 const artifact=/^(?:\d+(?:\.\d+)?\s*(?:[(（]\d+[）)])?\s*)?(?:目次|目录|封面|封底|版权页|编委会|稿约|增刊目录|目录页|contents|table of contents)(?:[（(]\d+[）)])?$/i;
 if(artifact.test(title)||artifact.test(f.replace(/\.pdf$/i,'').trim())&&!convincing)return '目录或出版附页';
 if(/学位论文(?:抽检名单|外审意见|评审意见)|论文送审名单|(?:外审|评阅)(?:意见|评分|汇总)表|答辩(?:顺序|时间|名单)|文献检索证明|(?:学习|培训)签到/.test(t+' '+f))return '管理表格或审阅材料';
 if(front50(title)&&!convincing)return '封面、目录或出版附页';
 if(/(?:学位论文|毕业论文|学术论文).{0,20}(?:撰写.{0,12}要求|撰写规范|撰写说明|写作规范|格式要求|格式规范|评审条例|评阅要求)|(?:开题|中期检查)报告(?:书|表)|学位授予条例|毕业答辩安排|科研项目申报/.test(t+' '+f+' '+head.slice(0,160)))return '论文格式要求或申报材料';
 if(/(?:申报书|结题报告表|工作计划表|论文评阅|承诺书|推荐表|答辩评分表|学位评定|答辩申请|信息采集表|评审意见|报名通知|录用通知|征稿启事|征文通知|学术会议日程|发票|报销单|收据|合同书|协议书|个人简历|经费预算|汇报模板|出版协议|版权转让|copyright transfer|call for papers|registration form)/i.test(t+' '+f)||
 /(?:申请人姓名|填表说明|申请人签名|导师签字|项目申请书|学位申请书|评阅人姓名|答辩委员会名单|经费预算表|学位论文评阅书)/.test(head))return '表单、会务或行政材料';
 if(!convincing&&/\.(?:pptx?|xlsx?|csv)$/i.test(t))return '演示文稿或数据表格';
 if(!convincing){
   if(front50(f)&&!labelled||/^(?:目次|封[二三四]|卷首语|版权页|本期目录|总目录|编者按|editorial|masthead|issue information|subject index|author index|index of authors|back matter|cover image|blank page|图书在版编目)(?:[ （(]\d+[）)]?)?$/i.test(title))return '封面、目录或出版附页';
   if(/(?:^|\n)\s*(?:目\s*录|table of contents|contents)\s*[\n:：]/i.test(head)&&(s.match(/(?:\.{3,}|…{2,}|·{4,})\s*\d+/g)||[]).length>=3)return '目录页';
   if(/^(?:references|bibliography|参考文献|supplementary (?:file|data|material|table)s?|补充材料|附件)\s*[-_. ]*\d*$/i.test(title))return '参考文献表或独立附件';
 }
 return ''
}
function recover50(d,text){
 const s=text.split(/参考文献|\breferences\b/i)[0].replace(/([一-鿿])\s+(?=[一-鿿])/g,'$1');
 if(s.length<160)return false;
 const thesis=/(?:硕士|博士)(?:专业)?学位论文/.test(s.slice(0,550))&&/研究方向|指导教师|导师姓名|研究生姓名|学科专业|专业名称|学位类别/.test(s.slice(0,850));
 const pub=/中图分类号|文献标识码|文章编号|收稿日期|基金项目|(?:19|20)\d\d年.{0,12}第\d+期|published online|received.{1,60}accepted/i.test(s);
 const design=/综述|临床研究|研究进展|共识|指南|研究目的|结果显示|观察组|对照组|随机分|clinical trial|systematic review|meta.analysis|cohort study|randomized|case report/i.test(d.title+' '+s.slice(0,800));
 if(/撰写要求|填写说明|论文格式|以下要求|填写范例|填写要求|模板|填表|报送材料|撰写规范/.test(s))return false;
 return thesis||pub&&(design||/关键词|摘要|\babstract\b|\bdoi\b/i.test(s))
}
function paperVerdict(d){
 if(screening50(d))return false;
 const screened=guard43(d);
 if(screened!==undefined)return screened;
 const title=[d.title,d.fileLabel].join(' ').normalize('NFKC').replace(/\s/g,'').slice(0,980);
 const text=[d.abstract,d.sample].join('\n').slice(0,4300).normalize('NFKC');
 const head=text.slice(0,550).replace(/\s/g,'');
 if(/名单|工作安排|评定工作|论文抽检|论文送审|论文评阅表|学位申请|申请表|申请书|登记表|汇总表|评审表|签到表|审批表|培养方案|发表文章规定|发表论文规定|会议通知|邀请函|报销|工作总结|(?:课程表|课表)(?!对.{0,30}(?:影响|效应|作用))|考试安排|课件|课程大纲|教学大纲|试卷|准考证|文件清单|(?:关于|有关).{0,85}(?:通知|规定|安排)|(?:管理办法|通知|规定|目录|模板|清单)(?:\(\d+\))?(?:\.pdf|$)/i.test(title) ||
    /(?:培养单位|序号|姓名).{0,32}(?:学号|导师|准考证号|学生姓名)|学号.{0,22}(?:导师|姓名|专业)|(?:论文抽检|学位评定工作|学位论文答辩分组).{0,18}(?:名单|安排|通知)|关于.{0,46}的通知|论文发表规定/.test(head))return false;
 if(['journalArticle','conferencePaper','thesis','preprint','bookSection','book'].includes(d.type)||d.paperType==='oa')return true;
 if(['note','annotation','email','letter','computerProgram','presentation','audioRecording','videoRecording'].includes(d.type))return false;
 const abs=/(?:^|[\s【\[])(?:abstract\b|摘\s*要)/i.test(text)||String(d.abstract||'').trim().length>=60;
 const keywords=/key\s*words?\b|关\s*键\s*[词字]/i.test(text);
 const doi=/^10\.\d{4,9}\/\S+/i.test(d.doi||'');
 const structured=[/\b(?:methods?|materials and methods)\b|研究方法|方法[:：]/i,/\b(?:results?|findings)\b|结果[:：]/i,/\bconclusions?\b|结论[:：]/i,/\b(?:background|objectives?|purpose)\b|目的[:：]/i].filter(r=>r.test(text)).length;
 const journal=!!d.journal||/\b(?:journal of|pubmed|issn|pmid|pmcid|arxiv|vol\.\s*\d+)\b|学报|中华.{2,12}杂志|第\s*\d+\s*卷/i.test(text);
 // Printer metadata and bare DOI citations do not establish a paper.
 const fileish=/^(?:.*\.(?:pmd|dvi|indd|qxd|ps|eps)|[\d._ ()-]+|(?:\d+[_ -])+\S*文章\s*[\d.]+|(?:\d+[. -]*)?(?:外审|标题[-_].{0,15}学位论文))$/i.test(String(d.title||'').trim().replace(/\.pdf$/i,''));
 if(fileish&&!keywords&&!abs&&structured<2&&!recover50(d,text))return null;
 const research=/meta[- ]?analysis|systematic review|randomi[sz]ed (?:controlled )?trial|clinical practice guideline|(?:专家共识|诊疗指南|临床实践指南|随机对照试验|系统评价|荟萃分析|学位论文)/i.test(title+' '+text.slice(0,350));
 // Bare section words occur in prose, menus and bibliographies. Without
 // publication metadata, require at least two labelled research sections.
 const marked=(text.match(/(?:^|[\s。；【\[])(?:methods?|results?|findings|conclusions?|background|objectives?|purpose|目的|方法|结果|结论)\s*[:：】\]]/gi)||[]).length;
 if(structured>=2&&(marked>=2||abs||doi||journal||research)||abs&&(keywords||doi||journal||research||structured||text.trim().length>240)||
    doi&&(journal||research||keywords||structured)||journal&&(keywords||research)||d.paperType==='citation'&&(doi||abs||d.authors))return true;
 return recover50(d,text)?true:null
}
function screenPapers(input,state){
 const accepted=[],hidden=[];
 for(const d of input){
   const manual=state[d.id]?.paper41;
   const v=manual==='include'?true:manual==='exclude'?false:paperVerdict(d);
   if(v===true)accepted.push(d);
   else hidden.push({d,kind:manual==='exclude'?(state[d.id]?.other55?'非文献':'已排除'):v===null?'待确认':'非文献'})
 }
 return {accepted,hidden}
}
function visibleLiterature(rows){
 const filtered=screenPapers(rows,desk.state);
 oneDesk.hiddenRows=filtered.hidden;
 // Keep the source abstract byte-for-byte for translation cache lookup.
 const admitted=filtered.accepted;
 const data=deskIndex(admitted,paths,{...desk.state,sorted:true});
 desk.duplicates=admitted.length-data.length;
 return data
}
Object.assign(oneDesk,{
 hiddenRows:[],
 readingQueue(){
   const root=$('work');
   const rows=visible;
   root.replaceChildren();
   const head=document.createElement('h2');head.textContent=rows.length?'阅读清单 · '+rows.length+' 篇':'当前筛选下没有文献';
   root.append(head);
   for(const d of rows.slice(0,12)){
     const card=document.createElement('section');card.className='card queue41';
     const title=document.createElement('h3'),line=document.createElement('small'),abs=document.createElement('p');
     title.textContent=(d.star?'★ ':'')+(d.displayName84||d.zh||d.title);
     line.textContent=[lab47.metric(d),d.category,publication55(lab47.meta(d)),d.rate?d.rate+' 分':''].filter(Boolean).join(' · ');
     bilingual48.label(title,d,d.star?'★ ':'');
     const source=readingBody(d.zhAbs||d.abstract||'');abs.textContent=source.slice(0,190)+(source.length>190?'…':'');
     const tools=document.createElement('div');tools.className='row';
     tools.append(desk.button('文献精读',()=>openPaper(d)));
     tools.append(desk.button('摘要与全文',()=>lab47.single(d)));
     if(desk.canPDF(d))tools.append(desk.button('PDF 阅读',()=>desk.pdf(d)));
     card.append(line,title);original55(title,d);if(source)card.append(abs);
     if(!d.zhAbs&&desk.english(source))bilingual48.watch(abs,async()=>{
       try{const zh=await readingLocal.translate(source,()=>abs.isConnected);if(zh&&abs.isConnected){abs.title=source;abs.textContent=zh.slice(0,190)+(zh.length>190?'…':'')}}catch{abs.title='可在精读中重试翻译'}
     });card.append(tools);root.append(card);
     card.oncontextmenu=e=>{e.preventDefault();desk.menu(d,e.clientX,e.clientY)}
   }
 },
 async modify(rows,action){
   if(working||desk.running)throw Error('请等待当前任务结束，或暂停批量翻译。');
   const ids=new Set(rows.flatMap(d=>d.ids||[d.id]));
   await desk.patch(state=>Object.fromEntries([...ids].map(id=>[id,{...state[id],paper41:action==='other'?'exclude':action,other55:action==='other'}])));
   for(const id of ids){docs.delete(id);checked.delete(id)}
   if(active&&ids.has(active.id))active=null;
   this.dismiss();desk.starred=false;
   const q=$('filter').value, group=lastCollection;
   desk.index();
   if(groups.order.includes(group)){$('collection').value=lastCollection=group}
   $('filter').value=q;render();
   msg(action==='other'?'已转到其他文档。':action==='exclude'?'已排除 '+rows.length+' 篇，可在「筛选记录」恢复。':'已纳入文献库。')
 },
 other55(rows){
   desk.dialog('转到其他文档 · '+rows.length+' 份','<p>从文献库、图谱和临时摘录移除。原件、笔记与标签不变，可在「其他文档」中重新纳入。</p>',[['确认转入',()=>this.modify(rows,'other')],['取消',()=>{}]])
 },
 exclude(rows){
   if(!rows.length)return;
   desk.dialog('从文献库排除 '+rows.length+' 篇？','<p>从首页、图谱、灵感推荐和当前摘录移除。再次扫描时仍排除，可在「筛选记录」恢复。原文件、Zotero 和读书笔记保留。</p><p>'+rows.slice(0,4).map(d=>esc(d.title)).join('<br>')+(rows.length>4?' …':'')+'</p>',
    [['确认排除',()=>this.modify(rows,'exclude')],['取消',()=>{}]])
 },
 reviewHidden(kind='待确认',query=''){
   desk.dialog(kind==='非文献'?'其他文档':'筛选记录','<div class="row"><select id="kind41" aria-label="筛选状态"></select><input class="grow" id="search41" type="search" placeholder="查找被筛出的文件"></div><div id="rows41"></div><div class="row"><button id="prev41">上一页</button><small class="grow" id="count41"></small><button id="next41">下一页</button></div>');
   const filter=$('kind41'),search=$('search41');
   const note=document.createElement('small');note.className='scopeNote43';
   const records=[...this.hiddenRows,...desk.all.filter(d=>d.graphSkip50).map(d=>({d,kind:'仅全文库'}))];
   $('rows41').before(note);
   for(const key of ['待确认','非文献','已排除','仅全文库'])filter.add(new Option(key+' · '+records.filter(r=>r.kind===key).length,key));
   filter.value=kind;search.value=query;
   let page=0;
   const show=()=>{
     note.textContent=filter.value==='仅全文库'?'这些记录仍可查阅。题录或正文线索不足，暂不进入图谱。':'这些记录未进入图谱与精读。纳入后可重新检索，原件保持不变。';
     const found=records.filter(r=>r.kind===filter.value&&[r.d.title,r.d.fileLabel].join(' ').toLowerCase().includes(search.value.toLowerCase()));
     const root=$('rows41');root.replaceChildren();
     for(const {d,kind} of found.slice(page*30,page*30+30)){
       const row=document.createElement('div'),title=document.createElement('span');
       row.className='row';title.className='grow';title.textContent=d.title;
       const hint=document.createElement('small');
       hint.textContent=kind==='仅全文库'?'题录信息不足':kind==='已排除'?'手动排除':kind==='非文献'?(desk.state[d.id]?.other55?'手动转入':screening50(d)||'题名、文档类型或表头符合非文献特征'):'缺少可靠的文献标识或摘要结构';
       title.append(hint);
       row.append(title,desk.button(kind==='仅全文库'?'加入图谱':filter.value==='已排除'?'恢复':'纳入文献',async()=>{
         await this.modify([d],'include');this.reviewHidden(filter.value,search.value)
       }));
       if(d.paperType==='pdf'||d.paperType==='shelf')row.append(desk.button('定位',()=>run('正在定位…',()=>nativeRequest('original',{key:d.id,reveal:true}))));
       root.append(row)
     }
     $('count41').textContent=found.length?'第 '+(page+1)+' 页 · 共 '+found.length+' 条':'暂无记录';
     $('prev41').disabled=!page;$('next41').disabled=(page+1)*30>=found.length
   };
   filter.onchange=search.oninput=()=>{page=0;show()};$('prev41').onclick=()=>{page--;show()};$('next41').onclick=()=>{page++;show()};show()
 },
 split(){
   const grip=document.createElement('div');grip.id='split41';grip.tabIndex=0;
   grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','vertical');
   grip.setAttribute('aria-label','调整文献列表宽度');grip.title='拖动调整左右栏，双击复位';
   document.querySelector('aside').after(grip);
   const set=x=>{
     const width=Math.round(Math.max(185,Math.min(x,innerWidth*.52,innerWidth-330)));
     document.body.style.setProperty('--left41',width+'px');grip.setAttribute('aria-valuenow',width)
   };
   const save=()=>desk.patch(()=>({layout41:{width:Number(grip.getAttribute('aria-valuenow'))}})).catch(e=>msg(e.message));
   grip.onpointerdown=e=>{if(e.button!==0)return;grip.setPointerCapture(e.pointerId);e.preventDefault()};
   grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))set(e.clientX)};
   grip.onpointerup=e=>{if(grip.hasPointerCapture(e.pointerId)){grip.releasePointerCapture(e.pointerId);save()}};
   grip.ondblclick=()=>{set(innerWidth*.3);save()};
   grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();set(grip.offsetLeft+(e.key==='ArrowLeft'?-16:16));save()}};
   this.restoreWidth=()=>{if(desk.state.layout41?.width)set(desk.state.layout41.width)};
   window.addEventListener('resize',this.restoreWidth)
 }
});


// Research workspace. Only the native bridge can access documents or make requests.
const lab47={
 remember(q,topic,text,follow){
   if(!follow)this.turns=[];
   this.continueThread=true;
   this.turns.push({q,topic:topic.slice(0,400),text});this.turns=this.turns.slice(-4);
   $('idea').value='';this.lastQuestion=q;oneDesk.hint();
   $('idea').placeholder='继续追问，或点「新话题」更换方向…';
   const entry=document.createElement('b');entry.textContent=q;entry.className='question47';
   entry.append(desk.button('新话题',()=>{this.reset();oneDesk.dismiss();oneDesk.hint();$('idea').focus()}));
   $('reply44').prepend(entry);
   if(follow){
     const old=document.createElement('details'),head=document.createElement('summary');head.textContent='之前的讨论';
     old.append(head);for(const item of this.turns.slice(0,-1)){const p=document.createElement('p');p.textContent=item.q+'\n'+item.text;old.append(p)}
     $('reply44').prepend(old)
   }
 },
 reset(){this.turns=[];this.lastQuestion='';this.continueThread=false},
 turns:[], connected:false,
 meta(d){
   const saved=desk.state[d.id]?.meta47;
   return saved?.identifier47&&saved.identifier47===paperID44(d.doi||d.pmc||'')?{...d,...saved,abstract:d.abstract||saved.abstract}:d
 },
 builtinMetrics64:{
   'new england journal of medicine':{year:'2024',value:'96.2',quartile:'Q1'},'n engl j med':{year:'2024',value:'96.2',quartile:'Q1'},'nejm':{year:'2024',value:'96.2',quartile:'Q1'},
   'the lancet':{year:'2024',value:'98.4',quartile:'Q1'},'lancet':{year:'2024',value:'98.4',quartile:'Q1'},
   'jama':{year:'2024',value:'63.1',quartile:'Q1'},'bmj':{year:'2024',value:'93.6',quartile:'Q1'},
   'nature':{year:'2024',value:'50.5',quartile:'Q1'},'science':{year:'2024',value:'44.7',quartile:'Q1'},'cell':{year:'2024',value:'45.5',quartile:'Q1'},
   'nature medicine':{year:'2024',value:'58.7',quartile:'Q1'},'nat med':{year:'2024',value:'58.7',quartile:'Q1'},
   'nature communications':{year:'2024',value:'14.7',quartile:'Q1'},'nat commun':{year:'2024',value:'14.7',quartile:'Q1'},
   'lancet neurology':{year:'2024',value:'46.5',quartile:'Q1'},'the lancet neurology':{year:'2024',value:'46.5',quartile:'Q1'},
   'lancet diabetes & endocrinology':{year:'2024',value:'44.0',quartile:'Q1'},'lancet diabetes endocrinol':{year:'2024',value:'44.0',quartile:'Q1'},
   'cochrane database of systematic reviews':{year:'2024',value:'8.8',quartile:'Q1'},'cochrane database syst rev':{year:'2024',value:'8.8',quartile:'Q1'},
   'british journal of sports medicine':{year:'2024',value:'11.6',quartile:'Q1'},'br j sports med':{year:'2024',value:'11.6',quartile:'Q1'},'bjsm':{year:'2024',value:'11.6',quartile:'Q1'},
   'journal of physiotherapy':{year:'2024',value:'10.6',quartile:'Q1'},'j physiother':{year:'2024',value:'10.6',quartile:'Q1'},
   'stroke':{year:'2024',value:'7.8',quartile:'Q1'},'neurology':{year:'2024',value:'7.7',quartile:'Q1'},'brain':{year:'2024',value:'10.6',quartile:'Q1'},
   'pain':{year:'2024',value:'5.9',quartile:'Q1'},'journal of pain':{year:'2024',value:'4.0',quartile:'Q1'},'european journal of pain':{year:'2024',value:'3.5',quartile:'Q2'},
   'journal of orthopaedic & sports physical therapy':{year:'2024',value:'6.0',quartile:'Q1'},'j orthop sports phys ther':{year:'2024',value:'6.0',quartile:'Q1'},'jospt':{year:'2024',value:'6.0',quartile:'Q1'},
   'osteoarthritis and cartilage':{year:'2024',value:'7.2',quartile:'Q1'},'osteoarthritis cartilage':{year:'2024',value:'7.2',quartile:'Q1'},
   'journal of neuroengineering and rehabilitation':{year:'2024',value:'5.2',quartile:'Q1'},'j neuroeng rehabil':{year:'2024',value:'5.2',quartile:'Q1'},
   'neurorehabilitation and neural repair':{year:'2024',value:'3.7',quartile:'Q1'},'neurorehabil neural repair':{year:'2024',value:'3.7',quartile:'Q1'},
   'archives of physical medicine and rehabilitation':{year:'2024',value:'3.6',quartile:'Q1'},'arch phys med rehabil':{year:'2024',value:'3.6',quartile:'Q1'},
   'physical therapy':{year:'2024',value:'3.5',quartile:'Q1'},'phys ther':{year:'2024',value:'3.5',quartile:'Q1'},
   'european journal of physical and rehabilitation medicine':{year:'2024',value:'3.3',quartile:'Q1'},'eur j phys rehabil med':{year:'2024',value:'3.3',quartile:'Q1'},
   'journal of rehabilitation medicine':{year:'2024',value:'2.5',quartile:'Q1'},'j rehabil med':{year:'2024',value:'2.5',quartile:'Q1'},
   'clinical rehabilitation':{year:'2024',value:'2.6',quartile:'Q1'},'clin rehabil':{year:'2024',value:'2.6',quartile:'Q1'},
   'american journal of physical medicine & rehabilitation':{year:'2024',value:'2.2',quartile:'Q2'},'am j phys med rehabil':{year:'2024',value:'2.2',quartile:'Q2'},
   'pm&r':{year:'2024',value:'2.2',quartile:'Q2'},'disability and rehabilitation':{year:'2024',value:'2.1',quartile:'Q2'},'disabil rehabil':{year:'2024',value:'2.1',quartile:'Q2'},
   'spine':{year:'2024',value:'2.6',quartile:'Q1'},'the spine journal':{year:'2024',value:'4.9',quartile:'Q1'},'spine j':{year:'2024',value:'4.9',quartile:'Q1'},
   'european spine journal':{year:'2024',value:'2.6',quartile:'Q1'},'eur spine j':{year:'2024',value:'2.6',quartile:'Q1'},
   'spinal cord':{year:'2024',value:'2.1',quartile:'Q2'},'journal of spinal cord medicine':{year:'2024',value:'1.8',quartile:'Q2'},
   'journal of neurotrauma':{year:'2024',value:'3.9',quartile:'Q1'},'j neurotrauma':{year:'2024',value:'3.9',quartile:'Q1'},
   'medicine & science in sports & exercise':{year:'2024',value:'4.1',quartile:'Q1'},'med sci sports exerc':{year:'2024',value:'4.1',quartile:'Q1'},
   'sports medicine':{year:'2024',value:'9.3',quartile:'Q1'},'sports med':{year:'2024',value:'9.3',quartile:'Q1'},
   'diabetes care':{year:'2024',value:'14.8',quartile:'Q1'},'obesity':{year:'2024',value:'4.2',quartile:'Q1'},'obesity reviews':{year:'2024',value:'8.0',quartile:'Q1'},
   'international journal of obesity':{year:'2024',value:'4.2',quartile:'Q1'},'clinical nutrition':{year:'2024',value:'6.6',quartile:'Q1'},
   'journal of cachexia, sarcopenia and muscle':{year:'2024',value:'9.4',quartile:'Q1'},'age and ageing':{year:'2024',value:'6.0',quartile:'Q1'},
   'gait & posture':{year:'2024',value:'2.2',quartile:'Q2'},'clinical biomechanics':{year:'2024',value:'1.7',quartile:'Q3'},
   'frontiers in neurology':{year:'2024',value:'2.7',quartile:'Q2'},'frontiers in neuroscience':{year:'2024',value:'3.2',quartile:'Q2'},
   'scientific reports':{year:'2024',value:'3.8',quartile:'Q1'},'plos one':{year:'2024',value:'2.9',quartile:'Q1'},'bmc medicine':{year:'2024',value:'7.0',quartile:'Q1'},
   'bmj open':{year:'2024',value:'2.4',quartile:'Q1'},'trials':{year:'2024',value:'2.0',quartile:'Q3'},'brain stimulation':{year:'2024',value:'7.6',quartile:'Q1'},
   'neural regeneration research':{year:'2024',value:'5.9',quartile:'Q1'},'journal of bone and joint surgery':{year:'2024',value:'4.4',quartile:'Q1'},'j bone joint surg am':{year:'2024',value:'4.4',quartile:'Q1'},
   'jama network open':{year:'2024',value:'10.5',quartile:'Q1'},'jama netw open':{year:'2024',value:'10.5',quartile:'Q1'},
   'jama neurology':{year:'2024',value:'20.4',quartile:'Q1'},'jama neurol':{year:'2024',value:'20.4',quartile:'Q1'},
   'jama internal medicine':{year:'2024',value:'22.5',quartile:'Q1'},'jama intern med':{year:'2024',value:'22.5',quartile:'Q1'},
   'annals of internal medicine':{year:'2024',value:'19.6',quartile:'Q1'},'ann intern med':{year:'2024',value:'19.6',quartile:'Q1'},
   'the lancet public health':{year:'2024',value:'25.4',quartile:'Q1'},'lancet public health':{year:'2024',value:'25.4',quartile:'Q1'},
   'the lancet digital health':{year:'2024',value:'23.8',quartile:'Q1'},'lancet digit health':{year:'2024',value:'23.8',quartile:'Q1'},
   'eclinicalmedicine':{year:'2024',value:'9.6',quartile:'Q1'},'ebiomedicine':{year:'2024',value:'9.7',quartile:'Q1'},
   'circulation':{year:'2024',value:'35.5',quartile:'Q1'},'annals of neurology':{year:'2024',value:'8.1',quartile:'Q1'},'ann neurol':{year:'2024',value:'8.1',quartile:'Q1'},
   'journal of neurology, neurosurgery, and psychiatry':{year:'2024',value:'8.7',quartile:'Q1'},'j neurol neurosurg psychiatry':{year:'2024',value:'8.7',quartile:'Q1'},
   'movement disorders':{year:'2024',value:'7.4',quartile:'Q1'},'mov disord':{year:'2024',value:'7.4',quartile:'Q1'},
   'american journal of sports medicine':{year:'2024',value:'4.2',quartile:'Q1'},'am j sports med':{year:'2024',value:'4.2',quartile:'Q1'},
   'arthroscopy':{year:'2024',value:'4.4',quartile:'Q1'},'journal of sport and health science':{year:'2024',value:'9.7',quartile:'Q1'},'j sport health sci':{year:'2024',value:'9.7',quartile:'Q1'},
   'exercise and sport sciences reviews':{year:'2024',value:'4.9',quartile:'Q1'},'exerc sport sci rev':{year:'2024',value:'4.9',quartile:'Q1'},
   'scandinavian journal of medicine & science in sports':{year:'2024',value:'3.5',quartile:'Q1'},'scand j med sci sports':{year:'2024',value:'3.5',quartile:'Q1'},
   'journal of science and medicine in sport':{year:'2024',value:'3.0',quartile:'Q1'},'j sci med sport':{year:'2024',value:'3.0',quartile:'Q1'},
   'sports medicine - open':{year:'2024',value:'5.5',quartile:'Q1'},'sports med open':{year:'2024',value:'5.5',quartile:'Q1'},
   'npj digital medicine':{year:'2024',value:'12.4',quartile:'Q1'},'npj digit med':{year:'2024',value:'12.4',quartile:'Q1'},
   'journal of medical internet research':{year:'2024',value:'5.8',quartile:'Q1'},'j med internet res':{year:'2024',value:'5.8',quartile:'Q1'},
   'nature reviews neurology':{year:'2024',value:'28.2',quartile:'Q1'},'nat rev neurol':{year:'2024',value:'28.2',quartile:'Q1'},
   'nature reviews rheumatology':{year:'2024',value:'29.4',quartile:'Q1'},'nat rev rheumatol':{year:'2024',value:'29.4',quartile:'Q1'},
   'annals of the rheumatic diseases':{year:'2024',value:'20.3',quartile:'Q1'},'ann rheum dis':{year:'2024',value:'20.3',quartile:'Q1'},
   'arthritis & rheumatology':{year:'2024',value:'11.4',quartile:'Q1'},'arthritis rheumatol':{year:'2024',value:'11.4',quartile:'Q1'},
   'journal of the american geriatrics society':{year:'2024',value:'4.3',quartile:'Q1'},'j am geriatr soc':{year:'2024',value:'4.3',quartile:'Q1'},
   'international journal of behavioral nutrition and physical activity':{year:'2024',value:'5.6',quartile:'Q1'},'int j behav nutr phys act':{year:'2024',value:'5.6',quartile:'Q1'},
   'nutrients':{year:'2024',value:'4.8',quartile:'Q1'},'journal of clinical medicine':{year:'2024',value:'3.0',quartile:'Q1'},'j clin med':{year:'2024',value:'3.0',quartile:'Q1'},
   'sports':{year:'2024',value:'2.2',quartile:'Q2'},'frontiers in aging neuroscience':{year:'2024',value:'4.1',quartile:'Q2'},'front aging neurosci':{year:'2024',value:'4.1',quartile:'Q2'},
   'frontiers in physiology':{year:'2024',value:'3.2',quartile:'Q2'},'front physiol':{year:'2024',value:'3.2',quartile:'Q2'},
   'frontiers in rehabilitation sciences':{year:'2024',value:'1.9',quartile:'Q3'},'front rehabil sci':{year:'2024',value:'1.9',quartile:'Q3'},
   'frontiers in neurology':{year:'2024',value:'2.7',quartile:'Q2'},'front neurol':{year:'2024',value:'2.7',quartile:'Q2'},
   'frontiers in neuroscience':{year:'2024',value:'3.2',quartile:'Q2'},'front neurosci':{year:'2024',value:'3.2',quartile:'Q2'},
   'scientific reports':{year:'2024',value:'3.8',quartile:'Q1'},'sci rep':{year:'2024',value:'3.8',quartile:'Q1'},
   'cell metabolism':{year:'2024',value:'27.7',quartile:'Q1'},'cell metab':{year:'2024',value:'27.7',quartile:'Q1'},
   'diabetes':{year:'2024',value:'6.2',quartile:'Q1'},'diabetologia':{year:'2024',value:'8.4',quartile:'Q1'},
   '中华物理医学与康复杂志':{year:'2024',value:'北大核心',quartile:'核心'},'中国康复医学杂志':{year:'2024',value:'北大核心',quartile:'核心'},
   '中华医学杂志':{year:'2024',value:'北大核心',quartile:'核心'},'中国运动医学杂志':{year:'2024',value:'北大核心',quartile:'核心'},
   '中国现代神经疾病杂志':{year:'2024',value:'科技核心',quartile:'核心'}
 },
 metric(d){
   const m=this.meta(d), rows=desk.state.metrics47||{};
   const jClean=String(m.journal||'').replace(/\s*\([^)]*\)\s*$/,'').trim();
   for(const field of [m.doi,m.issn,m.eissn,m.journal,jClean]){
     if(!field)continue;
     const k=this.norm(field);
     const row=rows[k]||this.builtinMetrics64[k];
     if(row?.value!==undefined&&row.value!==null&&String(row.value).trim()!=='')return (/^\d/.test(String(row.value))?'IF ':'')+row.value+' ('+row.year+')'+(row.quartile?' · '+row.quartile:'')+(rows[k]?'':' · 内置示例，待核验')
   }
   return 'IF —'
 },
 norm(key){return String(key).toLowerCase().trim().replace(/^(\d{4})-?(\d{3}[0-9x])$/,'$1$2').replace(/\s+/g,' ')},
 parse(s){
   const data=Object.create(null);
   for(let line of s.trim().split(/\r?\n/)){
     if(!line.trim())continue;
     const [key,year,value,quartile='',extra]=line.split(line.includes('\t')?'\t':/[,，]/).map(v=>v.trim());
     if(['年份','year'].includes(year?.toLowerCase()))continue;
     if(!key||key.length>200||['__proto__','constructor','prototype'].includes(this.norm(key))||!/^20\d\d$/.test(year||'')||Number(year)>new Date().getFullYear()||!/^\d{1,3}(\.\d{1,4})?$/.test(value||'')||extra!==undefined||!/^([Qq][1-4])?$/.test(quartile))throw Error('请检查格式，按列粘贴。第一个无效行以「'+key.slice(0,30)+'」开头。');
     const k=this.norm(key);
     if(!data[k]||year>=data[k].year)data[k]={year,value,quartile}
   }
   if(!Object.keys(data).length)throw Error('尚未填写期刊指标。');
   return data
 },
 metrics(){
   desk.dialog('期刊指标 · 本机数据','<p>从有权使用的 JCR 数据表粘贴四列。用制表符或逗号分隔，每行一刊，分区可留空。按 DOI、ISSN、期刊全名依次精确匹配。</p><textarea rows="7" id="metricData" maxlength="1500000" placeholder="期刊名或 ISSN,年份,IF,分区"></textarea><div class="row"><small class="grow">已保存 '+Object.keys(desk.state.metrics47||{}).length+' 项 · 无匹配显示 IF —</small><button id="metricSave" class="primary">保存指标</button></div>');
   $('metricSave').onclick=async()=>{
     try{
       const incoming=this.parse($('metricData').value);
       await desk.patch(s=>({metrics47:{...s.metrics47,...incoming}}));
       $('deskDialog').close();render();this.updateMetrics()
     }catch(e){$('deskErr').textContent=e.message}
   }
 },
 updateMetrics(){document.querySelectorAll('.metric47').forEach(b=>b.refresh47?.())},
 setup(){
   const prefs=document.createElement('dialog');prefs.id='prefs47';document.body.append(prefs);
   prefs.innerHTML='<div class="row split"><h2>设置</h2><button id="done47">完成</button></div><section id="prefItems"></section><div class="row" id="auto47"></div><small>仅在授权后自动补充。仅用固定主题词查询开放文献。模型 API 单独授权，授权范围外仍需确认。</small>';
   $('done47').onclick=()=>prefs.close();
   for(const [key,title,help] of [['models45','模型与 API','申请密钥、自动切换和本地模型下载建议'],['download44','全文入口','期刊官网、开放全文与自定义网址'],['rememberDesk','扫描目录','已默认全盘自动扫描，可按需排除目录'],['metrics47','期刊指标','内置常见医学/康复期刊 IF 与分区，支持导入覆盖']]){
     const b=$(key)||desk.button(title,()=>this.metrics());b.id=key;b.textContent=title;
     const row=document.createElement('div'),note=document.createElement('small');note.textContent=help;
     b.addEventListener('click',()=>prefs.close(),true);row.append(b,note);$('prefItems').append(row)
   }
   $('auto47').append($('online44'),'依据不足时自动补充');
   $('gear47').onclick=()=>prefs.showModal();
   $('front47').onclick=()=>this.front();
   window.connection47=on=>this.connect(on);
   window.route47=key=>{
     if(!oneDesk.settings)return false;
     if(document.querySelector('dialog[open]'))return true;
     if(key==='guide')help56.open();
     else if(key==='search')searchHub79.open();
     else if(key==='writing')writingStudio67.open();
     else if(key==='settings')prefs.showModal();
     else if(key==='files')local48.show();
     else if(key==='review')this.review();
     else if(['history','corpus'].includes(key))this.library(key);
     else{
       if(working||oneDesk.sending)return false;
       focus56.selected=[];this.reset();oneDesk.dismiss();desk.starred=key==='stars';desk.reading=key!=='home';
       if(key==='home'){graphLayout='library';dense51=false}
       $('filter').value='';lastCollection='all';desk.index()
     }
     return true
   }
 },
 connect(on){
   this.connected=!!on;
   if(oneDesk.settings)oneDesk.settings.connected=!!on;
   $('front47').title=on?'按主题检索近一年开放论文':'按发表年份查看本机相关论文';
   document.querySelectorAll('.availability47').forEach(b=>b.refresh47?.())
 },
 review(fixed=null,name=''){
   const labels=['人群 P','干预 I','对照 C','结局 O','纳入条件','排除条件'];
   const hints=['如 脊髓损伤患者','如 神经调控','如 假刺激或常规康复','如 疼痛强度','研究设计、随访时长等','如 重复报告、人群不符'];
   const pool=fixed||visible;
   const stats=srLandscape56(pool);
   const recent=srDesk.projects()[0];
   desk.dialog('综述引导','<div class="row"><strong class="grow">01　选题与研究问题</strong><small>'+esc(name||'当前筛选')+' · '+pool.length+' 篇</small></div><div class="note56">'+esc(stats)+'<br><small>本库线索仅用于选题。已有综述可帮助核对范围，低频不等于研究空白。</small></div><div class="pico47">'+labels.map((f,i)=>'<label>'+f+'<input maxlength="350" id="pico'+i+'" placeholder="'+hints[i]+'"></label>').join('')+'</div><small>接下来记录检索、筛选全文、核对证据并整理报告。项目建立后保存在本机。</small><div class="row" id="continue56"></div>',
   [['已有项目',()=>srDesk.open(recent?.id,'project')],['下一步 · 记录检索',()=>{
     const values=labels.map((_,i)=>$('pico'+i).value.trim());
     const box=$('srBox');if(!box.open)box.showModal();
     srDesk.reset();srDesk.create('project',fixed,name);
     $('srName').value=(values.slice(0,2).filter(Boolean).join(' · ')||name).slice(0,80);
     $('srProtocol').value=labels.map((f,i)=>f+'　'+values[i]).join('\n');
     $('expr56').value=srQuery56(values);
   }]]);
   if(recent){
     const counts=srCounts(recent);
     $('continue56').append(desk.button('继续上次 · '+recent.name+' · 已初筛 '+counts.screened+'/'+counts.total,()=>{
       $('deskDialog').close();srDesk.open(recent.id,'project')
     }))
   }
 },
 async clip(d,text,label){
   if(!d?.id||!text?.trim())return msg('请先选择本库文献的原文段落。');
   await desk.patch(s=>{
     const row=s[d.id]||{},clips=row.corpus47||[];
     if(clips.some(c=>c.text===text))throw Error('语料库已有这段原文。');
     return {[d.id]:{...row,corpus47:[{text,label:label||'摘要',time:Date.now()},...clips]}}
   });
   msg('已加入语料库 · '+(label||'摘要'))
 },
 library(key){
   const history=key==='history';
   desk.dialog(history?'阅读历史':'语料库','<input type="search" id="query47" placeholder="搜索标题、标签或摘录"><div id="archive47"></div>');
   const items=[];
   for(const d of desk.all){
     const states=(d.ids||[d.id]).map(id=>({id,...desk.state[id]})).sort((a,b)=>(b.read47||0)-(a.read47||0));
     if(history&&states[0]?.read47)items.push({d,time:states[0].read47*1000,log:states[0]});
     if(!history)for(const s of states)for(const c of s.corpus47||[])items.push({...c,d,id:s.id})
   }
   items.sort((a,b)=>b.time-a.time);
   const draw=()=>{
     const root=$('archive47');root.replaceChildren();
     const q=$('query47').value.toLowerCase().trim();
     const matches=items.filter(({d,text})=>[d.title,d.zh,d.tags,text].join(' ').toLowerCase().includes(q));
     if(!matches.length)root.textContent=q?'没有匹配项。':history?'打开精读或 PDF 后，这里会记录阅读进度。':'在精读段落旁点「加入语料」即可留存原文。';
     let cursor=0;
     const next=()=>{
       for(const item of matches.slice(cursor,cursor+40)){
         const {d,log,text,time,label,id}=item;
         const row=document.createElement('section'),meta=document.createElement('small');
         meta.textContent=[new Date(time).toLocaleString(),label,log?.pages47?'PDF '+log.page47+'/'+log.pages47+' 页 · '+Math.round(log.seconds47/60)+' 分钟':''].filter(Boolean).join(' · ');
         row.append(meta,desk.button(d.zh||d.title,()=>{$('deskDialog').close();oneDesk.dismiss();openPaper(d)}));
         if(history&&desk.canPDF(d))row.append(desk.button('继续阅读 PDF',()=>{$('deskDialog').close();desk.pdf(d)}));
         if(text){
           const p=document.createElement('p');p.textContent=text;
           row.append(p,desk.button('作为证据',()=>uiB.from(d,text,'语料线索')),desk.button('移除摘录',async()=>{
             await desk.patch(s=>({[id]:{...s[id],corpus47:s[id].corpus47.filter(c=>c.time!==time||c.text!==text)}}));
             items.splice(items.indexOf(item),1);draw()
           }))
         }
         root.append(row)
       }
       cursor+=40;
       if(cursor<matches.length){const b=desk.button('加载更多',()=>{b.remove();next()});root.append(b)}
     };next()
   };$('query47').oninput=draw;draw()
 },
 suggest(){
   const pool=oneDesk.scopePool60();
   const scores=interests47(pool.map(d=>({id:d.id,topics:ideaKeys([d.title,d.zh,d.abstract,d.sample].join(' ')),star:d.star,rate:d.rate,seconds:desk.state[d.id]?.seconds47})));
   const weight=q=>scores.reduce((n,x)=>n+(q.includes(x.topic)?x.score:0),0);
   const items=unique([...ideaHints(pool),...scores.map(x=>'关于'+x.topic+'，还有哪些研究空白？')]).sort((a,b)=>weight(b)-weight(a));
   const box=$('topics47');box.replaceChildren();
   for(const q of items.slice(0,3)){
     const b=desk.button(q.replace(/^关于/,'').replace('的关系，目前有哪些研究证据？','').replace('，目前有哪些研究证据？','').replace('，还有哪些研究空白？',' · 研究空白'),()=>{
       $('idea').value=q;oneDesk.hint();$('idea').focus()
     });b.title=q;box.append(b)
   }
   box.hidden=!items.length;
   return items
 },
 async front(){
   if(oneDesk.sending||working||this.loading)return;
   const q=$('idea').value.trim()||this.turns.at(-1)?.topic||oneDesk.hints[oneDesk.cursor]||'';
   if(!q){$('idea').focus();return}
   $('idea').value=q;oneDesk.hint();
   const issue=++oneDesk.revision;
   $('clues').hidden=false;$('reply44').hidden=true;document.body.classList.add('asking');
   const hits=ideaRank(desk.all.filter(d=>!d.graphSkip50),q,true);
   oneDesk.display(hits,q);$('ideaTitle').textContent='本库相关 · 按发表年份';
   const note=$('ideaNote');note.textContent='当前无法使用公开检索，暂时只查本库。';
   if(!this.connected)return;
   this.loading=true;$('front47').disabled=true;note.textContent='正在查询近 12 个月的开放文献…';
   try{
     const rows=await nativeRequest('research47',{text:q,exact:false});
     if(issue!==oneDesk.revision)return;
     if(!this.connected){note.textContent='外部检索不可用，保留本机结果。';return}
     const known=new Set(desk.all.flatMap(d=>[d.doi?.toLowerCase(),this.norm(d.title)]).filter(Boolean));
     const fresh=rows.filter(d=>!known.has(d.doi?.toLowerCase())&&!known.has(this.norm(d.title)));
     const root=$('ideaList');
     if(fresh.length)root.replaceChildren(...fresh.map((d,i)=>this.card(d,'',i)));
     $('ideaTitle').textContent=fresh.length?'前沿文献 · '+fresh.length+' 篇':'本库相关';
     note.textContent=fresh.length?'Europe PMC · 近 12 个月开放论文 · 已排除库内匹配项，未自动入库':'未找到新的开放论文。下方保留本库结果。'
   }catch(e){if(issue===oneDesk.revision)note.textContent=e.message}
   finally{this.loading=false;$('front47').disabled=false}
 },
 single(d){
   desk.switch(false);$('clues').hidden=false;document.body.classList.add('asking');
   $('ideaTitle').textContent='文献详情';$('ideaNote').textContent='';$('reply44').hidden=true;
   $('ideaList').replaceChildren(this.card(d,'',0))
 },
 card(d,snippet,i){
   const box=document.createElement('article');box.className='paper47';
   const draw=()=>{
     box.replaceChildren();
     const m=this.meta(d),abs=evidence48(d,m.abstract||deskAbstract(m.sample)),title=m.title;
     snippet=evidence48(d,snippet,true);
     const head=document.createElement('h3'),meta=document.createElement('div'),summary=document.createElement('p'),translated=document.createElement('p'),tools=document.createElement('div'),status=document.createElement('small');
     head.textContent=d.displayName84||title;meta.className='row';tools.className='row';translated.className='translation47';
     const metric=desk.button('',()=>this.metrics());metric.className='metric47';metric.title='本机导入的期刊影响因子 · 点击维护';
     metric.refresh47=()=>metric.textContent=this.metric(d);metric.refresh47();
     meta.append(metric,[m.journal,m.date||m.year,m.cited!==undefined&&m.cited!==''?'被引 '+m.cited:'',m.doi].filter(Boolean).join(' · '));
     summary.textContent=abs|| (snippet?'原文片段 · '+snippet:'暂无可核对摘要');
     if(d.zhAbs&&abs&&abs===evidence48(d,d.abstract)&&readingVerify(abs,d.zhAbs))translated.textContent=d.zhAbs;
     box.append(meta,head);

     box.append(tools,summary,translated,status);
     if(d.id){
       tools.append(desk.button('精读',()=>{oneDesk.dismiss();openPaper(d)}));
       if(desk.canPDF(d))tools.append(desk.button('打开 PDF',()=>desk.pdf(d)));
       if(abs)tools.append(desk.button('加入语料',async()=>{await this.clip(d,abs,'摘要');status.textContent='摘要已加入语料库'}))
     }
     const id=paperID44(m.doi||m.pmc||'');
     const remote=(label,can,action)=>{
       const b=desk.button(label,async()=>{
         b.busy=true;b.disabled=true;
         try{await action()}catch(e){status.textContent=e.message}
         finally{b.busy=false;b.refresh47()}
       });
       b.className='availability47';
       b.refresh47=()=>{b.disabled=b.busy||!this.connected||!can;b.title=!this.connected?'公开检索不可用':!can?'尚无可核对的开放 PDF':label};
       b.refresh47();tools.append(b);return b
     };
     remote('下载全文',!!m.pdf47,async()=>{
       status.textContent='正在核对开放全文…';
       status.textContent=await nativeRequest('reference',{key:m.pdf47,kind:'oa'})?'已保存 PDF':'已取消'
     }).classList.add('download47');
     if(id&&d.id&&!m.pdf47)remote('核对全文',true,async()=>{
       const [row]=await nativeRequest('research47',{text:id,exact:true});
       if(!row){status.textContent='未查到对应记录。';return}
       const details=Object.fromEntries(Object.entries(row).filter(([k,v])=>v&&['pmc','journal','year','issn','eissn','pdf47','cited','date','abstract'].includes(k)&&!(k==='abstract'&&d.abstract)));
       await desk.note(d,{meta47:{...details,identifier47:id}});draw();
       if(!details.pdf47)box.lastChild.textContent='未确认有开放 PDF，可使用期刊官网。'
     });
     if(id&&!id.startsWith('PMC'))remote('期刊官网',true,()=>nativeRequest('reference',{key:id,kind:'doi'}));
     if(id&&!id.startsWith('PMC')&&desk.state.sources46){
       for(const [k,site] of Object.entries(desk.state.sources46))if(source46(site,id))remote(({institution:'机构入口',other:'其他站点',hub:'SCI-HUB'})[k],true,()=>nativeRequest('reference',{kind:'custom',key:id,site}))
     }
     if(d.id&&!abs&&!d.key&&!desk.state[d.id]?.checked){
       tools.append(desk.button('提取本机摘要',async()=>{
         await desk.extract(d);draw()
       }))
     }
     bilingual48.fill({box,d,m,head,translated,tools,summary,status,abs,snippet})
   };draw();return box
 }
};

const local48={
 request(action,extra={}){return nativeRequest('center49',{action,...extra})},
 async show(action='list',notice=''){
   if(this.busy||oneDesk.sending||working||desk.running||lab47.loading)return msg('请先完成当前任务。');
   const scan=action!=='list';
   desk.dialog('文件管理中心','<div class="row"><small class="grow" id="load48">正在读取文件…</small><button id="stop49">停止</button></div>');
   this.busy=true;
   const dlg=$('deskDialog'), label=$('load48');
   const stop=()=>this.request('stop').catch(()=>{});
   $('stop49').onclick=stop;dlg.addEventListener('close',stop,{once:true});
   const timer=setInterval(async()=>{
     try{const s=await this.request('progress');if(s)label.textContent=s}catch{}
   },600);
   let result;
   try{result=await this.request(action)}
   catch(e){if(label.isConnected){label.textContent=e.message;$('stop49').textContent='返回';$('stop49').onclick=()=>this.show()}return}
   finally{clearInterval(timer);dlg.removeEventListener('close',stop);this.busy=false}
   if(!dlg.open||!label.isConnected)return;
   if(!result)return this.show();
   this.draw(result,scan,notice)
 },
 draw(result,scan,notice){
   const {merged,roots=[],skipped=0,preferred=''}=result,rows=result.rows.map(r=>({...r}));
   const info=new Map(desk.all.map(d=>[d.id,d]));
   for(const r of rows){
     const d=info.get(r.id)||{},s=desk.state[r.id]||{};
     r.star=s.star;r.rate=s.rate;r.notes=(r.notes||0)+(s.corpus47?.length||0);
     for(const k of ['journal','year','authors','title','doi','category'])if(d[k])r[k]=d[k];
     if(!r.category||r.category==='未分类')r.category=deskTopics.find(([,re])=>re.test(r.title||r.name))?.[0]||''
   }
   const byId=new Map(rows.map(r=>[r.id,r])),plan=groups48(rows),flat=[],trash=[],folds=[],review=[];
   const pins=new Map();
   let strategy='auto';
   const priority=d=>strategy==='notes'?d.notes:strategy==='auto'?Number(!!d.preferred):Number(d.kind===strategy);
   const compare=(a,b)=>priority(b)-priority(a)||Number(!!b.preferred)-Number(!!a.preferred)||b.notes-a.notes||Number(!!b.star)-Number(!!a.star)||(b.read||0)-(a.read||0)||(b.rate||0)-(a.rate||0)||Number(b.protected)-Number(a.protected)||a.id.localeCompare(b.id);
   function attach(group){
     const z=group.filter(f=>f.kind==='Zotero').map(f=>f.id);
     if(z.length>1)group[0].z=z
   }
   const replan=()=>{
     flat.length=trash.length=folds.length=0;
     for(const [i,g] of plan.entries()){
       const group=[g.keep,...g.copies,...g.retained].map(k=>({...byId.get(k)})).sort((a,b)=>Number(b.id===pins.get(i+1))-Number(a.id===pins.get(i+1))||compare(a,b));
       attach(group);
       const first=group[0];
       flat.push({...first,action:'保留',group:i+1});
       for(const d of group.slice(1)){
         const pair={keep:first.id,copy:d.id};
         if(!first.id.startsWith('disk-')&&!d.id.startsWith('disk-'))folds.push(pair);
         if(!d.protected)trash.push(pair);
         flat.push({...d,action:d.protected?'保留附件':'副本',group:i+1})
       }
     }
   };
   replan();
   if(scan)for(const [i,g] of versions49(rows.filter(r=>r.valid)).entries()){
     const group=[g.best,...g.others].map(k=>({...byId.get(k),z:null}));
     attach(group);
     for(const [n,r] of group.entries())review.push({...r,group:i+1,action:(n?'对照':'建议保留')+' · '+(g.reason==='doi'?'相同 DOI':'题名近似')})
   }

   const missed=rows.filter(r=>r.checked&&!r.digest).length;
   const missing=rows.filter(r=>!r.valid);
   desk.dialog('文件管理中心','<div class="row" id="commands48"></div><small id="range49"></small><div class="row" id="tabs49"></div><div class="row"><input type="search" class="grow" id="find48" placeholder="文件名、目录或 DOI"><button id="all49">全选当前结果</button><button id="sort49">整理所选</button><button id="private49">加入私密沙盒</button></div><small id="summary48"></small><div id="files48"></div>');
   const controls=$('commands48'),sel=new Set(),btn=desk.button.bind(desk);
   const run=async(action,data={},message='已更新')=>{
     if(this.busy)return;
     if(docs.size){
       const hasUnsaved=[...docs.values()].some(x=>x.cells?.some(c=>c.edited)||x.reviewed);
       if(!hasUnsaved){docs.clear();active=null}
       else{
         $('deskErr').innerHTML='存在尚未导出的手工证据表修改，请先导出 Excel，或点此 <button type="button" class="tiny" id="clearDocs71">清空临时摘录并继续</button>';
         if($('clearDocs71'))$('clearDocs71').onclick=()=>{docs.clear();active=null;$('deskErr').textContent='';run(action,data,message)};
         return;
       }
     }
     this.busy=true;
     try{
       const n=action==='undo'?await nativeRequest('undo48'):await this.request(action,data);
       if(!n)return;
       $('deskDialog').close();oneDesk.dismiss();checked.clear();active=null;docs.clear();tab='overview';
       if(action==='protect'){lab47.reset();$('idea').value='';$('ideaList').replaceChildren();$('reply44').replaceChildren();$('deskBody').replaceChildren()}
       await desk.load(mode,true);msg(message+(typeof n==='number'?' · '+n+' 份':''))
     }finally{this.busy=false}
   };
   const check=btn(scan?'重新核对':'查找重复',()=>this.show('hash'));
   const disk=btn('全盘扫描',()=>this.show('scan'));disk.className='primary';disk.id='disk49';
   controls.append(check,disk,btn('指定目录',()=>this.show('folder')),btn('指定优先位置',async()=>{await this.request('prefer');await this.show(scan?'hash':'list')}),btn('操作记录',()=>this.log(run)));
   if(preferred)controls.append(btn('取消优先',async()=>{await this.request('default');await this.show(scan?'hash':'list')}));
   if(merged)controls.append(btn('撤销合并 · '+merged,()=>run('undo',{},'已撤销库内合并')));
   $('range49').textContent=(roots.length?'本库及 '+roots.length+' 个扫描位置 · 跳过 '+skipped+' 项':'当前仅核对库内 PDF · 全盘扫描不会导入文件')+(preferred?' · 优先保留 '+preferred:'');
   $('range49').title=roots.join('\n');
   const actions=document.createElement('div');actions.className='row';$('summary48').after(actions);
   let current=flat.length?'相同副本':'全部文件',shown=[];
   const tabs={'全部文件':rows,'相同副本':flat,'不同版本':review,'失效文件':missing};
   const strategyMenu=document.createElement('select');strategyMenu.id='strategy50';
   strategyMenu.setAttribute('aria-label','保留优先级，仅本次扫描');
   for(const [id,text] of [['auto','自动保留'],['Zotero','优先保留 Zotero'],['同步','优先保留同步目录'],['notes','优先保留有批注的文件']])strategyMenu.add(new Option(text,id));
   strategyMenu.onchange=()=>{strategy=strategyMenu.value;pins.clear();replan();draw()};
   const subset=list=>sel.size?list.filter(p=>sel.has(p.copy)):$('find48').value.trim()?[]:list;
   const toggle=()=>{
     if($('trash48')){
       const n=subset(trash).length;
       $('trash48').disabled=!n;
       $('trash48').textContent='清理重复文件… · '+n+' 份'
     }
     if($('merge48')){
       const n=subset(folds).length;
       $('merge48').disabled=!n;$('merge48').textContent='合并重复记录… · '+n+' 条'
     }
     if($('smart50'))$('smart50').disabled=!subset(folds).length||!subset(trash).length;
     if($('scope50')){
       const files=subset(trash),mb=files.reduce((n,t)=>n+byId.get(t.copy).bytes,0)/1048576;
       $('scope50').textContent=(sel.size?'仅处理勾选副本':$('find48').value.trim()?'请先勾选搜索结果':'全部重复组')+' · 合并仅折叠记录，不释放空间。清理将移入废纸篓（'+mb.toFixed(1)+' MB），同步可能影响其他设备。'
     }
     $('private49').disabled=!sel.size;$('sort49').disabled=!sel.size;
     $('sort49').textContent='整理所选'+(sel.size?' · '+sel.size:'');
     $('all49').textContent=sel.size?'清空勾选':'全选当前结果'
   };
   const draw=()=>{
     sel.clear();toggle();
     $('tabs49').replaceChildren();
     for(const [name,data] of Object.entries(tabs)){
       const el=btn(name+'  '+data.length,()=>{current=name;$('find48').value='';draw()});
       if(name===current)el.className='chosen49';$('tabs49').append(el)
     }
     const query=$('find48').value.trim().toLowerCase(),root=$('files48');root.replaceChildren();actions.replaceChildren();
     shown=tabs[current].filter(d=>[d.name,d.parent,d.doi].join(' ').toLowerCase().includes(query));
     const pairs=(list)=>({ids:list.map(p=>p.copy),keep:list.map(p=>p.keep)});
     if(current==='相同副本'){
       actions.append(strategyMenu);
       if(pins.size)actions.append(btn('清除手选 · '+pins.size,()=>{pins.clear();replan();draw()}));
       if(folds.length){
         const merge=btn('合并重复记录…',()=>run('fold',pairs(subset(folds)),'已折叠库内记录，原件未移动'));merge.className='primary';merge.id='merge48';actions.append(merge)
       }
       if(trash.length){
         const clean=btn('清理重复文件…',()=>run('trash',pairs(subset(trash)),'已移入废纸篓'));clean.className='danger48';clean.id='trash48';actions.append(clean)
       }
       if(folds.length&&trash.length){
         const smart=btn('智能合并并清理…',()=>{
           const move=subset(trash),merge=subset(folds);
           const unique=[...new Map([...merge,...move].map(p=>[p.copy,p])).values()];
           return run('smart',{...pairs(unique),move:move.map(p=>p.copy)},'已合并 '+merge.length+' 条，已移入废纸篓')
         });
         smart.id='smart50';smart.className='danger48';actions.append(smart)
       }
       const scope=document.createElement('small');scope.id='scope50';actions.append(scope);
     }
     actions.hidden=!actions.childElementCount;toggle();
     $('summary48').textContent=(notice||'')+(current==='不同版本'?'仅供核对，不自动删除。正式出版标记来自文内线索。':current==='失效文件'?'原件已移动、修改或暂不可访问，请核对目录。':!scan?'选择查找重复以核对文件内容、不同版本与题录。':plan.length+' 组相同文件 · 可移走 '+trash.length+' 份'+(missed?' · '+missed+' 份核对失败':'')+(current==='相同副本'?' · 手选保留仅本次有效，切换策略会重置。':''));
     let i=0;
     const more=()=>{
       for(const d of shown.slice(i,i+50)){
         const item=document.createElement('div');item.className='row file48';
         const tick=document.createElement('input');tick.type='checkbox';tick.checked=sel.has(d.id);tick.disabled=!d.valid;
         tick.dataset.key=d.id;tick.setAttribute('aria-label','勾选 '+d.name);
         tick.onchange=()=>{if(tick.checked)sel.add(d.id);else sel.delete(d.id);toggle()};
         const label=document.createElement('div');label.className='grow';
         const info=document.createElement('small'),name=document.createElement('b');name.textContent=d.name;
         info.textContent=[d.kind,d.parent,(d.bytes/1048576).toFixed(2)+' MB',d.protected?'受保护':'',d.preferred?'优先位置':'',d.notes?'有笔记':'',d.star?'★':'',d.read?'已阅读':'',d.stage==='published'?'出版线索':'',!d.valid?'文件已变更':''].filter(Boolean).join(' · ');
         label.append(name,info);
         const badge=document.createElement('span');badge.textContent=d.action?'组 '+d.group+' · '+d.action:'';
         item.append(tick,label,badge);
         if(current==='相同副本'&&d.action!=='保留'){
           const pin=btn('保留这份',()=>{
             const top=root.scrollTop,loaded=i;
             pins.set(d.group,d.id);replan();draw();
             while(root.children.length<loaded&&root.lastChild?.tagName==='BUTTON')root.lastChild.click();
             root.scrollTop=top
           });pin.className='pin50';item.append(pin)
         }
         if(current==='相同副本'&&pins.get(d.group)===d.id)badge.textContent+='（手选）';
         if(d.cloud&&!d.protected)item.append(btn('移除下载',()=>run('evict',{ids:[d.id]},'已移除本机下载')));
         if(d.z)item.append(btn('在 Zotero 核对合并',async()=>{if(await this.request('zotero',{ids:d.z}))$('deskErr').textContent='已请求选中父条目，请在 Zotero 中确认合并。'}));
         if(d.valid)item.append(btn('打开',()=>this.request('open',{ids:[d.id]})),btn('定位',()=>this.request('locate',{ids:[d.id]})));
         root.append(item)
       }
       i+=50;if(i<shown.length){const b=btn('更多文件',()=>{b.remove();more()});root.append(b)}
     };
     more();if(!shown.length)root.textContent=scan?'没有匹配的文件。':'请先选择扫描范围或查找重复。'
   };
   $('all49').onclick=()=>{if(sel.size)sel.clear();else shown.filter(r=>r.valid).forEach(r=>sel.add(r.id));for(const el of $('files48').querySelectorAll('input'))el.checked=sel.has(el.dataset.key);toggle()};
   $('private49').onclick=()=>{if(sel.size)desk.dialog('隔离 '+sel.size+' 份 PDF？','<p>原位置和同步设置不变，资料将从普通检索中隐藏。暂停外部模型与 MCP 共享。</p>',[['取消',()=>this.draw(result,scan,'')],['确认隔离',()=>run('protect',{ids:[...sel]},'已隔离')]])};
   $('sort49').onclick=()=>this.organize([...sel].map(id=>byId.get(id)),run,()=>this.draw(result,scan,''));
   $('find48').oninput=draw;draw()
 },
 organize(rows,run,back,library=false){
   const items=rows.filter(f=>!f.protected);
   desk.dialog('批量整理','<div class="row"><select id="style49"><option value="year">按年份归档</option><option value="journal">按期刊归档</option><option value="category">按研究方向归档</option><option value="title55">改名为 发表日期－原题</option><option value="rename">改名为 年份－第一作者－标题</option></select><small id="count49"></small></div><small>请核对自动提取的字段。归档请选择同盘目录，已存在的目标不会覆盖。先查找重复可补充 PDF 元数据。</small><div id="preview49"></div>');
   const entries=[];
   for(const f of items){
     const row=document.createElement('label'),input=document.createElement('input');row.className='row';
     const name=document.createElement('span');name.className='grow';name.textContent=f.name;
     input.className='grow';input.placeholder='待补充，空白跳过';input.title='新文件名，不含 .pdf，最多 54 个字符';row.append(name,input);$('preview49').append(row);entries.push([f,input])
   }
   const refresh=()=>{
     const field=$('style49').value;
     for(const [f,input] of entries){
       const a=String(f.authors||'').split(/[,;，；、]| and /)[0];
       input.value=field==='title55'?pdfName55(f):field==='rename'?(f.year&&a&&f.title?[f.year,a,f.title.replace(/\.pdf$/i,'')].join('－'):''):(f[field]||'')
     }
   };
   if(library){
     $('style49').value='title55';$('style49').disabled=true;
     $('deskHeading').textContent='修改磁盘文件名';
     $('style49').parentElement.nextElementSibling.textContent='将实际移动或改名 PDF 原件，外部链接可能失效。Zotero 链接附件请返回使用库内显示名。受保护项已排除，缺日期或题名时留空跳过。'
   }
   $('style49').onchange=refresh;refresh();
   $('count49').textContent='可整理 '+items.length+' 份 · 跳过受保护 '+(rows.length-items.length)+' 份';
   const go=desk.button('核对路径…',()=>{
     const picked=entries.filter(v=>v[1].value.trim());
     if(!picked.length){$('deskErr').textContent='请先补充字段。';return}
     if(picked.some(([,el])=>Array.from(el.value.trim()).length>54)){$('deskErr').textContent='名称超过 54 个字符，请缩短后再核对。';return}
     return run(['rename','title55'].includes($('style49').value)?'rename':'archive',{ids:picked.map(v=>v[0].id),names:picked.map(v=>v[1].value)},'已整理')
   });
   go.disabled=!items.length;go.className='primary';
   $('deskButtons').append(desk.button('返回',back),go)
 },
 async log(run){
   const history=await this.request('history');
   desk.dialog('操作记录','<small>可恢复未被修改、仍在原磁盘上的文件。同名冲突不会覆盖。</small><div id="preview49"></div>');
   if(!history.length)$('preview49').textContent='暂无操作记录。';
   for(const r of history){
     const row=document.createElement('div'),text=document.createElement('span');row.className='row';text.className='grow';
     text.textContent=new Date(r.date*1000).toLocaleString('zh-CN')+' · '+r.path+' → '+r.to;row.append(text);
     if(r.available)row.append(desk.button('恢复…',()=>run('restore',{ids:[r.key]},'已恢复')));
     else row.append(r.restored?'已恢复':'请核对');$('preview49').append(row)
   }
 }
};

// Prevent an author line or a clipped title from becoming the "evidence" or its translation.
function evidence48(d,raw,excerpt=false){
 const norm=s=>String(s||'').toLowerCase().replace(/[^\p{L}0-9]/gu,'');
 const title=norm(d.title),authors=norm(d.authors);
 let text=String(raw||'').replace(/\r/g,'\n');
 if(excerpt){
   const body=deskAbstract(text);
   if(body)return evidence48(d,body);
   const lines=text.split('\n').filter(s=>{
     const clean=s.trim(),k=norm(s);
     if(!k||title.includes(k)||authors.includes(k))return false;
     if(/^[A-ZÀ-Ž][\p{L}-]+(?:\s+[A-ZÀ-Ž][\p{L}-]+){1,5}[\d,* ]*$/u.test(clean))return false;
     return !/^(?:department of|school of|faculty of|university of|doi\b|professor|correspondence|received\b|accepted\b|published\b|通讯作者|作者单位)/i.test(clean)
   });
   text=lines.join(' ').trim()
 }
 const body=readingBody(text).trim();
 if(!body||title.includes(norm(body)))return '';
 if(excerpt&&(!/[。！？.!?]/.test(body)||/(@|orcid|\.edu\b)/i.test(body)||body.length<40))return '';
 return body
}
const bilingual48={
 observer:null,
 watch(el,fn){
   if(library55.refreshing84||!window.IntersectionObserver||!el)return;
   if(!this.observer)this.observer=new IntersectionObserver(rows=>{
     for(const r of rows)if(r.isIntersecting){
       const node=r.target;this.observer.unobserve(node);
       const start=()=>{
         if(!node.isConnected||!node.getClientRects().length||remoteTask57(config,'translation')||!readingLocal.enabled())return;
         if(working||oneDesk.sending||desk.running){setTimeout(start,450);return}
         if(node.getBoundingClientRect().bottom<0||node.getBoundingClientRect().top>innerHeight){this.observer.observe(node);return}
         node.work48?.()
       };setTimeout(start,280)
     }
   });
   el.work48=fn;this.observer.observe(el)
 },
 async title(d,current){
   if(!desk.english(d.title))return d.title;
   if(d.zh&&readingVerify(d.title,d.zh))return d.zh;
   const zh=await readingLocal.translate(d.title,current);
   if(!zh||!current())return '';
   if(!readingVerify(d.title,zh))throw Error('题名译文需核对');
   d.zh=zh;
   if(d.id&&desk.all.includes(d)&&desk.state[d.id]?.zh!==zh)await desk.note(d,{zh,source:d.title});
   return zh
 },
 label(el,d,prefix=''){
   if(!el)return;el.work48=null;if(d.displayName84||!desk.english(d.title))return;
   el.title=d.title;
   const current=()=>el.isConnected&&el.getClientRects().length>0&&el.work48===token;
   const token=async()=>{
     try{const zh=await this.title(d,current);if(current()&&zh)el.textContent=prefix+zh}
     catch{el.title='暂未译出，可在精读中重试 · '+d.title}
   };this.watch(el,token)
 },
 fill({box,d,m,head,translated,tools,summary,status,abs,snippet}){
   const original=document.createElement('small');
   const current=()=>box.isConnected&&head.isConnected&&tools.isConnected&&!!box.getClientRects().length;
   const englishTitle=desk.english(d.title);
   if(englishTitle){original.textContent=d.title;original.hidden=true;head.after(original)}
   const showTitle=zh=>{if(zh&&englishTitle){if(d.displayName84)original.textContent=zh;else head.textContent=zh;original.hidden=false}};
   if(englishTitle&&d.zh&&readingVerify(d.title,d.zh))showTitle(d.zh);
   const btn=desk.button(remoteTask57(config,'translation')?'翻译 · API':'中英对照',async()=>{
     if(!current()||btn.disabled)return;
     if(oneDesk.sending||working||desk.running){status.textContent='请等待当前任务完成。';return}
     btn.disabled=true;
     const problems=[];
     const step=async(label,fn)=>{
       if(!current())return;
       status.textContent=label+'…';
       try{await fn()}catch(e){problems.push(label+'未完成 · '+e.message)}
     };
     if(englishTitle&&original.hidden)await step('翻译题名',async()=>showTitle(await this.title(d,current)));
     if(!abs&&d.id&&!d.key&&!desk.state[d.id]?.checked){
       await step('提取本机摘要',async()=>{
         await desk.extract(d);abs=evidence48(d,d.abstract);
         if(abs&&current()){summary.textContent=abs;translated.textContent=''}
       })
     }
     const text=abs||snippet;
     if(desk.english(text)&&!translated.textContent&&current())await step('翻译正文',async()=>{
       const zh=await readingLocal.translate(text,current);
       if(!zh||!current())return;
       if(!readingVerify(text,zh))throw Error('请核对原文数字');
       translated.textContent=zh;
       if(d.id&&abs&&desk.all.includes(d)&&d.abstract===text){
         d.zhAbs=zh;await desk.note(d,{originalAbstract:text,zhAbs:zh,source:d.title})
       }
     });
     btn.disabled=false;
     if(!current())return;
     status.textContent=problems.join(' · ');
     btn.textContent=problems.length?'重试翻译':'中英对照';btn.hidden=!problems.length
   });
   const need=(englishTitle&&original.hidden)||(!translated.textContent&&desk.english(abs||snippet))||(!abs&&d.id&&!d.key&&!desk.state[d.id]?.checked);
   if(need){
     tools.append(btn);
     if(remoteTask57(config,'translation'))status.textContent='外部翻译遵循任务授权。';
     else if(!readingLocal.enabled())status.textContent='当前未启用本机模型，可在设置中选择。';
     else{status.textContent='等待本机翻译…';this.watch(box,()=>btn.click())}
   }
 }
};

// Pure plan only. Native code independently revalidates each file pair.
const groups48=(()=>{
'use strict';

function parseRow(row) {
  if (row === null || typeof row !== 'object' || Array.isArray(row)) return null;
  const id = row.id;
  const digest = row.digest;
  const bytes = row.bytes;
  const prot = row.protected;
  if (typeof id !== 'string' || id.length === 0) return null;
  if (typeof digest !== 'string' || !/^[0-9a-fA-F]{64}$/.test(digest)) return null;
  if (typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || !(bytes > 0)) return null;
  if (typeof prot !== 'boolean') return null;
  const notes = row.notes;
  const rate = row.rate;
  return {
    id: id,
    digest: digest.toLowerCase(),
    bytes: bytes,
    protected: prot,
    notes: typeof notes === 'number' && Number.isSafeInteger(notes) && notes >= 0 ? notes : -1,
    star: row.star === true,
    rate: typeof rate === 'number' && Number.isFinite(rate) && rate >= 0 && rate <= 5 ? rate : -1
  };
}

function better(a, b) {
  if (a.notes !== b.notes) return a.notes > b.notes;
  if (a.star !== b.star) return a.star;
  if (a.rate !== b.rate) return a.rate > b.rate;
  return a.id < b.id;
}

function cmp(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function groups48(rows) {
  if (!Array.isArray(rows)) return [];
  const seen = new Set();
  const groups = new Map();
  for (const raw of rows) {
    const rec = parseRow(raw);
    if (!rec || seen.has(rec.id)) continue;
    seen.add(rec.id);
    const key = rec.digest + ':' + rec.bytes;
    const list = groups.get(key);
    if (list) list.push(rec);
    else groups.set(key, [rec]);
  }
  const out = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const pros = [];
    const cons = [];
    for (const rec of list) {
      if (rec.protected) pros.push(rec);
      else cons.push(rec);
    }
    const pool = pros.length ? pros : cons;
    let keep = pool[0];
    for (let i = 1; i < pool.length; i++) {
      if (better(pool[i], keep)) keep = pool[i];
    }
    const copies = [];
    const retained = [];
    for (const rec of cons) {
      if (rec.id !== keep.id) copies.push(rec.id);
    }
    for (const rec of pros) {
      if (rec.id !== keep.id) retained.push(rec.id);
    }
    copies.sort(cmp);
    retained.sort(cmp);
    out.push({ keep: keep.id, copies: copies, retained: retained, bytes: keep.bytes });
  }
  out.sort(function (a, b) { return cmp(a.keep, b.keep); });
  return out;
}


return groups48;
})();

const versions49=rows=>{
 const groups=new Map(),out=[],ids=new Set();
 const score=n=>Number.isFinite(n)&&n>0?n:0;
 const rank=x=>[+(x.stage==='published'),Number.isSafeInteger(x.notes)?score(x.notes):0,+(x.star===true),score(x.read),x.rate<=5?score(x.rate):0,+(x.preferred===true)];
 if(!Array.isArray(rows))return [];
 for(const row of rows){
   if(typeof row?.id!=='string'||!row.id.trim()||ids.has(row.id))continue;ids.add(row.id);
   const doi=String(row.doi||'').trim().toLowerCase().replace(/^(?:https:\/\/doi.org\/|doi:)\s*/,'');
   const title=String(row.title||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
   const key=/^10\.\d{4,9}\/\S+$/.test(doi)?'doi:'+doi:!doi&&title.length>=12?'title:'+title:'';
   if(!key)continue;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(row)
 }
 for(const [key,group] of groups){
   if(group.length<2||group.every(d=>/^[0-9a-f]{64}$/i.test(d.digest)&&d.digest.toLowerCase()===group[0].digest.toLowerCase()&&Number.isSafeInteger(d.bytes)&&d.bytes>0&&d.bytes===group[0].bytes))continue;
   group.sort((a,b)=>{const x=rank(a),y=rank(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];return a.id<b.id?-1:1});
   out.push({best:group[0].id,others:group.slice(1).map(d=>d.id).sort(),reason:key.split(':')[0]})
 }
 return out.sort((a,b)=>a.best<b.best?-1:1)
};


// Use a labelled publication date, never a cited year or filesystem date.
function publication55(d){
 const raw=String(d.year||'').trim();
 const label=String(d.dateLabel55||d.sample||'').slice(0,2200).match(/(?:published(?: online)?|publication date|出版日期|发表日期|在线发表|发布日期)\s*[:：]?\s*((?:19|20)\d\d(?:[-./年]\d{1,2}(?:[-./月]\d{1,2})?)?|\d{1,2}\s+[a-z]{3,9}\s+(?:19|20)\d\d)/i)?.[1]||'';
 const year=paperYear(d);
 const value=label&&(!year||label.includes(String(year))&&raw.length<=4)?label:raw;
 if(/^\d{1,2} [a-z]+ \d{4}$/i.test(value)){
   const n=Date.parse(value+' 00:00:00 GMT');
   if(Number.isFinite(n))return new Date(n).toISOString().slice(0,10)
 }
 const m=value.match(/^((?:1[5-9]|20)\d\d)(?:[-./年](\d{1,2})(?:[-./月](\d{1,2}))?)?/);
 if(!m)return year?String(year):'';
 const [,y,mo,day]=m;
 if(!mo||+mo<1||+mo>12)return y;
 const ym=y+'-'+mo.padStart(2,'0');
 return day&&+day>=1&&+day<=new Date(Date.UTC(+y,+mo,0)).getUTCDate()?ym+'-'+day.padStart(2,'0'):ym
}
function pdfName55(d){
 const t=String(d.aliasTitle||d.title||'').replace(/\.pdf$/i,'').normalize('NFC').trim();
 const date=publication55(d);
 if(!date||t.length<4||/^(?:[\d._() -]+|.*\.(?:pmd|dvi|indd|qxd|ps)|(?:\d+[_ -])+\S*文章\s*[\d.]+|untitled|microsoft word.*|scan\d*)$/i.test(t))return '';
 const clean=t.replace(/[\/:\\*?<>|"\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').replace(/^[. ]+|[. ]+$/g,'');
 if(!clean)return '';
 return Array.from(date+' － '+clean).slice(0,54).join('').trim()
}
function original55(el,d){
 if(!desk.english(d.title)&&!d.zh)return;
 const orig=document.createElement('small');
 orig.className='original55';orig.textContent=d.title;
 const sync=()=>{orig.hidden=!el.textContent||el.textContent.endsWith(d.title)};
 el.after(orig);sync();
 new MutationObserver(sync).observe(el,{subtree:true,childList:true,characterData:true})
}
// A display name is never written to the bibliographic title or sent to the file manager.
function proposedName84(d){
 const clean=s=>String(s||'').replace(/\.pdf$/i,'').normalize('NFC').replace(/[\s\u0000-\u001f\u007f-\u009f]+/g,' ').trim();
 const good=s=>s.length>=4&&s.length<=320&&/\p{L}{2}/u.test(s)&&
   !/^(?:[a-z]{1,6}[\d_.-]{5,}|[a-f0-9]{16,}|untitled.*|document\d*|microsoft (?:word|powerpoint).*|scan[\d _-]*|.*\.(?:pmd|dvi|indd|qxd|ps)|(?:doi\b|10\.\d{4,9}\/|https?:|abstract\b|摘要|未命名|无标题).*)$/i.test(s);
 const title=[d.aliasTitle,d.title,d.frontTitle84].map(clean).find(good);
 if(!title)return '';
 const date=publication55(d);
 return date&&!title.startsWith(date+' － ')?date+' － '+title:title
}
const library55={
 sort(rows){
   const key=$('order55').value;
   if(!key)return rows.slice().sort((a,b)=>Number(b.star)-Number(a.star)||b.rate-a.rate);
   const entries=rows.map(d=>{
     const date=publication55(lab47.meta(d));
     const impact=lab47.metric(d).match(/^IF\s+(\d+(?:\.\d+)?)/);
     const read=Math.max(...(d.ids||[d.id]).map(id=>Number(desk.state[id]?.read47)||0));
     return {d,title:d.displayName84||d.zh||d.title,date:date?Number(date.replace(/-/g,'').padEnd(8,'0')):null,
       read:read||null,impact:impact?Number(impact[1]):null,rating:d.rate,star:!!d.star,modified:Number(d.modified55)||null}
   });
   return sort55(entries,key,$('direction55').value==='desc').map(x=>x.d)
 },
 init(){
   $('paperCount').before(Object.assign(document.createElement('div'),{id:'library55'}));
   $('library55').innerHTML='<select id="order55" aria-label="全文库排序"><option value="">默认排序</option><option value="date">发表时间</option><option value="modified">文件修改时间</option><option value="read">最近阅读</option><option value="title">文献名称</option><option value="impact">影响因子 IF</option><option value="star">星标收藏</option><option value="rating">我的评分</option></select><select id="direction55" aria-label="排序方向"><option value="desc">降序</option><option value="asc">升序</option></select><button id="other55">其他文档</button>';
   const resort=()=>{anchor=null;limit=80;$('list').scrollTop=0;results()};
   $('direction55').disabled=true;$('direction55').onchange=resort;
   $('order55').onchange=e=>{$('direction55').disabled=!e.target.value;$('direction55').value=e.target.value==='title'?'asc':'desc';resort()};
   $('other55').onclick=()=>oneDesk.reviewHidden('非文献');
   const rename=desk.button('一键重命名…',()=>this.preview());rename.id='rename55';
   $('paperActions').append(rename)
 },
 async preview(customRows){
   if(working||local48.busy||desk.running)return msg('请等待当前任务完成。');
   const selected=Array.isArray(customRows)?customRows:list.filter(d=>checked.has(d.id));
   if(!selected.length)return msg('请先选择要改显示名的文献。');
   if(selected.length>10000)return msg('一次最多预览 10000 篇，请分批勾选。');
   local48.busy=true;
   try{
     const ids=selected.filter(d=>!d.key&&!d.aliasKey).map(d=>d.id);
     const records=ids.length?await local48.request('preview55',{ids}):[];
     const byId=new Map(records.map(r=>[r.id,r]));
     const rows=selected.map(d=>{
       const f=byId.get(d.id);
       return {...lab47.meta(d),id:d.id,name:f?.name||d.fileLabel||d.title,
         protected:!!(d.key||d.aliasKey||d.protected||!f||f.protected!==false)}
     });
     const submit=async(action,data)=>{
       if(action!=='rename'||local48.busy)return;
       local48.busy=true;
       try{
         const done=await local48.request('rename',data);
         if(!done)return;
         $('deskDialog').close();
         msg('已改名 '+done+' 份，刷新索引后可在文件管理中心的操作记录里恢复。')
       }catch(e){$('deskErr').textContent=e.message}finally{local48.busy=false}
     };
     const draw=()=>this.names84(rows,()=>local48.organize(rows,submit,draw,true));
     draw()
   }catch(e){msg(e.message)}finally{local48.busy=false}
 },
 names84(rows,disk){
   desk.dialog('PDF 自动改名预览',
     '<div class="row"><b>仅改卷中灯显示名</b><small id="count49"></small></div>'+
     '<small>不改 PDF 原件、路径、Zotero 题录或引用。按发表日期和原题生成，缺日期时仅用题名。可直接应用，留空跳过。</small><div id="preview49"></div>');
   const names=desk.state.displayNames84||{},entries=[];
   const restore=rows.filter(d=>names[d.id]);
   const apply=desk.button('一键应用',()=>save(false));apply.id='applyNames84';
   const undo=desk.button('恢复默认显示（'+restore.length+'）',()=>save(true));undo.id='resetNames84';
   const changes=()=>entries.filter(([d,input])=>input.value.trim()&&input.value.trim()!==names[d.id]);
   const update=()=>{
     const n=changes().length;
     $('count49').textContent=(checked.size?'已勾选 ':'当前范围 ')+rows.length+' 篇 · 可改 '+n+' 篇 · 跳过 '+(rows.length-n)+' 篇';
     apply.disabled=!n
   };
   for(const d of rows){
     const row=document.createElement('label'),left=document.createElement('span'),input=document.createElement('input');
     row.className='row';left.className='grow';left.textContent=d.name;
     const note=document.createElement('small');
     input.className='grow';input.maxLength=400;input.placeholder='未识别出可靠题名，自动跳过';
     input.value=names[d.id]||proposedName84(d);input.title=input.value||input.placeholder;
     input.oninput=()=>{input.title=input.value;update()};
     note.textContent=[d.protected?'受保护':'',names[d.id]?'已设置':!input.value?'缺题名':d.frontTitle84&&input.value.endsWith(d.frontTitle84)?'首页识别':''].filter(Boolean).join(' · ');
     left.append(document.createElement('br'),note);
     row.append(left,input);$('preview49').append(row);entries.push([d,input])
   }
   const save=async reset=>{
     if(local48.busy)return;
     const picked=reset?restore.map(d=>[d,'']):changes().map(([d,input])=>[d,input.value.trim()]);
     if(!picked.length)return;
     local48.busy=true;apply.disabled=undo.disabled=true;
     try{
       await desk.patch(s=>{
         const next={...s.displayNames84};
         for(const [d,name] of picked){
           if(next[d.id]!==names[d.id])throw Error('显示名已变化，请重新预览。');
           if(name)next[d.id]=name;else delete next[d.id]
         }
         return {displayNames84:next}
       });
       for(const d of new Set([...desk.all,...list,...visible]))d.displayName84=desk.state.displayNames84[d.id]||'';
       $('deskDialog').close();
       this.refreshing84=true;
       try{results()}finally{this.refreshing84=false}
       msg('已'+(reset?'恢复':'更新')+' '+picked.length+' 篇显示名，原件与 Zotero 未改动。')
     }finally{local48.busy=false;if(apply.isConnected){update();undo.disabled=false}}
   };
   $('deskButtons').append(apply);
   if(restore.length)$('deskButtons').append(undo);
   if((checked.size||rows.length<=80)&&rows.some(d=>!d.protected)){
     const files=desk.button('另改磁盘文件名…',()=>{if(!local48.busy)disk()});
     files.title='会改变文件路径，Zotero 链接附件请勿使用';
     $('deskButtons').append(files)
   }
   update()
 }
};

function sort55(rows,key,desc){
 const compare=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'}).compare;
 const title=d=>typeof d.title==='string'?d.title.trim():'';
 const value=d=>{
   if(key==='title')return title(d)||null;
   if(key==='star')return typeof d.star==='boolean'?Number(d.star):null;
   const n=d[key];
   return Number.isFinite(n)&&(key!=='rating'||n>0)?n:null
 };
 return [...rows].sort((a,b)=>{
   const x=value(a),y=value(b);
   if((x==null)!==(y==null))return x==null?1:-1;
   const delta=x==null?0:key==='title'?compare(x,y):x-y;
   return (desc?-delta:delta)||compare(title(a),title(b))
 })
}
