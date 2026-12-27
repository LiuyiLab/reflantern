// Keep the graph and its detail panel on the same subset of relationship evidence.
const {graphLens43,readingOrder43}=(()=>{
var TRACE={doi:1,co:1,shared:1,manual:1,related:1};
function keep(t,m){
  if(m==='doi')return t==='doi';
  if(m==='topic')return t==='topic';
  if(m==='trace')return TRACE[t]===1;
  return true;
}
function shallow(o){
  var c={},k;
  for(k in o)if(Object.prototype.hasOwnProperty.call(o,k))c[k]=o[k];
  return c;
}
function graphLens43(edges,mode){
  var m=(mode==='trace'||mode==='doi'||mode==='topic')?mode:'all';
  var counts={all:0,trace:0,doi:0,topic:0};
  var out=[],e,i,edge,why,seen,kept,wsum,strong,label,set,reason,t,copy;
  for(e=0;e<edges.length;e++){
    edge=edges[e];why=edge.why;
    seen={all:0,trace:0,doi:0,topic:0};
    kept=[];wsum=0;strong=false;set=false;
    for(i=0;i<why.length;i++){
      reason=why[i];t=reason.type;
      seen.all=1;
      if(t==='doi')seen.doi=1;
      if(t==='topic')seen.topic=1;
      if(TRACE[t]===1)seen.trace=1;
      if(keep(t,m)){
        kept.push(shallow(reason));
        wsum+=reason.weight;
        if(t!=='topic')strong=true;
        if(!set){label=reason.label;set=true;}
      }
    }
    counts.all+=seen.all;counts.trace+=seen.trace;counts.doi+=seen.doi;counts.topic+=seen.topic;
    if(kept.length){
      copy=shallow(edge);
      copy.why=kept;copy.weight=wsum;copy.strong=strong;copy.label=label;
      out.push(copy);
    }
  }
  return{edges:out,options:[
    {key:'all',label:'全部',count:counts.all,hint:'显示所有关系，含主题相似推测'},
    {key:'trace',label:'引用与双链',count:counts.trace,hint:'直接引用、共引、共同参考文献、手工双链和 Zotero 关联'},
    {key:'doi',label:'直接引用',count:counts.doi,hint:'已提取参考文献中的 DOI 与库内文献匹配'},
    {key:'topic',label:'主题相似',count:counts.topic,hint:'仅主题相似，不构成引用'}
  ]};
}
var RANK={'主要结果':0,'作者结论':1,'研究局限':2};
function readingOrder43(rows,order){
  var n=rows.length,out=[],i;
  if(order!=='findings'){
    for(i=0;i<n;i++)out.push(rows[i]);
    return out;
  }
  var idx=[];
  for(i=0;i<n;i++)idx.push(i);
  idx.sort(function(x,y){
    var a=rows[x].label,b=rows[y].label;
    var ra=Object.prototype.hasOwnProperty.call(RANK,a)?RANK[a]:3;
    var rb=Object.prototype.hasOwnProperty.call(RANK,b)?RANK[b]:3;
    return ra-rb||x-y;
  });
  for(i=0;i<n;i++)out.push(rows[idx[i]]);
  return out;
}
return {graphLens43,readingOrder43};
})();
// The catalogue is read-only. A paper can belong to several collections but
// occupies just one place in the overview and in the batch selection.
function groupCatalog(rows,paths,source){
 const labels=new Map(),members=new Map(),totals=new Map();
 for(const row of rows){
   const keys=new Set();
   if(row.category&&row.category!=='未分类'){
     const id='local:'+row.category;
     labels.set(id,(source==='both'&&row.ids===undefined?'本库 · ':'')+row.category);keys.add(id);
   }
   for(const key of row.groups||[])if(paths.has(key)){
     labels.set(key,(source==='both'&&row.ids===undefined?'Zotero · ':'')+paths.get(key));keys.add(key);
   }
   if(!keys.size){labels.set('none','未分类');keys.add('none')}
   members.set(row.id,[...keys]);
   for(const key of keys)totals.set(key,(totals.get(key)||0)+1);
 }
 const order=[...labels.keys()].sort((a,b)=>totals.get(b)-totals.get(a)||labels.get(a).localeCompare(labels.get(b),'zh'));
 const colors=new Map(),palette=['#5268db','#09988c','#e88127','#9961d1','#de5378','#168ccb','#91a331','#b85b3a','#149fba','#c75acc','#517653','#b48727'];
 const customColors=(typeof desk!=='undefined'&&desk.state?.folderColors65)||null;
 let i=0;
 for(const k of order){
   if(k==='none'){colors.set(k,'#8895a9');continue}
   const shortName=(labels.get(k)||'').split(' / ').pop();
   const picked=customColors?.[shortName];
   colors.set(k,picked||palette[i]||'hsl('+Math.round(i*137.508%360)+', '+(48+i%3*7)+'%, '+(42+i%4*6)+'%)');i++;
 }
 return {labels,members,order,colors,totals};
}
// Only use bibliographies already extracted into the current workspace. No lookups.
function bibliography(rows,extracted,add){
 if(!extracted?.size)return;
 const target=new Map(),sources=new Map(),cites=new Map();
 rows.forEach((d,i)=>{if(d.doi)target.set(identity(d).slice(4),i)});
 rows.forEach((row,i)=>{
   const doc=extracted.get(row.id);
   if(!doc)return;
   const hits=new Set();
   for(const [doi,ref] of profile(doc).references){
     const j=target.get(doi);
     if(j===i)continue;
     if(!sources.has(doi))sources.set(doi,[]);
     sources.get(doi).push(i);
     if(j===undefined)continue;
     add(i,j,{type:'doi',label:doi,part:ref.index,from:i,to:j,weight:9});
     hits.add(j);
   }
   if(hits.size)cites.set(i,[...hits]);
 });
 // Shared references and co-citations describe different relationships.
 // Keep the evidence, but cap the number of secondary links per paper.
 const links=new Map();
 function pair(ids,type,proof){
   for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++){
     const i=Math.min(ids[a],ids[b]),j=Math.max(ids[a],ids[b]),key=i*rows.length+j;
     if(!links.has(key))links.set(key,{i,j,shared:[],co:[]});
     links.get(key)[type].push(proof);
   }
 }
 for(const [doi,ids] of sources)if(ids.length>1)pair(ids,'shared',doi);
 for(const [i,ids] of cites)if(ids.length<=48)pair(ids,'co',i);
 const counts=new Uint16Array(rows.length);
 for(const {i,j,shared,co} of [...links.values()].sort((a,b)=>(b.shared.length+b.co.length)-(a.shared.length+a.co.length))){
   if(counts[i]>=6||counts[j]>=6)continue;
   counts[i]++;counts[j]++;
   if(shared.length)add(i,j,{type:'shared',label:'共同参考文献 '+shared.length+' 篇',proof:shared.slice(0,3).join('、'),weight:3+Math.log2(shared.length)});
   if(co.length)add(i,j,{type:'co',label:'共同被引 '+co.length+' 次',proof:co.slice(0,2).map(k=>rows[k].title).join('、'),weight:3+Math.log2(co.length)});
 }
}
// Midranks keep very large hubs from flattening differences across the rest of the map.
function rank51(values){
 if(!Array.isArray(values))return [];
 const out=values.map(()=>0),ids=values.map((_,i)=>i).filter(i=>Number.isFinite(values[i])&&values[i]>0);
 ids.sort((i,j)=>values[i]-values[j]);
 for(let i=0;i<ids.length;){
   let j=i+1;
   while(j<ids.length&&values[ids[j]]===values[ids[i]])j++;
   const mid=ids.length===1 ? .5 : (i+j-1)/(2*(ids.length-1));
   for(;i<j;i++)out[ids[i]]=mid
 }
 return out
}
function design51(d){
 // Only title signals. Never treat a citation in the introduction as the study design.
 const t=[d.title,d.aliasTitle].join(' ').normalize('NFKC').replace(/[_\s]+/g,' ');
 for(const [name,re] of [
   ['研究方案',/\bprotocol\b|研究方案/i],
   ['指南或共识',/\b(?:guidelines?|consensus)\b|共识|实践指南|诊疗指南/i],
   ['系统综述',/systematic review|系统综述|系统评价/i],
   ['荟萃分析',/meta[ -]?analys|meta[ -]?分析|荟萃分析/i],
   ['综述',/综述|文献回顾|\breview\b/i],
   ['随机对照试验',/randomi[sz]ed.{0,34}(?:trial|controlled)|\bRCT\b|随机对照/i],
   ['队列研究',/cohort study|队列研究/i],
   ['病例对照',/case[- ]control|病例对照/i],
   ['横断面研究',/cross[- ]sectional|横断面/i],
   ['病例报告',/case report|病例报告|个案报告/i],
   ['动物研究',/\b(?:mice|rats?|murine)\b|小鼠|大鼠/i]
 ])if(re.test(t))return name;
 return '设计未识别'
}
function edge51(e){
 // A relative visual weight, not a probability. Preserve room for stronger evidence.
 return Math.min(1,Math.max(0,e.weight/9)**.78)
}
function strength51(e){return edge51(e)>=.57?'强':edge51(e)>=.29?'中':'弱'}
function note51(d){
 return [design51(d),d.rate?'我的评分 '+d.rate+'/5':'未评分',d.star?'已收藏':''].filter(Boolean).join(' · ')
}
function size51(nodes,edges,mode){
 for(const a of nodes)a.mass51=0;
 for(const e of edges){
   const v=.18+edge51(e);
   e.a.mass51+=v;e.b.mass51+=v
 }
 const scores=rank51(nodes.map(a=>a.mass51));
 nodes.forEach((a,i)=>{
   const rating=Math.min(5,Math.max(0,Number(a.d.rate)||0));
   a.scale51=mode==='rating'?rating/5:(a.mass51 ? .1+.9*scores[i] : 0)
 })
}
function overviewEdges(rows,index,pairs,extracted){
 const byId=new Map(),byKey=new Map(),edges=new Map();
 rows.forEach((r,i)=>{byId.set(r.id,i);for(const k of [r.key,r.aliasKey,...(r.aliases||[])])if(k)byKey.set(k,i)});
 function add(i,j,reason){
   if(i==null||j==null||i===j)return;
   const key=Math.min(i,j)*rows.length+Math.max(i,j);
   if(!edges.has(key))edges.set(key,{i,j,strong:false,weight:0,why:[]});
   const edge=edges.get(key);
   if(edge.why.some(r=>r.type===reason.type&&r.from===reason.from))return;
   edge.why.push(reason);edge.label??=reason.label;
   edge.strong||=reason.type!=='topic';
   edge.weight+=reason.weight;
 }
 for(const [a,b] of pairs||[])add(byId.get(a),byId.get(b),{type:'manual',label:'手工双链',weight:7});
 rows.forEach((r,i)=>{for(const k of r.related||[])add(i,byKey.get(k),{type:'related',label:'Zotero 关联',weight:6})});
 bibliography(rows,extracted,add);
 const generic=/^(current|future|progress|prospects?|perspectives?|recent|advances?|advancements?|trends?|challenges?|new|applications?|improve|improving|improvement|comparison|different|versus|population|china|chinese|clinical|single|double|blind|controlled|prospective|retrospective|group|intervention|pilot|feasibility|efficacy|association|relationships?|systematic|evidence|assessment|introduction|how|what|role|risk|factors|through|between|under|into|their|its|are|not|our|their|and|has|been|was|all|but|who|one|two|three|综述|进展|现状|展望|前景|未来|最新|中国|指南|共识|专家|探讨|对策|问题|通过|干预|效果|中的|及其|对于|中应|研究|文献|基于|意义|临床|机制|康复|训练|review|randomized|controlled|trial|clinical|treatment|among|meta-analysis|based|their|this|can|are|effect|outcomes|patients|systematic|use|after|from|randomised|case|patient|with|into|impact|using|during|随机对照试验|疗效|观察|对照|随机|影响|效果|相关|应用|评价|比较|进展|探讨|综述|作用|不同|相关性|the|and)$/i;
 rows.forEach((r,i)=>{
   const scores=new Map(),terms=[];
   for(const [word,kind] of index.rows.get(r.id)||[]){
     const ids=index.postings.get(word);
     if(kind==='分类'||generic.test(word)||ids.length<2||ids.length>Math.min(128,Math.max(16,index.rows.size*.14)))continue;
     const boost=kind==='题名'?1.35:kind==='开头'?.52:1;
     terms.push({word,ids,w:boost*(.45+Math.log(index.rows.size/ids.length)/Math.log(Math.max(3,index.rows.size)))});
   }
   terms.sort((a,b)=>b.w-a.w);
   for(const t of terms.slice(0,12))for(const id of t.ids){
     const j=byId.get(id);if(j==null||i===j)continue;
     const m=scores.get(j);
     if(m){m.score+=t.w*(index.rows.get(rows[j].id)?.get(t.word)==='开头'?.55:1);if(m.words.length<4)m.words.push(t.word)}
     else scores.set(j,{score:t.w,words:[t.word]});
   }
   // Prefer informative matches; deterministic tie breaking avoids giant hubs on identical titles.
   const best=[...scores].sort(([a,u],[b,v])=>v.score-u.score||(a-i+rows.length)%rows.length-(b-i+rows.length)%rows.length);
   for(const [j,m] of best.slice(0,2)){
     add(i,j,{type:'topic',label:m.words.join('、'),weight:7*m.score/(m.score+4)});
   }
 });
 return [...edges.values()];
}
function paperYear(d){
 const maxY=new Date().getFullYear()+1;
 const pick=s=>{
   const all=String(s||'').matchAll(/(?:^|\D)((?:1[5-9]|20)\d\d)(?!\d)/g);
   for(const m of all){const y=Number(m[1]);if(y>=1500&&y<=maxY)return y}
   return null;
 };
 const direct=pick(d.year)||pick(d.dateLabel55);
 if(direct)return direct;
 const t=String(d.aliasTitle||d.title||'');
 const structured=t.match(/\s[-–—－]\s*((?:19[5-9]\d|20[0-2]\d))\s*[-–—－]\s/)
   || t.match(/[（(]\s*((?:19[5-9]\d|20[0-2]\d))\s*(?:年|版)?\s*[）)]/);
 if(structured){const y=Number(structured[1]);if(y<=maxY)return y}
 return null;
}
function paperName(d){
 const first=(d.authors||'').split(/[,;，；]/)[0].trim();
 return clip(first?first.split(/\s+/).pop():d.title,12)+(paperYear(d)?'  '+paperYear(d):'');
}
function graphReason(e,origin){
 return e.why.map(r=>r.type==='doi'?(r.from===origin?'中心文献引用此篇':'此篇引用中心文献')+' · DOI '+r.label:
   r.type==='topic'?'共同主题 · '+r.label:r.label).join('  /  ');
}
function graphNodes(rows,edges,members,key){
 const nodes=rows.map((d,i)=>({d,i,degree:0,year:paperYear(d),group:key==='all'?members.get(d.id)[0]:key,adj:[]}));
 for(const e of edges)for(const i of [e.i,e.j]){nodes[i].degree++;nodes[i].adj.push(e)}
 for(const n of nodes)n.adj.sort((a,b)=>b.weight-a.weight);
 return nodes;
}
const across=(e,i)=>e.i===i?e.j:e.i;
function expandMap(nodes,seed,depth,scope){
 const ids=new Set([seed.i]);
 let layer=[seed.i];
 for(let step=0;step<depth;step++){
   const next=[];
   for(const i of layer)for(const e of nodes[i].adj){
     const j=across(e,i);
     if(scope.has(j)&&!ids.has(j)){next.push(j);ids.add(j)}
   }
   layer=next;
 }
 return ids;
}
// Sparse spring layout. A grid limits repulsion to nearby points. Classification only
// affects color; positioning follows weighted links. Freeze before accepting input.
function arrangeNetwork(nodes,edges,w,h,center,layout,mode='links'){
 const n=nodes.length;
 if(!n)return null;
 const unit=Math.max(4,Math.min(52,Math.sqrt(w*h/n)*.77));
 const r=Math.max(1.45,Math.min(5.5,unit*.175));
 size51(nodes,edges,mode);
 let max=1;
 for(const a of nodes)max=Math.max(max,a.degree);
 const timeline=layout==='time';
 const dated=nodes.map(a=>a.year).filter(Boolean);
 let axis=null;
 if(timeline){
   const lo=dated.length?Math.min(...dated):0,hi=dated.length?Math.max(...dated):0;
   const counts=new Map(),positions=new Map(),tolerance=new Map();
   for(const year of dated)counts.set(year,1+(counts.get(year)||0));
   const years=[...counts.keys()].sort((a,b)=>a-b);
   const weight=year=>1+Math.pow(counts.get(year),.73);
   const start=14,end=w-(dated.length<n?69:14);
   const unit=(end-start)/years.reduce((sum,year)=>sum+weight(year),0);
   let cursor=start;
   for(const year of years){
     const width=weight(year)*unit;
     positions.set(year,cursor+width/2);tolerance.set(year,width*.45);cursor+=width;
   }
   axis={lo,hi,positions,tolerance,unknown:dated.length<n,top:24,bottom:h-44,max};
 }
 if(layout==='groups')placeGroups(nodes,w,h);
 const hash=i=>{const a=Math.sin((i+1)*12.9898)*43758.5453;return a-Math.floor(a)};
 nodes.forEach((a,i)=>{
   const t=2.39996323*i,k=.43*Math.sqrt((i+.5)/n);
   a.r=Math.max(1.25,r*(.58+1.94*a.scale51**1.72));
   if(a===center)a.r=Math.max(a.r,6);
   a.dx=a.dy=0;
   if(timeline){
     const {top,bottom}=axis;
     a.baseX=a.year?axis.positions.get(a.year):w-32;
     a.baseY=bottom-(bottom-top)*Math.sqrt(a.degree/max);
     a.x=a.baseX+(hash(i)-.5)*(axis.tolerance.get(a.year)||18)*1.9;a.y=a.baseY+(hash(i*3)-.5)*12;
   }else if(layout!=='groups'){
     a.x=w*(.5+k*Math.cos(t));a.y=h*(.5+k*Math.sin(t));
     if(a===center){a.x=w/2;a.y=h/2}
   }
 });
 if(layout==='groups')return;
 const rounds=timeline?13:n>3500?10:n>1300?22:48;
 const size=unit*(timeline?1:1.85),stride=Math.ceil(w/size)+4;
 const cells=new Map();
 for(let step=0;step<rounds;step++){
   const heat=1-step/rounds;
   cells.clear();
   for(const a of nodes){
     a.dx=(timeline?a.baseX-a.x:w/2-a.x)*(timeline?.015:.004);
     a.dy=(timeline?a.baseY-a.y:h/2-a.y)*(timeline?.1:.006);
     const cell=Math.floor(a.x/size)+Math.floor(a.y/size)*stride;
     for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
       let b=cells.get(cell+u+v*stride),count=0;
       while(b&&count++<20){
         const dx=a.x-b.x||.025,dy=a.y-b.y||.025,dist=Math.sqrt(dx*dx+dy*dy);
         const gap=a.r+b.r+1.6;
         if(dist<gap||(!timeline&&dist<size)){
           const f=(dist<gap?(gap-dist)*.44:0)+(timeline?0:Math.max(0,size-dist)*.082);
           const x=dx/dist*f,y=dy/dist*f;
           a.dx+=x;a.dy+=y;b.dx-=x;b.dy-=y;
         }
         b=b.next;
       }
     }
     a.next=cells.get(cell);cells.set(cell,a);
   }
   if(!timeline)for(const e of edges){
     const a=e.a,b=e.b,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
     const pull=edge51(e),target=Math.max(a.r+b.r+4,unit*(.68+3.7*(1-pull)**2));
     const f=(len-target)*(.042+.235*pull)*(.5+heat*.6)/len;
     const da=Math.sqrt(a.degree),db=Math.sqrt(b.degree);
     a.dx+=dx*f/da;a.dy+=dy*f/da;b.dx-=dx*f/db;b.dy-=dy*f/db;
   }
   const move=(.25+heat)*unit*.6;
   for(const a of nodes){
     if(!timeline&&a===center)continue;
     const pad=a.r+6;
     a.x=Math.min(w-pad,Math.max(pad,a.x+Math.max(-move,Math.min(move,a.dx))));
     a.y=Math.min(h-(timeline?31:pad),Math.max(pad,a.y+Math.max(-move,Math.min(move,a.dy))));
     if(timeline){
       const tolerance=axis.tolerance.get(a.year)||18;
       a.x=Math.min(a.baseX+tolerance,Math.max(a.baseX-tolerance,a.x));
     }
   }
 }
 if(!timeline&&n>1){
   for(const coord of ['x','y']){
     const dim=coord==='x'?w:h,values=nodes.map(a=>a[coord]),low=Math.min(...values),high=Math.max(...values);
     const mid=center?dim/2:(low+high)/2,extent=Math.max(high-mid,mid-low);
     const scale=Math.min(center?2:2.5,(dim/2-18)/Math.max(1,extent));
     for(const a of nodes)a[coord]=dim/2+(a[coord]-mid)*scale;
   }
 }
 for(const a of nodes)delete a.next;
 return axis;
}

