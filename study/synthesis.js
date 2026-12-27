// Report counts, study identity and synthesis membership are deliberately separate.
const reviewB={
 edit(p,reason){
   const q=traceA.edit(p,reason),t=q.trace
   for(const k of ['quality','syntheses','overlaps','batches','exports','imports','drafts'])t[k]??=[]
   t.reviewSchema=2
   Object.assign(t.history.at(-1),{parent:t.revision-1,author:'本地作者'})
   return q
 },
 preview(p,rows,rules,query){
   const known=new Set(p.rows.flatMap(r=>[r.id,...r.ids])),incoming=new Set(),added=[],skipped=[],possible=[]
   for(const r of rows){
     const keys=[r.id,...r.ids]
     if(keys.some(x=>known.has(x)||incoming.has(x)))skipped.push([r.id,keys.some(x=>known.has(x))?'项目已有':'本批重复'])
     else{
       added.push(r)
       if(p.rows.some(x=>x.title===r.title||x.doi&&x.doi===r.doi))possible.push(r.id)
     }
     for(const id of keys)incoming.add(id)
   }
   return {id:traceA.id('batch'),rules,query,source:'当前方向和检索范围',hits:rows.length,when:new Date().toISOString(),added,skipped,possible,missing:p.rows.filter(r=>!r.ids.some(x=>incoming.has(x))).map(r=>r.id)}
 },
 merge(p,x){
   if(p.trace?.batches?.some(b=>b.id===x.id))return p
   const q=this.edit(p,'追加候选')
   if(x.added.some(r=>p.rows.some(a=>a.id===r.id)))throw Error('候选已变化，请重新预览。')
   q.rows=[...p.rows,...x.added.map(r=>({...r,stage:'todo',batch:x.id}))]
   q.trace.batches.push({...x,added:x.added.map(r=>r.id)})
   return q
 },
 undoBatch(p,id){
   const b=p.trace.batches.find(b=>b.id===id)
   if(!b||b.withdrawn)return p
   const q=this.edit(p,'撤回候选批次'),keep=b.added.filter(id=>p.events.some(a=>a[1]===id)||p.trace.results.some(e=>e.report===id)||p.rows.some(r=>r.id===id&&(r.study||r.note||r.evidence||r.stage!=='todo')))
   q.rows=p.rows.filter(r=>r.batch!==id||keep.includes(r.id))
   Object.assign(q.trace.batches.find(v=>v.id===id),{withdrawn:true,keep})
   return q
 },
 valid(p,e){return traceA.eligible(p,e)&&!e.secondary&&!e.withdrawn&&!/摘要|索引|背景|待核|模拟|线索/.test(e.source)&&!!e.located},
 count(p){
   const rows=p.rows.filter(r=>r.stage==='include')
   return {included:rows.length,studies:new Set(rows.map(r=>r.study).filter(Boolean)).size,unassigned:rows.filter(r=>!r.study).length,results:traceA.read(p).results.filter(e=>this.valid(p,e)).length}
 },
 group(p,ids,study,reason){
   if(!ids.length||!reason.trim())throw Error('选择报告并记录理由。')
   const q=this.edit(p,'研究归属 · '+reason),affected=new Set()
   q.rows=p.rows.map(r=>{
     if(!ids.includes(r.id))return r
     traceA.record(q,'reports',r)
     if(r.study!==study){affected.add(study);affected.add(r.study)}
     return {...r,study,groupReason:reason}
   })
   for(const s of q.trace.syntheses)if(s.groups?.some(g=>affected.has(g))){
     s.reasons=[...new Set([...(s.reasons||[]),'分组变化'])]
     for(const c of q.trace.claims)if(c.refs?.includes(s.id)){c.confirmed=false;c.reason='分组变化'}
   }
   return q
 },
 overlap(p,a,b,reason,status='可能重叠'){
   if(!a||!b||a===b||!reason.trim())throw Error('请选择两个不同研究并填写理由。')
   const q=this.edit(p,status)
   q.trace.overlaps.push({id:traceA.id('O'),groups:[a,b].sort(),reason,status});return q
 },
 primary(p,id,others,reason){
   if(!reason.trim()||others.includes(id)||!others.length||!traceA.get(p,'results',id))throw Error('请指定主结果、其他出处和理由。')
   const q=this.edit(p,'指定主结果 · '+reason)
   for(const e of q.trace.results)if(others.includes(e.id)||id===e.id){
     traceA.record(q,'results',e);e.secondary=e.id===id?'':id;e.version++
   }
   traceA.mark(q,others,'重复发表，已另选主结果')
   return q
 }
}
const uiB={
 choices(parent,items){
   const v=items.map(([id,title])=>{
     const l=uiA.el(parent,'label','','checkA'),check=uiA.el(l,'input')
     check.type='checkbox';l.append(title);return [id,check]
   })
   return ()=>v.filter(x=>x[1].checked).map(x=>x[0])
 },
 home(ui){
   const p=ui.project,t=traceA.read(p),b=uiA.el($('srBody').firstChild,'section','','tracePanel')
   const n=reviewB.count(p)
   uiA.el(b,'strong','纳入 '+n.included+' 份报告 · '+n.studies+' 个确认组 · '+n.unassigned+' 待分组 · '+n.results+' 个有效结果')
   const batches=uiA.panel(b,'更新候选 · 已记录 '+(t.batches?.length||0)+' 批')
   const last=t.batches?.at(-1)
   const rules=JSON.stringify({both:focus56.both,rules:focus56.rules().filter(x=>focus56.selected.includes(x.id))})
   uiA.el(batches,'p','上次 '+(last?.when||'无')+' · '+(last?.rules||'未记录')+' → 本次 '+rules)
   const f=uiA.fields(batches,[['query','检索式与来源','long']],{query:p.search56})
   uiA.add(ui,batches,'预览当前范围',()=>{
     const x=reviewB.preview(p,visible.map(d=>({id:d.id,ids:d.ids.slice(),title:d.title,doi:d.doi||'',year:d.year||'',reason:'',note:''})),rules,f.values().query)
     const box=uiA.panel(batches,'命中 '+x.hits+' · 新增 '+x.added.length,true)
     uiA.el(box,'p','新增 '+x.added.map(r=>r.title).join('、')+' · 跳过 '+x.skipped.join('、')+' · 疑似重复 '+x.possible+' · 未命中但保留 '+x.missing)
     uiA.add(ui,box,'确认追加',()=>uiA.commit(ui,reviewB.merge(p,x),'project'))
     uiA.add(ui,box,'取消',()=>box.remove())
   })
   for(const batch of t.batches||[]){
     uiA.el(batches,'p',batch.when+' · '+batch.query+' · 新增 '+batch.added.length+(batch.withdrawn?' 已撤回':''))
     if(!batch.withdrawn)uiA.add(ui,batches,'预览撤回',()=>{
       const q=reviewB.undoBatch(p,batch.id)
       uiA.add(ui,batches,'确认撤回 '+(p.rows.length-q.rows.length)+' 篇，保留有记录条目',()=>uiA.commit(ui,q,'project'))
     })
   }
   uiA.add(ui,b,'按研究分组',()=>this.groups(ui))
   this.backup(ui,b)
 },
 groups(ui){
   const p=ui.project,t=traceA.read(p),body=$('srBody');body.replaceChildren()
   const box=uiA.el(body,'section','','tracePanel srDetail')
   uiA.el(box,'h2','报告与研究 · 保留独立筛选记录，不加总人数')
   const pick=this.choices(box,p.rows.map(r=>[r.id,[r.study||'待分组',r.title,r.doi,ui.entries.get(r.id)?.authors,r.year,r.groupReason,...t.results.filter(e=>e.report===r.id).map(e=>traceA.info(e))].filter(Boolean).join(' · ')]))
   const f=uiA.fields(box,[['study','研究编号（留空拆出）'],['reason','理由 · 注册号、中心、招募期或人群','long']])
   uiA.add(ui,box,'确认研究归属',()=>uiA.commit(ui,reviewB.group(p,pick(),f.values().study,f.values().reason),'project'))
   const groups=[...new Set(p.rows.map(r=>r.study).filter(Boolean))]
   const g=uiA.fields(box,[['a','研究一',groups],['b','研究二',groups],['status','关联',['可能重叠','不同研究','暂不判断']]])
   uiA.add(ui,box,'记录两组关系',()=>{const {a,b,status}=g.values();return uiA.commit(ui,reviewB.overlap(p,a,b,f.values().reason,status),'project')})
   for(const x of t.overlaps||[])uiA.el(box,'p',x.groups.join(' / ')+' · '+x.status+' · '+x.reason)
   const items=t.results.map(e=>[e.id,e.id+' '+traceA.info(e)])
   if(items.length>1){
     const primary=uiA.fields(box,[['main','主结果',items]])
     uiA.el(box,'p','勾选重复发表的其他出处')
     const copies=this.choices(box,items)
     uiA.add(ui,box,'确认主结果',()=>uiA.commit(ui,reviewB.primary(p,primary.values().main,copies(),f.values().reason),'project'))
   }
   uiA.add(ui,box,'返回报告列表',()=>ui.show('screen'))
 }
}

