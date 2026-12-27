// Optional original research. Only aggregate values and immutable version references.
const originalC={
 read(p){return p.trace?.process},
 enable(p,design){
   if(this.read(p))return p
   const q=reviewB.edit(p,'启用研究过程')
   q.trace.process={schema:1,design,nodes:[],events:[],history:[],issues:[]}
   return q
 },
 edit(p,why){
   if(this.read(p)?.schema!==1)throw Error('请先启用本版研究过程。')
   const q=reviewB.edit(p,why)
   this.read(q).events.push({id:traceA.id('EV'),at:new Date().toISOString(),author:'本地作者',reason:why,revision:q.trace.revision})
   return q
 },
 all(p){
   const t=p.trace
   return [...this.read(p).nodes,...t.results.map(e=>({...e,kind:'external',label:e.quote||e.id})),...t.claims.filter(c=>c.studyRefs).map(c=>({...c,kind:'claim',label:c.text,refs:c.studyRefs}))]
 },
 get(p,id,version){
   const x=this.all(p).find(v=>v.id===id)
   if(version==null||x?.version===version)return x
   return this.read(p).history.find(v=>v.id===id&&v.version===version)
 },
 diff(p,id){
   const x=this.get(p,id),old=this.get(p,x.parent)||{}
   return Object.keys(x).filter(k=>!['id','at','version','series','parent','frozenAt'].includes(k)&&JSON.stringify(x[k])!==JSON.stringify(old[k]))
 },
 deviation(plan,run){
   return ['outcome','covariates','model','missingPolicy','comparison','time'].filter(k=>plan[k]&&run[k]!==plan[k])
 },
 add(p,input){
   const x=JSON.parse(JSON.stringify(input)),parent=x.parent?this.get(p,x.parent):null
   if(x.project&&x.project!==p.id||x.parent&&(!parent||parent.kind!==x.kind||!x.reason?.trim()))throw Error('核对所属项目、父版和变更理由。')
   x.id=x.id||traceA.id(x.kind)
   if(this.get(p,x.id))throw Error('请新建版本，不可覆盖旧记录。')
   x.series=parent?.series||x.id
   x.version=1+Math.max(0,...this.read(p).nodes.filter(n=>n.series===x.series).map(n=>n.version))
   x.at=new Date().toISOString()
   x.refs=[...new Set(x.refs||[])]
   const refs=x.refs.map(id=>this.get(p,id))
   if(refs.some(n=>!n||n.archived||n.invalid))throw Error('缺失、跨项目或已归档的版本不可引用。')
   x.pins=refs.map(n=>[n.id,n.version])
   x.status='已登记'
   if(x.kind==='protocol'){
     if(!x.label?.trim()||x.refs.length)throw Error('请记录研究问题。')
     if(x.preset&&(!x.proof?.trim()||!x.actualDate||Number.isNaN(Date.parse(x.actualDate))||x.retrospective))throw Error('预设需明确时间和独立依据，事后补录不能标预设。')
     if(x.frozen)x.frozenAt=x.at
     x.classification=x.preset?'作者确认预设':'探索或未注明'
     if(x.hypothesisId){
       const h=traceA.get(p,'hypotheses',x.hypothesisId)
       if(!h)throw Error('请核对假设。')
       x.hypothesis=[h.id,h.version,h.text].join(' · ')
     }
   }else this.validateNode(p,x,refs)
   const q=this.edit(p,x.reason||'登记 '+x.kind)
   this.read(q).nodes.push(x)
   if(parent&&x.kind==='data')this.notify(q,parent.id,'更新',x.reason,x.id)
   return q
 }
}

Object.assign(originalC,{
 flow(x){
   const count=v=>v!==null&&v!==''&&v!==undefined&&Number.isSafeInteger(+v)&&+v>=0
   const reasons=x.excluded||[],sum=reasons.reduce((s,v)=>s+Number(v),0)
   const ok=count(x.total)&&reasons.every(count)&&(!x.overlap||count(x.unique)&&+x.unique<=sum&&reasons.every(v=>+v<=+x.unique))
   const removed=x.overlap?Number(x.unique):sum
   const enrolled=ok&&removed<=+x.total?+x.total-removed:null
   const complete=enrolled!=null&&count(x.missing)&&+x.missing<=enrolled?enrolled-Number(x.missing):null
   const adjusted=['插补','重复测量'].includes(x.mode)
   const analyzed=adjusted?(count(x.actual)?Number(x.actual):null):complete
   const valid=complete!=null&&analyzed!=null&&analyzed<=enrolled&&(x.actual==null||x.actual===''||count(x.actual)&&Number(x.actual)===analyzed)
   return {enrolled,analyzed,valid}
 },
 validateNode(p,x,refs){
   if(['data','script'].includes(x.kind)){
     if(refs.length)throw Error('输入材料不能依赖分析输出。')
     x.connection='仅登记元数据'
     if(x.kind==='data'){
       if(!x.unit)throw Error('需明确同一计数单位。')
       x.flow=this.flow(x)
       if(!x.flow.valid)x.status='问题草稿'
     }else if(!x.environment||!x.language)throw Error('请记录软件及环境。')
   }else this.validateOutput(p,x,refs)
 },
 attach(p,id,file){
   const old=this.get(p,id)
   if(!['script','data','result','figure','table'].includes(old.kind))throw Error('此对象不可关联文件。')
   if(file&&(!file.identity||!file.digest||old.localProof&&(file.identity!==old.localProof.identity||file.digest!==old.localProof.digest)))throw Error('对象身份或摘要变化，请登记新版。原记录已保留。')
   const q=this.edit(p,file?'人工选择并核对文件':'断开材料')
   const x=this.get(q,id)
   if(file)x.localProof={identity:file.identity,digest:file.digest}
   x.connection=file?'已连接':'待重连'
   return q
 }
})


