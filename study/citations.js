function rank52(rows, fraction) {
  if (typeof fraction !== "number" || !Number.isFinite(fraction) || fraction <= 0 || fraction > 1) {
    return [];
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    return [];
  }
  const valid = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row == null || typeof row !== "object") continue;
    const count = row.count;
    if (typeof count === "number" && Number.isFinite(count) && count >= 0) {
      valid.push(row);
    }
  }
  const n = valid.length;
  if (n === 0) return [];
  const k = Math.ceil(n * fraction);
  const sorted = valid.slice().sort((a, b) => (a.count < b.count ? 1 : a.count > b.count ? -1 : 0));
  const cutoff = sorted[k - 1].count;
  let end = k;
  while (end < n && sorted[end].count === cutoff) end += 1;
  return sorted.slice(0, end);
}

// IDs never cross scopes. Only directed, independently sourced relations enter this view.
function network52(records,edges){
 const map=new Map(records.map(r=>[r.id,{...r,incoming:0,outgoing:0}]));
 const seen=new Set(),links=[];
 for(const e of edges){
   const a=map.get(e.from),b=map.get(e.to),key=JSON.stringify([e.from,e.to]);
   if(!a||!b||a===b||seen.has(key))continue;
   seen.add(key);a.outgoing++;b.incoming++;links.push(e)
 }
 return {rows:[...map.values()],links}
}
function csv52(rows){
 return '\ufeff'+rows.map(line=>line.map(value=>{
   const s=String(value??'').replace(/\0/g,'');
   return '"'+(/^[\s\u200b\ufeff]*[=+@\-＝＋＠－]|^[\t\r\n]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"'
 }).join(',')).join('\r\n')
}
function quality52(d){
 const types=(d.types||'').split(';').map(s=>s.trim().toLowerCase());
 const hit=[['clinical trial protocol','研究方案'],['systematic review','系统综述'],['meta-analysis','荟萃分析'],['practice guideline','指南或共识'],['randomized controlled trial','随机对照试验'],['clinical trial','临床试验'],['cohort study','队列研究'],['cross-sectional study','横断面研究'],['case reports','病例报告'],['review','综述']].find(([k])=>types.includes(k));
 const hint=hit?.[1]||design51(d);
 return {design:hint,basis:hit?'数据库类型':hint==='设计未识别'?'待核对':'标题推断',warning:types.some(t=>/retracted publication|retraction of publication|expression of concern/.test(t))}
}
function localEdges52(records,files){
 const targets=new Map(),out=[];
 for(const d of records){
   const doi=paperID44(d.doi).toLowerCase();
   if(doi.startsWith('10.'))targets.set(doi,targets.has(doi)?null:d.id)
 }
 for(const f of files)for(const [doi,page] of Object.entries(f.refs)){
   const to=targets.get(doi);
   if(to&&to!==f.id)out.push({from:f.id,to,source:'参考文献 DOI · 第 '+page+' 页 · '+doi})
 }
 return out
}
function citationDesk52(records,seed){
 const local=records.map(r=>({...lab47.meta(r),id:r.id}));
 const dialog=$('deskDialog');
 desk.dialog('引用网络',`
 <section id="cite52">
 <div class="bar52">
 <button id="match52">匹配本库引文</button>
 <input class="grow" id="query52" maxlength="200" placeholder='公开主题词、PMID 或 DOI' aria-label="公开检索">
 <button id="lookup52" class="primary">查询 Europe PMC</button><button id="stop52" hidden>停止</button>
 <button id="back52" disabled>返回上次</button>
 </div>
 <small id="state52" role="status"></small>
 <div class="bar52">
 <select id="metric52" aria-label="点大小"><option value="incoming">图内被引</option><option value="cited">数据库被引</option></select>
 <select id="top52" aria-label="按被引筛选"><option value="0">全部排名</option><option value=".5">前 50%</option><option value=".1">前 10%</option><option value=".05">前 5%</option><option value=".01">前 1%</option><option value=".001">前 0.1%</option></select>
 <select id="design52" aria-label="研究设计"></select><select id="zone52" aria-label="期刊分区"></select>
 <select id="level52" aria-label="结局证据等级"></select>
 <label><input type="checkbox" id="linked52">仅有引线</label>
 </div>
 <div id="split52">
 <div id="plot52">
 <div class="bar52"><strong id="totals52" class="grow"></strong>
 <button id="less52" aria-label="缩小">−</button><button id="more52" aria-label="放大">＋</button><button id="fit52">复位</button></div>
 <div id="frame52"><svg id="sky52" role="group" aria-label="引文时间轴"></svg><div id="tip52" hidden></div></div>
 <small id="legend52"></small></div>
 <div id="detail52"></div></div>
 <div class="bar52"><button id="matrix52">文献表</button><button id="writers52">作者表</button><button id="compare52">评价结局</button><span class="grow"></span>
 <select id="format52" aria-label="导出内容"><option>文献</option><option>作者</option><option>引用关系</option><option>结局证据</option></select><button id="download52">导出 CSV</button></div>
 <div id="table52" hidden></div>
 </section>`);
 const root=$('cite52'),history=[];
 let current,view,selected,tab=-1,busy=false,serial=0,chosen=new Set();
 const live=()=>dialog.open&&root.isConnected;
 const note=s=>{if(live())$('state52').textContent=s};
 const query=$('query52');
 query.value=seed?.doi||seed?.pmid||'';
 const status=on=>{
   busy=on;
   for(const id of ['lookup52','match52','back52'])$(id).disabled=on||(id==='match52'&&!local.length)||(id==='back52'&&!history.length);
   $('stop52').hidden=!on
 };
 function stop(){serial++;if(live()&&busy){status(false);note('已停止后续请求，保留上次完成的结果。')}}
 dialog.addEventListener('close',stop,{once:true});
 $('stop52').onclick=stop;
 async function search(offline,input=''){
   if(busy)return;
   const token=++serial,active=()=>live()&&serial===token;
   const request=async data=>{
     if(!active())throw Error('停止');
     const out=await nativeRequest('citation52',data);
     if(!active())throw Error('停止');
     return out
   };
   status(true);
   try{
     let next;
     if(offline){
       let files=[];
       for(let i=0;i<local.length;i+=32){
         note('仅本机 · 正在核对 PDF 文末参考文献 '+i+' / '+local.length);
         files.push(...await request({kind:'local',ids:local.slice(i,i+32).map(d=>d.id)}))
       }
       const n=network52(local,localEdges52(local,files));
       next={...n,label:'本库 '+local.length+' 篇 · 可读 PDF '+files.length+' 份 · 末 12 页有明确参考文献标题，且 DOI 唯一匹配才连线。未匹配不等于没有引用。'}
     }else{
       const key=paperID44(input)||input.trim().replace(/^PMIDs*:?s*/i,'');
       if(!key)throw Error('请输入公开检索词或文献编号。');
       note('等待确认公开查询…');
       const set=await request({kind:'search',key});
       if(!set.rows.length)throw Error('未找到匹配的 MED 记录。请核对主题词、PMID 或 DOI。');
       if(set.single&&set.rows.length!==1)throw Error('匹配到多个记录，请改用 PMID。');
       const records=new Map(set.rows.map(r=>[r.id,r])),edges=[],counts=[];
       let failed=0,truncated=0;
       const seeds=[...records.keys()];
       for(const [i,id] of seeds.entries()){
         for(const kind of set.single?['references','citations']:['references']){
           const forward=kind==='references';
           for(let page=1;page<=(set.single?5:1);page++){
             note('Europe PMC · '+(forward?'参考文献':'施引文献')+' '+(i+1)+' / '+seeds.length+' · 第 '+page+' 页');
             let res;
             try{res=await request({kind,key:id,grant:set.grant,page})}
             catch(e){if(!active()||/私密|切换|退出|确认/.test(e.message))throw e;failed++;if(failed>=5)throw Error('引文服务多次失败，请稍后重试。');break}
             if(set.single&&page===1)counts.push((forward?'参考 ':'施引 ')+res.total);
             for(const paper of res.rows){
               if(!records.has(paper.id)){if(!set.single)continue;records.set(paper.id,paper)}
               edges.push({from:forward?id:paper.id,to:forward?paper.id:id,source:'Europe PMC · '+(forward?'参考表':'施引表')+' · PMID '+id})
             }
             if(res.total<=page*200)break;
             if(!set.single||page===5)truncated++
           }
         }
       }
       const label='Europe PMC · '+new Date().toLocaleDateString()+' · '+(set.single?counts.join(' / '):'命中 '+set.total+'，取前 '+seeds.length+' 篇')+' · 仅纳入可核对的 MED 记录'+(truncated?' · '+truncated+' 个列表截断':'')+(failed?' · '+failed+' 个请求失败，结果不完整':'');
       next={...network52([...records.values()],edges),label,input:key,seed:set.single?seeds[0]:null}
     }
     if(!active())return;
     history.push(current);if(history.length>6)history.shift();show(next)
   }catch(e){if(active())note(e.message+' 仍显示上次结果。')}
   finally{if(active())status(false)}
 }
 $('match52').onclick=()=>search(true);
 $('lookup52').onclick=()=>search(false,query.value);
 query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('lookup52').click()};
 $('back52').onclick=()=>{if(!busy&&history.length)show(history.pop())};
 function metric(d){
   for(const k of [d.doi,d.issn,d.eissn,d.journal])if(k){
     const r=desk.state.metrics47?.[lab47.norm(k)];
     if(r?.value)return {zone:r.quartile?.toUpperCase()||'未提供',period:r.year,impact:r.value}
   }
   return {zone:'未提供',period:'',impact:''}
 }
 const keyOf=d=>d.pmid?'pmid:'+d.pmid:identity(d);
 const assessments=()=>Object.values(desk.state.appraisal52||{}).filter(x=>Array.isArray(x?.keys));
 function decorate(){
   const levels=new Map();
   for(const a of assessments())for(const k of a.keys){if(!levels.has(k))levels.set(k,[]);levels.get(k).push(a)}
   for(const d of current.rows){
     const review=desk.state.appraisal52?.['study:'+keyOf(d)];
     Object.assign(d,quality52(d),metric(d),{grades:levels.get(keyOf(d))||[],review});
     if(review?.design){d.design=review.design;d.basis='人工核对'}
   }
   for(const [id,label,items] of [
     ['design52','研究设计',current.rows.map(d=>d.design)],
     ['zone52','期刊分区',current.rows.map(d=>d.zone)],
     ['level52','结局等级',['高','中','低','极低','未评价']]]){
     const el=$(id),value=el.value;
     el.replaceChildren(new Option(label,''),...[...new Set(items)].sort().map(x=>new Option(x,x)));
     if([...el.options].some(o=>o.value===value))el.value=value
   }
 }
 function show(data){
   current=data;selected=data.seed;chosen.clear();tab=-1;
   $('match52').disabled=!local.length;
   if(!data.initial)query.value=data.input||'';
   note(data.label);decorate();
   for(const id of ['metric52','top52','design52','zone52','level52'])$(id).selectedIndex=0;
   $('linked52').checked=!!data.links.length&&!data.input;
   status(false);render()
 }
 for(const id of ['metric52','top52','design52','zone52','level52','linked52'])$(id).onchange=render;
 function render(){
   const measure=$('metric52').value,fraction=+$('top52').value,level=$('level52').value;
   let rows=current.rows.filter(d=>
     (!$('linked52').checked||d.incoming+d.outgoing)&&
     (!$('design52').value||$('design52').value===d.design)&&
     (!$('zone52').value||$('zone52').value===d.zone)&&
     (!level||(level==='未评价'?!d.grades.length:d.grades.some(g=>g.level===level))));
   rows=rows.map(d=>({...d,count:current.initial&&measure==='incoming'?null:Number.isFinite(d[measure])?d[measure]:null}));
   if(fraction)rows=rank52(rows,fraction);
   else rows.sort((a,b)=>(b.count??-1)-(a.count??-1));
   const byID=new Map(rows.map(r=>[r.id,r]));
   view={rows,byID,links:current.links.filter(e=>byID.has(e.from)&&byID.has(e.to))};
   if(!byID.has(selected))selected=rows[0]?.id;
   $('totals52').textContent=rows.length+' / '+current.rows.length+' 篇 · '+view.links.length+' 条引用';
   $('legend52').textContent='早 → 晚　箭头指向被引文献 · 点大小按'+(measure==='incoming'?'本次完整网络被引':'Europe PMC 被引')+'相对缩放 · 空心为未知'+(fraction?' · 排名保留并列，排除未知':'');
   draw();detail();table()
 }
 function focus(id){
   selected=id;detail();$('detail52').scrollTop=0;highlight(id);
   if(tab===0)table()
 }
 let highlight=()=>{};
 function draw(){
   const svg=$('sky52'),tip=$('tip52'),frame=$('frame52');
   tip.hidden=true;
   if(current.initial || !view.rows.length){
     svg.innerHTML='<text x="50%" y="48%" text-anchor="middle" fill="var(--sub)">'+(current.initial?'匹配本库引文，或检索公开文献':'没有符合条件的记录')+'</text>';
     svg.onwheel=svg.onpointermove=svg.onpointerup=svg.onpointerdown=svg.onpointerleave=null;
     highlight=()=>{};return
   }
   const w=Math.max(frame.clientWidth,360),h=Math.max(frame.clientHeight,240);
   svg.setAttribute('viewBox','0 0 '+w+' '+h);
   const rows=view.rows,years=rows.map(paperYear).filter(Boolean),lo=Math.min(...years),hi=Math.max(...years);
   const missing=rows.length>years.length,span=w-(missing?96:60);
   const col=y=>y?30+span*(hi===lo?.5:(y-lo)/(hi-lo)):years.length?w-32:w/2;
   const max=Math.max(1,...rows.map(r=>r.count||0)),min=Math.min(...rows.map(r=>r.count||0));
   const radius=value=>3+12*((Math.log1p(value||0)-Math.log1p(min))/Math.max(.0001,Math.log1p(max)-Math.log1p(min)))**.68;
   const points=new Map(),bins=new Map(),ticks=[];
   // Place each year's papers in stable lanes. Narrow years share a collision bin.
   for(const d of rows){
     const year=paperYear(d),x=col(year),k=Math.floor(x/14);
     if(!bins.has(k))bins.set(k,[]);
     bins.get(k).push({d,x,year})
   }
   for(const items of bins.values()){
     const columns=Math.max(1,Math.ceil(items.length/Math.max(1,Math.floor((h-50)/13))));
     const n=Math.ceil(items.length/columns);
     items.forEach(({d,x,year},i)=>{
       const c=Math.floor(i/n),r=i%n;
       const y=14+(h-55)*((Math.floor((n-1)/2)+(r%2?1:-1)*Math.ceil(r/2)+.5)/n);
       const hue=year?216-189*(year-lo)/Math.max(1,hi-lo):244;
       points.set(d.id,{x:x+(c-(columns-1)/2)*Math.min(9,45/columns),y,r:radius(d.count),color:year?'hsl('+hue+' 70% 48%)':'#8794ad'})
     })
   }
   if(years.length){
     const steps=Math.min(hi-lo,Math.max(1,Math.floor(span/85)));
     for(let i=0;i<=steps;i++)ticks.push(Math.round(lo+(hi-lo)*i/(steps||1)))
   }
   if(missing)ticks.push(null);
   svg.innerHTML='<defs><marker id="arrow52" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path fill="currentColor" d="M0 0L6 3L0 6Z"/></marker></defs><g id="world52"><g>'+ticks.map(y=>'<path stroke="var(--stroke)" stroke-dasharray="3 5" d="M'+col(y)+' 9V'+(h-29)+'"/><text fill="var(--sub)" text-anchor="middle" x="'+col(y)+'" y="'+(h-9)+'">'+(y||'未知年')+'</text>').join('')+'</g><g id="lines52" fill="none" marker-end="url(#arrow52)"></g><g id="dots52"></g></g>';
   const world=$('world52'),dots=$('dots52'),lines=$('lines52');
   const make=(parent,tag)=>parent.appendChild(document.createElementNS('http://www.w3.org/2000/svg',tag));
   function path(e){
     const a=points.get(e.from),b=points.get(e.to);
     const cx=(a.x+b.x)/2+Math.min(40,(b.y-a.y)*.13),cy=(a.y+b.y)/2-(b.x-a.x)*.08;
     const t=(b.r+2)/Math.max(1,Math.hypot(b.x-cx,b.y-cy));
     e.el.setAttribute('d','M'+a.x+' '+a.y+'Q'+cx+' '+cy+' '+(b.x+(cx-b.x)*t)+' '+(b.y+(cy-b.y)*t))
   }
   const tracks=view.links.map(link=>{
     const e={...link,el:make(lines,'path')};path(e);return e
   });
   function place(p){p.el.setAttribute('cx',p.x);p.el.setAttribute('cy',p.y)}
   for(const [id,p] of points){
     p.el=make(dots,'circle');p.el.nr=id;place(p);p.el.setAttribute('r',p.r);
     p.el.setAttribute('fill',view.byID.get(id).count==null?'var(--sheet)':p.color);
     p.el.setAttribute('stroke',p.color)
   }
   let zoom=1,x=0,y=0,drag=null;
   const paint=()=>world.setAttribute('transform','translate('+x+','+y+') scale('+zoom+')');
   const scale=(factor,u=w/2,v=h/2)=>{
     const z=Math.max(.5,Math.min(16,zoom*factor));x=u-(u-x)*z/zoom;y=v-(v-y)*z/zoom;zoom=z;paint()
   };
   $('more52').onclick=()=>scale(1.4);$('less52').onclick=()=>scale(1/1.4);$('fit52').onclick=draw;
   svg.onwheel=e=>{e.preventDefault();const b=svg.getBoundingClientRect();scale(Math.exp(-e.deltaY*.002),e.clientX-b.left,e.clientY-b.top)};
   highlight=id=>{
     const near=new Set([id]);
     for(const e of tracks){
       const on=e.from===id||e.to===id;
       if(on){near.add(e.from);near.add(e.to)}
       e.el.setAttribute('stroke',on?(e.from===id?'#e38732':'#288bbd'):points.get(e.from).color);
       e.el.setAttribute('stroke-width',on?1.45:.85);
       e.el.setAttribute('opacity',on?.77:tracks.length>600?.07:.18)
     }
     for(const [k,p] of points){
       p.el.setAttribute('stroke',id===k?'var(--tone)':p.color);
       p.el.setAttribute('stroke-width',id===k?3:1.25);
       p.el.setAttribute('opacity',near.size===1||near.has(k)?1:.49)
     }
   };
   highlight(selected);
   let hovered;
   svg.onpointerdown=e=>{if(e.button!==0)return;drag={id:e.target.nr,u:e.clientX,v:e.clientY};tip.hidden=true;svg.setPointerCapture(e.pointerId)};
   svg.onpointermove=e=>{
     if(drag){
       const dx=e.clientX-drag.u,dy=e.clientY-drag.v;drag.u=e.clientX;drag.v=e.clientY;
       if(drag.id){
         const p=points.get(drag.id);p.x+=dx/zoom;p.y+=dy/zoom;place(p);
         for(const a of tracks)if(a.from===drag.id||a.to===drag.id)path(a)
       }else{x+=dx;y+=dy;paint()}
       return
     }
     const id=e.target.nr;
     if(id!==hovered){hovered=id;highlight(id||selected)}
     tip.hidden=!id;
     if(id){
       const d=view.byID.get(id),b=svg.getBoundingClientRect();
       tip.textContent=(d.year||'年份未知')+' · 图内 '+d.incoming+' · 数据库 '+(d.cited??'未知')+'\n'+(d.zh||d.title);
       tip.style.left=Math.max(2,Math.min(w-tip.offsetWidth-3,e.clientX-b.left+12))+'px';
       tip.style.top=Math.max(2,Math.min(h-tip.offsetHeight-2,e.clientY-b.top+16))+'px'
     }
   };
   svg.onpointerleave=()=>{tip.hidden=true;hovered=null;highlight(selected)};
   svg.onpointerup=()=>{if(drag?.id)focus(drag.id);drag=null};svg.onpointercancel=()=>{drag=null}
 }
 function detail(){
   const el=$('detail52'),d=view.byID.get(selected);
   if(!d){el.textContent='请放宽筛选条件。';return}
   const fields=[['图内被引',current.initial?'尚未核对':d.incoming],['数据库被引',d.cited??'未获取'],['期刊分区',d.zone+(d.period?' · '+d.period:'')],['研究设计',d.design],['偏倚风险',d.review?.bias||'未评价'],['结局等级',d.grades.map(a=>a.outcome+' · '+a.level).join('，')||'未评价']];
   el.innerHTML='<small>'+esc([d.year,d.journal].filter(Boolean).join('  ·  '))+'</small><h3>'+esc(d.zh||d.title)+'</h3><small>'+esc(d.authors||'')+'</small>'+
     (d.warning?'<p>存在撤稿或关注提示，请核查原始记录。</p>':'')+
     '<dl>'+fields.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><small>'+esc(d.basis)+' · 分区按本机 JCR 表匹配，引用量不表示研究质量。</small><div class="bar52" id="ops52"></div>';
   const ops=$('ops52');
   if(d.pmid)ops.append(desk.button('PubMed '+d.pmid,()=>nativeRequest('citation52',{kind:'pubmed',key:d.pmid})));
   else ops.append(desk.button('精读原文',()=>{dialog.close();desk.study(d)}));
   if(d.pmid||paperID44(d.doi).startsWith('10.'))ops.append(desk.button('追踪这篇',()=>{query.value=d.pmid||d.doi;search(false,query.value)}));
   const add=desk.button(chosen.has(d.id)?'移出评价':'加入评价',()=>choose(d));add.id='add52';ops.append(add);
   ops.append(desk.button('核对设计与偏倚',()=>{
     el.innerHTML='<h3>单篇核对</h3><p>'+esc(d.title)+'</p><input id="type52" maxlength="60" placeholder="研究设计，留空沿用提示"><select id="bias52"><option>未评价</option><option>低风险</option><option>有疑虑</option><option>高风险</option><option>不明确</option></select><textarea rows="4" maxlength="1500" id="basis52" placeholder="评价工具、结局、原文页码和判断依据"></textarea><div class="bar52"><button id="record52" class="primary">保存核对</button><button id="return52">返回</button></div><small id="warning52"></small>';
     $('type52').value=d.review?.design||'';$('bias52').value=d.review?.bias||'未评价';$('basis52').value=d.review?.why||'';
     $('return52').onclick=detail;
     $('record52').onclick=async()=>{
       const entry={design:$('type52').value.trim(),bias:$('bias52').value,why:$('basis52').value.trim(),date:new Date().toISOString().slice(0,10)};
       if(!entry.why){$('warning52').textContent='请记录原文依据。';return}
       try{
         await desk.patch(s=>({appraisal52:{...s.appraisal52,['study:'+keyOf(d)]:entry}}));
         if(live()){decorate();render();note('单篇核对已保存在本机。')}
       }catch(e){if(live())note(e.message)}
     }
   }));
   if(d.review){
     const p=document.createElement('details');p.innerHTML='<summary>人工核对依据</summary>'+esc(d.review.why);el.append(p)
   }
   if(d.abstract||d.zhAbs){
     const p=document.createElement('details');p.innerHTML='<summary>查看摘要</summary>'+esc(d.zhAbs||d.abstract);el.append(p)
   }
   for(const g of d.grades){
     const line=document.createElement('details');line.innerHTML='<summary>'+esc(g.outcome)+' · '+esc(g.level)+'</summary>'+esc(g.why)+'<small> · '+esc(g.date)+' · '+g.keys.length+' 篇</small>';el.append(line)
   }
   for(const [dir,title] of [['from','参考文献'],['to','施引文献']]){
     const subset=view.links.filter(l=>l[dir]===d.id);
     const group=document.createElement('details');group.open=true;group.innerHTML='<summary>'+title+' · 当前 '+subset.length+'</summary>';
     for(const edge of subset){
       const other=view.byID.get(edge[dir==='to'?'from':'to']);
       const b=desk.button((other.year||'')+' '+(other.zh||other.title),()=>focus(other.id));
       b.className='link52';b.title=edge.source;b.append(document.createElement('small'));b.lastChild.textContent=edge.source;group.append(b)
     }
     el.append(group)
   }
 }
 function choose(d){if(chosen.has(d.id))chosen.delete(d.id);else chosen.add(d.id);detail();table()}
 function assess(){
   tab=-1;table();const papers=current.rows.filter(r=>chosen.has(r.id));
   if(!papers.length){note('先在右侧或文献表中选择要共同评价的研究。');return}
   const el=$('detail52');
   el.innerHTML='<h3>结局证据评价 · '+papers.length+' 篇</h3><small>按同一研究问题、比较与结局评价整组证据。请核对每篇原文和偏倚风险。</small><input id="outcome52" placeholder="比较、结局和随访时间" maxlength="180"><select id="grade52"><option value="">选择确定性</option><option>高</option><option>中</option><option>低</option><option>极低</option></select><textarea id="why52" rows="5" maxlength="1600" placeholder="记录偏倚风险、不一致性、间接性、不精确性、发表偏倚及调整理由"></textarea><div class="bar52"><button id="apply52" class="primary">保存到本机</button><button id="cancel52">返回</button></div><small id="reason52"></small>'+papers.map(d=>'<p>'+esc(d.title)+'</p>').join('');
   $('cancel52').onclick=detail;
   $('apply52').onclick=async()=>{
     const outcome=$('outcome52').value.trim(),level=$('grade52').value,why=$('why52').value.trim();
     if(!outcome||!level||!why){$('reason52').textContent='请补全结局、等级和判断依据。';return}
     const keys=papers.map(keyOf).sort(),date=new Date().toISOString().slice(0,10);
     const record={outcome,level,why,date,keys,titles:papers.map(d=>d.title)};
     $('apply52').disabled=true;
     try{
       await desk.patch(s=>{
         const previous=s.appraisal52||{};
         const id=Object.keys(previous).find(k=>previous[k].outcome===outcome&&JSON.stringify(previous[k].keys)===JSON.stringify(keys))||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
         return {appraisal52:{...previous,[id]:record}}
       });
       if(live()){decorate();render();note('已保存在本机 · '+outcome+' · '+level)}
     }catch(e){if(live())note('未保存 · '+e.message);if($('apply52'))$('apply52').disabled=false}
   }
 }
 $('compare52').onclick=assess;
 function sheet(n){
   const rows=view.rows;
   if(n===1){
     const names=new Map();
     for(const r of rows)for(const name of new Set(String(r.authors||'').replace(/\.$/,'').split(/[,;，；]/).map(t=>t.trim()).filter(Boolean))){
       if(!names.has(name))names.set(name,[]);
       names.get(name).push(r)
     }
     return [['作者（同名未消歧）','篇数','文献标识'],...[...names].sort((a,b)=>b[1].length-a[1].length).map(([name,items])=>[name,items.length,items.map(r=>r.pmid||r.doi||r.title).join(' | ')])]
   }
   if(n===2)return [['施引题名','施引 PMID 或 DOI','被引题名','被引 PMID 或 DOI','核对来源'],...view.links.map(e=>{
     const a=view.byID.get(e.from),b=view.byID.get(e.to);return [a.title,a.pmid||a.doi,b.title,b.pmid||b.doi,e.source]
   })];
   if(n===3)return [['结局与比较','确定性（人工）','判断依据','评价日期','整组文献标识','整组文献'],...[...new Set(rows.flatMap(r=>r.grades))].map(a=>[a.outcome,a.level,a.why,a.date,a.keys.join(' | '),a.titles.join(' | ')])];
   return [['标题','年份','图内被引（筛选前）','Europe PMC 被引','分区','指标年','研究设计','判断来源','结局确定性（人工）','期刊','作者','PMID','DOI','文献类型','偏倚风险','核对依据','核对日期','数据范围','检索式'],...rows.map(d=>[
    d.title,d.year,current.initial?'':d.incoming,d.cited,d.zone,d.period,d.design,d.basis,d.grades.map(a=>a.outcome+' · '+a.level).join(' | '),d.journal,d.authors,d.pmid,d.doi,d.types,d.review?.bias,d.review?.why,d.review?.date,current.label,current.input])]
 }
 function table(){
   $('compare52').textContent='评价结局 · '+chosen.size;
   const el=$('table52');el.hidden=tab<0;
   $('matrix52').textContent=tab===0?'收起文献表':'文献表';
   $('writers52').textContent=tab===1?'收起作者表':'作者表';
   if(tab<0)return;
   const [header,...data]=sheet(tab);
   el.innerHTML='<table><thead><tr><th>选择</th>'+header.slice(0,tab?3:13).map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody></tbody></table>';
   const body=el.querySelector('tbody');
   data.forEach((fields,i)=>{
     const tr=body.insertRow(),cell=tr.insertCell();
     if(!tab){
       const d=view.rows[i],box=document.createElement('input');box.type='checkbox';box.checked=chosen.has(d.id);box.setAttribute('aria-label','加入评价 '+d.title);
       box.onchange=()=>{if(box.checked)chosen.add(d.id);else chosen.delete(d.id);$('compare52').textContent='评价结局 · '+chosen.size;detail()};cell.append(box);
       tr.onclick=e=>{if(e.target!==box){tab=-1;table();focus(d.id);draw()}}
     }
     for(const item of fields.slice(0,tab?3:13))tr.insertCell().textContent=item??'—'
   })
 }
 $('matrix52').onclick=()=>{tab=tab===0?-1:0;table();if(tab<0)draw()};
 $('writers52').onclick=()=>{tab=tab===1?-1:1;table();if(tab<0)draw()};
 $('download52').onclick=()=>save('csv',new Blob([csv52(sheet($('format52').selectedIndex))],{type:'text/csv;charset=utf-8'}));
 show({...network52(local,[]),initial:true,seed:seed?.id,label:'当前范围 · 点「匹配本库引文」只读核对 PDF，或确认后联网查询。主题相似和人工链接不计入引用。'});
}