Object.assign(reviewB,{
 candidates(p,report,quote){
   return traceA.read(p).results.filter(e=>e.report===report&&(e.quote===quote||e.locations?.some(x=>x.quote===quote)))
 },
 location(x,purpose){
   const {report,quote,printed,page,table,digest,note,source,translation,match,context}=x
   return {id:traceA.id('L'),report,quote,printed,page,table,digest,note,source,translation,match,context,purpose}
 },
 capture(p,id,x,purpose){
   const e=traceA.get(p,'results',id)
   if(!e||e.report!==x.report)throw Error('请选择同一份报告。')
   const locations=e.locations||[]
   if(locations.some(l=>['quote','page','digest','note'].every(k=>l[k]===x[k])))return p
   return traceA.put(p,'results',{...e,located:false,locations:[...locations,this.location(x,purpose)]})
 },
 source(p,id,digest,why){
   const es=p.trace.results.filter(e=>e.report===id)
   if(why==='移动'&&digest&&es.every(e=>e.digest===digest))return p
   const q=traceA.invalidate(p,es.map(e=>e.id),why,true)
   for(const e of q.trace.results.filter(e=>e.report===id)){
     e.withdrawn=why==='撤稿';e.version++;e.newDigest=digest
   }
   return q
 }
})
Object.assign(uiB,{
 from(d,quote,source,translation=''){
   const ids=d.ids||[d.id]
   const options=srDesk.projects().flatMap(p=>p.rows.filter(r=>r.ids.some(x=>ids.includes(x))).map(r=>({p,r})))
   if(!options.length)return msg('请先把该报告纳入项目候选。')
   $('deskDialog').close()
   const box=$('srBox');if(!box.open)box.showModal()
   $('srNav').replaceChildren();$('srBody').replaceChildren()
   for(const {p,r} of options)uiA.add(srDesk,$('srBody'),p.name+' · '+r.title,()=>{
     srDesk.open(p.id,'evidence')
     uiA.result(srDesk,r,{},{source,quote,translation})
   })
 },
 existing(ui,b,r,x){
   const matches=reviewB.candidates(ui.project,r.id,x.quote)
   if(matches.length)uiA.el(b,'strong','相同摘录已有 '+matches.length+' 条结果。可补定位或另存新结局。')
   const rows=traceA.read(ui.project).results.filter(e=>e.report===r.id)
   if(rows.length){
     const panel=uiA.panel(b,'补充到已有结果')
     const f=uiA.fields(panel,[['purpose','用途，如方法、结果表'],['result','选择结果',rows.map(e=>[e.id,e.id+' '+traceA.info(e)])]])
     uiA.add(ui,panel,'添加定位',async()=>{
       const data={...x,...b.readFields(),report:r.id}
       if(!data.quote)throw Error('请指定摘录。')
       if(data.source==='PDF'){if(!data.digest)throw Error('请先关联 PDF。');await uiA.inspect(ui,data)}
       const {result,purpose}=f.values()
       await uiA.commit(ui,reviewB.capture(ui.project,result,data,purpose))
     })
   }
 }
})