Object.assign(originalC,{
 validateOutput(p,x,refs){
   const only=(...kinds)=>refs.length&&refs.every(r=>kinds.includes(r.kind))
   const invalid=msg=>{throw Error(msg)}
   switch(x.kind){
   case 'run':{
     const data=refs.filter(n=>n.kind==='data'),plans=refs.filter(n=>n.kind==='protocol'),scripts=refs.filter(n=>n.kind==='script')
     if(!only('protocol','data','script')||plans.length!==1||!plans[0].frozen||!data.length||scripts.length!==1)invalid('选择冻结方案、数据版和一份脚本或软件操作记录。')
     x.deviations=this.deviation(plans[0],x)
     x.inputs=data.map((n,i)=>[n.id,i===0?'分析人群':'辅助'])
     if(x.state!=='成功'){
       if(!['失败','取消'].includes(x.state)||!x.reason?.trim())invalid('请记录运行状态及原因。')
       return
     }
     if(data.some(d=>!d.flow.valid)||!x.n||+x.n!==data[0].flow.analyzed||!x.outcome||!x.model)invalid('请核对分析集、人数、模型与结局。')
     if(x.deviations.length&&!x.deviation?.trim())invalid('与方案有差异：'+x.deviations.join('、')+'。请登记偏离。')
     x.hypothesis=plans[0].hypothesis
     x.simulation=x.mode==='模拟'||data.some(n=>n.category==='模拟')||this.read(p).design==='理论'
     break
   }
   case 'result':{
     if(!only('run')||refs.length!==1||refs[0].state!=='成功')invalid('只能从成功运行登记结果。')
     const num=v=>v!=null&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(v))&&Number.isFinite(Number(v))
     if(!x.measure||!x.unit||(!num(x.value)&&!x.missingReason))invalid('请输入原估计值、指标、单位或注明缺失原因。')
     if([x.lower,x.upper].some(v=>v!==undefined&&v!=='')&&(!num(x.lower)||!num(x.upper)||+x.lower>+x.upper))invalid('请核对区间上下界。')
     if(x.pValue){const val=x.pValue.replace(/^(?:p\s*)?[=<>≤≥]+\s*/i,'');if(!num(val)||+val<0||+val>1)invalid('请核对 P 值与限定符。')}
     Object.assign(x,{n:refs[0].n,outcome:refs[0].outcome,time:refs[0].time,simulation:refs[0].simulation})
     break
   }
   case 'table':case 'figure':
     if(!only(...(x.kind==='table'?['result']:['result','table'])))invalid('请关联确切的结果版本或表行。')
     x.simulation=refs.some(r=>r.simulation)
     x.parts=refs.map((r,i)=>[r.id,r.version,String(x.position||'').split(/[,，]/)[i]||String(i+1)])
     break
   case 'illustration':if(refs.length)invalid('示意材料不能标记统计来源。');break
   default:invalid('未知的研究对象。')
   }
 },
 walk(p,id,version){
   const found=[],seen=new Set()
   const visit=(key,v)=>{
     const x=this.get(p,key,v)||{id:key,kind:'missing',label:'缺失占位'}
     const code=JSON.stringify([key,x.version])
     if(seen.has(code))return
     seen.add(code);found.push(x)
     for(const dep of x.refs||[])visit(dep,x.pins?.find(a=>a[0]===dep)?.[1])
   }
   visit(id,version)
   return found
 },
 paths(p,root,target){
   const paths=[]
   const visit=(x,path)=>{
     if(!x||path.includes(x.id)||paths.length>=1000)return
     const next=[...path,x.id]
     if(x.id===target){paths.push(next);return}
     for(const id of x.refs||[])visit(this.get(p,id,x.pins?.find(a=>a[0]===id)?.[1]),next)
   }
   visit(this.get(p,root),[])
   return paths
 },
 describe(x){
   const flow=x.flow?[x.total,x.flow.enrolled??'未知',x.flow.analyzed??'未知'].join(' → ')+' '+x.unit+' · 排除 '+x.excluded.join('、')+' · 缺失 '+(x.missing??'未知'):''
   return [x.id,'v'+(x.version||'?'),x.label,x.simulation?'模拟推演':'',flow,x.reasonsText,x.hypothesis,x.model,x.environment,x.n&&'n='+x.n,x.measure,x.value,x.unit,x.position,x.state,x.status,x.connection].filter(v=>v!==''&&v!=null).join(' · ')
 },
 bind(p,{id,start,text,refs,role}){
   const items=[...new Set(refs)].map(k=>this.get(p,k))
   if(!items.length||items.some(x=>!x||x.archived||x.invalid||x.problem||!['result','table','figure','external','illustration'].includes(x.kind)))throw Error('请选择有效的结果、图表或背景文献。')
   const internal=items.filter(x=>['result','table','figure'].includes(x.kind))
   if(['本项目结果','图注'].includes(role)&&(!internal.length||internal.some(x=>x.simulation)))throw Error('外部材料或模拟推演不能证明本组实际结果。')
   if(!text?.trim()||start<0||p.outline56.slice(start,start+text.length)!==text)throw Error('请重新选择已保存的原稿子句。')
   const q=this.edit(p,'绑定研究引用'),c={id:id||traceA.id('C'),start,text,role,version:1,paragraph:traceA.id('P'),studyRefs:items.map(x=>x.id),pins:items.map(x=>[x.id,x.version]),results:items.filter(x=>x.kind==='external').map(x=>x.id),confirmed:false,reason:'已登记，需作者核对'}
   if(this.get(q,c.id))throw Error('陈述编号冲突。')
   q.trace.claims.push(c)
   return q
 },
 renumber(p,id,from,to){
   const figure=this.get(p,id)
   if(!['table','figure'].includes(figure.kind)||!from||!to||!figure.label?.includes(from))throw Error('请核对显示编号。')
   const q=this.edit(p,'更新显示编号'),x=this.get(q,id)
   traceA.record(q,'display',x);x.label=x.label.replace(from,to)
   let text=p.outline56
   for(const c of [...q.trace.claims].sort((a,b)=>b.start-a.start)){
     if(c.studyRefs?.includes(id)&&!c.detached){
       const replacement=c.text.replaceAll(from,to)
       text=text.slice(0,c.start)+replacement+text.slice(c.start+c.text.length)
     }
   }
   return traceA.sync(p,{...q,outline56:text})
 },
 notify(q,id,type,reason,replacement){
   const t=this.read(q),event=t.events.at(-1)
   Object.assign(event,{source:id,type,reason,replacement,affected:[]})
   for(const x of this.all(q)){
     if(x.id===id)continue
     const paths=this.paths(q,x.id,id)
     if(!paths.length)continue
     event.affected.push(x.id)
     const entry={id:traceA.id('issue'),target:x.id,source:id,type,reason,replacement,paths,event:event.id}
     t.issues.push(entry)
     if(type!=='更新'&&x.kind==='claim'){
       const c=traceA.get(q,'claims',x.id)
       traceA.record(q,'claims',c);c.confirmed=false;c.reason=reason
     }
   }
   if(type==='更正'){
     const n=this.get(q,id)
     if(n.kind==='external')traceA.get(q,'results',id).problem=reason
     else n.invalid=true
   }
 },
 change(p,id,type,reason){
   if(!reason?.trim()||!this.get(p,id))throw Error('请记录变更依据。')
   const q=this.edit(p,reason)
   this.notify(q,id,type,reason)
   return q
 },
 pending(p){return [...new Set(this.read(p).issues.filter(x=>!x.resolved&&x.type!=='更新'&&this.get(p,x.target)?.kind==='claim').map(x=>x.target))].sort()}
})


