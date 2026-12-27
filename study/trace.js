// Local project extension. Mutations work on copies until deskPatch succeeds.
const traceA={
 roles:['支持','反向','未见明确关联或差异','间接或背景','无法判断'],
 id(prefix){return prefix+'-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),x=>x.toString(36)).join('')},
 read(p){return p.trace||{schema:1,revision:0,hypotheses:[],results:[],judgments:[],claims:[],history:[]}},
 get(p,k,id){return this.read(p)[k].find(x=>x.id===id)},
 uses(p,id){return this.read(p).claims.filter(c=>c.results.includes(id))},
 edit(p,reason){
   if(this.read(p).schema!==1)throw Error('项目版本不兼容，请在原版本打开。')
   const trace=JSON.parse(JSON.stringify(this.read(p)))
   trace.revision++
   trace.history.push({at:new Date().toISOString(),revision:trace.revision,reason,old:[]})
   return {...p,trace}
 },
 record(p,k,x){p.trace.history.at(-1).old.push({k,value:JSON.parse(JSON.stringify(x))})},
 mark(p,ids,why,location=false){
   const t=p.trace
   if(typeof reviewB!=='undefined')reviewB.impact(p,ids,why)
   else for(const c of t.claims)if(c.results.some(id=>ids.includes(id))){
     this.record(p,'claims',c);c.confirmed=false;c.reason=why
   }
   if(location)for(const e of t.results)if(ids.includes(e.id)){
     this.record(p,'results',e);e.located=false;e.problem=why
   }
 },
 invalidate(p,ids,why,loc){let q=this.edit(p,why);this.mark(q,ids,why,loc);return q},
 put(p,k,input){
   const q=this.edit(p,'保存 '+k),t=q.trace,x={...input}
   if(k==='judgments'){
     const h=this.get(p,'hypotheses',x.hypothesis),e=this.get(p,'results',x.result)
     if(!h||!e||!x.reason?.trim()||!this.roles.includes(x.role))throw Error('请选择结果、假设和关系，填写判断理由。')
     if(x.absence==='未检验'&&x.role!=='无法判断')throw Error('未检验只能列为无法判断。')
     x.id=t.judgments.find(j=>j.result===e.id&&j.hypothesis===h.id)?.id
     Object.assign(x,{hv:h.version,ev:e.version,stale:false,revoked:false})
   }else if(k==='results'){
     if(!p.rows.some(r=>r.id===x.report))throw Error('找不到本项目报告。')
   }else if(k!=='hypotheses'||!x.text?.trim())throw Error('请填写假设。')
   x.id=x.id||this.id(k[0].toUpperCase())
   const old=this.get(p,k,x.id)
   if(old)this.record(q,k,old)
   const next={...old,...x,version:(old?.version||0)+1,at:new Date().toISOString()}
   t[k]=[...t[k].filter(y=>y.id!==x.id),next]
   const affected=k==='results'?[x.id]:k==='judgments'?[x.result]:[]
   for(const j of t.judgments)if((k==='hypotheses'&&j.hypothesis===x.id)||(k==='results'&&j.result===x.id)){
     this.record(q,'judgments',j);j.stale=true;affected.push(j.result)
   }
   if(typeof reviewB!=='undefined')reviewB.impact(q,[x.id],x.id+' 已更新')
   else this.mark(q,affected,'证据或判断已更新')
   return q
 },
 bind(p,id,start,text,results){
   if(!text.trim()||start<0||p.outline56.slice(start,start+text.length)!==text||!results.length||results.some(x=>!this.get(p,'results',x)))throw Error('请选中原稿中的陈述并勾选依据。')
   const q=this.edit(p,'绑定陈述'),t=q.trace,old=this.get(p,'claims',id)
   if(old)this.record(q,'claims',old)
   t.claims=t.claims.filter(c=>c.id!==id)
   t.claims.push({id:id||this.id('C'),paragraph:old?.paragraph||this.id('P'),version:(old?.version||0)+1,start,text,results:[...new Set(results)],confirmed:false,reason:'新绑定待复核'})
   return q
 },
 eligible(p,e){return p.rows.some(r=>r.id===e.report&&r.stage==='include')&&!e.problem},
 confirm(p,id){
   const q=this.edit(p,'作者核对陈述'),c=this.get(q,'claims',id)
   if(!c||c.reasons?.length||c.detached||c.results.some(x=>!this.eligible(q,this.get(q,'results',x))))throw Error('请先处理来源状态或重新绑定原句。')
   if(c.studyRefs&&originalC.read(q)){
     const blockers=originalC.read(q).issues.some(i=>i.target===id&&!i.resolved&&i.type!=='更新')
     if(blockers||originalC.walk(q,id).some(n=>n.invalid||n.archived||n.kind==='missing'))throw Error('研究依据存在未处理问题。')
   }
   this.record(q,'claims',c)
   c.versions=c.results.map(x=>[x,this.get(q,'results',x).version])
   c.confirmed=true;c.reason='作者已核对';c.at=new Date().toISOString()
   return q
 },
 warning(p,c){
   if(/干预|提高|加快|改善|降低|导致|促进|caus|improv/i.test(c.text)&&!c.results.some(x=>/干预|随机试验|RCT/i.test(this.get(p,'results',x)?.design||'')))
     return '缺干预证据 · 相关或观察不能直接证明干预效果。可保留原稿或补证。'
   return ''
 },
 sync(old,p){
   if(old.id!==p.id)throw Error('项目快照不匹配。')
   if(!p.trace)return p
   const byId=new Map(old.rows.map(r=>[r.id,r])),changed=new Set()
   for(const r of p.rows){
     const prev=byId.get(r.id)
     if(!prev||['stage','evidence','edits','ids'].some(k=>JSON.stringify(prev[k])!==JSON.stringify(r[k])))changed.add(r.id)
     byId.delete(r.id)
   }
   const a=old.outline56||'',b=p.outline56||''
   if(!changed.size&&!byId.size&&a===b)return p
   const q=this.edit(p,'文稿或筛选更新')
   this.mark(q,q.trace.results.filter(e=>changed.has(e.report)||byId.has(e.report)).map(e=>e.id),'来源状态或评价改变')
   if(a!==b){
     let left=0,right=0
     while(left<a.length&&a[left]===b[left])left++
     while(right<Math.min(a.length,b.length)-left&&a[a.length-right-1]===b[b.length-right-1])right++
     for(const c of q.trace.claims){
       const i=b.indexOf(c.text),end=c.start+c.text.length
       if(i>=0&&i===b.lastIndexOf(c.text)&&a.indexOf(c.text)===a.lastIndexOf(c.text)&&!c.detached){
         c.start=i;continue
       }
       this.record(q,'claims',c)
       c.confirmed=false;c.reason='文稿改动或重复，请复核'
       const replacement=b.slice(c.start,end+b.length-a.length)
       if(!c.detached&&i<0&&left>=c.start&&a.length-right<=end&&replacement.trim()&&!/[\n。！？].+/.test(replacement)){
         c.text=replacement;c.version++
       }else c.detached=true
     }
   }
   return q
 },
 info(e){return [e.design,e.population,e.comparison,e.outcome,e.time,e.n&&('n='+e.n),e.adjust&&('调整 '+e.adjust),e.model,e.measure,e.value,e.ci95&&('95% CI '+e.ci95)].filter(x=>x!=null&&x!=='').join(' · ')},
 rows(p){
   const t=this.read(p),rows=[['项目','保存修订','陈述编号','版本','原稿快照','结果','结果版本','报告','题名','来源','PDF 页序','印刷页','表图','原句','统计量','来源状态','定位','关系与理由','陈述支持','提示']]
   for(const c of t.claims)for(const id of c.results){
     const e=this.get(p,'results',id),r=p.rows.find(r=>r.id===e.report)
     const why=t.judgments.filter(j=>j.result===id).map(j=>[j.hypothesis,'v'+j.hv,j.role,j.absence,j.reason,j.stale?'已失效':''].join(' ')).join('\n')
     rows.push([p.id,t.revision,c.id,c.version,c.text,id,e.version,e.report,r?.title,e.source,e.page,e.printed,e.table,e.quote,this.info(e),e.problem||srLabels[r?.stage]||'失联',e.located?'人工已核':'待定位',why,c.confirmed?'已核对':'待复核',[c.reason,this.warning(p,c)].join(' ')].map(x=>String(x??'').replace(/(?:file:\/\/|\/(?:Users|private|Volumes|home|tmp)\/)\S+/gi,'[路径已省略]')))
   }
   return rows
 }
}

const uiA={
 el(parent,tag,text='',cls=''){
   const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n
 },
 panel(parent,title,open=false){
   const d=this.el(parent,'details');d.open=open;this.el(d,'summary',title);return d
 },
 fields(parent,spec,initial={}){
   const box=this.el(parent,'div','','traceGrid'),nodes={}
   for(const [key,label,options] of spec){
     const l=this.el(box,'label',label)
     const node=nodes[key]=this.el(l,Array.isArray(options)?'select':options==='long'?'textarea':'input')
     if(Array.isArray(options))for(const opt of options)node.add(Array.isArray(opt)?new Option(opt[1],opt[0]):new Option(opt,opt))
     else node.maxLength=options==='long'?6000:300
     if(initial[key]!=null)node.value=initial[key]
     node.dataset.field=key
   }
   return {nodes,values:()=>Object.fromEntries(Object.entries(nodes).map(([k,n])=>[k,n.value.trim()]))}
 },
 add(ui,parent,label,fn,style=''){const b=ui.button(label,fn,style);parent.append(b);return b},
 home(ui){
   const p=ui.project,t=traceA.read(p)
   this.add(ui,$('jump56'),'项目图谱',()=>ui.show('graph'))
   if(p.trace)this.el($('jump56'),'small','待复核 '+t.claims.filter(c=>!c.confirmed).length+' 句 · 失联 '+t.results.filter(e=>e.problem).length+' 条')
   if(new Blob([JSON.stringify(desk.state)]).size>80000000)this.el($('jump56'),'strong','接近本库整理记录容量上限，请备份分库。')
 },
 async commit(ui,q,view='evidence'){
   await ui.store(q,true);ui.show(view);$('srMessage').textContent='已保存到本库 · 修订 '+q.trace.revision
 },
 async pdf(ui,r){
   const d=ui.entries.get(r.id)
   if(!d)throw Error('来源失联，请核对本库记录。')
   const key=d.key||d.aliasKey,ids=r.ids.filter(x=>d.ids.includes(x))
   let attachments=[]
   if(key&&ids.includes('z:'+key)){
     if(d.type==='attachment')attachments=[key]
     else attachments=(await pages(zget,'items/'+key+'/children')).filter(x=>x.data.parentItem===key&&x.data.contentType==='application/pdf').map(x=>x.key)
   }
   if(!ids.length)throw Error('来源已变化。')
   return {ids,attachments,title:r.title}
 },
 async inspect(ui,e){
   const r=ui.project.rows.find(r=>r.id===e.report),body=await this.pdf(ui,r)
   const data=await nativeRequest('projectExcerpts',{...body,anchor:e})
   if(e.digest&&data.digest!==e.digest)throw Error('附件版本已变化')
   return {body,data}
 },
 async check(ui){
   let p=ui.project
   for(const e of traceA.read(p).results){
     if(e.problem)continue
     try{
       if(!ui.entries.get(e.report))throw Error('来源失联')
       if(e.digest)await this.inspect(ui,e)
       for(const l of e.locations||[])if(l.digest&&l.purpose!=='主要依据')await this.inspect(ui,l)
     }catch{p=traceA.invalidate(p,[e.id],'来源失联或版本变化，需重新绑定',true)}
   }
   if(p!==ui.project)await this.commit(ui,p,ui.view)
   return p
 },
 async jump(ui,e){
   let snapshot
   try{snapshot=await this.inspect(ui,e)}
   catch(err){await this.commit(ui,traceA.invalidate(ui.project,[e.id],'附件失联或更换',true),ui.view);throw err}
   await nativeRequest('pdfReader',{...snapshot.body,anchor:e})
   $('srMessage').textContent=snapshot.data.match==='exact'?'原句唯一定位 · 请独立判断陈述支持':'仅到页 · 请人工核对'
 },
 result(ui,r,e={},anchor=null){
   const p=ui.project,body=$('srBody');body.replaceChildren()
   const b=this.el(body,'section','','srDetail tracePanel')
   this.el(b,'h2','作为证据 · '+r.title)
   this.el(b,'small',[srLabels[r.stage],r.doi,r.bias56,p.certainty56].filter(Boolean).join(' · '))
   this.add(ui,b,'关联已有 PDF 摘录或页码',async()=>{
     const {data}=await this.inspect(ui,{report:r.id})
     const list=this.panel(b,'本机摘录 · 仅原句',true)
     for(const note of data.notes)this.add(ui,list,'第 '+note.page+' 页 · '+note.quote,()=>this.result(ui,r,{...e,...f.values()},{...note,digest:data.digest,source:'PDF'}))
     this.add(ui,list,'仅绑定本版 PDF 页码',()=>this.result(ui,r,{...e,...f.values()},{digest:data.digest,source:'PDF',quote:'',note:''}))
   })
   const initial=anchor?{...e,...anchor}:e
   const f=this.fields(b,[['source','来源',['手工录入','精读线索','语料线索','仅摘要','索引段','PDF']],['quote','原句或待核线索','long'],['page','PDF 页序'],['printed','印刷页'],['table','表图与行列'],['design','研究设计'],['population','人群'],['comparison','比较'],['outcome','结局'],['time','时间'],['n','样本量'],['adjust','调整因素'],['model','分析集与模型'],['measure','指标'],['value','统计值'],['ci95','95% CI'],['unit','单位'],['context','上下文或脚注'],['translation','译文','long'],['interpretation','人工解释','long']],initial)
   b.readFields=f.values
   if(!e.id)uiB.existing(ui,b,r,initial)
   if(anchor?.quote)f.nodes.quote.readOnly=true
   if(initial.note)for(const k of ['quote','page','source'])f.nodes[k].disabled=true
   this.add(ui,b,'保存结果',async()=>{
     const x={...initial,...f.values(),id:e.id,report:r.id,problem:'',located:false}
     if(!x.quote&&!x.table&&!x.page)throw Error('请填写依据与位置。')
     if(x.source==='PDF'){
       if(!x.digest||!Number.isSafeInteger(+x.page)||+x.page<=0)throw Error('请先关联本版 PDF 和有效页序。')
       const {data}=await this.inspect(ui,x);x.match=data.match
     }else{delete x.digest;delete x.note;delete x.match}
     if(anchor||!e.id)x.locations=[reviewB.location(x,'主要依据')]
     const q=traceA.put(p,'results',x);ui.traceFocus=q.trace.results.at(-1).id
     await this.commit(ui,q)
   },'primary')
   this.add(ui,b,'返回',()=>ui.show(ui.view))
 },
 render(ui,view){
   const p=ui.project,g=view==='graph'
   const body=this.el($('srBody'),'section','','srDetail tracePanel')
   this.el(body,'h2',g?'项目图谱':'假设与证据')
   this.el(body,'p',p.protocol||'请在方案与检索中写下研究问题。')
   const t=g?uiB.graph(ui,body):traceA.read(p)
   const editH=(h={})=>{
     const b=this.panel(body,h.id?'编辑 '+h.text+' · v'+h.version:'新建假设',!h.id&&!t.hypotheses.length)
     const f=this.fields(b,[['text','假设','long'],['population','人群'],['exposure','暴露或干预'],['comparison','比较或调整'],['outcome','结局'],['time','时间'],['design','设计'],['direction','预期方向'],['plan','设定',['未注明','预设','事后探索']],['next','下一步'],['reason','修订说明']],h)
     if(h.id)for(const v of reviewB.versions(p,'hypotheses',h.id)){
       this.el(b,'p',[v.version,v.text,v.population,v.comparison,v.time,v.direction,v.reason].join(' · '))
       if(v.version<h.version)this.add(ui,b,'恢复 v'+v.version,()=>uiB.preview(ui,b,reviewB.restore(p,h.id,v.version),view))
     }
     this.add(ui,b,'保存假设',()=>{const q=traceA.put(p,'hypotheses',{id:h.id,...f.values()});return h.id?uiB.preview(ui,b,q,view):this.commit(ui,q)},'primary')
   }
   if(!g){editH();t.hypotheses.forEach(editH)}
   const grid=this.el(body,'div','','traceGrid')
   if(t.list)grid.style.gridTemplateColumns='1fr'
   const select=(id)=>{ui.traceFocus=id;ui.show(view)}
   const selected=ui.traceFocus
   for(const [k,title] of [['hypotheses','假设'],['results','证据结果'],['claims','文稿陈述']]){
     const col=this.el(grid,'article');this.el(col,'h3',title+' · '+t[k].length)
     for(const x of t[k])this.add(ui,col,(x.text||p.rows.find(r=>r.id===x.report)?.title||'失联')+' · '+x.id,()=>select(x.id),x.id===selected?'selected':'')
   }
   if(!t.results.length)this.add(ui,body,'从证据矩阵选择「作为证据」',()=>ui.show('matrix'))
   const h=traceA.get(p,'hypotheses',selected),claim=traceA.get(p,'claims',selected)
   if(h)this.el(body,'p',[h.text,h.population,h.comparison,h.time,h.design,h.outcome,h.direction,h.next].join(' · '))
   if(claim)this.add(ui,body,'定位文稿 · '+claim.text,()=>this.locate(ui,claim))
   const list=t.results.filter(e=>e.id===selected||claim?.results.includes(e.id)||(h&&t.judgments.some(j=>j.hypothesis===h.id&&j.result===e.id)))
   for(const e of list.length||claim||h?list:t.results.slice(0,1)){
     const b=this.el(body,'article'),r=p.rows.find(r=>r.id===e.report)
     this.el(b,'h3',r.title+' · '+e.id+' v'+e.version)
     this.el(b,'p',[e.problem||srLabels[r.stage],r.doi,e.source,e.page&&'PDF '+e.page,e.printed,e.table,e.match==='page'?'仅到页':'',e.located?'定位已核':'定位待核'].filter(Boolean).join(' · '))
     this.el(b,'blockquote',e.quote);this.el(b,'p',traceA.info(e));this.el(b,'small',e.interpretation||'')
     this.add(ui,b,'编辑结果',()=>this.result(ui,r,e))
     for(const l of e.locations||[]){
       this.el(b,'p',[l.purpose,l.source,l.page,l.quote,l.translation&&'译文 '+l.translation].filter(Boolean).join(' · '))
       if(l.digest&&l.purpose!=='主要依据')this.add(ui,b,'查看补充定位',()=>this.jump(ui,{...l,id:e.id}))
     }
     const change=this.panel(b,'更正、撤稿或失联')
     for(const why of ['更正','撤稿','失联'])this.add(ui,change,why+' · 影响 '+new Set(t.results.filter(x=>x.report===r.id).flatMap(x=>traceA.uses(p,x.id).map(c=>c.id))).size+' 句',()=>this.commit(ui,reviewB.source(p,r.id,'',why)))
     if(e.digest)this.add(ui,b,'查看原文',()=>this.jump(ui,e))
     if(!e.problem&&!e.located)this.add(ui,b,'我已核对定位',async()=>{
       if(e.digest)await this.inspect(ui,e)
       const q=traceA.edit(p,'人工核对位置');traceA.get(q,'results',e.id).located=true;await this.commit(ui,q,view)
     })
     for(const j of t.judgments.filter(j=>j.result===e.id)){
       this.add(ui,b,[traceA.get(p,'hypotheses',j.hypothesis).text,'v'+j.hv,j.role,j.absence,j.reason,j.stale?'已失效':''].join(' '),()=>select(j.hypothesis))
     }
     for(const j of t.judgments.filter(j=>j.result===e.id&&!j.revoked)){
       this.add(ui,b,j.stale?'拒绝继承':'撤销判断 '+j.role,()=>uiB.preview(ui,b,reviewB.revoke(p,j.id),view))
       if(j.stale)this.add(ui,b,'人工确认继承 '+j.role,()=>uiB.preview(ui,b,traceA.put(p,'judgments',j),view))
     }
     if(t.hypotheses.length){
       const form=this.panel(b,'确认或更新关系')
       const f=this.fields(form,[['hypothesis','假设',t.hypotheses.map(a=>[a.id,a.text])],['role','判断',traceA.roles],['absence','限制',['','未检验','未报告','无法提取','不精确']],['reason','理由','long'],['author','核对人']],{hypothesis:h?.id})
       this.add(ui,form,'确认判断',()=>this.commit(ui,traceA.put(p,'judgments',{result:e.id,...f.values()}),view))
     }
     this.el(b,'h4','反查本文')
     for(const c of traceA.uses(p,e.id))this.add(ui,b,c.text,()=>this.locate(ui,c))
   }
   this.add(ui,body,g?'返回假设与证据':'项目图谱',()=>ui.show(g?'evidence':'graph'))
   const log=this.panel(body,'版本记录 · '+t.history.length)
   for(const a of [...t.history].reverse())this.el(log,'p',[a.revision,a.at,a.reason,...a.old.map(x=>x.value.text||x.value.reason||x.value.quote||x.value.id)].join(' · '))
 },
 locate(ui,c){
   ui.show('report');const o=$('outline56')
   if(c.detached){$('srMessage').textContent='文字已拆分或重复，请手动重绑。';return}
   setTimeout(()=>{o.focus();o.setSelectionRange(c.start,c.start+c.text.length);o.scrollIntoView({block:'center'})},0)
 },
 writing(ui){
   const p=ui.project,t=traceA.read(p),o=$('outline56')
   const body=this.el(o.closest('.srDetail'),'section','','tracePanel')
   this.el(body,'h3','逐句依据 · 选中已保存的一句或子句')
   const b=this.panel(body,'选择一个或多个结果',!!t.results.length),choices=[]
   for(const e of t.results){
     const l=this.el(b,'label','','checkA'),check=this.el(l,'input');check.type='checkbox'
     l.append([p.rows.find(r=>r.id===e.report)?.title,e.table,traceA.info(e),e.problem||''].join(' · '));choices.push([e.id,check])
   }
   for(const x of [...t.judgments.filter(j=>!j.stale),...(t.syntheses||[])]){
     const l=this.el(b,'label','','checkA'),box=this.el(l,'input');box.type='checkbox';l.append((x.role||'综合')+' · '+(x.text||x.reason));choices.push([x.id,box])
   }
   const clean=()=>{if(o.value!==(p.outline56||'')||$('analysis56').value!==(p.analysis56||''))throw Error('请先保存草稿，保留当前修改。')}
   const bind=id=>{clean();return this.commit(ui,reviewB.bind(p,id,o.selectionStart,o.value.slice(o.selectionStart,o.selectionEnd),choices.filter(x=>x[1].checked).map(x=>x[0])),'report')}
   this.add(ui,b,'绑定依据',()=>bind())
   this.add(ui,body,'检查来源并导出逐句依据',async()=>{clean();const q=await this.check(ui);return save('xlsx',workbook([['逐句依据',traceA.rows(q)]]))})
   uiC.writing(ui,body,clean)
   uiB.office(ui,body,clean)
   this.add(ui,body,'返回项目图谱',()=>{clean();ui.show('graph')})
   for(const c of t.claims){
     const card=this.el(body,'article');this.el(card,'strong',(c.confirmed?'已核对':'待复核')+' · '+c.id+' · '+c.reason)
     this.el(card,'p',c.text);this.el(card,'strong',traceA.warning(p,c))
     this.add(ui,card,'回到原句',()=>{clean();this.locate(ui,c)})
     if(!c.studyRefs)this.add(ui,card,'用选区与勾选结果重绑',()=>bind(c.id))
     for(const id of c.results){
       const e=traceA.get(p,'results',id)
       this.add(ui,card,id+' · '+(e.problem||e.source)+' · '+(e.located?'定位已核':'定位待核'),()=>{clean();ui.traceFocus=id;ui.show('graph')})
       if(e.digest)this.add(ui,card,'打开原文 '+e.page,async()=>{clean();await this.jump(ui,e);this.locate(ui,c)})
     }
     if(c.reasons?.length){
       const f=this.fields(card,[['note','处理依据']])
       for(const reason of c.reasons)this.add(ui,card,'复核 · '+reason,()=>{clean();return this.commit(ui,reviewB.resolve(p,c.id,reason,f.values().note),'report')})
     }else if(!c.confirmed)this.add(ui,card,'作者确认陈述获得支持',async()=>{clean();if(await this.check(ui)===p)await this.commit(ui,traceA.confirm(p,c.id),'report')})
   }
 }
}