Object.assign(reviewB,{
 versions(p,k,id){
   return [...p.trace.history.flatMap(h=>h.old.filter(o=>o.k===k&&o.value.id===id).map(o=>o.value)),traceA.get(p,k,id)].filter(Boolean)
 },
 restore(p,id,version){
   const h=this.versions(p,'hypotheses',id).find(x=>x.version===version)
   if(!h)throw Error('找不到对应版本。')
   return traceA.put(p,'hypotheses',{...h,reason:'恢复 v'+version})
 },
 dependencies(p,refs){
   const t=traceA.read(p),all=[...t.results,...t.judgments,...(t.quality||[]),...(t.syntheses||[])]
   const seen=new Set(),results=[],versions=[]
   function visit(id){
     if(seen.has(id))return
     seen.add(id)
     const x=all.find(v=>v.id===id)
     if(!x)throw Error('引用已失联。')
     versions.push([id,x.version])
     if(x.report&&t.results.includes(x))results.push(x)
     else if(x.result)visit(x.result)
     else for(const ref of x.refs||[])visit(ref)
   }
   refs.forEach(visit)
   return {results,versions}
 },
 impact(p,ids,why){
   const t=p.trace,affected=new Set(ids)
   function add(x,k){
     traceA.record(p,k,x)
     x.reasons=[...new Set([...(x.reasons||[]),why])]
     x.reason=x.reasons.join(' / ');x.confirmed=false;affected.add(x.id)
   }
   for(const j of t.judgments)if(affected.has(j.result)||affected.has(j.hypothesis)){affected.add(j.id);j.stale=true}
   for(const s of t.syntheses||[])if(s.refs.some(id=>affected.has(id)))add(s,'syntheses')
   for(const c of t.claims)if((c.refs||c.results).some(id=>affected.has(id)))add(c,'claims')
   const h=t.history.at(-1)
   h.affected=[...new Set([...(h.affected||[]),...affected])]
 },
 revoke(p,id){
   const q=this.edit(p,'撤销判断'),j=traceA.get(q,'judgments',id)
   traceA.record(q,'judgments',j);j.stale=true;j.revoked=true;j.version++
   this.impact(q,[id],'判断撤销 '+id)
   return q
 },
 save(p,k,data){
   if(!data.text?.trim())throw Error('请填写评价或综合依据。')
   const q=this.edit(p,k),t=q.trace,old=t[k].find(x=>x.id===data.id)
   const x={...old,...data,id:data.id||traceA.id(k==='quality'?'Q':'SYN'),version:(old?.version||0)+1,at:new Date().toISOString(),reasons:[]}
   if(k==='syntheses'){
     const {results,versions}=this.dependencies(p,x.refs)
     if(!results.length||results.some(e=>!this.valid(p,e))||t.judgments.some(j=>x.refs.includes(j.id)&&(j.stale||j.role==='间接或背景'||j.absence==='未检验')))throw Error('请选择已纳入、定位核实且非背景的有效结果。')
     x.groups=[...new Set(results.map(e=>p.rows.find(r=>r.id===e.report)?.study).filter(Boolean))]
     x.versions=versions
     x.omitted=t.results.filter(e=>!results.some(r=>r.id===e.id)).map(e=>[e.id,e.version])
   }
   if(old){traceA.record(q,k,old);this.impact(q,[x.id],x.id+' 变更至 v'+x.version)}
   t[k]=[...t[k].filter(v=>v.id!==x.id),x]
   return q
 },
 resolve(p,id,reason,note){
   if(!note?.trim())throw Error('请记录处理依据。')
   const q=this.edit(p,'复核 '+reason+' · '+note),c=traceA.get(q,'claims',id)
   traceA.record(q,'claims',c);c.reasons=c.reasons.filter(x=>x!==reason)
   c.reason=c.reasons.join(' / ')||'原因已处理，待作者确认'
   return q
 },
 filter(p,status,outcome='',time=''){
   const t=traceA.read(p)
   return t.results.filter(e=>{
     if(outcome&&!e.outcome?.includes(outcome)||time&&!e.time?.includes(time))return false
     const js=t.judgments.filter(j=>j.result===e.id&&!j.stale)
     return !status||status==='全部'||status==='冲突'&&js.some(x=>x.role==='反向')||status==='未评'&&!js.length||status==='摘要'&&/摘要/.test(e.source)||status==='失效'&&!this.valid(p,e)||status==='待复核'&&traceA.uses(p,e.id).some(c=>!c.confirmed)
   })
 },
 bind(p,id,start,text,refs){
   const {results,versions}=this.dependencies(p,refs)
   const q=traceA.bind(p,id,start,text,results.map(e=>e.id))
   Object.assign(q.trace.claims.at(-1),{refs,refVersions:versions})
   return q
 }
})
Object.assign(uiB,{
 preview(ui,parent,q,view){
   const h=q.trace.history.at(-1)
   const panel=uiA.panel(parent,'影响预览 · '+h.reason,true)
   uiA.el(panel,'p',(h.affected||[]).join('、')||'未发现下游引用')
   uiA.add(ui,panel,'确认提交',()=>uiA.commit(ui,q,view),'primary')
   uiA.add(ui,panel,'取消',()=>panel.remove())
 },
 options(t){
   return [...t.results.map(e=>[e.id,'结果 · '+e.report+' '+traceA.info(e)]),...t.judgments.filter(j=>!j.stale).map(j=>[j.id,'判断 · '+j.role+' '+j.reason]),...(t.quality||[]).map(q=>[q.id,'评价 · '+q.scope+' '+q.text])]
 },
 assessments(ui,parent){
   const p=ui.project,t=traceA.read(p)
   const box=uiA.el(parent,'section','','tracePanel')
   const old=uiA.panel(box,'旧评价 · 未结构化')
   for(const x of [p.certainty56,...p.rows.map(r=>r.bias56)].filter(Boolean))uiA.el(old,'p',x)
   const forms=(k,label,records)=>{
     const render=(x={})=>{
       const b=uiA.panel(box,x.id?label+' v'+x.version+' · '+x.text:'新增'+label)
       const f=uiA.fields(b,k==='quality'?[['scope','评价层级',['研究偏倚','结局确定性']],['target','适用研究或结局编号'],['tool','工具'],['text','评价与依据','long']]:[['text','综合判断及取舍理由','long'],['limitations','反例与局限'],['next','下一步']],x)
       let pick
       if(k==='syntheses'){
         uiA.el(b,'p','勾选实际采用的结果、判断和评价。其他结果单列未采用。')
         pick=this.choices(b,this.options(t))
         Array.from(b.querySelectorAll('input[type=checkbox]')).forEach((el,i)=>el.checked=x.refs?.includes(this.options(t)[i][0])||false)
         uiA.el(b,'p',(x.reasons||[]).join(' · '))
       }
       uiA.add(ui,b,'预览保存'+label,()=>this.preview(ui,b,reviewB.save(p,k,{...f.values(),id:x.id,...(pick?{refs:pick()}:{})}),'quality'))
     }
     render();(records||[]).forEach(render)
   }
   forms('quality','分层评价',t.quality);forms('syntheses','阶段综合',t.syntheses)
 },
 graph(ui,body){
   const p=ui.project,t=traceA.read(p),key=p.id,filters=ui.filtersB?.[key]||{}
   const f=uiA.fields(body,[['status','筛选',['全部','冲突','未评','摘要','失效','待复核']],['outcome','结局'],['time','时点'],['layout','视角',['分列','列表']]],filters)
   uiA.add(ui,body,'应用筛选',()=>{(ui.filtersB??={})[key]=f.values();ui.traceFocus=null;ui.show('graph')})
   const results=reviewB.filter(p,filters.status,filters.outcome,filters.time)
   uiA.el(body,'p',(results.length?'显示 '+results.length:'没有匹配结果')+' · 隐藏 '+(t.results.length-results.length))
   const group=uiA.panel(body,'研究组与可比性 · 展开查看')
   for(const e of results)uiA.el(group,'p',[p.rows.find(r=>r.id===e.report)?.study||'未分组',e.report,traceA.info(e)].join(' · '))
   return {...t,results,list:filters.layout==='列表'}
 }
})