Object.assign(originalC,{
 updates(p){
   return [...new Set(this.read(p).issues.filter(i=>!i.resolved&&i.type==='更新'&&['claim','figure'].includes(this.get(p,i.target)?.kind)).map(x=>x.target))].sort()
 },
 decide(p,id,decision,reason){
   const q=this.edit(p,reason),issue=this.read(q).issues.find(x=>x.id===id)
   if(!issue||!reason.trim()||issue.resolved)throw Error('请选择未处理问题并记录理由。')
   if(decision==='保留旧版'&&issue.type!=='更新')throw Error('更正或失效不能用保留旧版消除。')
   if(decision==='已核对'&&issue.type!=='替换')throw Error('需先更换有误的依据。')
   Object.assign(issue,{decision,noteText:reason,resolved:['保留旧版','已核对'].includes(decision)})
   return q
 },
 replace(p,targets,from,to,reason){
   const next=this.get(p,to)
   if(!targets.length||!reason.trim()||from===to||next?.kind!=='result'||next.invalid||next.archived||this.get(p,from)?.kind!=='result')throw Error('请比较有效结果，勾选实际替换对象并记录原因。')
   const q=this.edit(p,reason),t=this.read(q),ev=t.events.at(-1)
   ev.migrated=[...new Set(targets)]
   ev.before=[];ev.issuesBefore=[];ev.created=[]
   for(const id of ev.migrated){
     const old=this.get(p,id)
     if(!old||!['claim','table','figure'].includes(old.kind)||!this.paths(p,id,from).length)throw Error('选择中有无关对象，整批取消。')
     if(next.simulation&&!old.simulation)throw Error('模拟结果不能代替实际观察。')
     const x=old.kind==='claim'?traceA.get(q,'claims',id):this.get(q,id)
     const previous=JSON.parse(JSON.stringify(x))
     ev.before.push(previous);t.history.push(JSON.parse(JSON.stringify(old)))
     const refs=old.refs.map(r=>{
       if(r===from)return to
       const v=old.pins.find(a=>a[0]===r)?.[1],node=this.get(p,r,v)
       if(old.kind==='figure'&&node.kind==='table'&&node.refs.includes(from)){
         const table={...node,id:traceA.id('row'),version:1,parent:node.id,refs:node.refs.map(k=>k===from?to:k),pins:node.pins.map(a=>a[0]===from?[to,next.version]:a),status:'待核对'}
         table.parts=table.pins.map(([k,n],i)=>[k,n,node.parts?.[i]?.[2]||''])
         t.nodes.push(table);ev.created.push(table.id);return table.id
       }
       return r
     })
     if(JSON.stringify(refs)===JSON.stringify(old.refs))throw Error('此处不是直接结果引用，请独立选择对应图或表。')
     x.version++;x.status='待核对';x.confirmed=false;x.reason=reason
     x.pins=refs.map(r=>[r,old.pins.find(a=>a[0]===r)?.[1]||this.get(q,r).version])
     if(old.kind==='claim')x.studyRefs=refs
     else{x.refs=refs;x.parts=x.pins.map(([k,n],i)=>[k,n,old.parts?.[i]?.[2]||''])}
     for(const issue of t.issues.filter(a=>a.target===id&&!a.resolved)){
       if(!this.paths(q,id,issue.source).length){
         ev.issuesBefore.push({...issue});issue.resolved=true;issue.decision='已替换依据'
       }
     }
     t.issues.push({id:traceA.id('issue'),target:id,source:to,type:'替换',reason:'重新核对数字、单位及文字',event:ev.id,paths:this.paths(q,id,to)})
   }
   return q
 },
 undo(p){
   const q=this.edit(p,'撤销上次替换'),t=this.read(q),event=t.events.findLast(x=>x.migrated&&!x.undone)
   if(!event)throw Error('没有可撤销的替换。')
   for(const previous of event.before){
     const x=this.get(p,previous.id)
     if(x.version!==previous.version+1)throw Error('对象已有后续修改，请先核对差异。')
     const current=x.kind==='claim'?traceA.get(q,'claims',x.id):this.get(q,x.id)
     t.history.push(x)
     const restored={...previous,version:x.version+1}
     if(x.kind==='claim')q.trace.claims[q.trace.claims.indexOf(current)]=restored
     else t.nodes[t.nodes.indexOf(current)]=restored
   }
   for(const issue of t.issues){
     if(issue.event===event.id)issue.resolved=true
     const old=event.issuesBefore.find(i=>i.id===issue.id)
     if(old)Object.assign(issue,old,{resolved:false})
   }
   event.undone=true
   for(const id of event.created)this.get(q,id).archived=true
   return q
 },
 verify(p,id,reviewer,run,scope,difference){
   const q=this.edit(p,'记录核对'),x=this.get(q,id)
   if(this.read(q).issues.some(i=>i.target===id&&!i.resolved&&i.type==='更正'))throw Error('请先处理已知更正。')
   if(!reviewer||!x||x.kind==='claim'||x.invalid||x.status==='问题草稿'||x.kind==='run'&&x.state!=='成功')throw Error('请核对可用记录并填写核对人。')
   if(run){
     const independent=this.get(p,run)
     if(independent?.kind!=='run'||independent.state!=='成功'||this.walk(p,id).some(n=>n.id===run)||!scope||!difference)throw Error('请提供独立运行、比对范围与差异。')
     x.replication={run,scope,difference};x.status='已提供独立复跑证据'
   }else x.status='已人工核对'
   x.reviewer=reviewer
   return q
 }
})