// Bisect by group weight, then use a sunflower spiral to keep even tiny groups visible.
function placeGroups(nodes,w,h){
 const groups=new Map();
 for(const n of nodes){
   if(!groups.has(n.group))groups.set(n.group,[]);
   groups.get(n.group).push(n);
 }
 const packs=[...groups.values()].sort((a,b)=>b.length-a.length).map(g=>({g,weight:g.length**.78+1}));
 function layout(arr,x,y,width,height){
   if(!arr.length)return;
   if(arr.length===1){
     const group=arr[0].g,header=height>=60?28:0;
     group.sort((a,b)=>b.degree-a.degree);
     group.forEach((n,i)=>{
       const t=i*2.39996323, r=.46*Math.sqrt(i/group.length);
       n.x=x+width*(.5+Math.cos(t)*r);n.y=y+header+(height-header)*(.5+Math.sin(t)*r);
       n.topicX=x+width/2;n.topicY=header?y+1:null;
       n.r=Math.min(6,Math.max(1,.185*Math.sqrt(width*height/group.length)))*(1+Math.min(.28,n.degree*.025));
     });return;
   }
   const total=arr.reduce((s,a)=>s+a.weight,0);
   let part=arr[0].weight,k=1;
   while(k<arr.length-1&&part+arr[k].weight/2<total/2)part+=arr[k++].weight;
   const a=arr.slice(0,k),b=arr.slice(k),f=part/total;
   if(width>height){layout(a,x,y,width*f,height);layout(b,x+width*f,y,width*(1-f),height)}
   else{layout(a,x,y,width,height*f);layout(b,x,y+height*f,width,height*(1-f))}
 }
 layout(packs,9,9,w-18,h-18);
}
function legendCounts(rows,members,key){
 const freq=new Map();
 for(const row of rows)for(const k of members.get(row.id)){
   if(key==='all'||key===k)freq.set(k,(freq.get(k)||0)+1);
 }
 return freq;
}
let sizing51='links',dense51=false;
let overviewSession=null,onlyChecked=false,graphLayout='network',trail=[],expandSeeds=false;
function stopOverview(){
 overviewSession?.stop();
 overviewSession=null;
}
function resetExploration(){
 trail=[];expandSeeds=false;
}
function overview(){
 if(typeof initial!=='undefined'&&initial==='desk'&&desk.reading){
   stopOverview();oneDesk.readingQueue();return
 }
 const root=$('work'),key=$('collection').value||'all';
 if(!checked.size){onlyChecked=false;expandSeeds=false}
 const matchScope56=initial==='desk'&&focus56.selected.length?focus56.scope():()=>true;
 const candidates=onlyChecked?list.filter(r=>checked.has(r.id)&&matchScope56(r)&&(!key||key==='all'||!focus56.selected.length||groups.members.get(r.id)?.includes(key))):visible;
 const rows=candidates.filter(d=>!d.graphSkip50);
 const skipped50=candidates.length-rows.length;
 if(overviewSession?.same(rows,key,onlyChecked)){overviewSession.syncChecks();return}
 stopOverview();
 if(!list.length){welcome();return}
 const checkedView=onlyChecked;
 root.innerHTML=`<section class="net">
 <div class="netBar"><div class="netTitle"><h2>文献库</h2><small id="netStats"></small><div id="statusLights69" class="lights69" title="模型与 API 连接状态 · 点击管理，调用时灯会闪动"></div></div>
 <div class="mapTools51"><button id="citeOpen52" class="primary">引用网络</button><select id="size51" aria-label="点大小" title="关联度按当前图内连线数量及强度计算，不能代表论文质量。我的评分来自手动打分。"><option value="links">点大小 · 关联度</option><option value="rating">点大小 · 我的评分</option></select><button id="strong51" title="只显示强关联及两端的文献">只看强关联</button>
 <div class="netModes"><button data-mode="network">关联图</button><button data-mode="time">时间轴</button><button data-mode="groups">分类</button><button data-mode="library" id="homeLibrary60">全文库</button></div></div></div>
 <div class="netControls"><button class="tiny" id="netSubset" hidden></button><button class="tiny" id="netGrow" hidden>拓展关联</button><button class="tiny" id="netBack" hidden>← 上一步</button><button class="tiny" id="netAll" hidden>总览</button>
 <span id="netHint" class="grow"></span>
 <button id="zoomOut" aria-label="缩小">−</button><button id="fitNet">复位</button><button id="zoomIn" aria-label="放大">＋</button></div>
 <div id="netArea"><canvas id="netCanvas" role="img" aria-label="文献图谱，点击节点查看关联依据"></canvas>
 <div hidden id="netTip"></div><div id="netEmpty" hidden>没有匹配的文献</div></div>
 <section id="zotLib60" hidden></section>
 <div id="netDetail" hidden></div>
 <div id="legend" aria-label="按分类筛选"></div>
 <small class="netNote"><i></i>主题相似　<i class="violet"></i>已建关联　<i class="gold"></i>直接引用　<i class="shared43"></i>共引或共同参考　<span id="key51"></span></small>
 </section>`;
 const subset=$('netSubset'),area=$('netArea'),canvas=$('netCanvas'),tip=$('netTip'),ctx=canvas.getContext('2d'),detail=$('netDetail');
 const labels=groups.labels,colors=groups.colors,members=groups.members;
 const data=checkedView?list.filter(d=>!d.graphSkip50):rows;
 let originalEdges=null,graphReady69=false;
 let edges=[],all=[],byId=new Map(),lens='all',lensOptions=[];
 const lensBar=document.createElement('div');
 lensBar.id='lens43';lensBar.setAttribute('role','group');lensBar.setAttribute('aria-label','按关联依据筛选');
 if(initial==='desk')$('netHint').before(lensBar);
 function ensureGraph69(){
   if(graphReady69)return;
   graphReady69=true;
   originalEdges=data.length>1?overviewEdges(data,directory??=directoryIndex(list),config.links,docs):[];
   setLens(lens);
 }
 function setLens(value){
   lens=value;
   if(!graphReady69)return;
   if(lensBar.children.length){
     for(const b of lensBar.children)b.setAttribute('aria-pressed',String(lens===b.dataset.lens))
   }
   const model=graphLens43(originalEdges||[],lens);
   edges=dense51?model.edges.filter(e=>strength51(e)==='强'):model.edges;lensOptions=model.options;
   all=graphNodes(data,edges,members,checkedView?'all':key);
   for(const e of edges){
     e.a=all[e.i];e.b=all[e.j];
     e.kind=e.why.some(r=>r.type==='doi')?'doi':e.why.some(r=>r.type==='co'||r.type==='shared')?'shared':e.strong?'linked':'topic';
   }
   byId=new Map(all.map(a=>[a.d.id,a]));
   if(!lensBar.isConnected||lensBar.children.length)return;
   for(const opt of model.options){
     const b=document.createElement('button');
     b.type='button';b.dataset.lens=opt.key;b.textContent=opt.label;
     b.title=opt.hint;b.setAttribute('aria-pressed',String(lens===opt.key));
     b.onclick=()=>{
       if(lens===opt.key)return;
       setLens(opt.key);depth=1;filterYear='all';refresh()
     };
     lensBar.append(b)
   }
 }
 if(graphLayout!=='library'||initial!=='desk')ensureGraph69();
 if(initial==='desk')mapHome53.attach(root);
 let topicsOnCanvas=[],paperLabels=[],w=0,h=0,z=1,x=0,y=0,hover=null,link51=null,highlight='',drag=null,frame=0,ratio=1,axis=null;
 let nodes=[],lines=[],center=null,depth=1,buttons=[],picks=[],ordered=[],scope=new Set(),filterYear='all';
 const dark=matchMedia('(prefers-color-scheme: dark)');
 // The first click must not move the node before the second can land.
 const interval=Number('__DOUBLE_CLICK_MS__')||400;
 let pending=null;
 function cancelClick(){if(pending)clearTimeout(pending.timer);pending=null}
 function activatePaper(d,e){
   if(initial!=='desk'||e.detail===0&&e.type==='click')return focus(d.id);
   const click={id:d.id,x:e.clientX,y:e.clientY,time:performance.now()};
   const twice=pair54(pending,click,interval);
   cancelClick();
   if(twice){openPaper(d);return}
   pending={...click,timer:setTimeout(()=>{
     pending=null;
     if(area.isConnected&&tab==='overview'&&!working&&!document.querySelector('dialog[open]'))focus(d.id)
   },interval)}
 }
 function focus(id,push=true){
   if(!byId.has(id))return;
   if(initial==='desk'&&graphLayout==='groups')graphLayout='network';
   if(push&&trail.at(-1)!==id){trail.push(id);if(trail.length>60)trail.shift()}
   depth=1;filterYear='all';refresh();
 }
 function home(){trail=[];depth=1;refresh()}
 $('netAll').onclick=home;
 $('netBack').onclick=()=>{trail.pop();depth=1;filterYear='all';refresh()};
 subset.onclick=()=>{resetExploration();onlyChecked=!onlyChecked;overview()};
 $('netGrow').onclick=()=>{
   if(center){depth=3-depth;refresh()}
   else{expandSeeds=!expandSeeds;refresh()}
 };
 const modes=[...root.querySelectorAll('[data-mode]')];
 if(initial==='desk'){
   const g=modes.find(b=>b.dataset.mode==='groups'),libBtn=$('homeLibrary60');
   g.parentElement.prepend(g);
   if(libBtn)g.parentElement.prepend(libBtn);
   canvas.setAttribute('aria-label','点击分类展开关系网，单击文献查看关联，双击文献精读');
 }else{
   const libBtn=$('homeLibrary60');if(libBtn)libBtn.hidden=true;
 }
 let libFilter60='all',libSort60='year',libDesc60=true,libSelected60='',libLimit60=120,hideSuspect62=false,previewTransSeq62=0;
 let onlineState65={query:'',enQuery:'',lang:'both',loading:false,error:'',rows:null};
 const zhEnGlossary65=[
   ['脊髓损伤','spinal cord injury'],['脑卒中','stroke'],['中风','stroke'],['偏瘫','hemiplegia'],
   ['肩袖','rotator cuff'],['肌腱病','tendinopathy'],['骨关节炎','osteoarthritis'],['半月板','meniscus'],
   ['前交叉韧带','anterior cruciate ligament'],['腰痛','low back pain'],['下腰痛','low back pain'],['颈痛','neck pain'],
   ['脊柱侧弯','scoliosis'],['骨质疏松','osteoporosis'],['骨折','fracture'],['关节置换','arthroplasty'],
   ['脑机接口','brain-computer interface'],['经颅磁刺激','transcranial magnetic stimulation'],
   ['经颅直流电刺激','transcranial direct current stimulation'],['功能性电刺激','functional electrical stimulation'],
   ['神经调控','neuromodulation'],['外骨骼','exoskeleton'],['康复机器人','rehabilitation robot'],
   ['神经病理性疼痛','neuropathic pain'],['慢性疼痛','chronic pain'],['疼痛','pain'],
   ['步态','gait'],['平衡训练','balance training'],['平衡','balance'],['步行','walking'],
   ['肥胖','obesity'],['减重','weight loss'],['体重管理','weight management'],['糖尿病','diabetes'],
   ['肌少症','sarcopenia'],['运动处方','exercise prescription'],['运动干预','exercise intervention'],
   ['运动训练','exercise training'],['吞咽障碍','dysphagia'],['失语症','aphasia'],
   ['帕金森','Parkinson disease'],['阿尔茨海默','Alzheimer disease'],['脑瘫','cerebral palsy'],
   ['心肺康复','cardiopulmonary rehabilitation'],['肺康复','pulmonary rehabilitation'],['膈肌','diaphragm'],
   ['肿瘤康复','cancer rehabilitation'],['睡眠','sleep'],['认知障碍','cognitive impairment'],
   ['随机对照试验','randomized controlled trial'],['系统综述','systematic review'],['荟萃分析','meta-analysis'],
   ['人工智能','artificial intelligence'],['机器学习','machine learning'],['深度学习','deep learning'],
   ['康复','rehabilitation'],['物理治疗','physical therapy'],['作业治疗','occupational therapy']
 ];
 async function resolveEnQuery65(q){
   if(!/[\u3400-\u9fff]/.test(q))return q;
   let out=q;
   for(const [zh,en] of zhEnGlossary65)if(out.includes(zh))out=out.split(zh).join(' '+en+' ');
   const leftover=/[\u3400-\u9fff]/.test(out);
   if(leftover&&typeof readingLocal!=='undefined'&&readingLocal.enabled()){
     try{
       const tr=await nativeRequest('searchTranslate83',{query:q});
       if(tr&&!/[\u3400-\u9fff]/.test(tr))return tr.replace(/^["'`]+|["'`]+$/g,'').trim();
     }catch{}
   }
   return out.replace(/[\u3400-\u9fff]+/g,' ').replace(/\s+/g,' ').trim();
 }
 const zotAllCols61=[
   {key:'authors',label:'作者',def:true,cls:'zotColAuthor',w:125},
   {key:'year',label:'年份',def:true,cls:'zotColYear',w:58},
   {key:'journal',label:'期刊',def:true,cls:'zotColJournal',w:140},
   {key:'if',label:'IF',def:true,cls:'zotColIF',w:60},
   {key:'quartile',label:'分区',def:true,cls:'zotColQ',w:56},
   {key:'cat',label:'分类',def:true,cls:'zotColCat',w:96},
   {key:'rate',label:'评分',def:true,cls:'zotColRate',w:90},
   {key:'design',label:'研究设计',def:false,cls:'zotColCat',w:96},
   {key:'added',label:'添加日期',def:false,cls:'zotColDate',w:94},
   {key:'read',label:'最近阅读',def:false,cls:'zotColDate',w:94},
   {key:'doi',label:'DOI',def:false,cls:'zotColDoi',w:140},
   {key:'source',label:'来源',def:false,cls:'zotColSrc',w:72},
   {key:'tags',label:'标签',def:false,cls:'zotColCat',w:110},
   {key:'file',label:'原文件名',def:false,cls:'zotColDoi',w:150}
 ];
 const thumbSVG61='<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="currentColor"><path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.3l1-4.6.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 6.59 7.59C6.22 7.95 6 8.45 6 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>';
 function fmtDate61(ts){
   if(!ts||!Number.isFinite(Number(ts)))return '';
   const n=Number(ts);
   const ms=n<1e11?n*1000:n;
   const dt=new Date(ms);
   if(Number.isNaN(dt.getTime()))return '';
   return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
 }
 function parseFileTitle63(raw){
   const s=String(raw||'').trim();
   const noExt=s.replace(/\.(?:pdf|docx?|pptx?|xlsx?|txt|md)$/i,'').trim();
   // Pattern 1: "Author 等。 - 2019 - Title" / "Wilson 和 Fehlings - 2011 - Title" / "Smith et al. - 2020 - Title"
   const m1=noExt.match(/^(.{2,42}?)\s*[-–—－]\s*((?:19[5-9]\d|20[0-2]\d))\s*[-–—－]\s*(.+)$/);
   if(m1&&!/^(?:19|20)\d\d/.test(m1[1])){
     const auth=m1[1].replace(/[。．.]+$/,'').replace(/\s+和\s+/,' & ').trim();
     return {cleanTitle:m1[3].trim(),authors:auth,year:m1[2]};
   }
   // Pattern 2: "Author 等。 - Title" (no year)
   const m2=noExt.match(/^([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s.&和]{1,36}?(?:等[。．.]?|et\s+al\.?))\s*[-–—－]\s*(.+)$/i);
   if(m2){
     const auth=m2[1].replace(/[。．.]+$/,'').replace(/\s+和\s+/,' & ').trim();
     return {cleanTitle:m2[2].trim(),authors:auth,year:''};
   }
   // Pattern 3: "2025-03-12 － Title" or "2024 - Title"
   const m3=noExt.match(/^((?:19[5-9]\d|20[0-2]\d))(?:-\d{2}-\d{2})?\s*[-–—－_]\s*(.+)$/);
   if(m3)return {cleanTitle:m3[2].trim(),authors:'',year:m3[1]};
   return {cleanTitle:noExt||s,authors:'',year:''};
 }
 function extractMeta61(d){
   const m=typeof lab47!=='undefined'?lab47.meta(d):d;
   const sample=String(d.sample||d.abstract||'');
   const rawTitle=String(d.aliasTitle||d.title||'').trim();
   const parsed=d.aliasTitle?{cleanTitle:rawTitle,year:'',authors:''}:parseFileTitle63(rawTitle);
   const maxYear=new Date().getFullYear();
   let year=paperYear(d)||m.year||parsed.year||'';
   if(Number(String(year).slice(0,4))>maxYear)year='';
   if(!year){
     const titleYm=rawTitle.match(/(?:^|[\s（(\-_])((?:19[5-9]\d|20[0-2]\d))(?:年|版|[）)\s\-_.]|$)/);
     if(titleYm&&Number(titleYm[1])<=maxYear)year=titleYm[1];
   }
   if(!year&&sample){
     const pubYm=sample.slice(0,900).match(/(?:Published|Accepted|©|Copyright|出版|发表|收稿)\D{0,18}((?:19[5-9]\d|20[0-2]\d))\b/i)
       || sample.slice(0,600).match(/\b((?:19[5-9]\d|20[0-2]\d))\s*[;；]\s*\d+/);
     if(pubYm&&Number(pubYm[1])<=maxYear)year=pubYm[1];
   }
   let authors=String(d.authors||m.authors||parsed.authors||'').trim();
   if(!authors&&sample){
     const am=sample.slice(0,700).match(/(?:^|\n)\s*(?:Authors?|作者)\s*[:：]\s*([^\n]{2,70})/i)
       || sample.slice(0,500).match(/\b([A-Z][a-zA-Z\-]{1,18}(?:\s+[A-Z]\.?){0,2}\s+et\s+al\.?)/);
     if(am&&!/@|university|hospital|college|department|大学|医院|学院|探索|预防|诊疗|发生|发展|治疗|患者/i.test(am[1]))authors=am[1].trim();
   }
   let doi=String(d.doi||m.doi||'').trim();
   if(!doi&&sample){
     const dm=sample.slice(0,900).match(/\b(10\.\d{4,9}\/[^\s,;)\]]+)/);
     if(dm)doi=dm[1].replace(/\.$/,'');
   }
   let journal=String(d.journal||m.journal||'').trim();
   if(!journal&&doi){
     const dl=doi.toLowerCase();
     const doiMap=[
       ['10.1056/','New England Journal of Medicine'],['10.1016/s0140-6736','The Lancet'],['10.1001/jama','JAMA'],['10.1136/bmj','BMJ'],
       ['10.1038/s41591','Nature Medicine'],['10.1038/s41586','Nature'],['10.1038/s41467','Nature Communications'],['10.1126/science','Science'],
       ['10.1016/j.apmr','Archives of Physical Medicine and Rehabilitation'],['10.1038/s41393','Spinal Cord'],['10.1093/ptj','Physical Therapy'],
       ['10.2519/jospt','Journal of Orthopaedic & Sports Physical Therapy'],['10.1097/brs','Spine'],['10.1016/j.spinee','The Spine Journal'],
       ['10.1007/s00586','European Spine Journal'],['10.1161/strokeaha','Stroke'],['10.1097/j.pain','Pain'],
       ['10.1177/02692155','Clinical Rehabilitation'],['10.1186/s12984','Journal of NeuroEngineering and Rehabilitation'],
       ['10.1177/15459683','Neurorehabilitation and Neural Repair'],['10.1097/phm','American Journal of Physical Medicine & Rehabilitation'],
       ['10.1002/pmrj','PM&R'],['10.1016/j.jphys','Journal of Physiotherapy'],['10.1016/j.joca','Osteoarthritis and Cartilage'],
       ['10.1136/bjsports','British Journal of Sports Medicine'],['10.1016/j.gaitpost','Gait & Posture'],['10.1016/j.clinbiomech','Clinical Biomechanics'],
       ['10.1089/neu','Journal of Neurotrauma'],['10.1016/j.brs','Brain Stimulation'],['10.2337/dc','Diabetes Care'],
       ['10.1002/oby','Obesity'],['10.1002/14651858','Cochrane Database of Systematic Reviews'],['10.1371/journal.pone','PLoS ONE'],
       ['10.1038/s41598','Scientific Reports'],['10.3389/fneur','Frontiers in Neurology'],['10.3389/fnins','Frontiers in Neuroscience'],
       ['10.1136/bmjopen','BMJ Open'],['10.1186/s13063','Trials'],['10.1080/09638288','Disability and Rehabilitation'],
       ['10.1249/mss','Medicine & Science in Sports & Exercise'],['10.1007/s40279','Sports Medicine']
     ];
     const hit=doiMap.find(([p])=>dl.startsWith(p));
     if(hit)journal=hit[1];
   }
   if(!journal&&sample){
     const jm=sample.slice(0,1200).match(/\b(Journal of [A-Za-z& ]{4,55}|(?:New England Journal of Medicine|The Lancet(?: Neurology| Diabetes & Endocrinology)?|Lancet|Nature Medicine|Nature Communications|Nature|Science|BMJ Open|BMJ|JAMA|JOSPT|The Spine Journal|European Spine Journal|Spine|Stroke|Neurology|Brain Stimulation|Brain|Pain|Archives of Physical Medicine and Rehabilitation|Arch\.? Phys\.? Med\.? Rehabil\.?|Physical Therapy|Phys\.? Ther\.?|Clinical Rehabilitation|Clin\.? Rehabil\.?|Neurorehabilitation and Neural Repair|Disability and Rehabilitation|Journal of Rehabilitation Medicine|Journal of NeuroEngineering and Rehabilitation|British Journal of Sports Medicine|Osteoarthritis and Cartilage|Gait & Posture|Diabetes Care|Obesity Reviews|Obesity|Clinical Nutrition|Scientific Reports|PLoS ONE|PM&R|Spinal Cord))\b/i)
       || sample.slice(0,1200).match(/(中华[\u4e00-\u9fa5]{2,14}杂志|中国[\u4e00-\u9fa5]{2,14}杂志|[\u4e00-\u9fa5]{2,12}医学杂志|[\u4e00-\u9fa5]{2,12}学报)/);
     if(jm)journal=jm[1].trim();
   }
   const ifRaw=typeof lab47!=='undefined'?lab47.metric((journal&&!d.journal)||(doi&&!d.doi)?{...d,journal:journal||d.journal,doi:doi||d.doi}:d):'';
   const ifNum=ifRaw.match(/^IF\s+(\d+(?:\.\d+)?)/)?.[1]||null;
   const quartile=ifRaw.match(/\b(Q[1-4])\b/i)?.[1].toUpperCase()||'';
   const addedTs=Number(d.modified55)||0;
   const readTs=typeof desk!=='undefined'?Math.max(0,...(d.ids||[d.id]).map(id=>Number(desk.state[id]?.read47)||0)):0;
   const cat=(groups.members.get(d.id)||[]).map(k=>labels.get(k)?.split(' / ').pop()).filter(Boolean).join(' · ')||d.category||'';
   const source=d.key?'Zotero':d.external?'授权文件夹':'本库';
   const displayTitle=d.displayName84||d.zh||parsed.cleanTitle||rawTitle;
   const origTitle=parsed.cleanTitle||rawTitle;
   return {displayTitle,origTitle,rawFile:d.fileLabel||rawTitle,
     year:String(year||''),yearNum:Number(String(year||'').slice(0,4))||null,authors,journal,
     ifText:ifNum||'',ifNum:ifNum?Number(ifNum):null,quartile,
     doi,addedTs,added:fmtDate61(addedTs),readTs,read:fmtDate61(readTs),
     cat,source,tags:String(d.tags||'').trim(),design:typeof design51==='function'?design51(d):''}
 }
 function activeCols61(){
   const saved=typeof desk!=='undefined'&&Array.isArray(desk.state.columns61)?desk.state.columns61:null;
   if(saved)return zotAllCols61.filter(c=>saved.includes(c.key));
   return zotAllCols61.filter(c=>c.def);
 }
 function colWidth62(key,fallback){
   const saved=typeof desk!=='undefined'&&desk.state.colWidths62?.[key];
   return Number.isFinite(saved)&&saved>=44?saved:fallback;
 }
 function sortLib60(items){
   if(!libSort60)return items;
   const coll=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'}).compare;
   const rowsMeta=items.map(d=>({d,m:extractMeta61(d)}));
   const qRank=q=>({Q1:4,Q2:3,Q3:2,Q4:1})[q]||null;
   const val=({d,m})=>{
     switch(libSort60){
       case 'title':return m.displayTitle||null;
       case 'authors':return m.authors||null;
       case 'year':case 'date':return m.yearNum;
       case 'journal':return m.journal||null;
       case 'if':case 'impact':return m.ifNum;
       case 'quartile':return qRank(m.quartile);
       case 'cat':return m.cat||null;
       case 'design':return m.design&&m.design!=='设计未识别'?m.design:null;
       case 'rate':case 'rating':return d.rate>0?d.rate:null;
       case 'star':return d.star?1:0;
       case 'added':return m.addedTs||null;
       case 'read':return m.readTs||null;
       case 'doi':return m.doi||null;
       case 'source':return m.source||null;
       case 'tags':return m.tags||null;
       case 'file':return m.rawFile||null;
       default:return null;
     }
   };
   return rowsMeta.sort((a,b)=>{
     const x=val(a),y=val(b);
     if((x==null)!==(y==null))return x==null?1:-1;
     let delta=0;
     if(x!=null&&y!=null)delta=(typeof x==='number'&&typeof y==='number')?x-y:coll(String(x),String(y));
     return (libDesc60?-delta:delta)||coll(a.m.displayTitle,b.m.displayTitle);
   }).map(r=>r.d);
 }
 function openColMenu61(x,y){
   let menu=$('zotColMenu61');
   if(!menu){menu=document.createElement('div');menu.id='zotColMenu61';menu.className='pop53';document.body.append(menu)}
   const onKeys=new Set(activeCols61().map(c=>c.key));
   menu.innerHTML='<b style="display:block;padding:4px 8px;font-size:12px">自定义显示列</b>'+
     zotAllCols61.map(c=>'<label class="zotColOpt61"><input type="checkbox" data-zcol="'+c.key+'"'+(onKeys.has(c.key)?' checked':'')+'>'+esc(c.label)+'</label>').join('')+
     '<div style="border-top:1px solid var(--stroke);margin-top:4px;padding-top:4px"><button class="tiny" id="zotColReset61" style="width:100%">恢复默认列与列宽</button></div>';
   menu.hidden=false;
   menu.style.left=Math.min(x,innerWidth-180)+'px';
   menu.style.top=Math.min(y,innerHeight-380)+'px';
   menu.querySelectorAll('[data-zcol]').forEach(cb=>cb.onchange=async()=>{
     const next=[...menu.querySelectorAll('[data-zcol]:checked')].map(el=>el.dataset.zcol);
     if(typeof desk!=='undefined')await desk.patch(()=>({columns61:next}));
     renderLibrary60();
   });
   $('zotColReset61').onclick=async()=>{
     if(typeof desk!=='undefined')await desk.patch(()=>({columns61:zotAllCols61.filter(c=>c.def).map(c=>c.key),colWidths62:{}}));
     menu.hidden=true;renderLibrary60();
   };
   const dismiss=ev=>{if(!ev.target.closest('#zotColMenu61')){menu.hidden=true;document.removeEventListener('pointerdown',dismiss)}};
   setTimeout(()=>document.addEventListener('pointerdown',dismiss),0);
 }
 function isSuspectNonPaper61(d,m){
   if(d.graphSkip50)return true;
   const t=String(d.title||'').trim();
   const base=t.replace(/\.[A-Za-z0-9]{1,5}$/,'').trim();
   if(/\.(?:pptx?|xlsx?|csv|png|jpe?g|webp|zip|rar|mp4|mov|key|numbers|pages)$/i.test(t))return true;
   if(/^(?:\d{6,}|[0-9a-f]{12,}|未命名|新建|document|scan|img|image|screenshot|截屏|微信图片|附件\d*|原文|封面|目录|封底|致谢|版权)/i.test(base))return true;
   if(/(?:简历|履历|个人简介|发票|报销|合同|协议|通知|会议纪要|议程|日程|报名表|签到表|课表|排班|教案|课件|试题|试卷|成绩单|申报书|申请表|评审表|聘任|公示|清单|通讯录|工作总结|汇报材料|宣传册|说明书|table of contents|front matter|back cover|editorial board)/i.test(base))return true;
   const hasAcademic=!!(m.doi||m.journal||m.authors||/(?:abstract|introduction|methods|results|conclusion|references|摘要|关键词|方法|结果|结论|参考文献|临床|患者|随机|对照|共识|指南)/i.test(String(d.abstract||d.sample||'')));
   if(!hasAcademic&&String(d.sample||'').trim().length<180)return true;
   return false;
 }
 function translatePreview62(sel,rawAbs){
   if(!sel||sel.zhAbs||!rawAbs||typeof desk==='undefined'||!desk.english(rawAbs))return;
   if(typeof readingLocal==='undefined'||!readingLocal.enabled())return;
   const seq=++previewTransSeq62;
   const box=$('zotZhAbs62');
   if(box)box.innerHTML='<strong>中文对照（自动翻译中…）</strong><p class="muted">正在调用已配置的模型生成中文译文…</p>';
   const snippet=clip(rawAbs,1200);
   readingLocal.translate(snippet,()=>seq===previewTransSeq62&&libSelected60===sel.id&&graphLayout==='library').then(async zh=>{
     if(!zh||seq!==previewTransSeq62||libSelected60!==sel.id)return;
     sel.zhAbs=zh;
     try{await desk.note(sel,{zhAbs:zh})}catch{}
     const target=$('zotZhAbs62');
     if(target&&libSelected60===sel.id)target.innerHTML='<strong>中文对照</strong><p>'+esc(clip(zh,1400))+'</p>';
   }).catch(e=>{
     const target=$('zotZhAbs62');
     if(!target||libSelected60!==sel.id)return;
     const reason=String(e?.message||'').trim();
     const needKey=/密钥|钥匙串|API|授权|配置/.test(reason);
     target.innerHTML='<strong>中文对照</strong><p class="muted">'+esc(reason||'自动翻译暂不可用，可核对下方原文或配置翻译模型。')+'</p><div class="row" style="gap:6px;margin-top:4px"><button type="button" class="tiny" id="retryTrans73">重试翻译</button>'+(needKey?'<button type="button" class="tiny primary" id="openModes73">打开模型与密钥设置</button>':'')+'</div>';
     const rb=$('retryTrans73');if(rb)rb.onclick=()=>translatePreview62(sel,rawAbs);
     const mb=$('openModes73');if(mb)mb.onclick=()=>{tab='modes';render()};
   });
 }
 function renderLibrary60(){
   const box=$('zotLib60');if(!box)return;
   const prevWrap73=box.querySelector('.zotTableWrap60');
   const prevST73=prevWrap73?prevWrap73.scrollTop:0;
   const prevSL73=prevWrap73?prevWrap73.scrollLeft:0;
   const prevFold73=box.querySelector('.zotFoldList64');
   const prevFT73=prevFold73?prevFold73.scrollTop:0;
   const allPool=candidates;
   const metaCache=new Map(allPool.map(d=>[d.id,extractMeta61(d)]));
   const suspectIds=new Set(allPool.filter(d=>isSuspectNonPaper61(d,metaCache.get(d.id))).map(d=>d.id));
   if(typeof desk!=='undefined'&&desk.state.hideSuspect62!==undefined)hideSuspect62=!!desk.state.hideSuspect62;
   let filtered=allPool;
   if(libFilter60==='star')filtered=allPool.filter(d=>d.star);
   else if(libFilter60==='suspect')filtered=allPool.filter(d=>suspectIds.has(d.id));
   else if(libFilter60==='ungraphed')filtered=allPool.filter(d=>d.graphSkip50);
   else if(libFilter60==='checked')filtered=allPool.filter(d=>checked.has(d.id));
   else if(hideSuspect62)filtered=allPool.filter(d=>!suspectIds.has(d.id));
   const sorted=sortLib60(filtered);
   const shown=sorted.slice(0,libLimit60);
   if(!sorted.some(d=>d.id===libSelected60))libSelected60=shown[0]?.id||'';
   const sel=sorted.find(d=>d.id===libSelected60)||null;
   const ungraphedCount=allPool.filter(d=>d.graphSkip50).length;
   const starCount=allPool.filter(d=>d.star).length;
   const nonPaperCount=typeof oneDesk!=='undefined'?oneDesk.hiddenRows.filter(x=>x.kind==='非文献').length:0;
   const allChecked=sorted.length>0&&sorted.every(d=>checked.has(d.id));
   const cols=activeCols61();
   const arrow=k=>libSort60===k?(libDesc60?' ↓':' ↑'):'';
   const prevW=Number(typeof desk!=='undefined'&&desk.state.previewWidth62)||320;
   const titleW=colWidth62('title',240);
   const colWidths=cols.map(c=>colWidth62(c.key,c.w));
   const totalTableW=30+30+titleW+colWidths.reduce((a,b)=>a+b,0);
   const renderCell=(d,m,key)=>{
     switch(key){
       case 'authors':return '<td class="zotColAuthor" title="'+esc(m.authors)+'">'+esc(m.authors||'—')+'</td>';
       case 'year':return '<td class="zotColYear">'+esc(m.year||'—')+'</td>';
       case 'journal':return '<td class="zotColJournal" title="'+esc(m.journal)+'">'+esc(m.journal||'—')+'</td>';
       case 'if':return '<td class="zotColIF"><button type="button" class="zotMetricBtn66" data-zmetric="'+esc(d.id)+'" title="'+(m.ifText?'点击查看/编辑 IF 与 JCR 分区明细表':'点击查看期刊 IF/分区表或补录')+'">'+esc(m.ifText||'—')+'</button></td>';
       case 'quartile':return '<td class="zotColQ"><button type="button" class="zotMetricBtn66" data-zmetric="'+esc(d.id)+'" title="点击查看 JCR 分区（Q1–Q4）明细表">'+(m.quartile?'<span class="badge57">'+esc(m.quartile)+'</span>':'—')+'</button></td>';
       case 'cat':return '<td class="zotColCat" title="'+esc(m.cat)+'">'+esc(m.cat||'—')+'</td>';
       case 'design':return '<td class="zotColCat">'+esc(m.design&&m.design!=='设计未识别'?m.design:'—')+'</td>';
       case 'rate':return '<td class="zotColRate"><span class="zotThumbs61" role="group" aria-label="评分（1-5级）">'+[1,2,3,4,5].map(k=>'<button type="button" class="zotThumb61'+(k<=(d.rate||0)?' on':'')+'" data-zthumb="'+k+'" data-zid="'+esc(d.id)+'" title="评为 '+k+' 级（再点取消）" aria-label="'+k+'级">'+thumbSVG61+'</button>').join('')+'</span></td>';
       case 'added':return '<td class="zotColDate">'+esc(m.added||'—')+'</td>';
       case 'read':return '<td class="zotColDate">'+esc(m.read||'—')+'</td>';
       case 'doi':return '<td class="zotColDoi" title="'+esc(m.doi)+'">'+esc(m.doi||'—')+'</td>';
       case 'source':return '<td class="zotColSrc">'+esc(m.source)+'</td>';
       case 'tags':return '<td class="zotColCat" title="'+esc(m.tags)+'">'+esc(m.tags||'—')+'</td>';
       case 'file':return '<td class="zotColDoi" title="'+esc(m.rawFile)+'">'+esc(m.rawFile||'—')+'</td>';
       default:return '<td>—</td>';
     }
   };
   const selMeta=sel?metaCache.get(sel.id)||extractMeta61(sel):null;
   const selZhAbs=sel?String(sel.zhAbs||'').trim():'';
   const selCachedParts=sel?(docs.get(sel.id)?.parts?.filter(p=>p.kind!=='note').slice(0,3).map(p=>p.text).join('\n\n')||''):'';
   const selRawAbs=sel?String(sel.abstract||sel.sample||selCachedParts||'').trim():'';
   const selNeedBilingual=!!(sel&&!library55.refreshing84&&!selZhAbs&&selRawAbs&&typeof desk!=='undefined'&&desk.english(selRawAbs));
   const customFolders=Array.isArray(typeof desk!=='undefined'&&desk.state.customFolders64)?desk.state.customFolders64:[];
   const customColors65=(typeof desk!=='undefined'&&desk.state.folderColors65)||{};
   const swatchColors65=['#5268db','#09988c','#e88127','#9961d1','#de5378','#168ccb','#91a331','#b85b3a','#149fba','#c75acc','#e11d48','#0f766e'];
   const folderItems=[];
   const seenFolderNames=new Set();
   for(const k of groups.order){
     const rawName=labels.get(k)||'未分类';
     const shortName=rawName.split(' / ').pop();
     seenFolderNames.add(shortName);
     folderItems.push({key:k,name:shortName,fullName:rawName,color:customColors65[shortName]||colors.get(k)||'#8895a9',count:groups.totals.get(k)||0});
   }
   for(const cf of customFolders){
     if(!cf||seenFolderNames.has(cf))continue;
     seenFolderNames.add(cf);
     folderItems.push({key:'local:'+cf,name:cf,fullName:cf,color:customColors65[cf]||'#5268db',count:0});
   }
   const setFolderColor65=async(folderName,hex)=>{
     if(!folderName||typeof desk==='undefined')return;
     await desk.patch(s=>{
       const next={...(s.folderColors65||{})};
       if(hex)next[folderName]=hex;else delete next[folderName];
       return {folderColors65:next};
     });
     rebuildGroups();render();
   };
   const openColorPicker65=(folder,x,y)=>{
     let pop=$('zotColorPop65');
     if(!pop){pop=document.createElement('div');pop.id='zotColorPop65';pop.className='pop53';document.body.append(pop)}
     const curHex=/^#[0-9a-f]{6}$/i.test(folder.color)?folder.color:'#5268db';
     pop.innerHTML='<b style="display:block;font-size:12px;margin-bottom:6px">设置「'+esc(folder.name)+'」颜色</b>'+
       '<div class="zotSwatches65">'+swatchColors65.map(c=>'<button type="button" class="zotSw65'+(c.toLowerCase()===curHex.toLowerCase()?' on':'')+'" data-sw="'+c+'" style="background:'+c+'" title="'+c+'" aria-label="'+c+'"></button>').join('')+'</div>'+
       '<div class="row" style="margin-top:8px;gap:6px"><label class="row" style="font-size:12px;gap:5px;flex:1">自定义 <input type="color" id="zotCustomHex65" value="'+curHex+'" style="width:28px;height:22px;padding:0;border:0;background:none;cursor:pointer"></label><button type="button" class="tiny" id="zotResetColor65">恢复默认</button></div>';
     pop.hidden=false;
     pop.style.left=Math.min(x,innerWidth-210)+'px';
     pop.style.top=Math.min(y,innerHeight-160)+'px';
     pop.querySelectorAll('[data-sw]').forEach(btn=>btn.onclick=async()=>{pop.hidden=true;await setFolderColor65(folder.name,btn.dataset.sw)});
     $('zotCustomHex65').onchange=async e=>{pop.hidden=true;await setFolderColor65(folder.name,e.target.value)};
     $('zotResetColor65').onclick=async()=>{pop.hidden=true;await setFolderColor65(folder.name,'')};
     const dismiss=ev=>{if(!ev.target.closest('#zotColorPop65')){pop.hidden=true;document.removeEventListener('pointerdown',dismiss)}};
     setTimeout(()=>document.addEventListener('pointerdown',dismiss),0);
   };
   const movePapersToFolder64=async(idsToMove,targetName)=>{
     const targets=list.filter(x=>idsToMove.includes(x.id));
     if(!targets.length||!targetName||typeof desk==='undefined')return;
     await desk.patch(s=>{
       const next={};
       for(const d of targets){
         for(const id of (d.ids||[d.id]))next[id]={...(s[id]||{}),manual:targetName};
       }
       return next;
     });
     msg('已将 '+targets.length+' 篇文献归入「'+targetName+'」');
     desk.index();
   };
   const renameFolder64=async(folder)=>{
     if(!folder||folder.key==='none'||typeof desk==='undefined')return;
     const curHex=/^#[0-9a-f]{6}$/i.test(folder.color)?folder.color:'#5268db';
     desk.dialog('编辑分类文件夹','<p class="muted">修改名称或颜色后将实时同步到左侧分类栏、主题图与关联图。</p><label>分类名称<input id="renameFolderInp64" maxlength="36" value="'+esc(folder.name)+'"></label><label style="margin-top:8px">分类颜色<div class="row" style="gap:6px;margin-top:4px;flex-wrap:wrap">'+swatchColors65.map(c=>'<button type="button" class="zotSw65" data-dsw="'+c+'" style="background:'+c+'"></button>').join('')+'<input type="color" id="renameFolderColor65" value="'+curHex+'" style="width:30px;height:24px;padding:0;border:0;background:none;cursor:pointer"></div></label>',[['保存修改',async()=>{
       const nextName=$('renameFolderInp64').value.trim();
       const nextColor=$('renameFolderColor65').value;
       if(!nextName)return;
       const affected=desk.all.filter(d=>groups.members.get(d.id)?.includes(folder.key)||d.category===folder.name);
       await desk.patch(s=>{
         const next={};
         if(nextName!==folder.name){
           for(const d of affected){
             for(const id of (d.ids||[d.id]))next[id]={...(s[id]||{}),manual:nextName};
           }
           const cur=Array.isArray(s.customFolders64)?s.customFolders64:[];
           next.customFolders64=[...new Set([...cur.filter(x=>x!==folder.name),nextName])];
         }
         const cols={...(s.folderColors65||{})};
         if(nextName!==folder.name)delete cols[folder.name];
         if(nextColor)cols[nextName]=nextColor;
         next.folderColors65=cols;
         return next;
       });
       if(nextName!==folder.name&&key===folder.key)lastCollection='local:'+nextName;
       msg('已更新分类「'+nextName+'」并同步到图谱');
       desk.index();
     }],['取消',()=>{}]]);
     document.querySelectorAll('[data-dsw]').forEach(b=>b.onclick=()=>{$('renameFolderColor65').value=b.dataset.dsw});
     setTimeout(()=>$('renameFolderInp64')?.focus(),40);
   };
   const createFolder64=()=>{
     if(typeof desk==='undefined')return;
     const defHex=swatchColors65[folderItems.length%swatchColors65.length];
     desk.dialog('新建分类文件夹','<p class="muted">创建后可在左侧栏点击查看，或勾选文献直接拖拽进该文件夹；颜色同步到图谱。</p><label>分类名称<input id="newFolderInp64" maxlength="36" placeholder="例如：脑机接口临床试验"></label><label style="margin-top:8px">分类颜色<div class="row" style="gap:6px;margin-top:4px;flex-wrap:wrap">'+swatchColors65.map(c=>'<button type="button" class="zotSw65" data-nsw="'+c+'" style="background:'+c+'"></button>').join('')+'<input type="color" id="newFolderColor65" value="'+defHex+'" style="width:30px;height:24px;padding:0;border:0;background:none;cursor:pointer"></div></label>',[['创建文件夹',async()=>{
       const name=$('newFolderInp64').value.trim();
       const color=$('newFolderColor65').value;
       if(!name)return;
       await desk.patch(s=>({
         customFolders64:[...new Set([...(Array.isArray(s.customFolders64)?s.customFolders64:[]),name])],
         folderColors65:{...(s.folderColors65||{}),[name]:color}
       }));
       msg('已新建分类「'+name+'」，可拖拽文献归入');
       rebuildGroups();renderLibrary60();
     }],['取消',()=>{}]]);
     document.querySelectorAll('[data-nsw]').forEach(b=>b.onclick=()=>{$('newFolderColor65').value=b.dataset.nsw});
     setTimeout(()=>$('newFolderInp64')?.focus(),40);
   };
   const discFolders68=Array.isArray(typeof oneDesk!=='undefined'&&oneDesk.settings?.discovered68)?oneDesk.settings.discovered68:[];
   const incFolders68=discFolders68.filter(f=>f.included).length;
   const watchCount68=Number(typeof oneDesk!=='undefined'&&oneDesk.settings?.watchedCount68)||0;
   box.innerHTML=`<div class="zotBar60">
     <div class="row zotFilters60">
       <button class="tiny${libFilter60==='all'?' on':''}" data-zf="all">全部 ${allPool.length}</button>
       <button class="tiny${libFilter60==='star'?' on':''}" data-zf="star">★ 收藏 ${starCount}</button>
       ${suspectIds.size?'<button class="tiny'+(libFilter60==='suspect'?' on':'')+'" data-zf="suspect" title="缺少作者/期刊/DOI 或文件名像非文献的文件">疑似非文献 '+suspectIds.size+'</button>':''}
       <button class="tiny${hideSuspect62?' on':''}" id="zotHideSuspect62" title="一键屏蔽疑似非文献条目，不删除原件">${hideSuspect62?'✓ 已屏蔽非文献 ('+suspectIds.size+')':'屏蔽非文献'}</button>
       ${ungraphedCount?'<button class="tiny'+(libFilter60==='ungraphed'?' on':'')+'" data-zf="ungraphed">仅全文库 '+ungraphedCount+'</button>':''}
       ${checked.size?'<button class="tiny'+(libFilter60==='checked'?' on':'')+'" data-zf="checked">已勾选 '+checked.size+'</button>':''}
     </div>
     <div class="row zotActions60">
       ${($('filter')?.value||'').trim()?'<button class="tiny primary" id="zotOnlineSearchBtn65" title="使用当前搜索词在线检索中英文开放文献并下载 PDF">🌐 在线查找「'+esc(clip($('filter').value.trim(),12))+'」</button>':''}
       <button class="tiny" id="zotPickFolders68" title="管理已扫描与实时监控的本机文献目录（已纳入 '+incFolders68+' 个 · 监控 '+watchCount68+' 个）">📂 扫描目录</button>
       <button class="tiny" id="zotDedup64" title="扫描重复 PDF 与副本并一键合并或清理">查重去重</button>
       <button class="tiny" id="zotAutoRename63" title="优先处理勾选项，未勾选时预览当前筛选范围。只改卷中灯显示名，原件不动。">一键重命名</button>
       ${checked.size?'<button class="tiny" id="zotNonPaper61">标为非文献</button><button class="tiny" id="zotExport60">批量导出</button><button class="tiny" id="zotExclude60">排除所选</button><button class="tiny" id="zotClear60">清空勾选</button>':
       (nonPaperCount?'<button class="tiny" id="zotViewOther61" title="查看并恢复已筛出的非文献">已筛出非文献 '+nonPaperCount+'</button>':'')}
     </div>
   </div>
   <div class="zotSplit60" id="zotSplit60" style="--zot-prev:${Math.max(220,Math.min(680,prevW))}px">
     <div class="zotFolders64" id="zotFolders64" role="navigation" aria-label="分类文件夹">
       <div class="zotFoldHead64"><strong>分类文件夹</strong><button type="button" class="tiny" id="zotNewFolder64" title="手动新建分类文件夹">＋ 新建</button></div>
       <div class="zotFoldList64">
         <div class="zotFoldItem64${key==='all'?' on':''}" data-fkey="all"><i style="background:#5268db"></i><span class="grow">全部文献</span><small>${list.length}</small></div>
         ${folderItems.map(f=>`<div class="zotFoldItem64${key===f.key?' on':''}" data-fkey="${esc(f.key)}" data-fname="${esc(f.name)}" title="点击筛选 · 点击圆点改色 · 拖拽文献归类 · 右键编辑">${f.key!=='none'?'<button type="button" class="zotFoldDot65" data-fcolor="'+esc(f.key)+'" style="background:'+esc(f.color)+'" title="点击自定义分类颜色" aria-label="自定义颜色"></button>':'<i style="background:'+esc(f.color)+'"></i>'}<span class="grow">${esc(f.name)}</span><small>${f.count}</small>${f.key!=='none'?'<button type="button" class="zotFoldEdit64" data-frename="'+esc(f.key)+'" title="修改名称与颜色并同步到图谱" aria-label="编辑分类">✎</button>':''}</div>`).join('')}
       </div>
     </div>
     <div class="zotTableWrap60">
       ${onlineState65.loading||onlineState65.rows||onlineState65.error?`<div class="zotOnlineBox65">
         <div class="row split zotOnlineHead65">
           <div><strong>🌐 在线文献检索</strong> <small class="muted">关键词：${esc(onlineState65.query)}${onlineState65.enQuery&&onlineState65.enQuery!==onlineState65.query?' · 英文检索词：'+esc(onlineState65.enQuery):''}</small></div>
           <div class="row" style="gap:5px">
             <select id="zotOnlineLang65" aria-label="检索语言" style="font-size:12px;padding:2px 6px"><option value="both"${onlineState65.lang==='both'?' selected':''}>中英双语</option><option value="en"${onlineState65.lang==='en'?' selected':''}>仅英文</option><option value="zh"${onlineState65.lang==='zh'?' selected':''}>仅中文</option></select>
             <button class="tiny primary" id="zotOnlineRetry65">重新检索</button>
             <button class="tiny" id="zotOnlineClose65">返回本地列表</button>
           </div>
         </div>
         ${onlineState65.loading?'<div class="zotEmpty60">正在在线检索中英文开放文献并核对可下载 PDF…</div>':
           onlineState65.error?'<div class="zotEmpty60"><p class="warn">'+esc(onlineState65.error)+'</p></div>':
           onlineState65.rows?.length?`<div class="zotOnlineList65">${onlineState65.rows.map((r,idx)=>{
             const metric=typeof lab47!=='undefined'?lab47.metric(r):'';
             return `<div class="zotOnlineCard65">
               <div class="row split"><b>${esc(r.title)}</b><span class="zotOnlineYear65">${esc(r.year||'')}</span></div>
               <small class="muted">${esc([r.authors,r.journal,metric&&metric!=='IF —'?metric:'',r.cited?'被引 '+r.cited:'',r.doi?'DOI '+r.doi:''].filter(Boolean).join(' · '))}</small>
               ${r.abstract?'<p class="zotOnlineAbs65">'+esc(clip(r.abstract,280))+'</p>':''}
               <div class="row" style="gap:6px;margin-top:6px">
                 ${r.pdf47?'<button class="tiny primary zotDl65" data-dl-pmc="'+esc(r.pdf47)+'">⬇ 下载 PDF 到本地</button>':'<span class="badge57">暂无开放 PMC PDF</span>'}
                 ${r.doi?'<button class="tiny" data-dl-doi="'+esc(r.doi)+'">打开期刊官网</button>':''}
                 <small class="muted" id="zotDlStat65_${idx}"></small>
               </div>
             </div>`;
           }).join('')}</div>`:'<div class="zotEmpty60">未找到匹配的在线文献，可切换检索语言或换更简短的英文关键词重试。</div>'}
       </div>`:shown.length?`<table class="zotTable60" id="zotTable63" style="width:${totalTableW}px"><colgroup>
         <col style="width:30px"><col style="width:30px"><col style="width:${titleW}px">
         ${colWidths.map(w=>'<col style="width:'+w+'px">').join('')}
       </colgroup><thead><tr title="左键排序，拖动列间竖线调宽，右键自定义显示列">
         <th class="zotColChk"><input type="checkbox" id="zotAll60" aria-label="全选当前列表"${allChecked?' checked':''}></th>
         <th class="zotColStar" data-zsort="star" title="点击按收藏排序">★${arrow('star')}</th>
         <th data-zsort="title" data-colkey="title">题名${arrow('title')}<i class="zotResizer62" data-resize-col="title" title="左右拖动调整列宽"></i></th>
         ${cols.map(c=>'<th class="'+c.cls+'" data-zsort="'+c.key+'" data-colkey="'+c.key+'">'+esc(c.label)+arrow(c.key)+'<i class="zotResizer62" data-resize-col="'+c.key+'" title="左右拖动调整列宽"></i></th>').join('')}
       </tr></thead><tbody>${shown.map(d=>{
         const m=metaCache.get(d.id)||extractMeta61(d);
         const isSel=d.id===libSelected60,isChk=checked.has(d.id);
         return `<tr draggable="true" data-zid="${esc(d.id)}" class="${isSel?'zotSel60':''}${isChk?' zotChk60':''}">
           <td class="zotColChk"><input type="checkbox" data-zchk="${esc(d.id)}"${isChk?' checked':''} aria-label="勾选文献"></td>
           <td class="zotColStar"><button type="button" class="zotStarBtn61 ${d.star?'zotStarOn60':'zotStarOff60'}" data-zstar="${esc(d.id)}" title="${d.star?'已收藏 · 点击移出收藏夹':'点击加入收藏夹'}" aria-label="收藏">${d.star?'★':'☆'}</button></td>
           <td class="zotColTitle" title="${esc(m.origTitle+(m.rawFile&&m.rawFile!==m.origTitle?'\n文件：'+m.rawFile:''))}"><b>${esc(m.displayTitle)}</b>${d.zh&&m.origTitle&&d.zh!==m.origTitle?'<small>'+esc(m.origTitle)+'</small>':''}${d.graphSkip50?'<span class="zotBadge60">仅全文库</span>':''}</td>
           ${cols.map(c=>renderCell(d,m,c.key)).join('')}
         </tr>`
       }).join('')}</tbody></table>${sorted.length>shown.length?'<div class="zotMore60"><button id="zotMoreBtn60">加载更多（已显示 '+shown.length+' / '+sorted.length+' 篇）</button></div>':''}`:(($('filter')?.value||'').trim()?`<div class="zotEmpty60 zotOnlineEmpty65">
         <p style="margin:0 0 10px">本地文献库未找到与 <strong>「${esc($('filter').value.trim())}」</strong> 匹配的文献</p>
         <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">
           <select id="zotOnlineLangEmpty65" aria-label="检索语言" style="font-size:12.5px;padding:4px 8px"><option value="both"${onlineState65.lang==='both'?' selected':''}>中英双语检索</option><option value="en"${onlineState65.lang==='en'?' selected':''}>仅英文检索</option><option value="zh"${onlineState65.lang==='zh'?' selected':''}>仅中文检索</option></select>
           <button class="primary" id="zotRunOnlineEmpty65">🌐 在线查找并下载</button>
         </div>
         <small class="muted" style="display:block;margin-top:8px">支持中英文关键词、DOI 或 PMCID，开放全文可直接下载 PDF 到本地</small>
       </div>`:'<div class="zotEmpty60">当前筛选条件下暂无文献</div>')}
     </div>
     <div id="zotSplitHandle62" class="zotSplitHandle62" role="separator" aria-orientation="vertical" title="左右拖动调整预览窗口宽度"><span>⋮</span></div>
     <div class="zotInfo60" id="zotInfo60" role="region" aria-label="文献预览窗口">${sel?(()=>{
       const m=selMeta;
       const cats=(groups.members.get(sel.id)||[]).map(k=>labels.get(k)).filter(Boolean).join(' · ')||sel.category||'未分类';
       return `<div class="zotInfoHead60">
         <div class="row split"><small class="zotPrevTag61">中英对照预览 · 双击精读 / 右键管理</small>${m.design&&m.design!=='设计未识别'?'<span class="badge57">'+esc(m.design)+'</span>':''}</div>
         <h3 id="zotPrevTitle61" title="双击打开全文精读">${esc(m.displayTitle)}</h3>
         ${sel.zh&&m.origTitle&&sel.zh!==m.origTitle?'<small>'+esc(m.origTitle)+'</small>':''}
       </div>
       <dl class="zotMeta60">
         <dt>作者</dt><dd>${esc(m.authors||'—')}</dd>
         <dt>年份</dt><dd>${esc(m.year||'—')}</dd>
         <dt>期刊</dt><dd>${esc(m.journal||'—')}</dd>
         <dt>IF/区</dt><dd><button type="button" class="zotMetricBtn66" id="zotPrevMetric66" title="点击查看/编辑期刊 IF 与 JCR 分区明细表">${esc([m.ifText,m.quartile].filter(Boolean).join(' · ')||'—（点击查看/补录）')}</button></dd>
         <dt>分类</dt><dd>${esc(cats)}</dd>
         ${m.added?'<dt>添加</dt><dd>'+esc(m.added)+'</dd>':''}
         ${m.doi?'<dt>DOI</dt><dd>'+esc(m.doi)+'</dd>':''}
         ${m.tags?'<dt>标签</dt><dd>'+esc(m.tags)+'</dd>':''}
       </dl>
       ${selZhAbs?'<div class="zotAbs60" id="zotZhAbs62"><strong>中文对照</strong><p>'+esc(clip(selZhAbs,1400))+'</p></div>':(selNeedBilingual?'<div class="zotAbs60" id="zotZhAbs62"><strong>中文对照</strong><p class="muted">配置本机或云端翻译模型后自动对照翻译</p></div>':'')}
       <div class="zotAbs60"><strong>${selZhAbs||selNeedBilingual?'英文原文 / 摘要':'摘要 / 原文预览'}</strong><p>${esc(clip(selRawAbs||'暂无摘要或正文预览，双击文献可加载原文。',1600))}</p></div>`
     })():'<div class="zotEmpty60">点击左侧列表中的文献即可在此预览摘要与关键题录</div>'}</div>
   </div>`;
   const nextWrap73=box.querySelector('.zotTableWrap60');
   if(nextWrap73){nextWrap73.scrollTop=prevST73;nextWrap73.scrollLeft=prevSL73}
   const nextFold73=box.querySelector('.zotFoldList64');
   if(nextFold73)nextFold73.scrollTop=prevFT73;
   if(selNeedBilingual)translatePreview62(sel,selRawAbs);
   box.querySelectorAll('[data-zf]').forEach(b=>b.onclick=()=>{
     const w=box.querySelector('.zotTableWrap60');if(w){w.scrollTop=0;w.scrollLeft=0}
     libFilter60=b.dataset.zf;libLimit60=120;renderLibrary60()
   });
   if($('zotHideSuspect62'))$('zotHideSuspect62').onclick=async()=>{
     hideSuspect62=!hideSuspect62;
     if(libFilter60==='suspect'&&hideSuspect62)libFilter60='all';
     if(typeof desk!=='undefined')await desk.patch(()=>({hideSuspect62}));
     renderLibrary60();
   };
   if($('zotPickFolders68'))$('zotPickFolders68').onclick=()=>{if(typeof oneDesk!=='undefined')oneDesk.manage()};
   if($('zotWrite67'))$('zotWrite67').onclick=()=>{if(typeof writingStudio67!=='undefined')writingStudio67.open()};
   if($('zotDedup64'))$('zotDedup64').onclick=()=>{if(typeof local48!=='undefined')local48.show('hash')};
   const runOnlineSearch65=async(langOverride)=>{
     const q=($('filter')?.value||onlineState65.query||'').trim();
     if(!q)return;
     const lang=langOverride||$('zotOnlineLang65')?.value||$('zotOnlineLangEmpty65')?.value||onlineState65.lang||'both';
     onlineState65={query:q,enQuery:'',lang,loading:true,error:'',rows:null};
     renderLibrary60();
     try{
       const enQuery=lang==='zh'?'':await resolveEnQuery65(q);
       onlineState65.enQuery=enQuery;
       const rows=await nativeRequest('onlineSearch65',{query:q,enQuery,lang});
       onlineState65={query:q,enQuery,lang,loading:false,error:'',rows:Array.isArray(rows)?rows:[]};
     }catch(e){
       onlineState65={query:q,enQuery:onlineState65.enQuery,lang,loading:false,error:e.message||'在线检索失败',rows:null};
     }
     renderLibrary60();
   };
   if($('zotOnlineSearchBtn65'))$('zotOnlineSearchBtn65').onclick=()=>runOnlineSearch65();
   if($('zotRunOnlineEmpty65'))$('zotRunOnlineEmpty65').onclick=()=>runOnlineSearch65($('zotOnlineLangEmpty65')?.value);
   if($('zotOnlineRetry65'))$('zotOnlineRetry65').onclick=()=>runOnlineSearch65($('zotOnlineLang65')?.value);
   if($('zotOnlineLang65'))$('zotOnlineLang65').onchange=e=>runOnlineSearch65(e.target.value);
   if($('zotOnlineClose65'))$('zotOnlineClose65').onclick=()=>{onlineState65={query:'',enQuery:'',lang:onlineState65.lang,loading:false,error:'',rows:null};renderLibrary60()};
   box.querySelectorAll('[data-dl-pmc]').forEach((btn,idx)=>btn.onclick=async()=>{
     const pmc=btn.dataset.dlPmc;
     btn.disabled=true;btn.textContent='正在下载 PDF…';
     try{
       const ok=await nativeRequest('reference',{key:pmc,kind:'oa'});
       btn.textContent=ok?'✓ 已下载到本地':'已取消';
       if(ok)msg('PDF 已下载到本地，刷新目录后自动入库');
     }catch(e){btn.textContent='下载失败';msg(e.message||'下载失败')}
     finally{btn.disabled=false}
   });
   box.querySelectorAll('[data-dl-doi]').forEach(btn=>btn.onclick=()=>nativeRequest('reference',{key:btn.dataset.dlDoi,kind:'doi'}).catch(e=>msg(e.message)));
   if($('zotNewFolder64'))$('zotNewFolder64').onclick=createFolder64;
   // Left sidebar category folders: click to filter, edit/contextmenu to rename, drop to assign papers
   let draggedIds64=[];
   box.querySelectorAll('.zotFoldItem64').forEach(el=>{
     const fkey=el.dataset.fkey,fname=el.dataset.fname;
     const folderObj=folderItems.find(x=>x.key===fkey);
     el.onclick=e=>{
       if(e.target.closest('[data-frename],[data-fcolor]'))return;
       if(fkey==='all')selectGroup('all');
       else if(groups.labels.has(fkey))selectGroup(fkey);
       else msg('分类「'+fname+'」暂无文献，请勾选文献拖拽到此处归类');
     };
     el.oncontextmenu=e=>{if(folderObj&&folderObj.key!=='none'){e.preventDefault();renameFolder64(folderObj)}};
     const colorBtn=el.querySelector('[data-fcolor]');
     if(colorBtn&&folderObj)colorBtn.onclick=e=>{e.stopPropagation();openColorPicker65(folderObj,e.clientX,e.clientY)};
     const editBtn=el.querySelector('[data-frename]');
     if(editBtn&&folderObj)editBtn.onclick=e=>{e.stopPropagation();renameFolder64(folderObj)};
     if(fkey!=='all'&&fname){
       el.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move';el.classList.add('zotDragOver64')};
       el.ondragleave=()=>el.classList.remove('zotDragOver64');
       el.ondrop=async e=>{
         e.preventDefault();el.classList.remove('zotDragOver64');
         let ids=draggedIds64;
         if(!ids.length){try{ids=JSON.parse(e.dataTransfer.getData('application/x-reflantern-ids')||'[]')}catch{ids=[]}}
         draggedIds64=[];
         if(ids.length)await movePapersToFolder64(ids,fname);
       };
     }
   });
   const thead=box.querySelector('thead');
   if(thead)thead.oncontextmenu=e=>{e.preventDefault();openColMenu61(e.clientX,e.clientY)};
   // Exact fixed-width column resize (can shrink below filename width and never snaps back!)
   box.querySelectorAll('[data-resize-col]').forEach(handle=>{
     handle.onclick=e=>e.stopPropagation();
     handle.onpointerdown=e=>{
       e.preventDefault();e.stopPropagation();
       const key=handle.dataset.resizeCol;
       const th=handle.parentElement;
       const idx=[...th.parentElement.children].indexOf(th);
       const table=$('zotTable63');
       const col=table?.querySelectorAll('colgroup col')[idx];
       const startX=e.clientX,startW=parseFloat(col?.style.width)||th.getBoundingClientRect().width;
       const startTW=parseFloat(table?.style.width)||table?.getBoundingClientRect().width||totalTableW;
       let latestW=Math.round(startW);
       const move=ev=>{
         latestW=Math.max(48,Math.min(560,Math.round(startW+ev.clientX-startX)));
         const diff=latestW-startW;
         if(col)col.style.width=latestW+'px';
         if(table)table.style.width=Math.round(startTW+diff)+'px';
       };
       const up=async()=>{
         document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);
         if(typeof desk!=='undefined')await desk.patch(s=>({colWidths62:{...(s.colWidths62||{}),[key]:latestW}}));
       };
       document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);
     };
   });
   // Preview pane vertical splitter drag
   const splitHandle=$('zotSplitHandle62'),splitBox=$('zotSplit60');
   if(splitHandle&&splitBox){
     splitHandle.onpointerdown=e=>{
       e.preventDefault();
       const startX=e.clientX,startW=$('zotInfo60').getBoundingClientRect().width;
       let latestW=Math.round(startW);
       const move=ev=>{
         latestW=Math.max(220,Math.min(680,Math.round(startW-(ev.clientX-startX))));
         splitBox.style.setProperty('--zot-prev',latestW+'px');
       };
       const up=async()=>{
         document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);
         if(typeof desk!=='undefined')await desk.patch({previewWidth62:latestW});
       };
       document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);
     };
   }
   box.querySelectorAll('[data-zsort]').forEach(th=>th.onclick=e=>{
     if(e.target.closest('[data-resize-col]'))return;
     const k=th.dataset.zsort;
     if(libSort60===k)libDesc60=!libDesc60;else{libSort60=k;libDesc60=!['title','authors','journal','cat','source','design','file'].includes(k)}
     renderLibrary60()
   });
   if($('zotAll60'))$('zotAll60').onchange=e=>{
     for(const d of sorted){if(e.target.checked)checked.add(d.id);else checked.delete(d.id)}
     updateChecks();renderLibrary60()
   };
   if($('zotAutoRename63'))$('zotAutoRename63').onclick=()=>{
     const targets=checked.size?list.filter(d=>checked.has(d.id)):sorted;
     library55.preview(targets);
   };
   if($('zotNonPaper61'))$('zotNonPaper61').onclick=()=>oneDesk.other55(list.filter(d=>checked.has(d.id)));
   if($('zotViewOther61'))$('zotViewOther61').onclick=()=>oneDesk.reviewHidden('非文献');
   if($('zotExport60'))$('zotExport60').onclick=()=>desk.export(list.filter(d=>checked.has(d.id)));
   if($('zotExclude60'))$('zotExclude60').onclick=()=>oneDesk.exclude(list.filter(d=>checked.has(d.id)));
   if($('zotClear60'))$('zotClear60').onclick=()=>{checked.clear();updateChecks();renderLibrary60()};
   if($('zotMoreBtn60'))$('zotMoreBtn60').onclick=()=>{libLimit60+=120;renderLibrary60()};
   if($('zotPrevTitle61')&&sel)$('zotPrevTitle61').ondblclick=()=>openPaper(sel);
   const openMetricTable66=(doc,meta)=>{
     if(typeof desk==='undefined'||typeof lab47==='undefined')return;
     const userMap=desk.state.metrics47||{};
     const builtinMap=lab47.builtinMetrics64||{};
     const seen=new Map();
     const norm=k=>lab47.norm(k);
     const curJ=String(meta?.journal||doc?.journal||'').trim();
     const curKey=curJ?norm(curJ):'';
     for(const [k,v] of Object.entries(userMap))seen.set(k,{journal:k,year:v.year||'',value:String(v.value??''),quartile:String(v.quartile||'').toUpperCase(),src:'用户导入',isCur:!!curKey&&k===curKey});
     for(const [k,v] of Object.entries(builtinMap)){
       if(seen.has(k)||k.length<=5&&Object.keys(builtinMap).some(o=>o.length>k.length&&builtinMap[o].value===v.value&&builtinMap[o].quartile===v.quartile))continue;
       seen.set(k,{journal:k,year:v.year||'',value:String(v.value??''),quartile:String(v.quartile||'').toUpperCase(),src:'内置示例 · 未核验',isCur:!!curKey&&k===curKey});
     }
     const allRows=[...seen.values()].sort((a,b)=>(b.isCur-a.isCur)||(Number(b.value)||0)-(Number(a.value)||0)||a.journal.localeCompare(b.journal));
     const curMatched=curKey?(userMap[curKey]||builtinMap[curKey]):null;
     desk.dialog('期刊影响因子（IF）与 JCR 分区明细表',`
       <p class="muted" style="margin:0 0 8px;font-size:12px">内置数据为静态示例，未逐项核实年份与学科。请按授权来源核对 IF 和 JCR 分区，用户导入数据优先。中文核心收录不代表 JCR 分区或影响因子。</p>
       ${doc?`<div class="zotMetricCur66">
         <div class="row split"><b>${esc(meta?.displayTitle||doc.title)}</b><span class="badge57">${curMatched?'IF '+esc(curMatched.value)+(curMatched.quartile?' · '+esc(curMatched.quartile):''):'暂未匹配'}</span></div>
         <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
           <input id="mEditJ66" placeholder="期刊全称或 ISSN" value="${esc(curJ)}" style="flex:2;min-width:160px">
           <input id="mEditIF66" placeholder="IF 如 5.2" value="${esc(curMatched?.value||'')}" style="width:78px">
           <input id="mEditYr66" placeholder="年份" value="${esc(curMatched?.year||String(new Date().getFullYear()))}" style="width:68px">
           <select id="mEditQ66" style="width:74px"><option value="">分区</option>${['Q1','Q2','Q3','Q4'].map(q=>'<option value="'+q+'"'+(curMatched?.quartile===q?' selected':'')+'>'+q+'</option>').join('')}</select>
           <button type="button" class="tiny primary" id="mEditSave66">保存该刊</button>
         </div>
       </div>`:''}
       <div class="row" style="gap:6px;margin:10px 0 6px">
         <input type="search" id="mFilter66" class="grow" placeholder="搜索期刊名称或 ISSN…">
         <select id="mQFilter66" style="width:92px"><option value="">全部分区</option><option value="Q1">仅 Q1</option><option value="Q2">仅 Q2</option><option value="Q3">仅 Q3</option><option value="Q4">仅 Q4</option></select>
         <small class="muted" id="mCount66"></small>
       </div>
       <div class="zotMetricWrap66"><table class="zotMetricTbl66"><thead><tr><th>期刊名称</th><th style="width:58px">年份</th><th style="width:68px">IF</th><th style="width:68px">JCR 分区</th><th style="width:76px">来源</th></tr></thead><tbody id="mBody66"></tbody></table></div>
     `,[['批量导入 JCR 数据表',()=>lab47.metrics()],['关闭',()=>{}]]);
     const drawRows=()=>{
       const q=($('mFilter66')?.value||'').trim().toLowerCase(),qf=$('mQFilter66')?.value||'';
       const listR=allRows.filter(r=>(!q||r.journal.includes(q))&&(!qf||r.quartile===qf));
       if($('mCount66'))$('mCount66').textContent='共 '+listR.length+' 刊';
       if($('mBody66'))$('mBody66').innerHTML=listR.map(r=>'<tr class="'+(r.isCur?'zotSel60':'')+'"><td>'+esc(r.journal)+'</td><td>'+esc(r.year)+'</td><td class="zotColIF">'+esc(r.value)+'</td><td>'+(r.quartile?'<span class="badge57">'+esc(r.quartile)+'</span>':'—')+'</td><td><small class="muted">'+esc(r.src)+'</small></td></tr>').join('')||'<tr><td colspan="5" style="text-align:center;color:var(--sub);padding:16px">无匹配期刊，可在上方直接补录或批量导入</td></tr>';
     };
     $('mFilter66').oninput=$('mQFilter66').onchange=drawRows;
     drawRows();
     if($('mEditSave66'))$('mEditSave66').onclick=async()=>{
       const j=$('mEditJ66').value.trim(),v=$('mEditIF66').value.trim(),yr=$('mEditYr66').value.trim(),qt=$('mEditQ66').value.trim();
       if(!j||!/^\d{1,3}(\.\d{1,4})?$/.test(v)||!/^20\d\d$/.test(yr)){$('deskErr').textContent='请填写有效期刊名、数字 IF 和四位年份。';return}
       await desk.patch(s=>({metrics47:{...(s.metrics47||{}),[norm(j)]:{year:yr,value:v,quartile:qt}}}));
       if(doc&&!doc.journal&&j)doc.journal=j;
       $('deskDialog').close();renderLibrary60();msg('已保存「'+j+'」的 IF 与分区');
     };
   };
   if($('zotPrevMetric66')&&sel)$('zotPrevMetric66').onclick=()=>openMetricTable66(sel,selMeta);
   box.querySelectorAll('tbody tr').forEach(tr=>{
     const d=sorted.find(x=>x.id===tr.dataset.zid);if(!d)return;
     tr.ondragstart=e=>{
       const ids=checked.has(d.id)&&checked.size>1?[...checked]:[d.id];
       draggedIds64=ids;
       e.dataTransfer.effectAllowed='move';
       e.dataTransfer.setData('application/x-reflantern-ids',JSON.stringify(ids));
       e.dataTransfer.setData('text/plain',ids.length>1?'移动 '+ids.length+' 篇文献':(d.zh||d.title));
       tr.classList.add('zotDragging64');
     };
     tr.ondragend=()=>{tr.classList.remove('zotDragging64')};
     tr.onclick=async e=>{
       if(e.target.matches('input[type=checkbox]')){togglePaper(d.id,e.target.checked);renderLibrary60();return}
       const metricBtn=e.target.closest('[data-zmetric]');
       if(metricBtn){e.stopPropagation();openMetricTable66(d,metaCache.get(d.id)||extractMeta61(d));return}
       const starBtn=e.target.closest('[data-zstar]');
       if(starBtn){e.stopPropagation();await desk.rate(d,{star:!d.star});renderLibrary60();return}
       const thumbBtn=e.target.closest('[data-zthumb]');
       if(thumbBtn){
         e.stopPropagation();
         const k=Number(thumbBtn.dataset.zthumb);
         await desk.rate(d,{rate:d.rate===k?0:k});
         renderLibrary60();return
       }
       libSelected60=d.id;renderLibrary60()
     };
     tr.ondblclick=e=>{if(!e.target.closest('input,button'))openPaper(d)};
     tr.oncontextmenu=e=>{e.preventDefault();desk.menu(d,e.clientX,e.clientY)}
   });
 }
 $('citeOpen52').hidden=initial!=='desk'||!window.webkit;
 $('citeOpen52').onclick=()=>citationDesk52(rows);
 $('size51').value=sizing51;
 $('size51').onchange=e=>{sizing51=e.target.value;refresh()};
 $('strong51').onclick=()=>{
   dense51=!dense51;setLens(lens);depth=1;refresh()
 };
 for(const b of modes)b.onclick=()=>{
   if(initial==='desk'&&b.dataset.mode==='groups'){
     if(key!=='all'||checkedView){goGroup('all');return}
     graphLayout='groups';home();return
   }
   graphLayout=b.dataset.mode;refresh()
 };
 function goGroup(k){
   if(working)return;
   if(checkedView){onlyChecked=false;$('filter').value='';clearTimeout(searchTimer);fullHits.clear()}
   selectGroup(!checkedView&&k===key?'all':k)
 }
 function showLegend(){
   const freq=legendCounts(nodes.map(a=>a.d),members,checkedView?'all':key);
   buttons=[];$('legend').replaceChildren();
   for(const k of groups.order)if(freq.has(k)){
     const b=document.createElement('button'),dot=document.createElement('i');
     dot.style.background=colors.get(k);
     b.title=labels.get(k)+' · '+freq.get(k)+' 篇（含多分类文献）';
     b.append(dot,document.createTextNode(labels.get(k).split(' / ').pop()+' '+freq.get(k)));
     b.onmouseenter=()=>{highlight=k;paint()};b.onmouseleave=()=>{highlight='';paint()};
     b.onclick=()=>goGroup(k);
     $('legend').append(b);buttons.push([k,b]);
   }
   return freq.size;
 }
 function inspect(){
   detail.hidden=!center;
   if(initial==='desk')$('shelf').hidden=!!center||!visible.length;
   $('legend').hidden=!!center;
   detail.replaceChildren();
   if(!center)return;
   const d=center.d;
   detail.innerHTML=`<div class="netPaper"><small></small><b></b><div class="row"><button id="netRead" class="primary">精读原文</button><button id="netMark"></button></div></div>
    <div class="netRelated"><div class="row split"><strong>相关文献 · ${picks.length}</strong><select id="netYears" aria-label="按与中心文献的发表年份关系筛选"><option value="all">全部年份</option><option value="older">更早</option><option value="newer">更晚</option></select></div><div id="netPeers"></div></div>`;
   const title=detail.querySelector('b'),meta=detail.querySelector('small');
   title.textContent=d.displayName84||d.zh||d.title;if(initial==='desk')bilingual48.label(title,d);title.title=[d.title,d.journal,d.doi,d.abstract||d.sample].filter(Boolean).join('\n').slice(0,950);
   meta.textContent=[center.year,labels.get(center.group),note51(d)].filter(Boolean).join(' · ');meta.title=[d.authors,meta.textContent].filter(Boolean).join(' · ');
   $('netRead').onclick=()=>openPaper(d);
   $('netMark').textContent=checked.has(d.id)?'取消勾选':'勾选';
   $('netMark').onclick=()=>togglePaper(d.id,!checked.has(d.id));
   if(initial==='desk'){
     if(window.webkit)$('netMark').after(desk.button('追踪引用',()=>citationDesk52(rows,d)));
     $('netMark').after(desk.button('摘要与标签',()=>desk.info(d)));
     title.ondblclick=()=>openPaper(d);title.oncontextmenu=e=>{e.preventDefault();desk.menu(d,e.clientX,e.clientY)};
   }
   const select=$('netYears');select.value=filterYear;select.disabled=!center.year;
   select.onchange=()=>{filterYear=select.value;inspect()};
   const peers=$('netPeers');
   for(const e of picks){
     const n=all[across(e,center.i)];
     if(filterYear!=='all'&&(!n.year||(filterYear==='older'?n.year>=center.year:n.year<=center.year)))continue;
     const b=document.createElement('button'),reason=strength51(e)+'关联 · '+graphReason(e,center.i);
     const proof=e.why.map(p=>p.proof).filter(Boolean).join(' · ');
     b.title=[n.d.title,reason,proof].filter(Boolean).join('\n');
     b.innerHTML='<span><i></i>'+esc((n.year?n.year+' · ':'')+(n.d.zh||n.d.title))+'</span><small>'+esc(reason+(proof?' · '+proof:''))+'</small>';
     b.querySelector('i').style.background=colors.get(n.group);
     if(initial==='desk'){
       const part=b.querySelector('span'),label=document.createElement('span');
       label.textContent=part.lastChild.textContent;part.lastChild.replaceWith(label);
       bilingual48.label(label,n.d,n.year?n.year+' · ':'')
     }
     b.onmouseenter=()=>{hover=n;paint()};b.onmouseleave=clear;b.onclick=e=>activatePaper(n.d,e);
     peers.append(b);
   }
   if(!peers.children.length)peers.textContent=picks.length?'该年份范围内暂无直接关联':'当前范围内暂无关联';
 }
 function refresh(){
   if(typeof renderStatusLights69==='function')renderStatusLights69();
   const isLib=graphLayout==='library'&&initial==='desk';
   const zotBox=$('zotLib60');
   const netControls=root.querySelector('.netControls');
   if(isLib){
     if(zotBox)zotBox.hidden=false;
     area.hidden=true;
     if(netControls)netControls.hidden=true;
     detail.hidden=true;$('legend').hidden=true;
     if($('layers53'))$('layers53').hidden=true;
     if($('expand53'))$('expand53').hidden=true;
     $('netStats').textContent=candidates.length.toLocaleString()+' 篇 · 全文库';
     const hasAnyYear=candidates.some(d=>paperYear(d));
     renderLibrary60();
     for(const b of modes){
       if(initial==='desk'&&b.dataset.mode==='groups')b.textContent=key!=='all'||checkedView?'← 全部主题':'主题图';
       if(b.dataset.mode==='time'){b.disabled=!hasAnyYear;b.title=hasAnyYear?'按题录发表年份排列':'当前题录缺少发表年份'}
       b.classList.toggle('on',graphLayout===b.dataset.mode);
       b.setAttribute('aria-pressed',String(graphLayout===b.dataset.mode));
     }
     return;
   }
   ensureGraph69();
   if(zotBox)zotBox.hidden=true;
   area.hidden=false;
   if(netControls)netControls.hidden=false;
   const selected=checkedView?all.filter(a=>checked.has(a.d.id)):all;
   scope=new Set(selected.map(n=>n.i));
   if(checkedView&&expandSeeds)for(const a of selected)for(const e of a.adj)scope.add(across(e,a.i));
   center=byId.get(trail.at(-1));
   if(!center||!scope.has(center.i)){center=null;trail=[]}
   picks=center?center.adj.filter(e=>scope.has(across(e,center.i))):[];
   if(center){
     const range=expandMap(all,center,depth,scope);
     scope=new Set([...range].filter(i=>scope.has(i)));
   }
   nodes=all.filter(a=>scope.has(a.i));lines=edges.filter(e=>scope.has(e.i)&&scope.has(e.j));
   let autoTrimmed60=false;
   if(initial==='desk'&&graphLayout==='network'&&!center&&!dense51&&nodes.length>40&&lines.length>nodes.length*2){
     const strongLines=lines.filter(e=>strength51(e)==='强');
     if(strongLines.length>=Math.min(12,nodes.length/3)){lines=strongLines;autoTrimmed60=true}
     else{
       const cap=new Map();
       lines=[...lines].sort((a,b)=>edge51(b)-edge51(a)).filter(e=>{
         const ca=cap.get(e.i)||0,cb=cap.get(e.j)||0;
         if(e.kind!=='topic'||(ca<2&&cb<2)){cap.set(e.i,ca+1);cap.set(e.j,cb+1);return true}
         return false
       });
       autoTrimmed60=true;
     }
   }
   for(const a of nodes)a.degree=0;
   for(const e of lines){e.a.degree++;e.b.degree++}
   if(dense51)nodes=nodes.filter(n=>n.degree>0||n===center);
   size51(nodes,lines,sizing51);
   ordered=[...nodes].sort((a,b)=>(b===center)-(a===center)||b.scale51-a.scale51||b.degree-a.degree);
   // Give each cluster a chance before using the remaining label budget.
   const counts53=new Map();
   for(const node of ordered){
     node.labelRank53=counts53.get(node.group)||0;
     counts53.set(node.group,node.labelRank53+1)
   }
   ordered.sort((a,b)=>a.labelRank53-b.labelRank53);
   $('strong51').setAttribute('aria-pressed',String(dense51));
   $('key51').textContent=(sizing51==='links'?'大点关联度高':'大点评分高 · 空心未评分')+' · '+(graphLayout==='network'?'强关联线粗、通常更短':'粗线关联强')+' · 金环收藏';
   highlight='';
   const count=center?0:showLegend();
   const stats=nodes.length.toLocaleString()+' 篇 · '+(center?'第 '+depth+' 层':count+' 个分类')+' · '+lines.length.toLocaleString()+' 条关联';
   if(initial==='desk'){
     $('layers53').classList.toggle('active53',dense51||lens!=='all'||sizing51!=='links');
     $('layers53').title='按关联依据筛选，调整点大小，查看图例';
   }
   $('netStats').textContent=stats+(skipped50?' · 题录不足 '+skipped50+' 篇未入图':'');
   $('netStats').title=$('netStats').textContent;
   $('netEmpty').textContent=dense51?'本范围没有强关联，点「只看强关联」返回。':skipped50?'题录不足，仍可在全文库查看。手动指定分类后可入图。':'没有匹配的文献';
   // Keep isolated papers on the canvas so a missing link cannot hide a paper.
   if(lensBar.isConnected){
     const available=checkedView&&!center?originalEdges.filter(e=>scope.has(e.i)&&scope.has(e.j)):originalEdges;
     const options=available===originalEdges?lensOptions:graphLens43(available,lens).options;
     for(const [i,b] of [...lensBar.children].entries()){
       const total=!center&&dense51?graphLens43(available,options[i].key).edges.filter(e=>strength51(e)==='强').length:options[i].count;
       b.textContent=options[i].label+(center?'':' '+total);
     }
   }
   $('netEmpty').hidden=!!nodes.length;
   const hasYear=nodes.some(a=>a.year);
   if(graphLayout==='time'&&!hasYear)graphLayout='network';
   $('netHint').textContent=graphLayout==='time'?'年份按篇数分配间距 · 纵轴为图内关联数':center?'点相邻文献继续探索':'点文献查看关联';
   if(checkedView&&expandSeeds&&!center){
     const count=nodes.length-selected.length;
     $('netHint').textContent=count?'新增 '+count+' 篇相关文献':'未找到更多关联文献';
   }
   if(center&&depth===2&&nodes.length===picks.length+1)$('netHint').textContent='未找到更远的关联';
   if(!center&&lens!=='all')$('netHint').textContent=lines.length?
     (lens==='topic'?'相似性仅供探索':'仅筛选连线，保留全部节点'):
     (lens==='doi'?'尚未匹配到直接引用':'当前范围暂无此类连线');
   if(dense51)$('netHint').textContent='强关联 · 按当前关系类型筛选';
   if(autoTrimmed60)$('netHint').textContent='当前 '+nodes.length+' 篇文献，已自动精简弱连线以防杂乱（筛选中可切换）';
   $('netBack').hidden=trail.length<2;$('netAll').hidden=!center;
   $('netGrow').hidden=center?!picks.length:!checkedView;
   $('netGrow').textContent=center?(depth===1?'再展开一层':'收起一层'):expandSeeds?'仅看起点':'拓展关联';
   subset.hidden=!checked.size||!!center;subset.textContent=checkedView?'返回结果':'只看勾选 '+checked.size;
   subset.classList.toggle('on',checkedView);

   for(const b of modes){
     if(initial==='desk'&&b.dataset.mode==='groups'){
       b.textContent=key!=='all'||checkedView?'← 全部主题':'主题图';
       b.title='点击分类展开关系网，双击文献精读'
     }
     if(b.dataset.mode==='time'){
       b.disabled=!hasYear;
       b.title=hasYear?'按题录发表年份排列':'当前题录缺少发表年份';
     }
     b.classList.toggle('on',graphLayout===b.dataset.mode);b.setAttribute('aria-pressed',String(graphLayout===b.dataset.mode))}
   for(const el of $('list').children)el.classList.toggle('seed',el.dataset.paper===center?.d.id);
   if(initial==='desk'){
     $('netHint').hidden=!center&&!checkedView&&lens==='all'&&!dense51&&!autoTrimmed60&&graphLayout!=='time';
     $('netHint').title=$('netHint').textContent;
   }
   if($('layers53'))$('layers53').hidden=false;
   if($('expand53'))$('expand53').hidden=false;
   inspect();fit();
 }
 function paint(){if(!frame)frame=requestAnimationFrame(draw)}
 function drawAxis(){
   ctx.font='11px -apple-system, sans-serif';ctx.textAlign='center';ctx.fillStyle=dark.matches?'#b1bfd5':'#64758e';
   ctx.strokeStyle=dark.matches?'#3c4861':'#e0e8f3';ctx.lineWidth=1;
   function tick(px,text){
     const left=px*z+x;
     if(left<12||left>w-12)return;
     ctx.fillText(text,left,h-10);
     ctx.beginPath();ctx.moveTo(left,8);ctx.lineTo(left,h-27);ctx.stroke();
   }
   let last=-Infinity;
   const end=axis.positions.get(axis.hi)*z+x;
   for(const [year,px] of axis.positions){
     const screen=px*z+x;
     if(screen<15||screen>w-15||screen-last<46||year!==axis.hi&&end-screen<46)continue;
     tick(px,year);last=screen;
   }
   if(axis.unknown)tick(w-32,'未知');
   ctx.textAlign='left';
 }
 function draw(){
   frame=0;
   for(const [k,b] of buttons)b.classList.toggle('lit',hover?members.get(hover.d.id).includes(k):k===highlight);
   ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
   if(axis)drawAxis();
   const lit=new Set();
   if(hover){
     lit.add(hover.i);
     for(const e of hover.adj)lit.add(across(e,hover.i));
   }else if(link51){lit.add(link51.i);lit.add(link51.j)}
   else if(highlight)for(const n of nodes)if(members.get(n.d.id).includes(highlight))lit.add(n.i);
   const focused=!!(hover||link51||highlight);
   const ink=dark.matches?'#edf4ff':'#213752',paper=dark.matches?'#202534':'#fff';
   const px=a=>a.x*z+x,py=a=>a.y*z+y,sz=a=>a.r*Math.sqrt(z)*(a===hover?1.45:1);
   ctx.save();
   if(axis){ctx.beginPath();ctx.rect(0,0,w,h-24);ctx.clip()}
   const edgeColor={linked:'#915fd4',doi:'#e77922',shared:'#c08a25',topic:dark.matches?'#a3b7df':'#7c94bb'};
   for(const e of lines){
     const a=e.a,b=e.b,hot=hover?(a===hover||b===hover):link51?e===link51:highlight?(lit.has(a.i)||lit.has(b.i)):center&&(a===center||b===center);
     if(!hot&&focused&&lines.length>2500)continue;
     const grouped=initial==='desk'&&graphLayout==='groups'&&!center;
     const power=edge51(e);
     ctx.globalAlpha=hot?.96:focused?.034:grouped&&a.group!==b.group&&!e.strong?.045+.13*power:Math.min(.91,(lines.length>450?.085:.16)+.77*power);
     if(grouped&&!hot&&!e.strong&&a.group===b.group)edgeColor.topic=colors.get(a.group);
     else edgeColor.topic=dark.matches?'#a3b7df':'#7c94bb';
     ctx.strokeStyle=hot&&!e.strong?(dark.matches?'#92b7ff':'#466bd2'):edgeColor[e.kind];
     ctx.lineWidth=(hot?1.1:.36)+3*power**1.45;
     if(e.kind==='shared')ctx.setLineDash([3,3]);
     ctx.beginPath();ctx.moveTo(px(a),py(a));ctx.lineTo(px(b),py(b));ctx.stroke();
     if(e.kind==='shared')ctx.setLineDash([]);
     if(e.kind==='doi'){
       for(const reason of e.why)if(reason.type==='doi'){
         const from=all[reason.from],to=all[reason.to],theta=Math.atan2(to.y-from.y,to.x-from.x);
         const u=px(to)-Math.cos(theta)*(sz(to)+1),v=py(to)-Math.sin(theta)*(sz(to)+1);
         ctx.beginPath();ctx.moveTo(u,v);
         for(const t of [theta-.46,theta+.46])ctx.lineTo(u-7*Math.cos(t),v-7*Math.sin(t));
         ctx.fillStyle=ctx.strokeStyle;ctx.fill();
       }
     }
   }
   function dot(a){
     const radius=sz(a),tint=colors.get(highlight&&lit.has(a.i)?highlight:a.group);
     ctx.globalAlpha=focused&&!lit.has(a.i)?.13:1;
     ctx.beginPath();ctx.arc(px(a),py(a),radius,0,Math.PI*2);const hollow=sizing51==='rating'&&!a.d.rate;
     ctx.fillStyle=hollow?paper:tint;ctx.fill();
     ctx.lineWidth=hollow?1:radius>4?1.2:.55;ctx.strokeStyle=hollow?tint:paper;ctx.stroke();
     if(a.d.star){
       ctx.beginPath();ctx.arc(px(a),py(a),radius+1.5,0,Math.PI*2);
       ctx.lineWidth=1.7;ctx.strokeStyle=dark.matches?'#ffcf61':'#bc7600';ctx.stroke()
     }
     if(a===hover||a===center||checked.has(a.d.id)&&(expandSeeds||!checkedView&&checked.size<rows.length)){
       ctx.beginPath();ctx.arc(px(a),py(a),radius+2,0,Math.PI*2);ctx.lineWidth=a===center?2:1;ctx.strokeStyle=a===center?ink:tint;ctx.stroke();
     }
   }
   for(const a of nodes)if(a!==hover&&a!==center)dot(a);
   if(center)dot(center);if(hover&&hover!==center)dot(hover);
   const boxes=[];topicsOnCanvas=[];paperLabels=[];
   if(initial==='desk'&&graphLayout==='groups'&&!center&&nodes.length&&z<1.7){
     const areas=new Map();
     for(const n of nodes){
       if(n.topicY===null)continue;
       const a=areas.get(n.group)||{x:n.topicX*z+x,y:n.topicY*z+y,size:0};
       a.size++;areas.set(n.group,a)
     }
     ctx.font='600 12px -apple-system, sans-serif';ctx.globalAlpha=focused?.35:1;
     for(const [k,a] of [...areas].sort((a,b)=>b[1].size-a[1].size)){
       const label=clip(labels.get(k).split(' / ').pop(),8)+' · '+a.size;
       const width=ctx.measureText(label).width+29;
       const left=Math.max(5,Math.min(w-width-5,a.x-width/2)),top=a.y;
       if(top<4||top>h-28||a.x<0||a.x>w||boxes.some(b=>Math.abs(top-b.y)<29&&left<b.r+6&&left+width>b.x-6))continue;
       boxes.push({x:left,r:left+width,y:top});topicsOnCanvas.push({left,top,width,k});
       ctx.beginPath();ctx.roundRect(left,top,width,24,7);ctx.fillStyle=paper;ctx.fill();
       ctx.lineWidth=1;ctx.strokeStyle=dark.matches?'#454e63':'#dae0ed';ctx.stroke();
       ctx.beginPath();ctx.arc(left+10,top+12,3.5,0,Math.PI*2);ctx.fillStyle=colors.get(k);ctx.fill();
       ctx.fillStyle=ink;ctx.fillText(label,left+19,top+16)
     }
     ctx.restore();return
   }
   ctx.font='500 11px -apple-system, sans-serif';ctx.lineJoin='round';ctx.globalAlpha=1;
   const captions=new Set();
   for(const a of ordered){
     if(focused&&!lit.has(a.i)||!a.degree&&nodes.length>12)continue;
     const raw=String(a.d.zh||a.d.title||'').replace(/\.pdf$/i,'').trim();
     if(/^\d{8,}$/.test(raw)&&!a.d.authors)continue;
     const label=a.d.authors?paperName(a.d):Array.from(raw).length>16?clip(raw,15)+'…':raw;
     if(!label||captions.has(label))continue;
     const l=ctx.measureText(label).width;
     if(px(a)<0||px(a)>w||py(a)<0||py(a)>h)continue;
     const box=label53(px(a),py(a),sz(a),l,w,h-(axis?24:0),boxes);
     if(!box)continue;
     const left=box.x,top=box.y+12;
     if(initial==='desk')paperLabels.push({box,node:a});
     boxes.push(box);captions.add(label);ctx.strokeStyle=paper;ctx.lineWidth=4;ctx.strokeText(label,left,top);ctx.fillStyle=ink;ctx.fillText(label,left,top);
     if(boxes.length>=Math.min(32,Math.ceil(w*h*z/64000)))break;
   }
   ctx.restore();
 }
 function clear(){hover=null;link51=null;tip.hidden=true;canvas.style.cursor='grab';paint()}
 function fit(){
   cancelClick();
   if(!area.isConnected)return;
   w=area.clientWidth;h=area.clientHeight;if(w<20||h<20)return;
   ratio=Math.min(devicePixelRatio||1,2);canvas.width=w*ratio;canvas.height=h*ratio;
   axis=arrangeNetwork(nodes,lines,w,h,center,center&&initial==='desk'&&graphLayout==='groups'?'network':graphLayout,sizing51);z=1;x=y=0;hover=null;link51=null;tip.hidden=true;canvas.style.cursor="grab";cancelAnimationFrame(frame);draw();
 }
 function zoom(scale,cx=w/2,cy=h/2){
   cancelClick();
   const next=Math.max(1,Math.min(16,z*scale));
   x=cx-(cx-x)*next/z;y=cy-(cy-y)*next/z;z=next;
   if(z===1)x=y=0;
   clear();
 }
 $('zoomIn').onclick=()=>zoom(1.5);$('zoomOut').onclick=()=>zoom(1/1.5);$('fitNet').onclick=fit;
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.003),e.offsetX,e.offsetY)};
 function hit(e){
   let best=null,dist=Infinity;
   for(const n of nodes){
     const dx=n.x*z+x-e.offsetX,dy=n.y*z+y-e.offsetY,r=dx*dx+dy*dy;
     if(r<dist&&r<(n.r*Math.sqrt(z)+4)**2){best=n;dist=r}
   }
   return best;
 }
 const captionAt=e=>paperLabels.find(({box})=>
   e.offsetX>=box.x&&e.offsetX<=box.r&&e.offsetY>=box.y&&e.offsetY<=box.b)?.node;
 const topicAt=e=>topicsOnCanvas.find(a=>e.offsetX>=a.left&&e.offsetX<=a.left+a.width&&e.offsetY>=a.top&&e.offsetY<=a.top+24);
 canvas.onpointermove=e=>{
   if(!drag&&topicAt(e)){if(hover||link51)clear();canvas.style.cursor='pointer';return}
   if(drag){
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
     if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
     if(drag.moved){cancelClick();x=drag.ox+dx;y=drag.oy+dy;clear()}return;
   }
   const n=hit(e);
   if(!n&&captionAt(e)){if(hover||link51)clear();canvas.style.cursor='pointer';return}
   if(n){
     if(hover===n)return;
     hover=n;link51=null;canvas.style.cursor='pointer';
     const d=n.d,why=[...new Set(n.adj.filter(a=>scope.has(across(a,n.i))).map(a=>strength51(a)+'关联 · '+graphReason(a,n.i)))].slice(0,2);
     tip.innerHTML='<b>'+esc(d.zh||d.title)+'</b><span>'+esc([n.year,d.authors,...members.get(d.id).map(k=>labels.get(k))].filter(Boolean).join(' · '))+'</span><span>'+esc(note51(d))+'</span><span>'+n.degree+' 条关联'+(why.length?' · '+esc(why.join('、')):'')+'</span>';
   }else{
     // Nearest visible segment, inside a narrow screen-space hit area. Nodes win.
     let nearest=null,min=6.25;
     for(const edge of lines){
       const dx=(edge.b.x-edge.a.x)*z,dy=(edge.b.y-edge.a.y)*z;
       const ux=e.offsetX-(edge.a.x*z+x),uy=e.offsetY-(edge.a.y*z+y);
       const t=(ux*dx+uy*dy)/(dx*dx+dy*dy||1);
       if(t<=0||t>=1)continue;
       const dist=(ux-t*dx)**2+(uy-t*dy)**2;
       if(dist<min){min=dist;nearest=edge}
     }
     if(!nearest){if(hover||link51)clear();return}
     if(link51===nearest)return;
     link51=nearest;hover=null;canvas.style.cursor='help';
     const a=nearest.a.d,b=nearest.b.d;
     tip.innerHTML='<b>'+strength51(nearest)+'关联 · '+esc(graphReason(nearest,nearest.i))+'</b><span>'+esc(a.zh||a.title)+'</span><span>'+esc(b.zh||b.title)+'</span>';
   }
   tip.hidden=false;
   tip.style.left=Math.max(4,Math.min(w-tip.offsetWidth-5,e.offsetX+14))+'px';
   tip.style.top=Math.max(4,e.offsetY+tip.offsetHeight+20<h?e.offsetY+14:e.offsetY-tip.offsetHeight-14)+'px';paint();
 };
 canvas.onpointerleave=clear;canvas.onpointercancel=()=>{cancelClick();drag=null;clear()};
 canvas.onpointerdown=e=>{if(e.button===0){if(e.isTrusted)canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,ox:x,oy:y}}};
 canvas.onpointerup=e=>{
   const click=drag&&!drag.moved;drag=null;
   if(click&&topicAt(e)){cancelClick();goGroup(topicAt(e).k);return}
   const n=click&&(hit(e)||captionAt(e));if(!n){cancelClick();return}
   if(e.metaKey||e.ctrlKey){cancelClick();togglePaper(n.d.id,!checked.has(n.d.id));return}
   activatePaper(n.d,e);
 };
 if(initial==='desk'){
   canvas.oncontextmenu=e=>{e.preventDefault();cancelClick();const n=!topicAt(e)&&(hit(e)||captionAt(e));if(n)desk.menu(n.d,e.clientX,e.clientY)};
 }
 const observer=new ResizeObserver(()=>{if(area.clientWidth!==w||area.clientHeight!==h)fit()});
 observer.observe(area);dark.addEventListener('change',paint);
 overviewSession={same:(next,k,c)=>key===k&&checkedView===c&&rows.length===next.length&&rows.every((r,i)=>r===next[i]),
   focus,refresh,syncChecks(){
     subset.hidden=!checked.size||!!center;
     subset.textContent=checkedView?'返回结果':'只看勾选 '+checked.size;
     if(center)$('netMark').textContent=checked.has(center.d.id)?'取消勾选':'勾选';
     for(const el of $('list').children)el.classList.toggle('seed',el.dataset.paper===center?.d.id);
     if(graphLayout==='library'&&initial==='desk')renderLibrary60();
     else paint();
   },stop(){cancelClick();observer.disconnect();dark.removeEventListener('change',paint);cancelAnimationFrame(frame)}};
 refresh();
}