Object.assign(reviewB,{
 sheets(p,entries){
   const t=p.trace,sheets=srSheets(t?{...p,rows:p.rows.map(r=>({...r,note:''}))}:p,entries)
   if(!t)return sheets
   const h=[['假设','版本','内容','设计','人群','比较','结局','方向','时点','变更说明']]
   for(const x of t.hypotheses)for(const v of this.versions(p,'hypotheses',x.id))h.push([v.id,v.version,v.text,v.design,v.population,v.comparison,v.outcome,v.direction,v.time,v.reason])
   const es=[['报告','研究','结果','版','状态','统计量','判断','版','假设','假设版','方向','理由','位置','原句']]
   for(const e of t.results){
     const r=p.rows.find(r=>r.id===e.report)
     for(const v of this.versions(p,'results',e.id)){
       const js=t.judgments.flatMap(j=>this.versions(p,'judgments',j.id)).filter(j=>j.result===e.id&&j.ev===v.version)
       for(const j of js.length?js:[{}])for(const l of v.locations?.length?v.locations:[v])
         es.push([r.id,r.study,e.id,v.version,v!==e?'历史':this.valid(p,e)?'当前纳入':e.problem||e.source+' · '+srLabels[r.stage],traceA.info(v),j.id,j.version,j.hypothesis,j.hv,j.stale?'失效 '+j.role:j.role,j.reason,[l.source,l.page,l.table].join(' '),l.quote])
     }
   }
   if(t.process)for(const x of t.claims.filter(c=>c.studyRefs)){
     for(const n of originalC.walk(p,x.id).filter(n=>n.kind==='result')){
       es.push(['本项目','自有结果',n.id,n.version,n.status,originalC.describe(n),x.id,x.version,'','',x.role,x.reason,n.position,''])
     }
   }
   const issues=[['对象','版本','原因']]
   for(const x of [...t.claims,...(t.syntheses||[]),...t.results,...t.judgments]){
     const reasons=[...(x.reasons||[]),x.problem,x.stale&&'判断失效',x.confirmed===false&&x.reason,x.results&&traceA.warning(p,x),x.report&&!x.located&&'定位待核']
     for(const reason of new Set(reasons.filter(Boolean)))issues.push([x.id,x.version,reason])
   }
   const citations=traceA.rows(p)
   if(t.process){
     for(const i of t.process.issues.filter(i=>!i.resolved))issues.push([i.target,i.type,i.reason])
     for(const c of t.claims.filter(c=>c.studyRefs))for(const id of c.studyRefs){
       const v=c.pins?.find(x=>x[0]===id)?.[1],x=originalC.get(p,id,v)
       if(x?.kind==='external')continue
       citations.push([p.id,t.revision,c.id,c.version,c.text,id,v,'本项目',x?.label,c.role,'','','','','','自有研究','',c.reason,c.confirmed?'已核对':'待复核',''])
     }
   }
   sheets.push(['假设与版本',h],['结果与判断',es],['陈述与出处',citations],['待复核清单',issues])
   return sheets.map(([title,rows])=>[title,rows.map(row=>row.map(x=>String(x??'').replace(/(?:file:\/\/|\/(?:Users|private|Volumes|home|tmp)\/)\S+/gi,'[路径已省略]')))])
 },
 word(p,plain=false){
   const q=this.edit(p,'导出工作稿'),id=traceA.id('RL').replace('-',''),text=p.outline56||''
   if(!text.trim())throw Error('请先保存文稿。')
   let pos=0
   const lines=text.split('\n').map((line,i)=>{
     const start=pos;pos+=line.length+1
     return {tag:id+'_'+i,text:line,start,claims:q.trace.claims.filter(c=>!c.detached&&c.start<pos&&c.start+c.text.length>start).map(c=>({id:c.id,version:c.version,offset:c.start-start,text:c.text}))}
   })
   const base={id,project:p.id,revision:q.trace.revision,lines}
   q.trace.exports.push(base)
   const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
   const body=lines.map(({tag,text},i)=>'<w:p>'+(plain?'':'<w:bookmarkStart w:id="'+i+'" w:name="'+tag+'"/>')+'<w:r><w:t xml:space="preserve">'+escapeXML(text)+'</w:t></w:r>'+(plain?'':'<w:bookmarkEnd w:id="'+i+'"/>')+'</w:p>').join('')
   const flags=q.trace.claims.filter(c=>!c.confirmed||traceA.warning(q,c))
   const warn=flags.length?'<w:p><w:r><w:t>草稿 · '+flags.length+' 处需复核</w:t></w:r></w:p>':''
   const data={
     '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
     '_rels/.rels':xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
     'word/document.xml':xml+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+warn+'<w:sectPr/></w:body></w:document>'
   }
   return {base,project:plain?p:q,blob:archive(data)}
 },
 compare(p,external){
   const issues=[],conflicts=[],lines=external.filter(x=>x.tag||!/^草稿 · \d+ 处需复核$/.test(x.text))
   const tag=lines.find(l=>l.tag)?.tag
   if(!tag)return {issues:['无标识稿，请人工比对。'],rows:[],conflicts,lines}
   const base=p.trace?.exports?.find(x=>x.id===tag.split('_')[0])
   if(!base||base.project!==p.id)throw Error('工作稿属于其他项目或找不到导出记录。')
   const current=(p.outline56||'').split('\n')
   const map=new Map(base.lines.map(x=>[x.tag,x]))
   const repeat=(arr,v)=>arr.indexOf(v)!==arr.lastIndexOf(v)
   const tags=lines.map(l=>l.tag),texts=lines.map(l=>l.text)
   if(lines.some(l=>l.nested)&&lines.some(l=>map.get(l.tag)?.text!==l.text))issues.push('跨段书签发生内容变化，请手工核对')
   if(lines.length!==base.lines.length||current.length!==base.lines.length)issues.push('新增、删除或拆并段落，请手动裁决')
   if(lines.some(l=>l.revision))issues.push('存在未决修订或不完整标识')
   const rows=lines.map((l,i)=>{
     const old=map.get(l.tag)
     if(!old||repeat(tags,l.tag)||repeat(texts,l.text)){issues.push('丢标、复制或相同段落 '+(i+1));return {...l,uncertain:true}}
     const idx=base.lines.indexOf(old),local=current[idx]
     const localEdited=old.text!==local,edited=old.text!==l.text
     if(localEdited&&edited&&local!==l.text)conflicts.push(...old.claims.map(x=>x.id))
     if(localEdited&&i!==idx)issues.push('本地和外部顺序或内容同时变化')
     return {...l,old,local,edited,moved:i!==idx,conflict:localEdited&&edited&&local!==l.text}
   })
   return {base,rows,issues,conflicts:[...new Set(conflicts)].sort(),lines,revision:p.trace.revision}
 },
 apply(p,preview,selected){
   const key=JSON.stringify(preview.lines.map(x=>[x.tag,x.text]))
   if(p.trace.imports?.includes(key))return p
   if(preview.revision!==p.trace.revision||preview.issues.length)throw Error('项目版本变化或标识有歧义，请手工处理。')
   const move=preview.rows.some(x=>x.moved&&selected.has(x.tag))
   if(move&&preview.rows.some(x=>x.moved&&!selected.has(x.tag)))throw Error('请同时选中相互调换的段落。')
   const order=move?preview.rows:preview.rows.slice().sort((a,b)=>a.old.start-b.old.start)
   const text=order.map(x=>selected.has(x.tag)?x.text:x.local).join('\n')
   if(text===p.outline56)return p
   const q=this.edit(p,'回读工作稿')
   q.trace.drafts.push({text:p.outline56,revision:p.trace.revision,claims:p.trace.claims})
   q.trace.imports.push(key)
   const result=traceA.sync(p,{...q,outline56:text})
   result.trace.claims.sort((a,b)=>a.start-b.start)
   return result
 }
})