Object.assign(originalC,{
 sheets(p,history=false){
   const t=this.read(p)
   const sheets=['方案历史','数据与排除','分析运行','结果','图表来源','陈述引用','待处理问题'].map(title=>[title,[['范围','编号','版本','系列','上版','记录','输入版本','说明','状态','时间']]])
   const add=(x,scope)=>{
     const i={protocol:0,data:1,script:2,run:2,result:3,table:4,figure:4,illustration:4,claim:5,external:5}[x.kind]
     if(i==null)return
     const notes=[x.design,x.population,x.criteria,x.exposure,x.comparison,x.outcome,x.time,x.actualDate,x.plan,x.missingPolicy,x.dictionary,x.category,x.parameters,x.deviation,x.covariates,x.precision,x.lower,x.upper,x.pValue,x.direction,x.role,x.reason,x.reviewer,x.replication?.difference].filter(v=>v!==''&&v!=null).join(' · ')
     sheets[i][1].push([scope,x.id,x.version,x.series,x.parent,this.describe(x),JSON.stringify(x.pins||[]),notes,x.status||(x.confirmed?'已核对':'待核对'),x.at])
   }
   for(const x of this.all(p))if(!x.archived||history)add(x,x.archived?'归档':'当前')
   for(const x of t.nodes)if(x.status==='问题草稿'||x.connection==='待重连'||x.invalid)
     sheets[6][1].push(['待处理',x.id,x.version,'','',x.invalid?'已更正':x.connection==='待重连'?'待重连':'问题草稿'])
   if(history)for(const x of t.history)add(x,'历史')
   for(const i of t.issues)if(!i.resolved||history)sheets[6][1].push([i.resolved?'历史':'待处理',i.id,'',i.target,i.source,i.type,JSON.stringify(i.paths),i.reason,i.decision||'未处理',i.event])
   return sheets.map(([title,rows])=>[title,rows.map(row=>row.map(v=>String(v??'').replace(/(?:file:\/\/|\/(?:Users|private|Volumes|tmp|home)\/)\S+/gi,'[省略]')))])
 },
 validate(p){
   const t=this.read(p)
   if(!t)return
   if(t.schema!==1||!Array.isArray(t.nodes)||!Array.isArray(t.history)||!Array.isArray(t.issues))throw Error('研究过程结构不兼容。')
   const list=this.all(p),ids=new Set(list.map(n=>n.id))
   if(ids.size!==list.length)throw Error('研究记录编号重复。')
   const active=new Set(),done=new Set()
   const visit=x=>{
     if(!x||active.has(x.id))throw Error('研究引用缺失或形成循环。')
     if(done.has(x.id))return
     active.add(x.id)
     for(const id of x.refs||[]){
       if(!ids.has(id))throw Error('研究依赖不存在。')
       visit(this.get(p,id))
     }
     active.delete(x.id);done.add(x.id)
   }
   list.forEach(visit)
   if(t.issues.some(i=>!ids.has(i.source)||!ids.has(i.target)))throw Error('复核记录缺少来源。')
 },
 collectKeys(t,add){
   for(const n of t.nodes)add(n.id,n.kind)
   for(const ev of t.events)add(ev.id,'event')
   for(const issue of t.issues)add(issue.id,'issue')
 },
 reattach(p){
   if(!this.read(p))return
   for(const n of [...this.read(p).nodes,...this.read(p).history]){
     if(n.connection==='已连接')n.connection='待重连'
     delete n.localProof
   }
   this.validate(p)
 }
})