function label53(x, y, r, width, W, H, boxes) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(r) || !Number.isFinite(width) || !Number.isFinite(W) || !Number.isFinite(H)) return null;
  if (!(r > 0) || !(width > 0) || !(W > 0) || !(H > 0)) return null;
  if (!Array.isArray(boxes)) return null;
  for (let i = 0; i < boxes.length; i++) {
    const q = boxes[i];
    if (q == null || !Number.isFinite(q.x) || !Number.isFinite(q.y) || !Number.isFinite(q.r) || !Number.isFinite(q.b)) return null;
  }
  const h = 16;
  const candidates = [
    { x: x - width / 2, y: y - r - 21, r: x - width / 2 + width, b: y - r - 5 },
    { x: x - width / 2, y: y + r + 5, r: x - width / 2 + width, b: y + r + 21 },
    { x: x + r + 5, y: y - 8, r: x + r + 5 + width, b: y + 8 },
    { x: x - r - 5 - width, y: y - 8, r: x - r - 5, b: y + 8 }
  ];
  for (let i = 0; i < candidates.length; i++) {
    const a = candidates[i];
    if (a.x < 4 || a.y < 4 || a.r > W - 4 || a.b > H - 4) continue;
    let ok = true;
    for (let j = 0; j < boxes.length; j++) {
      const q = boxes[j];
      if (!(a.r + 4 <= q.x || q.r + 4 <= a.x || a.b + 4 <= q.y || q.b + 4 <= a.y)) {
        ok = false;
        break;
      }
    }
    if (ok) return { x: a.x, y: a.y, r: a.r, b: a.b };
  }
  return null;
}

function isGraphClick54(p) {
  return p !== null &&
    typeof p === "object" &&
    typeof p.id === "string" &&
    p.id.length > 0 &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    Number.isFinite(p.time);
}

function pair54(a, b, limit) {
  if (!isGraphClick54(a) || !isGraphClick54(b)) return false;
  if (!Number.isFinite(limit) || limit <= 0) return false;
  if (a.id !== b.id) return false;
  const dt = b.time - a.time;
  if (dt < 0 || dt > limit) return false;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return dx * dx + dy * dy <= 36;
}