Object.assign(uiB,{
 async save(format,blob){
   const data=await new Promise((resolve,reject)=>{
     const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('编码失败'));r.readAsDataURL(blob)
   })
   return nativeRequest('save',{format,data})
 },
 office(ui,body,clean){
   const p=ui.project,b=uiA.panel(body,'Word 工作稿与改稿回读')
   uiA.el(b,'p','工作稿包含本机回读标识。投稿稿移除这些标识，不能自动回读。导出前请核查未处理问题。')
   for(const plain of [false,true])uiA.add(ui,b,plain?'导出去标识投稿稿':'导出 Word 工作稿',async()=>{
     clean()
     if(await uiA.check(ui)!==p)throw Error('来源状态变化，请核对后再导出。')
     const w=reviewB.word(p,plain)
     if(!plain)await uiA.commit(ui,w.project,'report')
     $('srMessage').textContent=await this.save('docx',w.blob)?'已导出':'已取消导出'
   })
   uiA.add(ui,b,'选择改稿并预览',async()=>{
     clean()
     const lines=await nativeRequest('readProjectWord')
     if(!lines.length)return
     const preview=reviewB.compare(p,lines)
     const box=uiA.panel(b,'三方对照 · 冲突 '+preview.conflicts.length,true)
     uiA.el(box,'p',preview.issues.join(' · '))
     const selected=new Set()
     for(const x of preview.rows){
       const row=uiA.el(box,'article')
       const grid=uiA.el(row,'div','','traceGrid')
       for(const [title,value] of [['导出',x.old?.text],['本地',x.local],['外部',x.text]])uiA.el(grid,'p',title+' · '+(value??'缺失'))
       if(!preview.issues.length&&(x.edited||x.moved)){
         const l=uiA.el(row,'label','','checkA'),c=uiA.el(l,'input');c.type='checkbox'
         l.append([x.conflict?'双方均修改':'',x.edited?'文字变化':'',x.moved?'位置变化':'','接受外部版本'].join(' '))
         c.onchange=()=>c.checked?selected.add(x.tag):selected.delete(x.tag)
       }
     }
     if(!preview.issues.length)uiA.add(ui,box,'应用勾选修改',async()=>{
       clean();const q=reviewB.apply(p,preview,selected)
       if(q===p)throw Error('没有新增改动。')
       await uiA.commit(ui,q,'report')
     })
     uiA.add(ui,box,'取消回读',()=>box.remove())
   })
   for(const d of p.trace?.drafts||[])uiA.el(uiA.panel(b,'原稿 · 修订 '+d.revision),'p',d.text)
 }
})