const uiC={
 titles:{protocol:'研究方案',data:'数据与排除',script:'脚本或软件',run:'分析记录',result:'统计结果',table:'表行',figure:'图版',illustration:'示意材料',claim:'文稿',external:'外部证据'},
 home(ui){
   const p=ui.project,t=originalC.read(p)
   if(t)uiA.add(ui,$('jump56'),'研究过程 · '+t.design,()=>ui.show('process'))
   else{
     const box=uiA.panel($('srBody').firstChild,'可选 · 研究过程')
     const f=uiA.fields(box,[['design','选择研究设计',['观察性','干预性','理论','自定义']]])
     uiA.add(ui,box,'启用研究过程',()=>uiA.commit(ui,originalC.enable(p,f.values().design),'process'))
   }
 },
 render(ui){
   const p=ui.project,t=originalC.read(p),body=uiA.el($('srBody'),'section','','tracePanel srDetail')
   uiA.el(body,'h2',t.design+'研究 · 研究过程')
   uiA.el(body,'p','仅登记版本、分析记录和汇总值。请勿填写逐行数据、文件路径或脚本正文。冻结不代表外部注册。')
   const grid=uiA.el(body,'div','','traceGrid')
   for(const [title,items] of [['方案',['protocol']],['数据与排除',['data','script']],['分析记录',['run']],['结果与图表',['result','table','figure','illustration']]]){
     const col=uiA.el(grid,'article');uiA.el(col,'h3',title)
     for(const kind of items)uiA.add(ui,col,'登记'+this.titles[kind],()=>this.form(ui,kind))
   }
   const issues=t.issues.filter(i=>!i.resolved)
   const alert=uiA.panel(body,'待处理 · '+issues.length,!!issues.length)
   for(const i of issues){
     const entry=uiA.panel(alert,i.type+' · '+i.target+' · '+i.reason)
     for(const path of i.paths)uiA.el(entry,'p',path.join(' → '))
     const f=uiA.fields(entry,[['why','核对意见']])
     for(const action of ['等待复跑',...(i.type==='更新'?['保留旧版']:i.type==='替换'?['已核对']:[])])
       uiA.add(ui,entry,action,()=>uiA.commit(ui,originalC.decide(p,i.id,action,f.values().why),'process'))
   }
   for(const [kind,title] of Object.entries(this.titles)){
     const nodes=originalC.all(p).filter(x=>x.kind===kind&&!x.archived)
     if(!nodes.length)continue
     const section=uiA.panel(body,title+' · '+nodes.length,true)
     for(const x of nodes)uiA.add(ui,section,originalC.describe(x),()=>this.detail(ui,x.id))
   }
   if(t.nodes.filter(x=>x.kind==='result').length>1)this.migration(ui,body)
   const log=uiA.panel(body,'修订、归档与历史 · '+t.events.length)
   for(const e of [...t.events].reverse())uiA.el(log,'p',[e.revision,e.at,e.author,e.reason,e.affected?.join('、')].join(' · '))
   for(const x of [...t.history,...t.nodes.filter(n=>n.archived)])uiA.el(log,'p',originalC.describe(x))
   for(const history of [false,true])uiA.add(ui,body,'导出研究记录清单 · '+(history?'含历史':'当前稿'),()=>save('xlsx',workbook(originalC.sheets(p,history))))
 },
 preview(ui,box,q){
   const e=originalC.read(q).events.at(-1)
   const modal=uiA.panel(box,'确认 · '+e.reason,true)
   const list=e.affected||e.migrated||[]
   uiA.el(modal,'p',list.length?'受影响 · '+list.join('、'):'无下游改动')
   for(const x of originalC.read(q).issues.filter(i=>i.event===e.id))uiA.el(modal,'small',x.paths.map(path=>path.join(' → ')).join(' / '))
   const revision=ui.project.trace.revision
   uiA.add(ui,modal,'确认记录',()=>{
     if(ui.project.trace.revision!==revision||q.id!==ui.project.id)throw Error('已发生并发修改，请重新预览。')
     return uiA.commit(ui,q,'process')
   },'primary')
   uiA.add(ui,modal,'取消',()=>modal.remove());modal.scrollIntoView({block:'nearest'})
 },
 form(ui,kind,parent){
   const p=ui.project,t=originalC.read(p),body=$('srBody');body.replaceChildren()
   const b=uiA.el(body,'section','','srDetail tracePanel')
   uiA.el(b,'h2',(parent?'新版本 · ':'登记')+this.titles[kind])
   const text=key=>[key,'说明','long']
   const spec={
     protocol:[['hypothesisId','使用假设版本',[['','未关联'],...p.trace.hypotheses.map(h=>[h.id,h.text+' v'+h.version])]],['design','设计'],['population','目标人群'],['criteria','纳排标准'],['exposure','暴露或干预'],['comparison','比较方向'],['outcome','主要结局'],['secondaryOutcome','次要结局'],['time','时点'],['plan','分析计划','long'],['model','模型'],['covariates','协变量'],['missingPolicy','缺失处理'],['frozen','冻结',['草稿','冻结版本']],['preset','设定',['探索或未知','有依据的预设','事后补录']],['proof','预设的时间依据']],
     data:[['category','来源类别',['实际观察','模拟','其他']],['dictionary','变量字典版'],['unit','计数单位',['人','肢体','访视','记录']],['population','分析人群'],['total','总数'],['excluded','各步排除数（逗号分隔）'],['reasonsText','排除理由与次序'],['overlap','排除口径',['顺序互斥','可能重叠']],['unique','去重排除数'],['missing','缺失数，未知留空'],['mode','分析集',['完整病例','插补','重复测量']],['actual','实际分析人数']],
     script:[['language','语言或软件（可填无脚本）'],['environment','环境版本'],['commit','代码版本号'],['parameters','参数摘要或操作说明','long']],
     run:[['state','运行状态',['成功','失败','取消']],['mode','类型',['实际分析','模拟']],['environment','软件环境'],['model','模型'],['outcome','结局'],['time','时点'],['comparison','比较方向'],['covariates','协变量'],['population','分析集'],['n','分析样本量'],['missingPolicy','缺失处理'],['seed','随机性设置'],['deviation','偏离说明与理由','long']],
     result:[['measure','效应量类型'],['value','原始值（保留精度）'],['precision','显示精度'],['missingReason','缺失原因'],['unit','单位'],['direction','方向'],['level','置信水平'],['lower','下界'],['upper','上界'],['pValue','P 值（保留限定符）'],['adjust','调整条件'],['position','输出定位'],['reviewer','核对人']],
     table:[['position','行列位置，按勾选顺序填写'],['unit','单位'],['caption','标题与出处']],
     figure:[['position','分面，按勾选顺序以逗号分隔'],['unit','单位'],['caption','图注与出处'],['drawing','制图版本']],
     illustration:[text('caption'),['drawing','示意图版本（无统计依据）']]
   }[kind]
   const kinds={run:['protocol','data','script'],result:['run'],table:['result'],figure:['table','result']}[kind]
   let pick=()=>[]
   if(kinds){
     uiA.el(b,'p','请选择确切输入版本。多数据源时，首项为分析人群，其余为辅助。')
     const rows=t.nodes.filter(n=>kinds.includes(n.kind)&&!n.archived)
     pick=uiB.choices(b,rows.map(n=>[n.id,originalC.describe(n)]))
     if(parent)Array.from(b.querySelectorAll('input')).forEach((el,i)=>el.checked=parent.refs.includes(rows[i].id))
   }
   const fields=uiA.fields(b,[['label',kind==='protocol'?'研究问题':'名称或显示编号'],['actualDate','实际日期（未知留空）'],...spec,['reason','登记理由或失败原因']],{...parent,reason:'',frozen:'草稿',preset:'探索或未知',overlap:parent?.overlap?'可能重叠':'顺序互斥'})
   uiA.add(ui,b,'检查并预览',()=>{
     const x={...fields.values(),kind,refs:pick(),parent:parent?.id}
     if(!x.label)throw Error('请填写名称或研究问题。')
     if(kind==='data'){
       x.excluded=x.excluded?x.excluded.split(/[,，]/).map(s=>s.trim()):[]
       x.overlap=x.overlap==='可能重叠'
     }
     if(kind==='protocol'){x.frozen=x.frozen==='冻结版本';x.retrospective=x.preset==='事后补录';x.preset=x.preset==='有依据的预设'}
     const q=originalC.add(p,x),n=originalC.read(q).nodes.at(-1)
     uiA.el(b,'p',originalC.describe(n))
     if(parent)uiA.el(b,'p','与上版差异 · '+originalC.diff(q,n.id).join('、'))
     this.preview(ui,b,q)
   },'primary')
   uiA.add(ui,b,'返回研究过程',()=>ui.show('process'))
 },
 detail(ui,id,returnId){
   const p=ui.project,t=originalC.read(p),x=originalC.get(p,id),body=$('srBody')
   body.replaceChildren()
   const b=uiA.el(body,'section','','srDetail tracePanel')
   uiA.el(b,'h2',x.label||id)
   const back=()=>returnId?uiA.locate(ui,traceA.get(p,'claims',returnId)):ui.show('process')
   uiA.add(ui,b,returnId?'返回图注或原句':'返回研究过程',back)
   body.scrollTop=0
   const labels={label:'名称',at:'登记时间',actualDate:'实际日期',frozenAt:'冻结时间',classification:'方案性质',reason:'变更原因',proof:'时间依据',design:'设计',population:'人群或分析集',criteria:'纳排标准',exposure:'暴露或干预',comparison:'比较方向',outcome:'主要结局',secondaryOutcome:'次要结局',time:'时点',plan:'计划',model:'统计模型',covariates:'协变量',missingPolicy:'缺失处理',hypothesis:'假设',category:'类别',dictionary:'变量字典',unit:'单位',total:'总数',excluded:'各步排除',reasonsText:'排除依据',unique:'去重排除',missing:'缺失',mode:'分析集',actual:'实际分析',language:'软件或语言',environment:'环境',commit:'代码版本',parameters:'参数摘要',state:'状态',n:'样本量',seed:'随机性设置',deviation:'方案偏离',measure:'指标',value:'估计值',precision:'显示精度',missingReason:'缺失原因',direction:'方向',level:'置信水平',lower:'区间下界',upper:'区间上界',pValue:'P 值',adjust:'调整条件',position:'定位',reviewer:'核对人',caption:'图注与来源',drawing:'制图版本',role:'引用用途',parent:'前版',status:'核对状态',connection:'材料状态'}
   for(const n of originalC.walk(p,id)){
     const line=uiA.panel(b,originalC.describe(n),n.kind==='data')
     const meta=uiA.el(line,'div','','traceGrid')
     for(const [k,label] of Object.entries(labels)){
       const value=n[k]
       if(value!=null&&String(value)!=='')uiA.el(meta,'p',label+' · '+value)
     }
     if(n.replication)uiA.el(line,'p','独立运行 '+n.replication.run+' · '+n.replication.scope+' · '+n.replication.difference)
     if(n.parts)for(const [key,v,pos] of n.parts)uiA.el(line,'p',pos+' → '+key+' v'+v)
   }
   const trail=t.history.filter(n=>n.id===id)
   if(trail.length){
     const past=uiA.panel(b,'历史版本 · '+trail.length)
     for(const v of trail)uiA.el(past,'p',originalC.walk(p,id,v.version).map(n=>originalC.describe(n)).join(' → '))
   }
   const uses=originalC.all(p).filter(n=>n.id!==id&&originalC.paths(p,n.id,id).length)
   const used=uiA.panel(b,'反查当前使用位置 · '+uses.length,true)
   for(const u of uses)uiA.add(ui,used,originalC.describe(u),()=>this.detail(ui,u.id,returnId))
   if(x.kind==='claim'){uiA.add(ui,b,'回到文稿',()=>uiA.locate(ui,x));return}
   if(x.kind==='external')return
   uiA.add(ui,b,'登记后续版本',()=>this.form(ui,x.kind,x))
   const f=uiA.fields(b,[['why','旧版错误或归档说明']])
   uiA.add(ui,b,'预览旧版有误',()=>this.preview(ui,b,originalC.change(p,id,'更正',f.values().why)))
   uiA.add(ui,b,'预览归档',()=>{
     const q=originalC.change(p,id,'归档',f.values().why);originalC.get(q,id).archived=true;this.preview(ui,b,q)
   })
   if(['data','script','result','table','figure'].includes(x.kind)){
     uiA.add(ui,b,'选择文件并核对身份与摘要',async()=>{
       const file=await nativeRequest('verifyResearchFile')
       if(file)await uiA.commit(ui,originalC.attach(p,id,file),'process')
     })
     if(x.localProof)uiA.add(ui,b,'断开本地材料',()=>uiA.commit(ui,originalC.attach(p,id,null),'process'))
   }
   if(['figure','table'].includes(x.kind)){
     const f=uiA.fields(b,[['from','原显示编号'],['to','新显示编号']])
     uiA.add(ui,b,'只更新编号',()=>this.preview(ui,b,originalC.renumber(p,id,f.values().from,f.values().to)))
   }
   const ver=uiA.fields(b,[['reviewer','核对人'],['run','独立复跑证据（可选）',[['','仅人工核对'],...t.nodes.filter(n=>n.kind==='run'&&n.state==='成功').map(n=>[n.id,n.label])]],['scope','比对范围'],['difference','差异说明']])
   uiA.add(ui,b,'记录人工核对',()=>{const v=ver.values();return uiA.commit(ui,originalC.verify(p,id,v.reviewer,v.run,v.scope,v.difference),'process')})
 },
 migration(ui,b){
   const p=ui.project,box=uiA.panel(b,'比较并替换指定引用')
   const options=originalC.read(p).nodes.filter(n=>n.kind==='result').map(x=>[x.id,originalC.describe(x)])
   const f=uiA.fields(box,[['from','原结果',options],['to','新结果',options],['reason','依据与差异']])
   uiA.add(ui,box,'比较输入与使用位置',()=>{
     const {from,to}=f.values()
     if(from===to)throw Error('请选择不同结果。')
     const list=uiA.panel(box,'逐项选择',true)
     for(const id of [from,to])uiA.el(list,'p',originalC.walk(p,id).map(x=>originalC.describe(x)).join('\n'))
     const left=originalC.get(p,from),right=originalC.get(p,to)
     const differences=[['n','样本量'],['measure','指标'],['direction','方向'],['value','估计值'],['unit','单位'],['time','时点'],['outcome','结局']].filter(([k])=>left[k]!==right[k]).map(([,label])=>label)
     if(differences.length)uiA.el(list,'strong','差异 · '+differences.join('、')+'。未自动换算或翻转方向。')
     const pick=uiB.choices(list,originalC.all(p).filter(x=>['claim','table','figure'].includes(x.kind)&&(x.refs.includes(from)||x.kind==='figure'&&originalC.paths(p,x.id,from).length)).map(x=>[x.id,originalC.describe(x)]))
     uiA.add(ui,list,'预览替换',()=>this.preview(ui,list,originalC.replace(p,pick(),from,to,f.values().reason)))
   })
   uiA.add(ui,box,'撤销上次替换',()=>this.preview(ui,box,originalC.undo(p)))
 },
 writing(ui,body,clean){
   const p=ui.project,t=originalC.read(p)
   if(!t)return
   const b=uiA.panel(body,'研究图表与子句引用',true)
   const f=uiA.fields(b,[['role','引用用途',['本项目结果','外部背景','方法','图注','解释性材料','模拟推演']]])
   const pick=uiB.choices(b,originalC.all(p).filter(n=>['result','table','figure','external','illustration'].includes(n.kind)&&!n.archived).map(x=>[x.id,this.titles[x.kind]+' · '+originalC.describe(x)]))
   uiA.add(ui,b,'绑定选区与研究依据',()=>{
     clean()
     const o=$('outline56'),start=o.selectionStart,text=o.value.slice(start,o.selectionEnd)
     return uiA.commit(ui,originalC.bind(p,{start,text,role:f.values().role,refs:pick()}),'report')
   })
   for(const c of p.trace.claims.filter(x=>x.studyRefs)){
     const pending=t.issues.filter(i=>i.target===c.id&&!i.resolved)
     uiA.add(ui,b,c.role+' · '+c.text+' · '+pending.map(i=>i.type==='更新'?'有新版可核对':i.reason).join('、'),()=>{clean();this.detail(ui,c.id,c.id)})
   }
 }
}
