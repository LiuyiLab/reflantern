// Review projects keep an immutable cohort of references, never copies of PDFs or Zotero collections.
const srLabels={todo:'待初筛',reject:'初筛排除',seek:'待取全文',lost:'未获全文',full:'全文复核',exclude:'全文排除',include:'已纳入'};
const srSteps={todo:['seek','reject'],reject:['todo'],seek:['full','lost','todo'],lost:['seek'],full:['include','exclude','seek'],exclude:['full'],include:['full']};
function srCounts(p){
 const n={...Object.fromEntries(Object.keys(srLabels).map(k=>[k,0])),raw:0,total:p.rows.length,reasons:new Map()};
 for(const r of p.rows){
   n.raw+=r.ids.length;n[r.stage]++;
   if(r.stage==='exclude')n.reasons.set(r.reason,(n.reasons.get(r.reason)||0)+1)
 }
 n.duplicates=n.raw-n.total;n.screened=n.total-n.todo;
 n.requested=n.screened-n.reject;n.obtained=n.requested-n.lost-n.seek;
 return n
}
function srMove(p,ids,to,reason){
 const chosen=new Set(ids),now=new Date().toISOString(),log=[];
 const rows=p.rows.map(r=>{
   if(!chosen.has(r.id))return r;
   if(!srSteps[r.stage].includes(to))throw Error('请先选择相同阶段的记录。');
   const why=['reject','lost','exclude'].includes(to)?reason.trim():'';
   if(['reject','lost','exclude'].includes(to)&&!why)throw Error('请填写原因。');
   log.push([now,r.id,r.stage,to,why]);
   return {...r,stage:to,reason:why}
 });
 if(!log.length)throw Error('请勾选文献。');
 return {...p,rows,events:[...p.events,...log]}
}
function srFlow(p){
 const n=srCounts(p),lines=[
 ['识别题录',n.raw,'折叠重复记录',n.duplicates],
 ['去重后题录',n.total,'待初筛',n.todo],
 ['已筛题名与摘要',n.screened,'初筛排除',n.reject],
 ['拟获取全文',n.requested,'待获取 / 未获得',n.seek+' / '+n.lost],
 ['已获得全文',n.obtained,'待全文复核 / 排除',n.full+' / '+n.exclude],
 ['纳入报告',n.include,'','']
 ];
 const text=(x,y,s,size=16,color='#253455')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'">'+escapeXML(s)+'</text>';
 let body=text(32,32,clip(p.name,31)+'  ·  筛选流程',19);
 lines.forEach(([label,v,side,count],i)=>{
   const y=55+i*75;
   body+='<rect x="32" y="'+y+'" width="265" height="48" rx="9" fill="'+(i===5?'#def5ee':'#edf0fe')+'"/>'+text(49,y+30,label+'   '+v);
   if(side)body+='<path d="M164 '+(y+48)+'v22l-5 -6m5 6l5 -6M297 '+(y+24)+'h45l-6 -5m6 5l-6 5" fill="none" stroke="#8393b6" stroke-width="2"/>'+text(361,y+30,side+'   '+count,15)
 });
 let y=509;
 body+=text(32,y,'全文排除原因',15);
 for(const [reason,v] of n.reasons){
   const chunks=Array.from(reason+'  × '+v);
   while(chunks.length)body+=text(46,y+=23,chunks.splice(0,42).join(''),13)
 }
 if(!n.reasons.size)body+=text(45,y+=23,'暂无',13);
 body+=text(32,y+=35,'参照 PRISMA 2020 · 项目内题录与报告计数，未合并同一研究的多篇报告。',13,'#52617e');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="660" height="'+(y+23)+'" viewBox="0 0 660 '+(y+23)+'" font-family="sans-serif"><rect width="100%" height="100%" fill="#fff"/>'+body+'</svg>'
}
function srCells(parts){
 const sentences=studySentences(parts);
 return fields.map((_,j)=>{
   let best,score=0;
   for(const r of sentences){const s=rank(r,j);if(s>score){score=s;best=r}}
   if(!best)return null;
   const part=parts[best.index];
   return {value:best.text,at:part.label+' '+locator(best),key:part.key||'',page:part.page||0}
 })
}
function srEvidence(r,d){
 return r.evidence||{scope:d?.abstract?'摘要':'缺摘要',cells:d?.abstract?srCells(partsFor(d.abstract,'摘要','abstract')):fields.map(()=>null)}
}
function srSheets(p,entries){
 const n=srCounts(p),flow=[['项目',p.name],['纳排标准',p.protocol],['建立时间',p.created],['范围',p.scope],['题录',n.raw],['去重',n.duplicates],['候选报告',n.total],...Object.entries(srLabels).map(([k,v])=>[v,n[k]]),['统计单位','报告，未合并同一研究的多篇报告']];
 const records=[['文献编号','题名','作者','年份','DOI','状态','原因','备注','重复数']];
 const matrix=[['文献编号','题名','状态','证据范围',...fields.map(f=>f[0]),'备注']];
 const traces=[['文献编号','字段','定位','原文摘录','人工核对内容']];
 const log=[['日期 UTC','文献编号','原状态','新状态','原因']];
 for(const r of p.rows){
   const d=entries.get(r.id);
   records.push([r.id,r.title,d?.authors||'',r.year,r.doi,srLabels[r.stage],r.reason,r.note,r.ids.length-1]);
   if(r.stage!=='include')continue;
   const e=srEvidence(r,d);
   matrix.push([r.id,r.title,r.checked?'已核对':'待核对',e.scope,...fields.map((f,i)=>r.edits?.[i]??e.cells[i]?.value??''),r.note]);
   fields.forEach(([label],i)=>traces.push([r.id,label,e.cells[i]?.at||'',e.cells[i]?.value||'',r.edits?.[i]??'']))
 }
 for(const [time,id,a,b,why] of p.events)log.push([time,id,srLabels[a],srLabels[b],why]);
 for(const [label,key] of [['检索日志','search56'],['证据确定性','certainty56'],['综合分析','analysis56'],['写作提纲','outline56']])if(p[key])flow.push([label,p[key]]);
 for(const r of p.rows)if(r.stage==='include'&&r.bias56)flow.push(['质量评价 · '+r.title,r.bias56]);
 return [['综述方案与流程',flow],['筛选清单',records],['纳入证据矩阵',matrix],['原文定位',traces],['筛选历史',log]]
}
function srQuery56(values){
 return values.slice(0,2).map(v=>v.split(/[,，;；、]/).map(t=>t.replace(/"/g,'').trim()).filter(Boolean))
   .filter(x=>x.length).map(x=>'('+x.map(t=>'"'+t+'"').join(' OR ')+')').join(' AND ')
}
function srLandscape56(rows){
 const tags=new Map(),years=[];let reviews=0;
 for(const d of rows){
   if(/系统评价|综述|meta[- ]?analysis|systematic review/i.test([d.title,d.zh].join(' ')))reviews++;
   const y=parseInt(d.year,10);if(y>=1800&&y<=new Date().getFullYear()+1)years.push(y);
   for(const tag of new Set((d.tags||'').split(' · ')))if(tag&&tag!==d.category&&tag.length<=22)tags.set(tag,(tags.get(tag)||0)+1)
 }
 const top=[...tags].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t,n])=>t+' '+n).join('、');
 return [years.length?Math.min(...years)+'–'+Math.max(...years)+' 年':'','题名疑似综述 '+reviews+' 篇',top?'常见标签　'+top:''].filter(Boolean).join('　·　')
}
function srNext56(p){
 const n=srCounts(p);
 for(const stage of ['todo','seek','full'])if(n[stage])return ['screen',stage,srLabels[stage]+' '+n[stage]+' 篇'];
 const due=p.rows.filter(r=>r.stage==='include'&&!r.checked).length;
 if(due)return ['matrix','include','待核对证据 '+due+' 篇'];
 if(p.rows.some(r=>r.stage==='include'&&!r.bias56?.trim()))return ['quality','','补充质量评价'];
 return ['report','','核对报告与流程']
}
const srDesk={
 init(){
   document.body.insertAdjacentHTML('beforeend','<dialog id="srBox"><div class="row"><h2 class="grow">研究项目</h2><select id="srSelect" aria-label="综述项目"></select><button id="srNew">新建项目</button><button id="srExit">完成</button></div><div id="srNav" class="row"></div><div id="srBody"></div><div id="srMessage" role="status"></div></dialog>');
   $('srExit').onclick=()=>$('srBox').close();
   $('srNew').onclick=()=>this.create();
   $('srSelect').onchange=e=>this.open(e.target.value,'project');
   $('srBox').oncancel=e=>{if(this.busy)e.preventDefault()};
   $('srLaunch').onclick=()=>this.open(this.project?.id,'project');
   $('srMatrix').onclick=()=>this.open(this.project?.id,'matrix')
 },
 projects(){return desk.state.reviews||[]},
 reset(){this.page=0;this.mark=new Set();this.query='';this.group='todo';this.onlyIncluded=false;this.focused=null},
 open(id,view='screen'){
   const box=$('srBox');
   if(!box.open)box.showModal();
   $('srMessage').textContent='';
   const projects=this.projects();
   const opts=$('srSelect');
   opts.replaceChildren(...projects.map(p=>new Option(p.name,p.id)));
   opts.hidden=!projects.length;
   this.reset();
   if(!projects.length)return this.create(view);
   this.project=projects.find(p=>p.id===id)||projects[0];
   opts.value=this.project.id;
   this.onlyIncluded=!!srCounts(this.project).include;
   this.show(view)
 },
 button(name,fn,cls=''){
   const b=document.createElement('button');b.textContent=name;b.className=cls;
   b.onclick=async()=>{
     if(this.busy)return;
     this.busy=true;$('srMessage').textContent='';$('srBox').inert=true;
     try{await fn()}catch(e){$('srMessage').textContent=e.message||'未完成，请重试。'}
     finally{this.busy=false;$('srBox').inert=false}
   };return b
 },
 async store(p,prepared=false){
   const old=this.projects().find(x=>x.id===p.id);
   if(old&&old!==this.project)throw Error('项目已更新，请重新打开再编辑。');
   if(old&&!prepared)p=traceA.sync(old,p);
   if(old?.trace&&(old.trace.schema!==1||old.trace.reviewSchema>2||old.trace.process?.schema>1))throw Error('本版不能写入新版项目。');
   await desk.patch(s=>{
     const reviews=[p,...(s.reviews||[]).filter(a=>a.id!==p.id)]
     reviewB.capacity({...s,reviews})
     return {reviews}
   });
   this.project=p
 },
 create(view='project',fixed=null,name=''){
   $('srNav').replaceChildren();$('srMessage').textContent='';
   $('srSelect').hidden=true;
   const options=[['勾选文献',desk.all.filter(d=>checked.has(d.id))],['当前筛选',visible],['全部文献',desk.all]].filter(([,rows])=>rows.length);
   if(fixed?.length)options.unshift([name||'研究方向',fixed]);
   const area=$('srBody');
   area.innerHTML='<section class="srForm"><h2>02　检索与候选范围</h2><label>项目名称<input id="srName" maxlength="80" placeholder="如 脊髓损伤后疼痛干预"></label><label>候选范围<select id="srScope"></select></label><label>数据库与日期<input id="base56" maxlength="200" value="卷中灯 reflantern 本库"></label><label>检索式草稿<textarea id="expr56" rows="2" maxlength="2200" placeholder="同义词用 OR，概念间用 AND"></textarea></label><small>仅记录检索策略，未自动检索外部数据库。候选清单以所选范围为准。</small><label>研究问题与纳排标准<textarea id="srProtocol" rows="5" maxlength="3000" placeholder="人群、干预、对照、结局、研究设计及排除条件"></textarea></label><small>只保存当前候选清单与筛选记录，不复制附件，不修改原标签。</small><div class="row" id="srStart"></div></section>';
   $('base56').value+=' · '+new Date().toLocaleDateString();
   options.forEach(([name,rows],i)=>$('srScope').add(new Option(name+' · '+rows.length+' 篇',i)));
   if(options.length)$('srStart').append(this.button('建立项目',async()=>{
     const name=$('srName').value.trim();
     if(!name||this.projects().some(v=>v.name===name))throw Error('请输入未使用的项目名称。');
     const [scope,docs]=options[$('srScope').selectedIndex];
     const rows=docs.map(d=>({id:d.id,ids:d.ids.slice(),title:d.title,year:d.year||'',doi:d.doi||'',stage:'todo',reason:'',note:''}));
     const id='sr'+Date.now();
     await this.store({id,name,scope,search56:[$('base56').value,$('expr56').value].join('\n').trim(),created:new Date().toISOString(),protocol:$('srProtocol').value.trim(),events:[],rows});
     this.open(id,view)
   },'primary'));
   else $('srMessage').textContent='请先在首页关联 Zotero 或选择本库资料。';
   $('srStart').append(this.button('恢复备份',()=>uiB.restore(this,$('srStart'))));
   if(this.projects().length)$('srStart').append(this.button('返回项目',()=>this.open(this.project?.id)))
 },
 show(view){
   this.view=view;const p=this.project,n=srCounts(p);
   const byId=new Map(desk.all.flatMap(d=>d.ids.map(id=>[id,d])));
   this.entries=new Map(p.rows.map(r=>[r.id,r.ids.map(id=>byId.get(id)).find(Boolean)]));
   const nav=$('srNav');nav.replaceChildren();
   for(const [v,label] of [['project','项目'],['protocol','方案与检索'],['screen','筛选'],['matrix','证据矩阵'],['evidence','假设与证据'],['quality','质量评价'],['report','综合与写作'],['flow','流程图']])nav.append(this.button(label,()=>{this.page=0;if(v==='matrix')this.onlyIncluded=!!n.include;this.show(v)},v===view?'on':''));
   nav.insertAdjacentHTML('beforeend','<small class="grow">候选 '+n.total+' · 已纳入 '+n.include+'</small>');
   nav.append(this.button('导出 Excel',async()=>{const q=await uiA.check(this);return save('xlsx',workbook(reviewB.sheets(q,this.entries)))}));
   const cues={screen:'先按题名和摘要初筛，再获取全文并复核。未获取或排除时须记录原因。',matrix:'点击字段核对原文、补录证据。导出 Excel 时只写入已纳入报告的矩阵。',flow:'此图按报告计数。请检查同一研究是否发表了多篇报告。',protocol:'检索日志和筛选历史随项目保存。补录检索记录不会自动改变项目清单。',quality:'切换文献可暂存编辑。离开本页前请保存评价。',report:'根据已纳入的文献生成提纲。导出或切换页面前请保存草稿。',project:'下次可从综述引导继续项目。项目文献网只包含仍在本库且符合入图条件的文献。'};
   $('srMessage').textContent=cues[view]||'';
   if(view==='matrix'&&!this.onlyIncluded)nav.append(this.button('导出候选预览',()=>{
     const table=[['文献编号','题名','筛选状态','摘录范围',...fields.map(f=>f[0])]];
     for(const r of this.filtered){const e=srEvidence(r,this.entries.get(r.id));table.push([r.id,r.title,srLabels[r.stage],e.scope,...e.cells.map((c,i)=>r.edits?.[i]??c?.value??'')])}
     return save('xlsx',workbook([['候选预览（未完成筛选）',table]]))
   }));
   $('srBody').replaceChildren();
   if(view==='process')return uiC.render(this);
   if(view==='screen')nav.append(this.button('按研究分组',()=>uiB.groups(this)));if(['evidence','graph'].includes(view))return uiA.render(this,view);
   if(['project','quality','report'].includes(view)){
     project56(this,view);
     if(view==='project'){uiA.home(this);uiB.home(this);uiC.home(this)}
     if(view==='report')uiA.writing(this);if(view==='quality')uiB.assessments(this,$('srBody').firstChild);
     return
   }
   if(view==='flow'){
     $('srBody').innerHTML='<div class="srFlow">'+srFlow(p)+'</div>';
     nav.append(this.button('导出 SVG',()=>save('svg',new Blob([srFlow(p)],{type:'image/svg+xml'}))))
   }else if(view==='protocol'){
     $('srBody').innerHTML='<section class="srForm"><h3>'+esc(p.name)+'</h3><small>'+esc(p.scope)+' · '+esc(p.created.slice(0,10))+' · 折叠重复 '+n.duplicates+' 条</small><label>检索日志 · 记录数据库、日期、完整检索式、命中数<textarea rows="4" id="searchLog56" maxlength="10000">'+esc(p.search56||'')+'</textarea></label><label>研究问题与纳排标准<textarea id="srEdit" rows="5" maxlength="3000">'+esc(p.protocol)+'</textarea></label><div class="row" id="srUpdate"></div><h3>筛选历史 · '+p.events.length+'</h3><div id="srLog"></div></section>';
     $('srUpdate').append(this.button('保存方案',async()=>{await this.store({...p,search56:$('searchLog56').value,protocol:$('srEdit').value.trim()});$('srMessage').textContent='方案已保存'}));
     const byId=new Map(p.rows.map(r=>[r.id,r.title]));
     $('srLog').innerHTML=p.events.slice(-100).reverse().map(([t,id,a,b,r])=>'<p class="line"><b>'+srLabels[a]+' → '+srLabels[b]+'</b> '+esc(r)+' · '+esc(byId.get(id))+'<br><small>'+esc(new Date(t).toLocaleString())+'</small></p>').join('')||'还没有筛选记录。'
   }else this.grid()
 },
 grid(){
   const p=this.project,n=srCounts(p),matrix=this.view==='matrix',area=$('srBody');
   area.innerHTML='<div class="row srStrip"><select id="srStage" aria-label="筛选阶段"></select><input class="grow" id="srSearch" type="search" placeholder="检索题名、标签、作者、DOI 或摘要"><div id="srPager" class="row"></div></div><div id="srActions" class="row"></div><div id="srTable"></div>';
   const sel=$('srStage');
   if(matrix){
     sel.add(new Option('所有候选 · '+n.total,'all'));sel.add(new Option('已纳入 · '+n.include,'include'));sel.value=this.onlyIncluded?'include':'all';
     $('srActions').innerHTML='<small>点击单元格核对原文或补充字段。未命中留空，Excel 矩阵只收录已纳入报告。</small>'
   }else{
     for(const [k,label] of Object.entries(srLabels))sel.add(new Option(label+' · '+n[k],k));
     sel.value=this.group;
     const bar=$('srActions');
     bar.append(this.button('选本页',()=>{const on=this.slice.every(r=>this.mark.has(r.id));for(const r of this.slice)on?this.mark.delete(r.id):this.mark.add(r.id);this.table()}));
     bar.append(this.button('选全部',()=>{this.mark=new Set(this.filtered.map(r=>r.id));this.table()}));
     bar.append(this.button('清除',()=>{this.mark.clear();this.table()}));
     bar.insertAdjacentHTML('beforeend','<small id="srN"></small>');
     const actions=srSteps[this.group];
     if(actions.some(k=>['reject','lost','exclude'].includes(k)))bar.insertAdjacentHTML('beforeend','<input id="srWhy" maxlength="120" class="grow" placeholder="排除或未获得时必填原因" list="srReasons"><datalist id="srReasons">'+['人群不符','干预不符','对照不符','结局不符','研究设计不符','重复报告','无法获取全文'].map(s=>'<option>'+s+'</option>').join('')+'</datalist>');
     for(const k of actions)bar.append(this.button(({seek:'转待取全文',full:'转全文复核',include:'确认纳入',todo:'退回初筛'})[k]||srLabels[k],async()=>{
       const changed=srMove(p,this.mark,k,$('srWhy')?.value||'');
       const count=this.mark.size;await this.store(changed);this.mark.clear();this.show('screen');
       $('srMessage').textContent='已更新 '+count+' 篇 → '+srLabels[k]+'。在目标阶段可退回。'
     },['seek','full','include'].includes(k)&&actions[0]===k?'primary':''))
   }
   sel.onchange=()=>{if(matrix)this.onlyIncluded=sel.value==='include';else this.group=sel.value;this.page=0;this.mark.clear();this.show(this.view)};
   const search=$('srSearch');search.value=this.query;
   search.oninput=()=>{this.query=search.value;this.page=0;this.mark.clear();this.table()};
   this.table()
 },
 table(){
   const matrix=this.view==='matrix',q=this.query.trim().toLowerCase(),p=this.project;
   this.filtered=p.rows.filter(r=>{
     if(matrix?(this.onlyIncluded&&r.stage!=='include'):r.stage!==this.group)return false;
     const d=this.entries.get(r.id);
     return !q||[r.title,r.doi,d?.zh,d?.authors,d?.tags,d?.abstract,d?.zhAbs].join(' ').toLowerCase().includes(q)
   });
   const size=matrix?12:25,total=this.filtered.length,pages=Math.max(1,Math.ceil(total/size));
   this.page=Math.min(this.page,pages-1);
   this.slice=this.filtered.slice(this.page*size,(this.page+1)*size);
   const prev=this.button('上一页',()=>{this.page--;this.table()}),next=this.button('下一页',()=>{this.page++;this.table()});
   prev.disabled=!this.page;next.disabled=this.page+1>=pages;
   $('srPager').replaceChildren(prev,(this.page+1)+' / '+pages+' · '+total+' 篇',next);
   if(!matrix)$('srN').textContent='已选 '+this.mark.size;
   const area=$('srTable');area.scrollTop=0;
   if(!total){area.innerHTML='<p class="srBlank">当前没有匹配文献，可切换上方范围。</p>';return}
   area.innerHTML=matrix?'<table><thead><tr><th>报告与核对状态</th>'+fields.map(([label])=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody></tbody></table>':'';
   for(const r of this.slice){
     const d=this.entries.get(r.id),title=d?.zh||r.title;
     if(matrix){
       const ev=srEvidence(r,d),tr=document.createElement('tr');
       tr.innerHTML='<th></th>'+fields.map(()=>'<td></td>').join('');
       tr.firstChild.append(this.button(title,()=>this.detail(r)),this.button('作为证据',()=>uiA.result(this,r)),document.createElement('br'),(r.checked?'已核对':'待核对')+' · '+ev.scope+' · '+srLabels[r.stage]);
       ev.cells.forEach((cell,i)=>{
         const text=r.edits?.[i]??cell?.value;
         const b=this.button(text||'—',()=>this.detail(r,i));b.title=text||'未提取';
         tr.children[i+1].append(b,document.createElement('br'),cell?.at||'')
       });
       area.querySelector('tbody').append(tr)
     }else{
       const row=document.createElement('div');row.className='srRow';
       row.innerHTML='<input type="checkbox"><div class="grow"><small></small></div>';
       const cb=row.firstChild;cb.checked=this.mark.has(r.id);cb.setAttribute('aria-label','勾选 '+title);
       cb.onchange=()=>{if(cb.checked)this.mark.add(r.id);else this.mark.delete(r.id);$('srN').textContent='已选 '+this.mark.size};
       row.lastChild.prepend(this.button(title,()=>this.detail(r)));
       row.querySelector('small').textContent=[r.year,d?.authors?.split(',')[0],d?.abstract?'有摘要':d?'缺摘要':'当前范围不可用',r.reason,r.note].filter(Boolean).join(' · ');
       row.append(this.button('查看证据',()=>this.detail(r)));area.append(row)
     }
   }
 },
 detail(r,focus=-1,pulled=null){
   const d=this.entries.get(r.id),e=pulled||srEvidence(r,d);
   const body=$('srBody');body.innerHTML='<div class="srDetail"><div id="srBack" class="row"></div><h3>'+esc(d?.zh||r.title)+'</h3><small>'+esc(d?.zh?r.title:r.doi)+'</small><details '+(focus<0?'open':'')+'><summary>原摘要与译文</summary><p>'+esc(d?.abstract||'暂无摘要')+'</p><p class="excerpt">'+esc(d?.zhAbs||'暂无译文')+'</p></details><div class="row"><strong class="grow">证据摘录 · '+esc(e.scope)+'</strong><small>原文为自动摘录，请核对上下文</small></div><div id="srFields"></div><label>备注<textarea id="srNote" maxlength="2000" rows="2">'+esc(r.note)+'</textarea></label></div>';
   const bar=$('srBack');
   bar.append(this.button('‹ 返回',()=>this.show(this.view)));
   const edits={...r.edits};
   const collect=()=>{for(const [i,cell] of e.cells.entries()){
     const value=$('srValue'+i).value.trim();
     if(value!==(cell?.value||''))edits[i]=value;else delete edits[i]
   }};
   if(d){
     bar.append(this.button('打开原件',()=>desk.original(d)));
     if(!pulled)bar.append(this.button('从本机正文提取',async()=>{
       $('srMessage').textContent='正在本机查找已索引正文…';
       const doc=d.key?await readZot(zget,d):{parts:await nativeRequest('read',{key:d.id})};
       if(!doc.parts.some(p=>p.kind==='body'&&p.text.trim()))throw Error('暂无可读正文，保留原摘录。');
       const evidence={scope:doc.issues?.length?'索引片段 · 请核对':'摘要与正文索引',cells:srCells(doc.parts)};
       collect();this.detail({...r,edits,note:$('srNote').value,checked:false},focus,evidence);
       $('srMessage').textContent='已重新摘录，保存后生效。'
     }))
   }
   bar.insertAdjacentHTML('beforeend','<label><input type="checkbox" id="srChecked" '+(r.checked?'checked':'')+'> 已核对</label>');
   bar.append(this.button('保存证据',async()=>{
     collect();
     const row={...r,note:$('srNote').value.trim(),checked:$('srChecked').checked,edits,evidence:e};
     const p=this.project;
     await this.store({...p,rows:p.rows.map(x=>x.id===r.id?row:x)});
     this.show(this.view);$('srMessage').textContent='证据已存入本项目。'
   },'primary'));
   e.cells.forEach((c,i)=>{
     const el=document.createElement('section');
     el.innerHTML='<div class="row"><strong>'+fields[i][0]+'</strong><small>'+esc(c?.at||'未提取')+'</small></div><p>'+esc(c?.value||'—')+'</p><textarea aria-label="'+fields[i][0]+'" id="srValue'+i+'" rows="3" maxlength="3000" placeholder="补充或修订证据">'+esc(edits[i]??c?.value??'')+'</textarea>';
     if(c?.key&&c.page>0&&d?.key)el.firstChild.append(this.button('定位 PDF',()=>nativeRequest('jump',{key:c.key,page:c.page,pdf:true})));
     $('srFields').append(el)
   });
   $('srFields').oninput=()=>$('srChecked').checked=false;
   if(focus>=0)$('srValue'+focus).scrollIntoView({block:'center'})
 }
};
function project56(ui,view){
 const p=ui.project,n=srCounts(p),area=$('srBody'),included=p.rows.filter(r=>r.stage==='include');
 const body=document.createElement('section');body.className='srDetail';area.append(body);
 const go=(v,group)=>{
   ui.reset();ui.onlyIncluded=!!n.include;if(group)ui.group=group;ui.show(v)
 };
 const text=(label,id,value,hint,rows=4)=>{
   const field=document.createElement('label'),t=document.createElement('textarea');
   t.id=id;t.rows=rows;t.maxLength=12000;t.value=value||'';t.placeholder=hint;
   field.append(label,t);body.append(field);return t
 };
 if(view==='project'){
   const [v,group,next]=srNext56(p);
   body.innerHTML='<h2>'+esc(p.name)+'</h2><small>'+esc(p.scope)+' · 建立时固定候选范围，修改研究方向不影响本项目。</small><div class="note56 row wrap56" id="next56"><strong class="grow">已初筛 '+n.screened+' / '+n.total+'　·　全文待核 '+n.full+'　·　已纳入 '+n.include+'</strong></div><div id="jump56" class="row wrap56"></div><h3>研究问题与纳排标准</h3><div style="white-space:pre-wrap">'+esc(p.protocol||'请在「方案与检索」中填写研究方案。')+'</div><h3>项目笔记与摘录</h3>';
   $('next56').append(ui.button('继续 · '+next,()=>go(v,group),'primary'));
   const docs=[...new Map([...ui.entries.values()].filter(Boolean).map(d=>[d.id,d])).values()];
   const graph=ui.button('项目文献网 · '+docs.length,()=>{
     if(working||oneDesk.sending)throw Error('请等待当前任务完成。');
     $('srBox').close();window.route47('home');checked.clear();
     for(const d of docs)checked.add(d.id);
     graphLayout='network';onlyChecked=true;results()
   });
   graph.disabled=!docs.length;
   $('jump56').append(graph,ui.button('题名初筛',()=>go('screen','todo')),ui.button('待取全文',()=>go('screen','seek')),ui.button('全文复核',()=>go('screen','full')),ui.button('核对证据',()=>go('matrix')));
   let count=0;
   for(const r of p.rows){
     const d=ui.entries.get(r.id);
     const notes=[r.note,...(d?.ids||[]).flatMap(id=>(desk.state[id]?.corpus47||[]).map(c=>c.text))].filter(Boolean);
     if(!notes.length)continue;
     const el=document.createElement('details'),title=document.createElement('summary');
     title.textContent=(d?.zh||r.title)+' · '+notes.length+' 条';el.append(title);
     for(const item of notes){const line=document.createElement('p');line.textContent=item;el.append(line)}
     body.append(el);count++
   }
   if(!count)body.insertAdjacentHTML('beforeend','<small>保存的证据备注与库内语料会汇集到这里。</small>');
   return
 }
 if(view==='quality'){
   body.innerHTML='<h2>质量评价 · '+n.include+' 篇</h2><p>按研究设计选择评价工具。根据全文记录偏倚风险与依据，再按结局评价整组证据。IF 和被引次数不参与判定。</p>';
   if(!n.include){body.append(ui.button('返回全文复核',()=>go('screen','full')));return}
   const select=document.createElement('select');select.setAttribute('aria-label','评价文献');
   for(const r of included)select.add(new Option(r.title,r.id));
   const first=included.find(r=>!r.bias56?.trim())||included[0];select.value=first.id;body.append(select);
   const guide=document.createElement('div');guide.className='note56';
   guide.textContent='随机试验可按 RoB 2 核查随机化、干预偏离、缺失、结局测量和选择性报告。非随机干预研究需另核对混杂和选择偏倚。';
   body.append(guide);
   const bias=text('单篇偏倚风险、工具、页码与理由','bias56',first.bias56,'如随机分配、混杂、缺失数据、测量与选择性报告，注明原文位置');
   const edits=new Map();
   bias.oninput=()=>edits.set(select.value,bias.value);
   select.onchange=()=>{bias.value=edits.get(select.value)??included.find(r=>r.id===select.value)?.bias56??''};
   const certainty=text('按结局记录证据确定性及理由','certainty56',p.certainty56,'逐项核对偏倚风险、不一致性、间接性、不精确性和发表偏倚');
   body.append(ui.button('保存评价',async()=>{
     await ui.store({...ui.project,rows:ui.project.rows.map(r=>edits.has(r.id)?{...r,bias56:edits.get(r.id)}:r),certainty56:certainty.value});
     $('srMessage').textContent='评价已保存'
   },'primary'));return
 }
 const due=included.filter(r=>!r.checked).length;
 body.innerHTML='<h2>综合分析与写作</h2><div class="note56">未完成筛选 '+(n.todo+n.seek+n.full)+' 篇 · 证据未核对 '+due+' 篇 · 未评价 '+included.filter(r=>!r.bias56?.trim()).length+' 篇。请核实同一研究的多篇报告。</div>';
 const analysis=text('证据综合','analysis56',p.analysis56,'按结局比较干预、方向、效应量、置信区间、异质性及研究局限。');
 const outline=text('撰写提纲','outline56',p.outline56,'点击生成可编辑提纲，保存后随 Excel 导出。',9);
 body.append(ui.button('生成提纲与引用清单',()=>{
   if(outline.value.trim())throw Error('请先保留原稿，清空提纲后再生成。');
   outline.value=['一、背景与研究问题',p.protocol,'二、检索和筛选方法',p.search56,'三、结果（待核对）','候选 '+n.total+' 篇，当前纳入 '+n.include+' 篇。',analysis.value,'四、证据确定性与局限',p.certainty56,'五、讨论与研究建议','纳入文献',...included.map((r,i)=>'['+(i+1)+'] '+[ui.entries.get(r.id)?.authors,r.title,r.year,r.doi].filter(Boolean).join(' · '))].join('\n');
   outline.scrollIntoView({block:'nearest'})
 }),ui.button('保存草稿',async()=>{
   await ui.store({...ui.project,analysis56:analysis.value,outline56:outline.value});ui.show('report');$('srMessage').textContent='已保存，筛选发生变化后请复核提纲。'
 },'primary'))
}