Object.assign(reviewB,{
 capacity(obj,limit=100000000){
   const size=new TextEncoder().encode(JSON.stringify(obj)).length
   if(size>=limit)throw Error('记录接近或超过容量上限，请分库。未写入。')
   return size
 },
 validate(p){
   const fail=()=>{throw Error('备份包含不兼容结构、重复标识或无效引用。')}
   if(!p||typeof p.id!=='string'||typeof p.name!=='string'||!Array.isArray(p.rows)||!Array.isArray(p.events))fail()
   const ids=new Set(),rids=new Set(),t=traceA.read(p)
   if(t.schema!==1||(t.reviewSchema||1)>2||!Number.isSafeInteger(t.revision))fail()
   for(const r of p.rows){
     if(!Array.isArray(r.ids)||r.ids.some(x=>typeof x!=='string')||!Object.hasOwn(srLabels,r.stage))fail()
     rids.add(r.id)
   }
   const groups=[p.rows,t.results,t.hypotheses,t.judgments,t.claims,t.quality||[],t.syntheses||[],t.batches||[],t.overlaps||[]]
   for(const group of groups){
     if(!Array.isArray(group))fail()
     for(const x of group){
       if(typeof x.id!=='string'||!x.id||ids.has(x.id)||['__proto__','constructor','prototype'].includes(x.id))fail()
       ids.add(x.id)
     }
   }
   const has=(k,id)=>t[k]?.some(x=>x.id===id)
   for(const e of t.results)if(!rids.has(e.report)||e.secondary&&!has('results',e.secondary)||e.locations?.some(x=>x.report!==e.report))fail()
   for(const j of t.judgments)if(!has('results',j.result)||!has('hypotheses',j.hypothesis))fail()
   for(const s of t.syntheses||[])if(s.refs.some(id=>!['results','judgments','quality'].some(k=>has(k,id))))fail()
   for(const c of t.claims){
     if(!Array.isArray(c.results)||c.results.some(id=>!has('results',id))||c.refs?.some(id=>!['results','judgments','quality','syntheses'].some(k=>has(k,id))))fail()
     if(!c.detached&&p.outline56?.slice(c.start,c.start+c.text.length)!==c.text)fail()
   }
   for(const a of p.events)if(!rids.has(a[1]))fail()
   if(t.process)originalC.validate(p)
   return [p.rows.length,t.results.length,t.hypotheses.length,t.judgments.length,t.claims.length,t.history.length]
 },
 async digest(text){
   const bytes=new TextEncoder().encode(text)
   if(!crypto.subtle)return nativeRequest('projectHash',{text})
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
 },
 async backup(p,library){
   const project=JSON.parse(JSON.stringify(p,function(k,v){
     if(/^(?:localProof|scriptBody|patientRows|rawData|notePrivate|comment|comments|path|token|secret|apiKey|keychain|password|corpus47|preferences|credential|config)$/i.test(k))return undefined
     if(k==='note'&&(!this.digest||!this.source))return ''
     if(typeof v==='string'&&/(?:file:\/\/|\/(?:Users|Volumes|private|home|tmp)\/)/i.test(v))throw Error('备份内容含本地路径，请核查后导出。')
     return v
   }))
   const counts=this.validate(project)
   const payload={schema:2,library,project,counts,missing:traceA.read(project).results.filter(e=>e.problem).map(e=>e.id)}
   this.capacity(payload,44000000)
   const checksum=await this.digest(JSON.stringify(payload))
   return {...payload,checksum}
 },
 async recover(file,library,available,confirmOther=false){
   this.capacity(file,45000000)
   const {checksum,...payload}=file
   if(payload.schema!==2||!payload.library||checksum!==await this.digest(JSON.stringify(payload)))throw Error('备份版本未知或校验不一致。')
   const p=JSON.parse(JSON.stringify(payload.project))
   if(JSON.stringify(this.validate(p))!==JSON.stringify(payload.counts))throw Error('记录数不符。')
   const foreign=library!==payload.library
   if(foreign&&!confirmOther)throw Error('异库恢复须明确确认，原库附件将保留缺失占位。')
   const t=traceA.read(p),keys=new Map(),known=new Set(available)
   const add=(id,k)=>{if(id&&!keys.has(id))keys.set(id,traceA.id(k))}
   for(const [k,rows] of Object.entries({R:p.rows,E:t.results,H:t.hypotheses,J:t.judgments,C:t.claims,Q:t.quality,SYN:t.syntheses,B:t.batches,O:t.overlaps}))for(const x of rows||[])add(x.id,k)
   if(t.process)originalC.collectKeys(t.process,add)
   for(const r of p.rows)add(r.study,'S')
   for(const c of t.claims)add(c.paragraph,'P')
   for(const e of t.results)for(const l of e.locations||[])add(l.id,'L')
   const map=id=>keys.get(id)||id
   function remap(x){
     if(!x||typeof x!=='object')return
     if(Array.isArray(x)){x.forEach(remap);return}
     for(const [k,v] of Object.entries(x)){
       if(['source','event','replacement','series','parent','run','supersedes','id','report','study','hypothesis','result','paragraph','secondary','batch','target'].includes(k))x[k]=map(v)
       else if(['migrated','created','studyRefs','groups','added','keep','possible','missing','refs','affected','results'].includes(k)&&Array.isArray(v)&&v.every(w=>typeof w==='string'))x[k]=v.map(map)
       else if(k==='paths'&&Array.isArray(v))x[k]=v.map(path=>path.map(map))
       else if(['pins','parts','inputs','versions','refVersions','omitted','skipped','events'].includes(k)&&Array.isArray(v))for(const a of v){
         if(Array.isArray(a)){const i=k==='events'?1:0;a[i]=map(a[i])}else remap(a)
       }
       else remap(v)
     }
   }
   remap(p)
   p.id=traceA.id('sr');p.name+=' · 恢复副本'
   const q=this.edit(p,'恢复独立副本')
   q.trace.origin={project:payload.project.id,library:payload.library,aliases:[...keys]}
   q.trace.archivedExports=q.trace.exports;q.trace.exports=[];q.trace.imports=[]
   for(const r of q.rows){
     r.ids=foreign?[]:r.ids.filter(id=>known.has(id))
     if(!r.ids.length)r.missing=true
   }
   const lost=q.trace.results.filter(e=>q.rows.find(r=>r.id===e.report)?.missing).map(e=>e.id)
   if(lost.length)traceA.mark(q,lost,'来源缺失，请人工映射',true)
   if(q.trace.process)originalC.reattach(q)
   this.validate(q)
   return q
 }
})
Object.assign(uiB,{
 backup(ui,parent){
   const p=ui.project,b=uiA.panel(parent,'本地备份与恢复')
   uiA.el(b,'p','仅限本机。保留研究文字、必要引文、判断、历史和工作稿标识。排除原件、私人批注和密钥。请勿保存到同步目录。')
   uiA.add(ui,b,'另存项目备份',async()=>{
     const data=await reviewB.backup(p,await nativeRequest('projectScope'))
     $('srMessage').textContent=await this.save('json',new Blob([JSON.stringify(data)]))?'已备份':'取消备份'
   })
   uiA.add(ui,b,'只读预检备份',()=>this.restore(ui,b))
   for(const r of p.rows.filter(r=>r.missing)){
     const pick=uiA.fields(b,[['id','缺件 · '+r.title,[['','请选择本库报告'],...desk.all.map(d=>[d.id,d.title])]]])
     uiA.add(ui,b,'确认映射并重新核对',async()=>{
       const doc=desk.all.find(x=>x.id===pick.values().id);if(!doc)throw Error('请选择文献。')
       const q=reviewB.edit(p,'人工映射')
       q.rows=p.rows.map(x=>x===r?{...r,ids:doc.ids.slice(),missing:false}:x)
       await uiA.commit(ui,q,'project')
     })
   }
 },
 async restore(ui,parent){
   const raw=await nativeRequest('readProjectBackup')
   if(!raw)return
   const data=JSON.parse(raw),scope=await nativeRequest('projectScope'),foreign=data.library!==scope
   const load=async()=>{
     const q=await reviewB.recover(data,scope,desk.all.flatMap(d=>d.ids),foreign)
     const b=uiA.panel(parent,'恢复预检 · '+q.name,true)
     uiA.el(b,'p','报告 '+q.rows.length+' · 缺件 '+q.rows.filter(r=>r.missing).length+' · 记录 '+data.counts.join(' / ')+'。保留原项目。')
     uiA.add(ui,b,'恢复为独立副本',async()=>{
       if(ui.projects().some(x=>x.id===q.id))throw Error('项目 ID 冲突。')
       if(await nativeRequest('projectScope')!==scope)throw Error('知识库已变化。')
       for(const e of q.trace.results.filter(e=>e.digest&&!e.problem)){
         try{
           const row=q.rows.find(r=>r.id===e.report),d=desk.all.find(d=>d.ids.some(id=>row.ids.includes(id)))
           await uiA.inspect({project:q,entries:new Map([[row.id,d]])},e)
         }catch{traceA.mark(q,[e.id],'恢复后附件需重新定位',true)}
       }
       await ui.store(q,true);ui.open(q.id,'project')
     })
     uiA.add(ui,b,'取消恢复',()=>b.remove())
   }
   if(foreign)uiA.add(ui,parent,'确认跨库 · 不自动匹配任何附件',load)
   else await load()
 }
})
