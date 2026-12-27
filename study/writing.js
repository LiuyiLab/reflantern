// Research Writing Studio · Word-like Blank Page + Markdown Mode + Left Papers/Corpus + Built-in & Custom Journal Citation Formats
const writingStudio67=(()=>{
 const builtinStyles={
   gbt:{name:'GB/T 7714-2015（国标）',inline:(n)=>'['+n+']',
     ref:(n,m)=>'['+n+'] '+(m.authors||'佚名')+'. '+m.title+'[J]. '+(m.journal||'期刊')+(m.year?', '+m.year:'')+(m.doi?'. DOI: '+m.doi:'')+'.'},
   cma:{name:'中华医学会系列杂志',inline:(n)=>'['+n+']',
     ref:(n,m)=>'['+n+'] '+(m.authors||'佚名')+'. '+m.title+'[J]. '+(m.journal||'中华医学杂志')+(m.year?', '+m.year:'')+(m.doi?'. DOI: '+m.doi:'')+'.'},
   vancouver:{name:'Vancouver / JAMA / NEJM',inline:(n)=>'['+n+']',
     ref:(n,m)=>n+'. '+(m.authors||'Anonymous')+'. '+m.title+'. '+(m.journal||'Journal')+'. '+(m.year||'n.d.')+(m.doi?'; doi:'+m.doi:'')+'.'},
   lancet:{name:'The Lancet（柳叶刀）',inline:(n)=>'['+n+']',
     ref:(n,m)=>n+' '+(m.authors||'Anonymous')+'. '+m.title+'. '+(m.journal||'Lancet')+' '+(m.year||'n.d.')+(m.doi?'; https://doi.org/'+m.doi:'')+'.'},
   nature:{name:'Nature / Nature Medicine',inline:(n)=>'['+n+']',
     ref:(n,m)=>n+'. '+(m.authors||'Anonymous')+'. '+m.title+'. *'+(m.journal||'Nature')+'* ('+(m.year||'n.d.')+')'+(m.doi?'. https://doi.org/'+m.doi:'')+'.'},
   cell:{name:'Cell / Science',inline:(n)=>'['+n+']',
     ref:(n,m)=>n+'. '+(m.authors||'Anonymous')+' ('+(m.year||'n.d.')+'). '+m.title+'. *'+(m.journal||'Cell')+'*'+(m.doi?'. https://doi.org/'+m.doi:'')+'.'},
   apa:{name:'APA 7th（著者-年份）',inline:(n,m)=>'('+((m.authors||'Anon').split(/[,;，；]/)[0].trim().split(/\s+/).pop()||'Anon')+', '+(m.year||'n.d.')+')',
     ref:(n,m)=>(m.authors||'Anonymous')+' ('+(m.year||'n.d.')+'). '+m.title+'. *'+(m.journal||'Journal')+'*'+(m.doi?'. https://doi.org/'+m.doi:'')+'.'},
   ieee:{name:'IEEE 格式',inline:(n)=>'['+n+']',
     ref:(n,m)=>'['+n+'] '+(m.authors||'Anonymous')+', "'+m.title+'," *'+(m.journal||'Journal')+'*, '+(m.year||'n.d.')+(m.doi?', doi: '+m.doi:'')+'.'}
 };
 const writingModes76={
   imrad:{
     name:'原创论著',
     hint:'遵循 IMRaD / CONSORT / STROBE 规范，突出研究设计、统计效应量（OR/HR/95%CI/P值）、机制讨论与局限。',
     placeholder:'如：根据已插入语料扩写讨论段，对比既往研究差异并补充临床局限，保留 [1][2] 角标…',
     guide:'你现在是医学原创论著（IMRaD）写作专家。请严格遵循 CONSORT/STROBE 学术论著风格：语言客观克制、逻辑严密，精准表述研究设计、样本与统计量（如 OR/HR、95%CI、P 值），在讨论中着重阐明机制、临床意义及局限性，避免空泛套话。'
   },
   meta:{
     name:'Meta 分析',
     hint:'遵循 PRISMA 2020 规范，强调合并效应量、异质性（I²/Q检验）、随机/固定效应模型、亚组/敏感性分析与发表偏倚。',
     placeholder:'如：基于语料撰写 Meta 分析结果与异质性讨论，说明随机效应模型选择与漏斗图偏倚，保留 [1][2] 角标…',
     guide:'你现在是循证医学 Meta 分析写作专家。请严格遵循 PRISMA 2020 规范：准确使用合并效应量（WMD/SMD/RR/OR/HR 及 95%CI）、异质性指标（I²、Cochran Q 检验）、模型选择依据（随机/固定效应）、亚组分析、敏感性分析、发表偏倚（Egger/漏斗图）及 GRADE 证据质量分级表述。'
   },
   review:{
     name:'系统综述',
     hint:'横向整合多篇文献证据，对比不同队列与机制分歧，提炼当前共识、证据缺口与未来方向，不机械罗列摘要。',
     placeholder:'如：横向对比已插入语料中不同干预方案的疗效差异，总结机制共性与证据缺口，保留 [1][2] 角标…',
     guide:'你现在是医学系统综述/文献综述写作专家。请避免逐篇罗列摘要，而是按主题与机制横向整合多篇文献，清晰对比不同研究设计、人群与结局的共识与分歧，提炼当前证据缺口与未来研究方向。'
   },
   guideline:{
     name:'指南 / 共识',
     hint:'采用循证推荐意见分级与证据质量表述，兼顾适用人群、干预路径、禁忌证与临床可操作性。',
     placeholder:'如：结合语料起草一条临床推荐意见及其证据依据说明，保留 [1][2] 角标…',
     guide:'你现在是临床实践指南与专家共识写作专家。请采用规范的「推荐意见 + 证据依据 + 临床实施要点」结构，区分证据质量与推荐强度，语言明确、具临床可操作性，并注明适用人群与注意事项。'
   },
   case:{
     name:'病例报告',
     hint:'遵循 CARE 规范，突出病例罕见性、鉴别诊断思路、时间轴诊疗经过与临床警示，注意患者隐私脱敏。',
     placeholder:'如：按 CARE 规范润色病例诊疗经过，并结合语料撰写鉴别诊断与临床启示，保留 [1][2] 角标…',
     guide:'你现在是医学病例报告（CARE 规范）写作专家。请按清晰时间轴呈现主诉、检查、鉴别诊断、治疗调整与随访结局，突出本例的临床少见性、诊治关键转折点与借鉴意义，严格避免暴露可识别患者隐私信息。'
   },
   grant:{
     name:'基金标书',
     hint:'紧扣国自然/临床课题评审视角，围绕「临床痛点 → 科学问题 → 证据缺口 → 核心假说 → 创新性」层层推进。',
     placeholder:'如：基于已插入文献凝练立项依据中的关键科学问题与研究假说，保留 [1][2] 角标…',
     guide:'你现在是国家自然科学基金与临床医学课题标书写作专家。请以评审专家视角组织「临床痛点 → 既往进展 → 关键证据缺口 → 科学假说 → 研究创新与可行性」的递进逻辑，论点鲜明、有说服力且紧扣文献依据。'
   },
   popular:{
     name:'医学科普',
     hint:'将循证医学证据转化为通俗、有温度、有条理的科普表达，解释专业概念并给出可落地建议。',
     placeholder:'如：把当前专业段落改写成通俗易懂的公众号医学科普，保留科学准确性与 [1][2] 来源角标…',
     guide:'你现在是循证医学科普写作专家。请将复杂的临床与科研证据转化为大众易懂、准确克制、有温度的中文科普表达：善用日常类比解释机制，杜绝夸大疗效或绝对化承诺，给出清晰可落地的健康建议。'
   },
   sci:{
     name:'SCI 英文润色',
     hint:'按顶刊（NEJM / Lancet / JAMA）母语学术英文标准润色或中译英，保持术语精准、句式简练有力。',
     placeholder:'如：将当前中文段落翻译并润色为 NEJM/Lancet 风格的学术英文，严格保留 [1][2] 角标…',
     guide:'You are a senior native-English medical manuscript editor for top journals (NEJM, The Lancet, JAMA, Nature Medicine). Translate or polish the provided text into concise, publication-ready academic English with accurate medical terminology, formal tone, and clear flow. Strictly preserve all citation markers like [1], [2].'
   }
 };
 let state={
   title:'未命名文稿',
   style:'gbt',
   customTpl:'[{n}] {authors}. {title}[J]. {journal}, {year}.',
   customInline:'[{n}]',
   editMode:'rich', // 'rich' (Word-like) | 'md' (Markdown)
   fontSize:'15px',
   sideTab:'corpus', // 'corpus' | 'papers'
   aiOpen:false,
   tpl:'imrad',
   aiPrompt:'',
   paperQuery:'',
   corpusQuery:'',
   corpusCat:'all',
   aiOutput:'',
   aiBusy:false,
   citeMap:{},
   html:'<p><br></p>',
   md:''
 };
 let loaded=false,saveTimer=null;

 function getStyle(key){
   if(key==='custom'){
     const tpl=state.customTpl||'[{n}] {authors}. {title}[J]. {journal}, {year}.';
     const inl=state.customInline||'[{n}]';
     return {
       name:'自定义格式',
       inline:(n,m)=>{
         const first=(m.authors||'Anon').split(/[,;，；]/)[0].trim().split(/\s+/).pop()||'Anon';
         return inl.replace(/\{n\}/g,String(n)).replace(/\{author\}/g,first).replace(/\{year\}/g,m.year||'n.d.');
       },
       ref:(n,m)=>tpl
         .replace(/\{n\}/g,String(n))
         .replace(/\{authors\}/g,m.authors||'佚名')
         .replace(/\{title\}/g,m.title||'')
         .replace(/\{journal\}/g,m.journal||'未标注期刊')
         .replace(/\{year\}/g,m.year||'n.d.')
         .replace(/\{doi\}/g,m.doi||'')
     };
   }
   return builtinStyles[key]||builtinStyles.gbt;
 }
 function loadDraft(){
   if(loaded)return;loaded=true;
   const saved=typeof desk!=='undefined'?desk.state?.writingDoc73:null;
   if(saved){
     state.title=saved.title||state.title;
     state.style=saved.style||'gbt';
     if(saved.customTpl)state.customTpl=saved.customTpl;
     if(saved.customInline)state.customInline=saved.customInline;
     if(saved.fontSize)state.fontSize=saved.fontSize;
     if(saved.tpl&&writingModes76[saved.tpl])state.tpl=saved.tpl;
     state.citeMap=saved.citeMap&&typeof saved.citeMap==='object'?{...saved.citeMap}:{};
     state.html=typeof saved.html==='string'&&saved.html.trim()?saved.html:'<p><br></p>';
     state.md=typeof saved.md==='string'?saved.md:htmlToMarkdown(state.html);
   }
 }
 function draft83(){
   const {title,style,tpl,customTpl,customInline,fontSize,citeMap,html,md}=state;
   return {title,style,tpl,customTpl,customInline,fontSize,citeMap:{...citeMap},html,md};
 }
 async function swapDraft83(next,restoring=false){
   syncFromActiveEditor();
   clearTimeout(saveTimer);
   const previous=draft83();
   try {
     await desk.patch(s=>{
       const backups=[...(s.writingBackups83||[])];
       if(restoring)backups.pop();
       return {writingBackups83:[...backups,previous],writingDoc73:next};
     });
   }catch(e){scheduleSave();throw e}
   Object.assign(state,next);
 }
 function stable83(id){
   if(!/^[a-zA-Z0-9_-]{1,41}$/.test(id)&&!/^z:[A-Za-z0-9]{8}$/.test(id))throw Error('无法创建稳定引用标记，请核对来源。');
   return 'RL_'+String(id).replace(/^z:/,'z_');
 }
 function resolve83(key){
   const pool=[...desk.all];
   for(const entry of desk.state?.customCorpus67||[])if(/^custom_\d+$/.test(entry.paperId)&&!pool.some(p=>p.id===entry.paperId))pool.push({id:entry.paperId});
   const hits=pool.filter(p=>{
     const ids=[p.id,...(p.ids||[])];
     if(ids.some(id=>id===key||stable83(id)===key))return true;
     if(key.startsWith('RL_'))return 'RL_'+String(p.id).slice(0,8)===key;
     const m=metaForPaper(p.id);
     const au=(m.authors||'Ref').split(/[,;，；\s]+/)[0].replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g,'').slice(0,10)||'Ref';
     return au+(m.year||'').slice(0,4)+'_'+(String(p.id).replace(/[^A-Za-z0-9]/g,'').slice(-4)||'0000')===key;
   });
   if(hits.length!==1)throw Error('引用「'+key+'」'+(hits.length?'匹配多篇文献':'未匹配')+'，请重新复制占位符。');
   return hits[0];
 }
 function plan83(paras,style,editor=false){
   const st=getStyle(style),order=[],refs=[],markers83=Object.create(null);
   const lines=paras.map(line=>String(line).replace(/\{@([^{}\s]+)\}/g,(_,key)=>{
     const paper=resolve83(key),pid=paper.id;
     if(!order.includes(pid)){order.push(pid);refs.push(st.ref(order.length,metaForPaper(pid)))}
     const n=order.indexOf(pid)+1;
     markers83[key]={id:stable83(pid),inline:st.inline(n,metaForPaper(pid))};
     return editor?'['+n+']':markers83[key].inline;
   }));
   if(!order.length)throw Error('未发现卷中灯引用标记，未改动文稿。');
   return {order,refs,markers83,lines};
 }
 function scheduleSave(){
   clearTimeout(saveTimer);
   saveTimer=setTimeout(()=>{
     if(typeof desk==='undefined')return;
     desk.patch(()=>({writingDoc73:draft83()})).catch(()=>msg('草稿保存失败，请先另存。'));
   },450);
 }
 function metaForPaper(pid){
   const d=(typeof desk!=='undefined'?desk.all:[]).find(x=>x.id===pid||(x.ids||[]).includes(pid));
   if(d){
     const m=typeof lab47!=='undefined'?lab47.meta(d):d;
     return {id:d.id,title:(d.aliasTitle||d.title||'').replace(/\.pdf$/i,''),authors:m.authors||d.authors||'',journal:m.journal||d.journal||'',year:String(m.year||d.year||'').match(/(?:19|20)\d\d/)?.[0]||'',doi:m.doi||d.doi||''};
   }
   const custom=(typeof desk!=='undefined'&&desk.state?.customCorpus67)||[];
   const c=custom.find(x=>x.paperId===pid);
   if(c)return {id:pid,title:c.sourceTitle||'自定义文献',authors:c.authors||'',journal:c.journal||'',year:c.year||'',doi:c.doi||''};
   return {id:pid,title:'来源文献 ('+pid.slice(0,12)+')',authors:'',journal:'',year:'',doi:''};
 }
 function htmlToMarkdown(html){
   const div=document.createElement('div');div.innerHTML=html||'';
   const walk=node=>{
     if(node.nodeType===3)return node.textContent;
     if(node.nodeType!==1)return '';
     const tag=node.tagName.toLowerCase();
     const inner=[...node.childNodes].map(walk).join('');
     if(tag==='h1')return '# '+inner.trim()+'\n\n';
     if(tag==='h2')return '## '+inner.trim()+'\n\n';
     if(tag==='h3')return '### '+inner.trim()+'\n\n';
     if(tag==='strong'||tag==='b')return '**'+inner+'**';
     if(tag==='em'||tag==='i')return '*'+inner+'*';
     if(tag==='u')return '<u>'+inner+'</u>';
     if(tag==='blockquote')return '> '+inner.trim().replace(/\n/g,'\n> ')+'\n\n';
     if(tag==='li')return '- '+inner.trim()+'\n';
     if(tag==='ul'||tag==='ol')return inner+'\n';
     if(tag==='hr')return '\n---\n\n';
     if(tag==='br')return '\n';
     if(tag==='p'||tag==='div')return inner.trim()?inner.trim()+'\n\n':'';
     return inner;
   };
   return [...div.childNodes].map(walk).join('').replace(/\n{3,}/g,'\n\n').trim();
 }
 function markdownToHtml(md){
   const lines=String(md||'').split('\n');
   const out=[];
   for(const ln of lines){
     const s=esc(ln).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
     if(/^###\s+/.test(ln))out.push('<h3>'+s.replace(/^###\s+/,'')+'</h3>');
     else if(/^##\s+/.test(ln))out.push('<h2>'+s.replace(/^##\s+/,'')+'</h2>');
     else if(/^#\s+/.test(ln))out.push('<h1>'+s.replace(/^#\s+/,'')+'</h1>');
     else if(/^>\s+/.test(ln))out.push('<blockquote>'+s.replace(/^>\s+/,'')+'</blockquote>');
     else if(/^[-*]\s+/.test(ln))out.push('<p>• '+s.replace(/^[-*]\s+/,'')+'</p>');
     else if(/^---+$/.test(ln.trim()))out.push('<hr>');
     else if(ln.trim())out.push('<p>'+s+'</p>');
   }
   return out.length?out.join(''):'<p><br></p>';
 }
 function syncFromActiveEditor(){
   if(state.editMode==='rich'){
     const ed=$('wsRich73');
     if(ed){state.html=ed.innerHTML;state.md=htmlToMarkdown(state.html)}
   }else{
     const ta=$('wsMd73');
     if(ta){state.md=ta.value;state.html=markdownToHtml(state.md)}
   }
 }
 // Renumber [1],[2],... sequentially by appearance order in the document and rebuild references
 function renumberCitations(){
   syncFromActiveEditor();
   const oldMap=state.citeMap||{};
   const re=/\[(\d+)\]/g;
   const text=state.editMode==='rich'?($('wsRich73')?.innerText||state.md):state.md;
   const order=[],pidToNew=new Map();
   for(const m of text.matchAll(re)){
     const pid=oldMap[m[1]];
     if(!pid)continue;
     if(!pidToNew.has(pid)){const n=order.length+1;pidToNew.set(pid,n);order.push({n,pid})}
   }
   const nextMap={};
   for(const {n,pid} of order)nextMap[String(n)]=pid;
   const replaceNums=s=>s.replace(re,(full,num)=>{
     const pid=oldMap[num];
     if(!pid)return full;
     const nn=pidToNew.get(pid);
     return nn?'['+nn+']':full;
   });
   state.html=replaceNums(state.html);
   state.md=replaceNums(state.md);
   state.citeMap=nextMap;
   if(state.editMode==='rich'&&$('wsRich73'))$('wsRich73').innerHTML=state.html;
   if(state.editMode==='md'&&$('wsMd73'))$('wsMd73').value=state.md;
 }
 function buildRefs(){
   const st=getStyle(state.style);
   const order=Object.entries(state.citeMap)
     .map(([n,pid])=>({n:Number(n),pid,meta:metaForPaper(pid)}))
     .sort((a,b)=>a.n-b.n);
   const metaByNum=new Map(order.map(x=>[String(x.n),x.meta]));
   const refs=order.map(x=>st.ref(x.n,x.meta));
   const formattedMd=state.md.replace(/\[(\d+)\]/g,(full,num)=>{
     const meta=metaByNum.get(num);
     return meta?st.inline(Number(num),meta):full;
   })+(refs.length?'\n\n## 参考文献\n\n'+refs.join('\n\n'):'');
   return {order,refs,formattedMd,styleName:st.name};
 }
 function allocateNum(pid){
   for(const [k,v] of Object.entries(state.citeMap))if(v===pid)return Number(k);
   let next=1;while(state.citeMap[String(next)])next++;
   state.citeMap[String(next)]=pid;
   return next;
 }
 function insertCitationOrCorpus(paperId,textSnippet){
   syncFromActiveEditor();
   const num=allocateNum(paperId);
   const tag='['+num+']';
   if(state.editMode==='rich'){
     const ed=$('wsRich73');
     if(ed){
       ed.focus();
       const htmlInsert=textSnippet?'<p>'+esc(textSnippet)+' <sup class="wsCite67">'+tag+'</sup></p>':'<sup class="wsCite67">'+tag+'</sup>';
       const sel=window.getSelection();
       if(sel&&sel.rangeCount&&ed.contains(sel.anchorNode)){
         document.execCommand('insertHTML',false,htmlInsert);
       }else{
         ed.insertAdjacentHTML('beforeend',htmlInsert);
       }
       state.html=ed.innerHTML;state.md=htmlToMarkdown(state.html);
     }
   }else{
     const ta=$('wsMd73');
     const add=textSnippet?('\n\n'+textSnippet+' '+tag):tag;
     if(ta){
       const pos=ta.selectionStart??ta.value.length;
       ta.value=ta.value.slice(0,pos)+add+ta.value.slice(ta.selectionEnd??pos);
       state.md=ta.value;state.html=markdownToHtml(state.md);
     }
   }
   renumberCitations();
   scheduleSave();
   renderRefsOnly();
 }
 function renderRefsOnly(){
   const box=$('wsRefsBox73');if(!box)return;
   const {refs,styleName}=buildRefs();
   box.innerHTML=`<div class="row split"><strong>参考文献（共 ${refs.length} 篇 · ${esc(styleName)}）</strong><div class="row" style="gap:6px"><button type="button" class="tiny" id="wsCopyRefs67"${refs.length?'':' disabled'}>复制参考文献</button></div></div>
   ${refs.length?'<ol class="wsRefList67">'+refs.map(r=>'<li>'+esc(r)+'</li>').join('')+'</ol>':'<p class="muted" style="margin:6px 0 0;font-size:12.5px">从左侧语料库导入语料或从文献列表点击「＋ 引用」后，参考文献将自动附在文末并支持一键统一切换杂志格式。</p>'}`;
   if($('wsCopyRefs67'))$('wsCopyRefs67').onclick=()=>{navigator.clipboard?.writeText(refs.join('\n')).then(()=>msg('已复制 '+refs.length+' 条参考文献')).catch(()=>{})};
 }
 function openCustomStyleDialog(){
   desk.dialog('自定义参考文献格式',`
     <p class="muted" style="margin:0 0 8px;font-size:12.5px">可用占位符：<code>{n}</code> 序号、<code>{authors}</code> 作者、<code>{title}</code> 题名、<code>{journal}</code> 期刊、<code>{year}</code> 年份、<code>{doi}</code> DOI；正文角标可用 <code>{n}</code>、<code>{author}</code>、<code>{year}</code>。</p>
     <label>正文角标格式<input id="csInline73" value="${esc(state.customInline)}" placeholder="如 [{n}] 或 ({author}, {year})"></label>
     <label style="margin-top:8px">文末参考文献模板<textarea id="csTpl73" rows="3">${esc(state.customTpl)}</textarea></label>
     <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--wash);font-size:12px" id="csPrev73"></div>
   `,[['保存并应用',()=>{
     state.customInline=$('csInline73').value.trim()||'[{n}]';
     state.customTpl=$('csTpl73').value.trim()||'[{n}] {authors}. {title}[J]. {journal}, {year}.';
     state.style='custom';scheduleSave();draw();msg('已应用自定义参考文献格式');
   }],['取消',()=>{}]]);
   const updatePrev=()=>{
     const sample={authors:'Zhang Y, Li M',title:'Rehabilitation Outcomes After Spinal Cord Injury',journal:'Spine',year:'2025',doi:'10.1097/BRS.0001'};
     const t=$('csTpl73').value,i=$('csInline73').value;
     const inl=i.replace(/\{n\}/g,'1').replace(/\{author\}/g,'Zhang').replace(/\{year\}/g,sample.year);
     const ref=t.replace(/\{n\}/g,'1').replace(/\{authors\}/g,sample.authors).replace(/\{title\}/g,sample.title).replace(/\{journal\}/g,sample.journal).replace(/\{year\}/g,sample.year).replace(/\{doi\}/g,sample.doi);
     $('csPrev73').innerHTML='<b>预览：</b> 正文示例 '+esc(inl)+'<br>'+esc(ref);
   };
   $('csInline73').oninput=$('csTpl73').oninput=updatePrev;updatePrev();
 }
 function collectCorpus(){
   const items=[];
   const catsMap=(typeof desk!=='undefined'&&desk.state?.corpusItemCat67)||{};
   for(const d of (typeof desk!=='undefined'?desk.all:[])){
     const states=(d.ids||[d.id]).map(id=>({id,...(desk.state[id]||{})}));
     for(const s of states){
       for(const [idx,c] of (s.corpus47||[]).entries()){
         const cid='p:'+s.id+':'+(c.time||idx);
         items.push({cid,paperId:d.id,text:c.text,label:c.label||'摘录',sourceTitle:d.zh||d.title,cat:catsMap[cid]||'未分类',time:c.time||0});
       }
     }
   }
   const custom=(typeof desk!=='undefined'&&Array.isArray(desk.state?.customCorpus67))?desk.state.customCorpus67:[];
   for(const c of custom){
     items.push({cid:c.cid,paperId:c.paperId,text:c.text,label:c.label||'自建语料',sourceTitle:c.sourceTitle||'自建来源',cat:catsMap[c.cid]||c.cat||'未分类',time:c.time||0,custom:true});
   }
   return items.sort((a,b)=>(b.time||0)-(a.time||0));
 }
 function corpusCategories(){
   const base=(typeof desk!=='undefined'&&Array.isArray(desk.state?.corpusCats67))?desk.state.corpusCats67:['引言背景','研究方法','关键数据','讨论与局限'];
   return [...new Set(base.filter(Boolean))];
 }
 function open(){
   loadDraft();
   if(typeof desk!=='undefined'){desk.reading=false}
   tab='writing';
   render();
 }
 function draw(){
   loadDraft();
   const root=$('work');if(!root)return;
   const allPapers=(typeof desk!=='undefined'?desk.all:[]).filter(d=>!d.graphSkip50);
   const pq=state.paperQuery.trim().toLowerCase();
   const shownPapers=(pq?allPapers.filter(d=>[d.zh,d.title,d.authors,d.journal,d.category,d.year].join(' ').toLowerCase().includes(pq)):allPapers).slice(0,80);
   const allCorpus=collectCorpus();
   const cats=corpusCategories();
   const cq=state.corpusQuery.trim().toLowerCase();
   const filteredCorpus=allCorpus.filter(c=>(state.corpusCat==='all'||c.cat===state.corpusCat)&&(!cq||[c.text,c.sourceTitle,c.label,c.cat].join(' ').toLowerCase().includes(cq)));

   root.innerHTML=`<div class="wsShell67">
     <div class="row split wsTop67">
       <div class="row" style="gap:8px;flex:1;min-width:0;flex-wrap:wrap">
         <input id="wsTitle67" value="${esc(state.title)}" placeholder="文稿标题" aria-label="文稿标题" style="max-width:210px;font-weight:600">
         <select id="wsStyle67" aria-label="参考文献格式" title="统一切换正文角标与文末参考文献格式">
           ${Object.entries(builtinStyles).map(([k,v])=>'<option value="'+k+'"'+(state.style===k?' selected':'')+'>'+esc(v.name)+'</option>').join('')}
           <option value="custom"${state.style==='custom'?' selected':''}>自定义格式</option>
         </select>
         <button type="button" class="tiny" id="wsCustomStyle73" title="自定义参考文献模板与角标格式">自定义格式…</button>
       </div>
       <div class="row" style="gap:6px;flex-wrap:wrap">
         <div class="netModes"><button type="button" class="${state.editMode==='rich'?'on':''}" id="wsModeRich73">Word 排版</button><button type="button" class="${state.editMode==='md'?'on':''}" id="wsModeMd73">Markdown</button></div>
         <button type="button" class="tiny primary" id="wsInsertCiteBtn82" title="从本库检索并插入文献上标角标与文末参考文献">＋ 插入文献</button>
         <button type="button" class="tiny${state.aiOpen?' on':''}" id="wsToggleAi67">✦ AI 写作助手</button>
         <button type="button" class="tiny" id="wsResync67" title="按正文当前角标出现顺序自动刷新编号与参考文献排序">↻ 同步角标</button>
         <button type="button" class="tiny" id="wsWps78" title="WPS/Word .docx 文献重排与 WPS 原生工具栏插件">🔗 WPS 联动</button>
         ${desk.state?.writingBackups83?.length?'<button type="button" class="tiny" id="restoreDraft83">恢复导入前草稿</button>':''}
         <button type="button" class="tiny" id="wsExportDocx78" title="导出带规范上标角标与参考文献的 Word / WPS (.docx) 文档">📄 导出 .docx</button>
         <button type="button" class="tiny primary" id="wsSaveMd67">💾 保存 .md</button>
         <button type="button" class="tip56" id="wsHelp80" title="功能说明" aria-label="使用引导">?</button>
       </div>
     </div>
     <div class="wsGrid67">
       <div class="wsSide67" role="region" aria-label="文献与语料库">
         <div class="row wsSideTabs67">
           <button type="button" class="grow ${state.sideTab==='corpus'?'on':''}" id="wsTabCorpus67">📚 语料库 (${allCorpus.length})</button>
           <button type="button" class="grow ${state.sideTab==='papers'?'on':''}" id="wsTabPapers67">📄 文献列表 (${allPapers.length})</button>
         </div>
         ${state.sideTab==='papers'?`<div class="wsCorpusPane67">
           <input type="search" id="wsPaperSearch67" value="${esc(state.paperQuery)}" placeholder="检索文献标题、作者、分类…">
           <small class="muted">点「＋ 引用」插入角标；点「{@}」复制 WPS 占位符粘贴到 WPS 正文。</small>
           <div class="wsCorpusList67">
             ${shownPapers.length?shownPapers.map(p=>`<div class="wsCorpusCard67">
               <b class="wsPaperTitle68" title="${esc(p.zh||p.title)}">${esc(clip(p.zh||p.title,56))}</b>
               <div class="row split"><small class="muted">${esc([p.authors,p.year,p.category].filter(Boolean).join(' · ')||'本地文献')}</small><div class="row" style="gap:4px"><button type="button" class="tiny" data-pwps78="${esc(p.id)}" title="复制 WPS 占位符，写完后可一键转正式上标并生成参考文献">{@}</button><button type="button" class="tiny primary" data-pcite="${esc(p.id)}">＋ 引用</button></div></div>
             </div>`).join(''):'<div class="zotEmpty60">未找到匹配的文献</div>'}
           </div>
         </div>`:`<div class="wsCorpusPane67">
           <div class="row" style="gap:6px"><input type="search" id="wsCorpusSearch67" class="grow" value="${esc(state.corpusQuery)}" placeholder="检索语料内容、文献或分类…"><button type="button" class="tiny" id="wsAddCorpus67">＋ 新增</button></div>
           <div class="row wsCatRow67">
             <button type="button" class="tiny${state.corpusCat==='all'?' on':''}" data-wcat="all">全部</button>
             ${cats.map(c=>'<button type="button" class="tiny'+(state.corpusCat===c?' on':'')+'" data-wcat="'+esc(c)+'">'+esc(c)+'</button>').join('')}
             <button type="button" class="tiny" id="wsNewCat67" title="新建语料分类">＋ 分类</button>
           </div>
           <div class="wsCorpusList67">
             ${filteredCorpus.length?filteredCorpus.map(c=>`<div class="wsCorpusCard67">
               <div class="row split"><small class="wsCorpusSrc67" title="${esc(c.sourceTitle)}">${esc(clip(c.sourceTitle,24))}</small><select class="wsCatPick67" data-ccat="${esc(c.cid)}" aria-label="语料分类"><option value="未分类">未分类</option>${cats.map(cat=>'<option value="'+esc(cat)+'"'+(c.cat===cat?' selected':'')+'>'+esc(cat)+'</option>').join('')}</select></div>
               <p>${esc(clip(c.text,180))}</p>
               <div class="row split"><small class="muted">${esc(c.label)}</small><button type="button" class="tiny primary" data-cinsert="${esc(c.cid)}">＋ 插入语料</button></div>
             </div>`).join(''):'<div class="zotEmpty60">暂无匹配语料。<br><small>可在精读中点「加入语料」，或点上方「＋ 新增」手动录入。</small></div>'}
           </div>
         </div>`}
       </div>
       <div class="wsDocArea73">
         ${(()=>{
           const curM=writingModes76[state.tpl]||writingModes76.imrad;
           return `<div class="wsAiDrawer68" style="padding:8px 14px">
           <div class="row" style="gap:5px;flex-wrap:wrap;align-items:center">
             <small style="font-weight:600;color:var(--sub);margin-right:2px">写作方向</small>
             ${Object.entries(writingModes76).map(([k,v])=>'<button type="button" class="tiny'+(state.tpl===k?' primary':'')+'" data-wmode76="'+k+'">'+esc(v.name)+'</button>').join('')}
           </div>
           ${state.aiOpen?`<small class="muted" style="display:block;margin:6px 0;line-height:1.45">当前方向（${esc(curM.name)}）：${esc(curM.hint)}</small>
           <div class="row" style="gap:8px;flex-wrap:wrap">
             <input id="wsAiPrompt67" class="grow" value="${esc(state.aiPrompt)}" placeholder="${esc(curM.placeholder)}">
             <button type="button" class="tiny primary" id="wsAiDraft67"${state.aiBusy?' disabled':''}>${state.aiBusy?'AI 生成中…':'✦ AI 辅助撰写/润色'}</button>
           </div>
           ${state.aiOutput?`<div class="wsAiOut67"><div class="row split"><strong>✦ AI 写作建议（${esc(curM.name)}）</strong><button type="button" class="tiny primary" id="wsInsertAi67">插入到正文</button></div><pre>${esc(state.aiOutput)}</pre></div>`:''}`:''}
         </div>`;
         })()}
         <div class="wsRibbon73" role="toolbar" aria-label="Word 格式工具栏">
           <select id="wsBlockFmt73" aria-label="段落样式" title="切换标题或正文">
             <option value="P">正文</option><option value="H1">标题 1</option><option value="H2">标题 2</option><option value="H3">标题 3</option>
           </select>
           <select id="wsFontSize73" aria-label="字号" title="调整正文字号">
             <option value="14px"${state.fontSize==='14px'?' selected':''}>小四 (14)</option>
             <option value="15px"${state.fontSize==='15px'?' selected':''}>默认 (15)</option>
             <option value="16px"${state.fontSize==='16px'?' selected':''}>四号 (16)</option>
             <option value="18px"${state.fontSize==='18px'?' selected':''}>三号 (18)</option>
           </select>
           <span class="wsDiv73"></span>
           <button type="button" class="wsFmtBtn73" data-cmd="bold" title="加粗 (⌘B)"><b>B</b></button>
           <button type="button" class="wsFmtBtn73" data-cmd="italic" title="斜体 (⌘I)"><i>I</i></button>
           <button type="button" class="wsFmtBtn73" data-cmd="underline" title="下划线 (⌘U)"><u>U</u></button>
           <span class="wsDiv73"></span>
           <button type="button" class="wsFmtBtn73" data-cmd="insertUnorderedList" title="项目符号列表">• 列表</button>
           <button type="button" class="wsFmtBtn73" data-cmd="insertOrderedList" title="编号列表">1. 编号</button>
           <button type="button" class="wsFmtBtn73" data-cmd="quote" title="引用块">❝ 引用</button>
           <button type="button" class="wsFmtBtn73" data-cmd="insertHorizontalRule" title="分隔线">—</button>
           <span class="wsDiv73"></span>
           <button type="button" class="wsFmtBtn73" data-cmd="justifyLeft" title="左对齐">左</button>
           <button type="button" class="wsFmtBtn73" data-cmd="justifyCenter" title="居中">中</button>
           <button type="button" class="wsFmtBtn73" data-cmd="justifyRight" title="右对齐">右</button>
         </div>
         <div class="wsPaperScroll73">
           <article class="wsPaperSheet73" style="font-size:${esc(state.fontSize)}">
             ${state.editMode==='rich'
               ? `<div id="wsRich73" class="wsRich73" contenteditable="true" spellcheck="false" data-placeholder="在此开始写作，支持 Word 排版工具栏与 Markdown 语法；可从左侧语料库或文献列表一键插入语料与参考文献…">${state.html}</div>`
               : `<textarea id="wsMd73" class="wsMd73" placeholder="在此使用 Markdown 语法写作…">${esc(state.md)}</textarea>`}
             <hr class="wsRefSep73">
             <section id="wsRefsBox73" class="wsRefs73"></section>
           </article>
         </div>
       </div>
     </div>
   </div>`;

   renderRefsOnly();

   // Top bar events
   $('wsTitle67').oninput=e=>{state.title=e.target.value;scheduleSave()};
   $('wsStyle67').onchange=e=>{
     if(e.target.value==='custom'&&!state.customTpl){openCustomStyleDialog();return}
     state.style=e.target.value;scheduleSave();renderRefsOnly();
   };
   $('wsCustomStyle73').onclick=openCustomStyleDialog;
   $('wsModeRich73').onclick=()=>{syncFromActiveEditor();state.editMode='rich';draw()};
   $('wsModeMd73').onclick=()=>{syncFromActiveEditor();state.editMode='md';draw()};
   $('wsInsertCiteBtn82').onclick=()=>{
     const catSet=[...new Set(allPapers.map(p=>p.category||'未分类'))];
     desk.dialog('插入文献角标与参考文献',`
       <div class="row" style="gap:6px;margin-bottom:8px">
         <input type="search" id="wicQ82" class="grow" placeholder="搜索文献题名、作者、期刊或年份…">
         <select id="wicCat82" style="max-width:160px"><option value="all">全部分类 (${allPapers.length})</option>${catSet.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')}</select>
       </div>
       <div id="wicList82" style="max-height:52vh;overflow:auto;display:flex;flex-direction:column;gap:6px"></div>
     `,[['关闭',()=>{}]]);
     const drawPick=()=>{
       const kw=($('wicQ82')?.value||'').trim().toLowerCase(), cat=$('wicCat82')?.value||'all';
       const hits=allPapers.filter(p=>(cat==='all'||(p.category||'未分类')===cat)&&(!kw||[p.zh,p.title,p.authors,p.journal,p.year,p.category].join(' ').toLowerCase().includes(kw))).slice(0,80);
       $('wicList82').innerHTML=hits.length?hits.map(p=>{
         const m=typeof lab47!=='undefined'?lab47.metric(p):'';
         return `<div class="row split" style="padding:8px 10px;border:1px solid var(--stroke);border-radius:9px;background:var(--sheet);gap:8px">
           <div style="min-width:0;flex:1"><b style="display:block;font-size:13px">${esc(p.zh||p.aliasTitle||p.title)}</b><small class="muted">${esc([p.authors,p.year,p.journal,m&&m!=='IF —'?m:'',p.category].filter(Boolean).join(' · '))}</small></div>
           <button type="button" class="tiny primary" data-wic-add="${esc(p.id)}">＋ 插入</button>
         </div>`;
       }).join(''):'<div class="zotEmpty60">没有匹配的文献</div>';
       $('wicList82').querySelectorAll('[data-wic-add]').forEach(b=>b.onclick=()=>{
         $('deskDialog').close();
         insertCitationOrCorpus(b.dataset.wicAdd,'');
         msg('已插入角标并同步更新文末参考文献');
       });
     };
     $('wicQ82').oninput=$('wicCat82').onchange=drawPick;
     drawPick();
     setTimeout(()=>$('wicQ82')?.focus(),40);
   };
   $('wsToggleAi67').onclick=()=>{syncFromActiveEditor();state.aiOpen=!state.aiOpen;draw()};
   $('wsResync67').onclick=()=>{renumberCitations();scheduleSave();renderRefsOnly();msg('已按正文角标顺序同步刷新编号与参考文献')};
   $('wsSaveMd67').onclick=async()=>{
     renumberCitations();
     const md=buildRefs().formattedMd;
     const fname=(state.title||'未命名文稿').replace(/[\\/:*?"<>|]/g,'_')+'.md';
     if(window.webkit?.messageHandlers?.study){
       try{const ok=await nativeRequest('saveMarkdown67',{name:fname,content:md});if(ok)msg('已保存本地 Markdown 文档：'+fname)}
       catch(e){msg(e.message||'保存失败')}
     }else{
       const blob=new Blob([md],{type:'text/markdown;charset=utf-8'});
       const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;a.click();
       setTimeout(()=>URL.revokeObjectURL(a.href),1500);
     }
   };
   const citeKeyFor78=p=>stable83(p.id);
   if($('restoreDraft83'))$('restoreDraft83').onclick=async()=>{
     try{await swapDraft83(desk.state.writingBackups83.at(-1),true);draw();msg('已恢复，当前稿也已备份。')}
     catch(e){msg('恢复失败，保留当前稿。')}
   };
   $('wsExportDocx78').onclick=async()=>{
     renumberCitations();
     const built=buildRefs();
     const fname=(state.title||'未命名文稿').replace(/[\\/:*?"<>|]/g,'_')+'.docx';
     if(!window.webkit?.messageHandlers?.study){msg('请在桌面版 卷中灯 reflantern 中导出 .docx');return}
     try{
       const markdown=state.md.replace(/\[(\d+)\]/g,(full,n)=>state.citeMap[n]?'{@'+stable83(state.citeMap[n])+'}':full);
       const plan=markdown.includes('{@')?plan83([markdown],state.style):{refs:[],markers83:{}};
       const ok=await nativeRequest('exportDocx78',{name:fname,title:state.title||'',markdown,references:plan.refs,markers83:plan.markers83});
       if(ok)msg('已按当前引用样式导出 Word/WPS 文档：'+fname);
     }catch(e){msg(e.message||'导出 .docx 失败')}
   };
   const openWpsModal78=async()=>{
     let st={running:false,port:17821};
     if(window.webkit?.messageHandlers?.study){
       try{st=await nativeRequest('wpsBridge78',{action:'status'})}catch{}
     }
     const curStyleName=getStyle(state.style).name;
     desk.dialog('WPS / Word 文献引用联动',`
       <div style="padding:11px 13px;border-radius:10px;background:var(--wash);border:1px solid var(--stroke);margin-bottom:10px">
         <div class="row split"><strong>方案一：.docx 双向联动（推荐 · 适用所有 Mac WPS / Word）</strong><span class="badge57 ok57">免装插件</span></div>
         <p class="muted" style="margin:6px 0 8px;font-size:12.5px;line-height:1.6">1. 在 WPS 写作时，从左侧文献列表点 <code>{@}</code> 复制占位符粘贴到正文；<br>2. 选择带完整占位符的 <code>.docx</code>，另存副本并按正文顺序更新引用。手写参考文献会保留。导入编辑器仅保留文字并备份当前草稿。当前格式（<b>${esc(curStyleName)}</b>）。</p>
         <div class="row" style="gap:8px;flex-wrap:wrap">
           <button type="button" class="tiny primary" id="wpsScanDocx78">📂 选择 WPS/Word (.docx) 更新角标与参考文献…</button>
           <button type="button" class="tiny" id="wpsImportDocx78">备份草稿并导入文字</button>
         </div>
         <small id="wpsDocxStat78" class="muted" style="display:block;margin-top:6px"></small>
       </div>
       <div style="padding:11px 13px;border-radius:10px;background:var(--wash);border:1px solid var(--stroke)">
         <div class="row split"><strong>方案二：WPS 顶部工具栏原生 JS 插件</strong><span class="badge57 ${st.running?'ok57':''}" id="wpsBridgeBadge78">${st.running?'🟢 桥接已开启 (127.0.0.1:'+st.port+')':'⚪ 桥接未开启'}</span></div>
         <p class="muted" style="margin:6px 0 8px;font-size:12.5px;line-height:1.6">仅监听本机回路 <code>127.0.0.1:17821</code>（私密沙盒文献自动屏蔽）。开启后在 WPS 官网版安装 JS 插件，顶部会出现「卷中灯」选项卡，支持光标处直接插上标与一键刷新编号。</p>
         <div class="row" style="gap:8px;flex-wrap:wrap">
           <button type="button" class="tiny primary" id="wpsToggleBridge78">${st.running?'关闭本机桥接':'开启本机桥接'}</button>
           <button type="button" class="tiny" id="wpsInstallAddin78">⚡ 一键安装 WPS 插件</button>
           <button type="button" class="tiny" id="wpsExportAddin78">📦 导出插件文件夹</button>
         </div>
         <p id="wpsPair83" style="user-select:text;overflow-wrap:anywhere">${st.pairing?'本次配对码（仅粘贴到 WPS 插件） · '+esc(st.pairing):''}</p>
         <small id="wpsPluginStat78" class="muted" style="display:block;margin-top:6px"></small>
       </div>
     `,[['完成',()=>{}]]);
     const formatExternalDocx=async(intoEditor=false)=>{
       if(!window.webkit?.messageHandlers?.study){$('wpsDocxStat78').textContent='请在桌面版中使用';return}
       try{
         const picked=await nativeRequest('pickDocx78',{});
         if(picked?.canceled)return;
         const paras=Array.isArray(picked?.paragraphs)?picked.paragraphs:[];
         if(intoEditor&&paras.some(p=>/\[\d+\]/.test(p)))throw Error('正文含手写数字编号，可能与编辑器引用混淆，请使用另存重排。');
         const {order,refs,markers83,lines}=plan83(paras,state.style,intoEditor);
         if(intoEditor){
           const md=lines.join('\n\n');
           const citeMap=Object.fromEntries(order.map((id,i)=>[String(i+1),id]));
           await swapDraft83({...draft83(),title:picked.name||state.title,citeMap,md,html:markdownToHtml(md)});
           $('deskDialog').close();draw();
           msg('已备份原草稿并导入正文文字，识别 '+order.length+' 篇引用。');
           return;
         }
         const ok=await nativeRequest('exportDocx78',{name:(picked.name||'文稿')+'_已排文献.docx',source83:picked.source83,references:refs,markers83});
         $('wpsDocxStat78').textContent=ok
           ? ('✓ 已生成更新后的 .docx：共重排 '+order.length+' 篇文献（格式：'+curStyleName+'）')
           : '已取消保存。';
       }catch(e){$('wpsDocxStat78').textContent='处理失败：'+(e.message||'请确认所选文件为标准 .docx')}
     };
     $('wpsScanDocx78').onclick=()=>formatExternalDocx(false);
     $('wpsImportDocx78').onclick=()=>formatExternalDocx(true);
     $('wpsToggleBridge78').onclick=async()=>{
       try{
         const next=await nativeRequest('wpsBridge78',{action:st.running?'stop':'start'});
         st=next;
         $('wpsBridgeBadge78').textContent=st.running?'🟢 桥接已开启 (127.0.0.1:'+st.port+')':'⚪ 桥接未开启';
         $('wpsBridgeBadge78').className='badge57 '+(st.running?'ok57':'');
         $('wpsToggleBridge78').textContent=st.running?'关闭本机桥接':'开启本机桥接';
         $('wpsPair83').textContent=st.pairing?'本次配对码（仅粘贴到 WPS 插件） · '+st.pairing:'';
         $('wpsPluginStat78').textContent=st.running?'已申请开启。请使用新版插件，首次检索时输入本次配对码。':'已关闭本机回路桥接。';
       }catch(e){$('wpsPluginStat78').textContent='切换失败：'+(e.message||'端口 17821 可能被占用')}
     };
     $('wpsInstallAddin78').onclick=async()=>{
       try{
         const r=await nativeRequest('wpsBridge78',{action:'install'});
         $('wpsPluginStat78').textContent=(r.ok?'✓ ':'')+(r.note||'')+(r.path?' ('+r.path+')':'');
       }catch(e){$('wpsPluginStat78').textContent='安装失败：'+(e.message||'请改用导出插件文件夹')}
     };
     $('wpsExportAddin78').onclick=async()=>{
       try{
         const r=await nativeRequest('wpsBridge78',{action:'export'});
         $('wpsPluginStat78').textContent=(r.ok?'✓ ':'')+(r.note||'')+(r.path?' ('+r.path+')':'');
       }catch(e){$('wpsPluginStat78').textContent='导出失败：'+(e.message||'')}
     };
   };
   $('wsWps78').onclick=openWpsModal78;
   if($('wsHelp80'))$('wsHelp80').onclick=()=>{if(typeof help56!=='undefined')help56.open()};

   // Word-like formatting ribbon
   $('wsFontSize73').onchange=e=>{state.fontSize=e.target.value;const sh=root.querySelector('.wsPaperSheet73');if(sh)sh.style.fontSize=state.fontSize;scheduleSave()};
   $('wsBlockFmt73').onchange=e=>{
     const tag=e.target.value;
     if(state.editMode==='rich'&&$('wsRich73')){$('wsRich73').focus();document.execCommand('formatBlock',false,'<'+tag+'>');syncFromActiveEditor();scheduleSave()}
     else if($('wsMd73')){
       const ta=$('wsMd73'),prefix=tag==='H1'?'# ':tag==='H2'?'## ':tag==='H3'?'### ':'';
       const pos=ta.selectionStart??0;ta.value=ta.value.slice(0,pos)+prefix+ta.value.slice(pos);syncFromActiveEditor();scheduleSave();
     }
   };
   root.querySelectorAll('[data-cmd]').forEach(btn=>btn.onclick=()=>{
     const cmd=btn.dataset.cmd;
     if(state.editMode==='rich'&&$('wsRich73')){
       $('wsRich73').focus();
       if(cmd==='quote')document.execCommand('formatBlock',false,'<blockquote>');
       else document.execCommand(cmd,false,null);
       syncFromActiveEditor();scheduleSave();
     }else if($('wsMd73')){
       const ta=$('wsMd73'),s=ta.selectionStart??0,e=ta.selectionEnd??s,sel=ta.value.slice(s,e);
       const wrap={bold:['**','**'],italic:['*','*'],underline:['<u>','</u>'],insertUnorderedList:['\n- ',''],insertOrderedList:['\n1. ',''],quote:['\n> ',''],insertHorizontalRule:['\n---\n','']}[cmd];
       if(wrap){ta.value=ta.value.slice(0,s)+wrap[0]+sel+wrap[1]+ta.value.slice(e);syncFromActiveEditor();scheduleSave()}
     }
   });

   // Editor input & auto-renumber on blur
   if($('wsRich73')){
     $('wsRich73').oninput=()=>{syncFromActiveEditor();scheduleSave()};
     $('wsRich73').onblur=()=>{renumberCitations();scheduleSave();renderRefsOnly()};
   }
   if($('wsMd73')){
     $('wsMd73').oninput=()=>{syncFromActiveEditor();scheduleSave()};
     $('wsMd73').onblur=()=>{renumberCitations();scheduleSave();renderRefsOnly()};
   }

   // AI writing direction buttons (always visible) + AI drawer
   root.querySelectorAll('[data-wmode76]').forEach(btn=>btn.onclick=()=>{
     if($('wsAiPrompt67'))state.aiPrompt=$('wsAiPrompt67').value||'';
     state.tpl=btn.dataset.wmode76;
     state.aiOpen=true;
     scheduleSave();draw();
   });
   if(state.aiOpen){
     if($('wsAiPrompt67'))$('wsAiPrompt67').oninput=e=>{state.aiPrompt=e.target.value};
     $('wsAiDraft67').onclick=async()=>{
       syncFromActiveEditor();
       const extra=$('wsAiPrompt67')?.value?.trim()||'';
       state.aiPrompt=extra;
       const curM=writingModes76[state.tpl]||writingModes76.imrad;
       state.aiBusy=true;draw();
       try{
         const prompt=curM.guide+'\n请根据下方正文与写作要求进行撰写、续写或润色。务必严格保留原文中所有 [1]、[2] 引用角标不要删改，不编造未给出的数据。\n\n写作要求：'+(extra||'按当前文体方向优化学术表达并充实逻辑')+'\n\n当前正文：\n'+state.md.slice(-3200);
         state.aiOutput=await nativeRequest('analyze',{text:prompt});
       }catch(e){state.aiOutput='生成失败：'+(e.message||'请先在模型与隐私配置可用 API 或本机模型')}
       finally{state.aiBusy=false;draw()}
     };
     if($('wsInsertAi67'))$('wsInsertAi67').onclick=()=>{
       if(state.editMode==='rich'&&$('wsRich73')){$('wsRich73').insertAdjacentHTML('beforeend',markdownToHtml(state.aiOutput))}
       else if($('wsMd73')){$('wsMd73').value+='\n\n'+state.aiOutput}
       renumberCitations();scheduleSave();renderRefsOnly();msg('已插入 AI 写作建议');
     };
   }

   // Left sidebar tabs & corpus/paper insertion
   $('wsTabPapers67').onclick=()=>{syncFromActiveEditor();state.sideTab='papers';draw()};
   $('wsTabCorpus67').onclick=()=>{syncFromActiveEditor();state.sideTab='corpus';draw()};

   if(state.sideTab==='papers'){
     $('wsPaperSearch67').oninput=e=>{state.paperQuery=e.target.value;draw();setTimeout(()=>$('wsPaperSearch67')?.focus(),0)};
     root.querySelectorAll('[data-pcite]').forEach(btn=>btn.onclick=()=>{
       insertCitationOrCorpus(btn.dataset.pcite,'');
       msg('已插入角标并同步更新文末参考文献');
     });
     root.querySelectorAll('[data-pwps78]').forEach(btn=>btn.onclick=async()=>{
       const p=allPapers.find(x=>x.id===btn.dataset.pwps78);if(!p)return;
       const ph='{@'+citeKeyFor78(p)+'}';
       try{
         if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(ph);
         else{const ta=document.createElement('textarea');ta.value=ph;document.body.append(ta);ta.select();document.execCommand('copy');ta.remove()}
         msg('已复制 WPS 占位符 '+ph+'，粘贴到 WPS 正文后可随时一键转为上标并生成参考文献');
       }catch(_){msg('占位符：'+ph)}
     });
   }else{
     $('wsCorpusSearch67').oninput=e=>{state.corpusQuery=e.target.value;draw();setTimeout(()=>$('wsCorpusSearch67')?.focus(),0)};
     root.querySelectorAll('[data-wcat]').forEach(b=>b.onclick=()=>{state.corpusCat=b.dataset.wcat;draw()});
     $('wsNewCat67').onclick=()=>{
       desk.dialog('新建语料分类','<label>分类名称<input id="newCorpusCat67" maxlength="24" placeholder="如：核心机制证据"></label>',[['创建',async()=>{
         const name=$('newCorpusCat67').value.trim();if(!name)return;
         await desk.patch(s=>({corpusCats67:[...new Set([...corpusCategories(),name])]}));
         state.corpusCat=name;draw();
       }],['取消',()=>{}]]);
     };
     $('wsAddCorpus67').onclick=()=>{
       const papers=(typeof desk!=='undefined'?desk.all:[]).slice(0,120);
       desk.dialog('手动新增语料','<label>关联库内文献（可选）<select id="ncPaper67"><option value="">手动填写来源</option>'+papers.map(p=>'<option value="'+esc(p.id)+'">'+esc(clip(p.zh||p.title,48))+'</option>').join('')+'</select></label><label>来源题名（未选文献时填写）<input id="ncSrc67" placeholder="论文题名"></label><div class="row" style="gap:6px"><label class="grow">作者<input id="ncAuth67" placeholder="如 Zhang et al."></label><label style="width:90px">年份<input id="ncYear67" placeholder="2025"></label></div><label>期刊<input id="ncJour67" placeholder="如 Spine"></label><label>分类<select id="ncCat67">'+cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'</select></label><label>语料内容<textarea id="ncText67" rows="4" placeholder="粘贴摘录或观点…"></textarea></label>',[['保存语料',async()=>{
         const text=$('ncText67').value.trim();if(!text)return;
         const pid=$('ncPaper67').value||('custom_'+Date.now());
         const linked=papers.find(p=>p.id===pid);
         const item={cid:'c:'+Date.now(),paperId:pid,text,label:'自建语料',sourceTitle:linked?(linked.zh||linked.title):($('ncSrc67').value.trim()||'自建文献'),authors:$('ncAuth67').value.trim(),year:$('ncYear67').value.trim(),journal:$('ncJour67').value.trim(),cat:$('ncCat67').value,time:Date.now()};
         await desk.patch(s=>({customCorpus67:[item,...(Array.isArray(s.customCorpus67)?s.customCorpus67:[])]}));
         draw();msg('已新增语料');
       }],['取消',()=>{}]]);
     };
     root.querySelectorAll('[data-ccat]').forEach(sel=>sel.onchange=async()=>{
       const cid=sel.dataset.ccat,cat=sel.value;
       await desk.patch(s=>({corpusItemCat67:{...(s.corpusItemCat67||{}),[cid]:cat}}));
       draw();
     });
     root.querySelectorAll('[data-cinsert]').forEach(btn=>btn.onclick=()=>{
       const item=allCorpus.find(c=>c.cid===btn.dataset.cinsert);if(!item)return;
       insertCitationOrCorpus(item.paperId,item.text);
       msg('已插入语料并在文末附上参考文献');
     });
   }
 }
 return {open,draw};
})();

// Pro Academic Search Hub (Browser-style multi-engine search + IF/Q badges + multi-channel Chinese/English full-text download)
const searchHub79=(()=>{
 const engines=[
   {id:'pubmed',name:'PubMed',tag:'生物医学',url:q=>q?'https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(q):'https://pubmed.ncbi.nlm.nih.gov/'},
   {id:'scholar',name:'Google Scholar',tag:'全学科',url:q=>q?'https://scholar.google.com/scholar?q='+encodeURIComponent(q):'https://scholar.google.com/'},
   {id:'epmc',name:'Europe PMC',tag:'开放全文',url:q=>q?'https://europepmc.org/search?query='+encodeURIComponent(q):'https://europepmc.org/'},
   {id:'cnki',name:'中国知网 CNKI',tag:'中文核心',url:q=>q?'https://kns.cnki.net/kns8s/defaultresult/index?kw='+encodeURIComponent(q):'https://www.cnki.net/'},
   {id:'yiigle',name:'中华医学期刊',tag:'中华系列',url:q=>q?'https://www.yiigle.com/Search?q='+encodeURIComponent(q):'https://www.yiigle.com/'},
   {id:'wanfang',name:'万方医学',tag:'中文医学',url:q=>q?'https://med.wanfangdata.com.cn/Paper/Search?q='+encodeURIComponent(q):'https://med.wanfangdata.com.cn/'},
   {id:'cqvip',name:'维普期刊',tag:'中文期刊',url:q=>q?'https://qikan.cqvip.com/Qikan/Search/Index?from=index&key='+encodeURIComponent(q):'https://qikan.cqvip.com/'},
   {id:'ncpssd',name:'国家哲社文献中心',tag:'中文免费全文',url:q=>q?'https://www.ncpssd.cn/Literature/articlelist.aspx?search='+encodeURIComponent(q):'https://www.ncpssd.cn/'},
   {id:'baidu',name:'百度学术',tag:'中英聚合',url:q=>q?'https://xueshu.baidu.com/s?wd='+encodeURIComponent(q):'https://xueshu.baidu.com/'},
   {id:'s2',name:'Semantic Scholar',tag:'AI 引文',url:q=>q?'https://www.semanticscholar.org/search?q='+encodeURIComponent(q):'https://www.semanticscholar.org/'},
   {id:'cochrane',name:'Cochrane Library',tag:'系统综述',url:q=>q?'https://www.cochranelibrary.com/search?searchBy=6&searchText='+encodeURIComponent(q):'https://www.cochranelibrary.com/'},
   {id:'crossref',name:'CrossRef',tag:'DOI 题录',url:q=>q?'https://search.crossref.org/?q='+encodeURIComponent(q):'https://search.crossref.org/'}
 ];
 let st={query:'',enQuery:'',lang:'both',filter:'all',sort:'rel',loading:false,error:'',rows:null,recent:[],isReco:false,recoTopic:'',recoTried:false};
 function loadRecent81(){
   const saved=typeof desk!=='undefined'&&Array.isArray(desk.state?.searchRecent81)?desk.state.searchRecent81:[];
   if(saved.length&&!st.recent.length)st.recent=[...saved];
 }
 function inferHotTopic81(){
   loadRecent81();
   if(st.recent.length)return st.recent[0];
   const all=(typeof desk!=='undefined'?desk.all:[]).filter(d=>!d.graphSkip50&&d.category&&d.category!=='待核对'&&d.category!=='未分类');
   const freq=new Map();
   for(const d of all)freq.set(d.category,(freq.get(d.category)||0)+1);
   const top=[...freq.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0];
   return top||'rehabilitation medicine';
 }
 function parseMetric(r){
   const raw=typeof lab47!=='undefined'?lab47.metric(r):'';
   const ifm=raw.match(/IF\s+(\d+(?:\.\d+)?)/i);
   const qm=raw.match(/\b(Q[1-4])\b/i);
   const core=!ifm&&/核心/.test(raw)?raw.split('(')[0].trim():'';
   return {ifNum:ifm?Number(ifm[1]):0,ifText:ifm?ifm[1]:'',core,q:qm?qm[1].toUpperCase():'',example:raw.includes('内置示例')};
 }
 function open(){
   if(typeof desk!=='undefined'){desk.reading=false}
   loadRecent81();
   tab='search';
   render();
   if(st.rows===null&&!st.loading&&!st.recoTried&&window.webkit?.messageHandlers?.study){
     st.recoTried=true;
     st.recoTopic=inferHotTopic81();
     draw();
   }
 }
 async function runSearch(customQ,asReco=false){
   const q=String(customQ!==undefined?customQ:($('shQuery79')?.value||st.query)).trim();
   if(!q){msg('请输入检索关键词、标题或 DOI');return}
   if(!asReco){
     st.query=q;
     st.recent=[q,...st.recent.filter(x=>x!==q)].slice(0,8);
     if(typeof desk!=='undefined')desk.patch(()=>({searchRecent81:st.recent})).catch(()=>{});
   }
   st.isReco=!!asReco;st.recoTopic=asReco?q:'';
   st.sort=asReco?'if':'rel';
   st.loading=true;st.error='';st.rows=null;
   draw();
   try{
     let enQuery='';
     if(st.lang!=='zh'&&/[\u4e00-\u9fa5]/.test(q)&&typeof readingLocal!=='undefined'&&readingLocal.enabled()){
       try{
         const tr=await nativeRequest('searchTranslate83',{query:q});
         enQuery=String(tr||'').replace(/^["'`]+|["'`]+$/g,'').split('\n')[0].trim().slice(0,120);
       }catch{}
     }
     st.enQuery=enQuery;
     const rows=await nativeRequest('onlineSearch65',{query:q,enQuery,lang:st.lang,hot:!!asReco});
     const mapped=(Array.isArray(rows)?rows:[]).map(r=>({...r,_m:parseMetric(r)}));
     if(asReco){
       const curY=new Date().getFullYear();
       mapped.sort((a,b)=>{
         const ay=Number(a.year)||0,by=Number(b.year)||0;
         const aScore=(a._m?.ifNum||0)*2+(ay>=curY-1?8:ay>=curY-2?4:0)+Math.min(10,(Number(a.cited)||0)/20);
         const bScore=(b._m?.ifNum||0)*2+(by>=curY-1?8:by>=curY-2?4:0)+Math.min(10,(Number(b.cited)||0)/20);
         return bScore-aScore;
       });
     }
     st.rows=mapped;
     st.loading=false;
   }catch(e){
     st.loading=false;st.error=e.message||'在线检索失败，请检查网络连接或稍后重试。';
   }
   draw();
 }
 function draw(){
   const root=$('work');if(!root)return;
   const allRows=Array.isArray(st.rows)?st.rows:[];
   let shown=allRows;
   if(st.filter==='pdf')shown=allRows.filter(r=>!!(r.pdf47||r.oaPdfUrl80));
   else if(st.filter==='q1')shown=allRows.filter(r=>r._m?.q==='Q1');
   shown=[...shown];
   if(st.sort==='if')shown.sort((a,b)=>(b._m?.ifNum||0)-(a._m?.ifNum||0)||(Number(b.year)||0)-(Number(a.year)||0));
   else if(st.sort==='year')shown.sort((a,b)=>(Number(b.year)||0)-(Number(a.year)||0)||(b._m?.ifNum||0)-(a._m?.ifNum||0));
   else if(st.sort==='cited')shown.sort((a,b)=>(Number(b.cited)||0)-(Number(a.cited)||0));
   const pdfCount=allRows.filter(r=>!!(r.pdf47||r.oaPdfUrl80)).length;
   const q1Count=allRows.filter(r=>r._m?.q==='Q1').length;

   root.innerHTML=`<div class="wsShell67" style="padding:14px 18px;gap:12px">
     <div style="background:var(--card);border:1px solid var(--stroke);border-radius:14px;padding:14px 16px;box-shadow:0 2px 10px rgba(15,23,42,.04)">
       <div class="row split" style="margin-bottom:10px">
         <div class="row" style="gap:8px"><strong style="font-size:16px">🌐 文献检索</strong><span class="badge57 ok57">Pro</span><small class="muted">中英文多引擎聚合检索 · 自动匹配 IF 与 JCR 分区 · 多渠道全文下载</small></div>
         <div class="row" style="gap:6px"><button type="button" class="tiny" id="shPortals79" title="配置机构图书馆、SCI-HUB 与自定义全文下载入口">🏛 自定义全文入口</button><button type="button" class="tip56" id="shHelp80" title="功能说明" aria-label="使用引导">?</button></div>
       </div>
       <div class="row" style="gap:8px;flex-wrap:wrap">
         <input type="search" id="shQuery79" class="grow" value="${esc(st.query)}" placeholder="输入中英文研究主题、论文标题、作者、DOI 或 PMCID，按回车检索…" style="font-size:14px;padding:8px 12px;border-radius:10px">
         <select id="shLang79" aria-label="检索语言" style="padding:7px 10px;border-radius:10px">
           <option value="both"${st.lang==='both'?' selected':''}>中英双语</option>
           <option value="en"${st.lang==='en'?' selected':''}>仅英文</option>
           <option value="zh"${st.lang==='zh'?' selected':''}>仅中文</option>
         </select>
         <button type="button" class="primary" id="shGo79" style="padding:8px 16px;border-radius:10px">🔍 聚合检索</button>
       </div>
       <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center">
         <small class="muted" style="font-weight:600">一键直达引擎：</small>
         ${engines.map(e=>`<button type="button" class="tiny" data-eng79="${e.id}" title="在浏览器中使用当前关键词打开 ${esc(e.name)}（${esc(e.tag)}）">${esc(e.name)} <span style="opacity:.6;font-size:10.5px">${esc(e.tag)}</span> ↗</button>`).join('')}
       </div>
       ${st.recent.length?`<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:8px;align-items:center"><small class="muted">最近检索：</small>${st.recent.map(r=>`<button type="button" class="tiny" data-rec79="${esc(r)}">${esc(clip(r,18))}</button>`).join('')}</div>`:''}
     </div>

     <div style="flex:1;min-height:0;overflow:auto;background:var(--card);border:1px solid var(--stroke);border-radius:14px;padding:14px 16px">
       ${st.loading?'<div class="zotEmpty60" style="padding:48px 16px">正在聚合检索中英文学术文献、匹配期刊 IF / JCR 分区并探测可下载开放 PDF…</div>':
         st.error?`<div class="zotEmpty60" style="padding:36px 16px"><p class="warn">${esc(st.error)}</p><button type="button" class="tiny primary" id="shRetry79">重新检索</button></div>`:
         st.rows===null?`<div class="zotEmpty60" style="padding:48px 16px;line-height:1.9">
           <strong style="font-size:15px;color:var(--ink)">输入关键词开始学术检索</strong><br>${st.recoTopic?'<button id="shRefreshReco81" type="button">联网检索建议词 · '+esc(st.recoTopic)+'</button><br>':''}
           <span class="muted">支持在上方直接聚合检索（期刊指标为本机参考数据，需核对来源和年份。可查看 <b>IF</b>、<b>JCR 分区 Q1–Q4</b>、被引量与可直下 PDF），<br>或点击任意外部引擎（PubMed / Google Scholar / 知网 / 万方 / 维普 / Cochrane）用当前关键词一键直达。</span>
         </div>`:
         `<div>
           ${st.isReco?`<div class="row split" style="margin-bottom:10px;padding:8px 12px;border-radius:10px;background:var(--wash);border:1px solid var(--stroke)"><span>🔥 <strong>为你推荐 · 最新高分热点文献</strong> <small class="muted">（基于「${esc(st.recoTopic)}」按近期年份与 IF/被引综合排序）</small></span><button type="button" class="tiny" id="shRefreshReco81">↻ 刷新推荐</button></div>`:''}
           <div class="row split" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
             <div class="row" style="gap:6px;flex-wrap:wrap">
               <button type="button" class="tiny${st.filter==='all'?' primary':''}" data-shf="all">全部 (${allRows.length})</button>
               <button type="button" class="tiny${st.filter==='pdf'?' primary':''}" data-shf="pdf">⬇ 可直下开放 PDF (${pdfCount})</button>
               <button type="button" class="tiny${st.filter==='q1'?' primary':''}" data-shf="q1">🏆 仅 Q1 期刊 (${q1Count})</button>
               ${st.enQuery&&st.enQuery!==st.query?`<small class="muted">自动扩展英文词：<b>${esc(st.enQuery)}</b></small>`:''}
             </div>
             <div class="row" style="gap:6px">
               <small class="muted">排序：</small>
               <select id="shSort79" style="font-size:12px;padding:3px 8px">
                 <option value="rel"${st.sort==='rel'?' selected':''}>默认相关度</option>
                 <option value="if"${st.sort==='if'?' selected':''}>影响因子 IF 最高</option>
                 <option value="year"${st.sort==='year'?' selected':''}>发表年份最新</option>
                 <option value="cited"${st.sort==='cited'?' selected':''}>被引量最高</option>
               </select>
             </div>
           </div>
           ${shown.length?`<div style="display:flex;flex-direction:column;gap:10px">${shown.map((r,idx)=>{
             const m=r._m||parseMetric(r);
             return `<article style="padding:12px 14px;border-radius:12px;border:1px solid var(--stroke);background:var(--sheet)">
               <div class="row split" style="gap:8px;align-items:flex-start">
                 <b style="font-size:14.5px;line-height:1.45;flex:1">${esc(r.title)}</b>
                 <div class="row" style="gap:5px;flex:none;flex-wrap:wrap">
                   ${m.core?'<span class="badge57">'+esc(m.core)+'</span>':''}
                   ${m.ifText?`<span class="badge57 ok57" style="font-weight:700">IF ${esc(m.ifText)}${m.example?' · 示例':''}</span>`:''}
                   ${m.q?`<span class="badge57" style="background:${m.q==='Q1'?'#eef2ff':m.q==='Q2'?'#ecfdf5':'var(--wash)'};color:${m.q==='Q1'?'#3b4ec7':m.q==='Q2'?'#097355':'var(--sub)'};font-weight:700">${esc(m.q)}</span>`:''}
                   ${r.year?`<span class="badge57">${esc(r.year)}</span>`:''}
                   ${r.cited?`<span class="badge57">被引 ${esc(r.cited)}</span>`:''}
                 </div>
               </div>
               <small class="muted" style="display:block;margin-top:4px">${esc([r.authors,r.journal,r.doi?'DOI: '+r.doi:''].filter(Boolean).join(' · '))}</small>
               ${r.abstract?`<p style="margin:7px 0 0;font-size:12.5px;line-height:1.6;color:var(--sub)">${esc(clip(r.abstract,320))}</p>`:''}
               <div class="row" style="gap:6px;margin-top:9px;flex-wrap:wrap">
                 ${r.pdf47?`<button type="button" class="tiny primary" data-shdl-oa="${esc(r.pdf47)}">⬇ 开放 PDF 直下入库</button>`:(r.oaPdfUrl80?`<button type="button" class="tiny primary" data-shdl-oaurl="${idx}">⬇ 开放 PDF 直下入库</button>`:'')}
                 ${r.pmcid?`<button type="button" class="tiny" data-shdl-xml="${esc(r.pmcid)}">📄 下载 XML 全文</button>`:''}
                 ${r.doi?`<button type="button" class="tiny" data-shdl-doi="${esc(r.doi)}">🔗 期刊官网</button>`:''}
                 ${r.doi?`<button type="button" class="tiny" data-shdl-portal="${idx}">🏛 机构 / SCI-HUB / 多渠道下载</button>`:''}
                 <button type="button" class="tiny" data-shdl-cnki="${esc(r.title)}">🇨🇳 知网查全文 ↗</button>
                 <button type="button" class="tiny" data-shdl-yiigle="${esc(r.title)}">中华医学期刊 ↗</button>
                 <button type="button" class="tiny" data-shdl-wf="${esc(r.title)}">万方查全文 ↗</button>
               </div>
             </article>`;
           }).join('')}</div>`:'<div class="zotEmpty60" style="padding:36px 16px">当前筛选条件下暂无结果，可切换「全部」或点击上方学术引擎直达检索。</div>'}
         </div>`}
     </div>
   </div>`;

   $('shGo79').onclick=()=>runSearch();
   $('shQuery79').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();runSearch()}};
   $('shLang79').onchange=e=>{st.lang=e.target.value};
   $('shPortals79').onclick=()=>{if(typeof desk!=='undefined')desk.download({title:'配置机构 / 图书馆 / SCI-HUB 全文入口',doi:''})};
   if($('shHelp80'))$('shHelp80').onclick=()=>{if(typeof help56!=='undefined')help56.open()};
   if($('shRetry79'))$('shRetry79').onclick=()=>runSearch(st.isReco?st.recoTopic:undefined,st.isReco);
   if($('shRefreshReco81'))$('shRefreshReco81').onclick=()=>runSearch(st.recoTopic,true);
   if($('shSort79'))$('shSort79').onchange=e=>{st.sort=e.target.value;draw()};
   root.querySelectorAll('[data-shf]').forEach(b=>b.onclick=()=>{st.filter=b.dataset.shf;draw()});
   root.querySelectorAll('[data-rec79]').forEach(b=>b.onclick=()=>runSearch(b.dataset.rec79));
   root.querySelectorAll('[data-eng79]').forEach(b=>b.onclick=()=>{
     const eng=engines.find(x=>x.id===b.dataset.eng79);if(!eng)return;
     const q=($('shQuery79')?.value||st.query||'').trim();
     window.open(eng.url(q),'_blank','noopener');
   });
   root.querySelectorAll('[data-shdl-oa]').forEach(b=>b.onclick=async()=>{
     b.disabled=true;b.textContent='正在下载 PDF…';
     try{
       const ok=await nativeRequest('reference',{key:b.dataset.shdlOa,kind:'oa'});
       b.textContent=ok?'✓ 已下载到本地':'已取消';
       if(ok)msg('开放 PDF 已下载到本地，刷新目录后自动入库');
     }catch(e){b.textContent='下载失败';msg(e.message||'下载失败')}finally{b.disabled=false}
   });
   root.querySelectorAll('[data-shdl-oaurl]').forEach(b=>b.onclick=async()=>{
     const r=shown[Number(b.dataset.shdlOaurl)];if(!r?.oaPdfUrl80)return;
     b.disabled=true;b.textContent='正在下载 PDF…';
     try{
       const ok=await nativeRequest('reference',{key:r.doi||r.oaPdfUrl80,url:r.oaPdfUrl80,title:r.title||'',kind:'oaUrl80'});
       b.textContent=ok?'✓ 已下载到本地':'已取消';
       if(ok)msg('开放 PDF 已保存到本地');
     }catch(e){b.textContent='改用官网下载';msg(e.message||'下载失败，请点期刊官网')}finally{b.disabled=false}
   });
   root.querySelectorAll('[data-shdl-xml]').forEach(b=>b.onclick=async()=>{
     b.disabled=true;b.textContent='正在下载 XML…';
     try{
       const ok=await nativeRequest('reference',{key:b.dataset.shdlXml,kind:'xml'});
       b.textContent=ok?'✓ 已下载 XML':'已取消';
     }catch(e){b.textContent='下载失败';msg(e.message||'下载失败')}finally{b.disabled=false}
   });
   root.querySelectorAll('[data-shdl-doi]').forEach(b=>b.onclick=()=>nativeRequest('reference',{key:b.dataset.shdlDoi,kind:'doi'}).catch(e=>msg(e.message)));
   root.querySelectorAll('[data-shdl-portal]').forEach(b=>b.onclick=()=>{
     const r=shown[Number(b.dataset.shdlPortal)];
     if(r&&typeof desk!=='undefined')desk.download(r);
   });
   root.querySelectorAll('[data-shdl-cnki]').forEach(b=>b.onclick=()=>window.open('https://kns.cnki.net/kns8s/defaultresult/index?kw='+encodeURIComponent(b.dataset.shdlCnki),'_blank','noopener'));
   root.querySelectorAll('[data-shdl-yiigle]').forEach(b=>b.onclick=()=>window.open('https://www.yiigle.com/Search?q='+encodeURIComponent(b.dataset.shdlYiigle),'_blank','noopener'));
   root.querySelectorAll('[data-shdl-wf]').forEach(b=>b.onclick=()=>window.open('https://med.wanfangdata.com.cn/Paper/Search?q='+encodeURIComponent(b.dataset.shdlWf),'_blank','noopener'));
 }
 return {open,draw};
})();
