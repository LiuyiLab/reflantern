// All organisation is a reversible per-shelf view. Keep identifiers and original tags.
const deskTopics=[
 ['脊髓损伤',/脊髓(?:损伤|损害|挫伤|水肿|横断|压迫|再生)|截瘫|四肢瘫|spinal cord(?:\s+injur)?|\bsci\b|paraplegi|tetraplegi|quadriplegi/i],
 ['脑卒中康复',/脑卒中|中风|脑梗|脑出血|脑血管意外|偏瘫|\bstroke\b|hemipleg|hemipare|cerebrovascular/i],
 ['骨关节康复',/骨关节|肩袖|肩周|肌腱病?|软骨|韧带|半月板|前交叉韧带|膝关节|髋关节|踝关节|腰椎|腰痛|下腰痛|颈椎|颈痛|脊柱侧弯|骨折|骨质疏松|关节炎|关节置换|肌骨|rotator cuff|shoulder|tendinopath|meniscus|\bacl\b|low back pain|neck pain|musculoskeletal|scoliosis|osteoarth|arthrit|arthroplast|osteoporo|fracture|lumbar|cervical spine|\bknee\b/i],
 ['神经调控',/神经调控|经颅|磁刺激|直流电刺激|脑刺激|脑机接口|功能性电刺激|neuromodulat|brain stimulation|transcranial|\br?tms\b|\btdcs\b|brain[- ]computer interface|\bbci\b|functional electrical stimulation|\bfes\b/i],
 ['泌尿康复',/神经源性膀胱|膀胱|排尿|尿失禁|尿动力|bladder|urinary|urodynamic/i],
 ['步态与平衡',/步态|平衡训练|平衡功能|姿势控制|步行训练|gait|walking|postural balance/i],
 ['运动与代谢',/肥胖|超重|减重|体重管理|体成分|减脂|代谢综合征|糖尿病|脂肪肝|运动处方|肌少症|营养干预|营养支持|营养不良|obes|overweight|weight loss|body composition|metabolic syndrome|diabet|sarcopen|bariatric|malnutrition|adiposity/i],
 ['疼痛管理',/神经病理性疼痛|神经痛|慢性疼痛|疼痛管理|镇痛|疼痛评估|neuropathic pain|chronic pain|pain management|analgesi/i],
 ['康复评定',/评定量表|功能评定|康复评估|测量学|信效度|outcome measure|functional assessment|psychometric|reliability and validity/i],
 ['基础研究',/信号通路|细胞凋亡|分子机制|基因表达|蛋白表达|炎症反应|氧化应激|线粒体|干细胞|动物模型|大鼠|小鼠|mirna|lncrna|signaling pathway|apoptosis|gene expression|in vitro|in vivo|murine|\brats?\b|\bmice\b/i],
 ['科研方法',/统计方法|试验设计|研究设计|样本量|统计学|study design|sample size|methodology/i],
 ['教学资料',/教案|课表|课件|考试|课程|教学|试题|教学大纲/]
];
const deskNew=[['神经影像',/磁共振|弥散张量|\bf?mri\b|\bdti\b|neuroimag/i],['吞咽康复',/吞咽|dysphagia/i],['心肺康复',/心肺|呼吸康复|肺康复|膈肌|pulmonary|cardiac rehab|diaphragm|respiratory/i],['康复机器人',/机器人|外骨骼|robotic|exoskeleton/i],['睡眠医学',/睡眠|失眠|sleep|insomnia/i],['肿瘤康复',/肿瘤|癌症|cancer|oncolog|carcinoma/i],['认知康复',/认知障碍|认知康复|痴呆|cogniti|dementia/i],['儿童康复',/脑瘫|儿童康复|发育迟缓|cerebral palsy|pediatric/i],['周围神经',/周围神经|神经卡压|peripheral nerve/i],['人工智能',/机器学习|深度学习|人工智能|大语言模型|machine learning|deep learning|artificial intelligence/i]];
const unique=a=>[...new Set(a.filter(Boolean))];
function deskAbstract(text){
 const s=String(text||'').replace(/\r/g,'\n');
 const m=/(?:^|[\s【\[。])(?:摘\s*要|abstract)[\s:：】\]]+/i.exec(s);
 if(!m)return '';
 const body=s.slice(m.index+m[0].length).split(/(?:关键词|关键字|key\s*words?\b|\bintroduction\b|\n\s*(?:1\s*[.、]?\s*)?(?:背景介绍|引言|前言|研究对象与方法))/i)[0].trim();
 return body.length>=24?body.slice(0,6000):''
}
function paperID44(input){
 const s=String(input||'').trim().replace(/^(?:https:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,'');
 if(/^PMC[1-9]\d{0,11}$/i.test(s))return s.toUpperCase();
 return /^10\.\d{4,9}\/[a-z0-9._;()/:+-]{1,190}$/i.test(s)&&!s.includes('..')?s:''
}
function deskDOI(v){
 return String(v||'').match(/\b10\.\d{4,9}\/[a-z0-9._;()/:+-]+/i)?.[0].replace(/[.;:,]+$/,'').toLowerCase()||''
}
// Classify by subject first. Use study design only when no subject can be inferred.
const specialty50=[
 ['脊髓损伤',/脊髓(?:损害|挫伤|损伤|横断|压迫|再生)|截瘫|四肢瘫|tetraplegi|quadriplegi|spinal (?:injur|trauma)|cord (?:lesion|compression|transection)|\bSCI patients\b/i],
 ['脑卒中康复',/脑出血|脑梗死|脑血管意外|偏瘫|cerebrovascular accident|post[- ]?stroke|hemipare/i],
 ['运动与代谢',/代谢综合征|脂肪肝|减重|超重|营养不良|营养支持|营养干预|减脂|metabolic syndrome|overweight|malnutrition|adiposity|body composition|bariatric/i],
 ['骨关节康复',/肌腱|软骨|韧带|关节炎|关节置换|颈椎|腰痛|musculoskeletal|arthrit|back pain|arthroplast|tendon|cartilage|ligament/i],
 ['神经康复',/帕金森|多发性硬化|脑外伤|颅脑损伤|脑损伤|神经康复|神经可塑性|痉挛|运动功能恢复|神经再生|脑机接口|brain injur|parkinson|neurorehab|neuroplastic|multiple sclerosis|spasticity|motor recovery|brain.computer interface|neural regeneration/i],
 ['运动功能',/肌力|肌电|肌肉萎缩|肌肉功能|肌肉力量|肌骨|随意运动|运动控制|运动学习|运动功能|生物力学|motor (?:control|function|learning)|electromyogra|muscle (?:strength|atrophy|function|activity)|skeletal muscle|biomechanic/i],
 ['基础研究',/细胞|蛋白表达|炎症反应|氧化应激|线粒体|干细胞|实验性|大鼠|小鼠|动物模型|\b(?:cells?|rats?|mice|murine|neuron[s]?|in vitro|in vivo)\b|inflammato|oxidative stress|mitochondri|autophagy|molecular mechanism/i],
 ['康复评定',/测量学|评定量表|信效度|信度|效度|生活质量|psychometric|questionnaire|quality of life|reliability and validity/i],
 ['康复治疗',/康复治疗|康复训练|康复医学|康复护理|康复干预|物理治疗|作业治疗|康复方案|康复疗法|rehabilitation|physiotherap|physical therap|occupational therap/i]
];
const design50=[
 ['指南与共识',/指南|专家建议|共识|指导原则|\b(?:consensus|guidelines?|recommendations)\b/i],
 ['综述与证据',/系统评价|综述|进展|荟萃分析|循证医学|meta[ -]?分析|\breview\b|meta[- ]?analysis|evidence[- ]based/i],
 ['临床研究',/临床(?:试验|研究|疗效|观察)|病例报告|随机对照|队列研究|回顾性分析|临床分析|病例对照|\b(?:clinical trial|cohort study|case report|case series|randomized controlled|randomised controlled|retrospective study)\b/i]
];
function infer50(title,body,scored){
 const norm=s=>String(s||'').normalize('NFKC').replace(/([a-z])-\s*\n\s*([a-z])/gi,'$1$2').replace(/[_\s]+/g,' ').replace(/(?<=[\u3400-\u9fff]) (?=[\u3400-\u9fff])/g,'');
 // Strip Zotero-style "Author 等。 - 2019 - " prefix and ".pdf" suffix before matching title
 const stripPrefix=s=>s.replace(/\.(?:pdf|docx?|pptx?|txt)$/i,'').replace(/^.{2,42}?\s*[-–—－]\s*(?:(?:19[5-9]\d|20[0-2]\d)\s*[-–—－]\s*)?/,'').trim()||s;
 const titleText=norm(stripPrefix(title)),text=norm(body.slice(0,2600).split(/参考文献|\breferences\b/i)[0]);
 const prose=text.split(/(?:\babstract\b|摘\s*要|关键词|key words?|\bbackground\s*:)/i).slice(1).join(' ')||text.replace(/[^.。]{0,100}(?:hospital|university|department of|school of|医院|大学|研究所)[^.。]{0,55}/gi,' ');
 const countHits=(re,s)=>{
   if(!s)return 0;
   const g=new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g');
   return [...s.matchAll(g)].length;
 };
 // Weighted multi-signal scoring: specific disease/specialty > generic symptom/modality > study design
 const softPenalty=new Set(['疼痛管理','康复治疗','运动功能','基础研究','康复评定']);
 const allPools=[...deskTopics,...deskNew,...specialty50];
 const scoreMap=new Map();
 const basisMap=new Map();
 for(const [name,re] of allPools){
   const th=countHits(re,titleText),ph=countHits(re,prose);
   if(!th&&!ph)continue;
   const mult=softPenalty.has(name)?0.85:1.15;
   const pts=(Math.min(th,3)*4.2+Math.min(ph,4)*1.3)*mult;
   if(pts>(scoreMap.get(name)||0)){
     scoreMap.set(name,pts);
     basisMap.set(name,th?'题名':'摘要或正文');
   }
 }
 // Soft fallback for generic "pain" / "疼痛" in title: beats weak abstract-only matches, yields to specific diseases in title
 if(/\bpain\b|疼痛/i.test(titleText)&&(scoreMap.get('疼痛管理')||0)<2.8){scoreMap.set('疼痛管理',2.8);basisMap.set('疼痛管理','题名')}
 if(scoreMap.size){
   const best=[...scoreMap.entries()].sort((a,b)=>b[1]-a[1])[0][0];
   return [best,basisMap.get(best)];
 }
 const pick=(topics,s)=>topics.find(([,re])=>re.test(s))?.[0];
 const designTitle=pick(design50,titleText);
 if(designTitle)return [designTitle,'题名'];
 const designProse=pick(design50,prose);
 if(designProse)return [designProse,'研究类型'];
 return ['待核对','主题线索不足']
}
// Inspect only the indexed first-page excerpt, before deskIndex substitutes the abstract.
function frontTitle84(text){
 const lines=String(text||'').slice(0,1800).split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,18);
 const before=[];
 for(const line of lines){
   if(/^(?:【?\s*摘\s*要|abstract\b)/i.test(line)){
     if(before.length===1&&before[0].length>=10&&before[0].length<=180&&!/[。；@]|(?:大学|医院|研究所)$/.test(before[0]))return before[0];
     break
   }
   if(/^(?:keywords\b|关键词|references\b|参考文献)/i.test(line))break;
   const explicit=line.match(/^(?:题名|标题|篇名|title)\s*[:：]\s*(.{4,320})$/i);
   if(explicit)return explicit[1];
   if(/^(?:doi\b|https?:|vol\.|issn|cn\s*\d|copyright|©|published\b|received\b|accepted\b|文章编号|中图分类号|文献标识码|基金项目|[·•]|第\s*\d+\s*卷|(?:19|20)\d\d\s*年|journal of\b|original (?:research|article)$|research article$)/i.test(line)||/(?:杂志|学报)(?:\s|$)|\bvol\.\s*\d/i.test(line))continue;
   if(/^(?:作者[：:]|by\s+|[A-Z][a-z]+\s+[A-Z][a-z]+(?:,\s+| and )[A-Z][a-z]+\s+[A-Z][a-z]+|[\u4e00-\u9fff]{2,4}(?:[\s，、,；;]+[\u4e00-\u9fff]{2,4}){0,10}$)/i.test(line.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰\d*]+/g,''))&&before.length){
     const title=before.join(' ').replace(/([\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g,'$1');
     if(before.length<=3&&title.length>=8&&title.length<=240&&!/[。；@]|(?:大学|医院|研究所)$/.test(title))return title;
     break
   }
   before.push(line)
 }
 return ''
}
function deskIndex(source,names,store){
 const found=new Map(),out=[];
 for(const raw of source){
   const doi=deskDOI(raw.doi||(!raw.key&&String(raw.sample||'').slice(0,800).split(/参考文献|references/i)[0].match(/doi\s*[:：]?\s*(?:https?:\/\/doi.org\/)?10\.\S+/i)?.[0]));
   const normalized=raw.title.normalize('NFKC').toLowerCase().replace(/\.pdf$/,'').replace(/[^\p{L}\p{N}]/gu,'');
   const yr=String(raw.year||'').match(/\d{4}/)?.[0];
   const k=doi?'doi:'+doi:yr&&raw.authors&&normalized.length>=14?'bib:'+normalized+'|'+yr+'|'+raw.authors.toLowerCase():raw.id;
   const labels=unique([raw.category,...(raw.groups||[]).map(g=>names.get(g))]).filter(n=>n!=='未分类');
   const tags=unique([...(raw.tags||'').split(' · '),...labels]);
   const abs=raw.abstract?.trim()||deskAbstract(raw.sample);
   if(found.has(k)){
     const d=found.get(k);
     d.original=unique([...d.original,...labels]);d.keywords=unique([...d.keywords,...tags]);
     d.ids.push(raw.id,...(raw.merged48||'').split(',').filter(Boolean));if(raw.key)d.aliases.push(raw.key);
     d.related=unique([...d.related,...raw.related||[]]);
     if(!d.key&&raw.key){Object.assign(d,{aliasKey:raw.key,aliasTitle:raw.title,year:raw.year,authors:raw.authors,journal:raw.journal})}
     if(abs.length>d.abstract.length)d.abstract=abs;
     continue
   }
   const d={...raw,doi,abstract:abs,original:labels,keywords:tags,related:raw.related||[],aliases:[],ids:[raw.id,...(raw.merged48||'').split(',').filter(Boolean)],groups:[]};
   found.set(k,d);out.push(d)
 }
 for(const d of out){
   const saved=d.ids.map(id=>store[id]||{});
   d.star=saved.some(s=>s.star);d.rate=Math.max(...saved.map(s=>s.rate||0));
   const mTitle=saved.find(s=>s.manualTitle70)?.manualTitle70;if(mTitle)d.aliasTitle=mTitle;
   const mAuth=saved.find(s=>s.manualAuthors70)?.manualAuthors70;if(mAuth)d.authors=mAuth;
   const mYear=saved.find(s=>s.manualYear70)?.manualYear70;if(mYear)d.year=mYear;
   const mJour=saved.find(s=>s.manualJournal70)?.manualJournal70;if(mJour)d.journal=mJour;
   const mDoi=saved.find(s=>s.manualDoi70)?.manualDoi70;if(mDoi)d.doi=mDoi;
   const old=saved.find(s=>s.source===d.title);
   if(!d.abstract&&old?.extract)d.abstract=old.extract;
   d.zh=old?.zh||'';d.zhAbs=old?.originalAbstract===d.abstract?old.zhAbs||'':'';
   const title=d.aliasTitle||d.title,body=d.abstract||d.sample||'';
   const test=(re)=>re.test(title)?3:re.test(body.slice(0,1400))?1:0;
   const scored=deskTopics.map(([name,re])=>({name,score:test(re)})).filter(e=>e.score).sort((a,b)=>b.score-a.score);
   const suggest=deskNew.find(([,re])=>test(re)===3)||deskNew.find(([,re])=>test(re));
   const [proposed,basis]=infer50(title,body,scored);
   d.proposed=proposed;d.basis50=basis;
   d.suggest=suggest?.[0]||'';
   const thin=/^(?:(?:[\w.-]+[ _])?layout[ _-]?\d+|[0-9_ .-]{4,}[a-z]{1,4}[0-9_ .-]*|[\d\s._()-]+|.{0,4}|untitled|document\d*|microsoft (?:word|powerpoint).*|scan[\s\d_-]*|[0-9a-f]{16,}|[a-z]{1,6}[\d_.-]{5,})$/i.test(title.replace(/\.pdf$/i,'').trim());
   const sparse=thin||proposed==='待核对'&&!d.doi&&!d.journal&&body.length<120;
   const preserve=d.star||d.rate||saved.some(x=>x.paper41==='include'||x.manual||x.corpus47?.length||x.read47);
   d.graphSkip50=sparse&&!preserve&&!d.key&&!d.aliasKey&&!d.authors&&d.abstract.length<80&&
     !/(?:研究方法|结果显示|关键词|共识|指南|结论[：:]|\b(?:participants|methods|conclusions?|results|keywords)\b)/i.test(body);
   d.category=saved.find(s=>s.manual)?.manual||(store.sorted===true||(!d.key&&store.sorted!==false)?d.proposed:d.original[0]||d.proposed);
   d.tags=unique([...d.keywords,...scored.map(x=>x.name),proposed==='待核对'?'':proposed,d.suggest,...vocabulary.filter(([re])=>test(re)).map(([,n])=>n),...saved.flatMap(s=>s.tags||[])]).join(' · ');
   d.dateLabel55=String(d.sample||'').slice(0,2200).match(/(?:published(?: online)?|publication date|出版日期|发表日期|在线发表|发布日期)[^\n]{0,42}/i)?.[0]||'';
   d.displayName84=store.displayNames84?.[d.id]||'';
   if(thin&&!d.key&&!d.frontTitle84)d.frontTitle84=frontTitle84(d.sample);
   d.sample=body.slice(0,420);
 }
 return out
}
function deskExport(rows,format){
 const clean=s=>String(s||'').replace(/[\r\n\t]+/g,' ').trim();
 const bib=s=>clean(s).replace(/[\\{}]/g,'').replace(/[&%#$ _]/g,m=>m===' '?m:'\\'+m);
 const csl=rows.map(d=>{
   const record={id:d.id,type:'article-journal',title:d.aliasTitle||d.title,author:(d.authors||'').split(', ').filter(Boolean).map(literal=>({literal})),DOI:d.doi||undefined,'container-title':d.journal||undefined,abstract:d.abstract||undefined,keyword:d.tags};
   const year=paperYear(d);if(year)record.issued={'date-parts':[[year]]};
   return record
 });
 if(format==='json')return JSON.stringify(csl,null,2);
 return csl.map((r,i)=>{
   const year=r.issued?.['date-parts'][0][0],authors=r.author.map(a=>a.literal);
   if(format==='ris')return [['TY','JOUR'],['TI',r.title],...authors.map(a=>['AU',a]),['PY',year],['JO',r['container-title']],['DO',r.DOI],['AB',r.abstract],...r.keyword.split(' · ').map(k=>['KW',k])].filter(p=>p[1]).map(([k,v])=>k+'  - '+clean(v)).join('\r\n')+'\r\nER  - \r\n';
   return '@article{glimmer'+(i+1)+',\n'+Object.entries({title:r.title,author:authors.join(' and '),year,journal:r['container-title'],doi:r.DOI,abstract:r.abstract,keywords:r.keyword}).filter(p=>p[1]).map(([k,v])=>'  '+k+' = {'+bib(v)+'}').join(',\n')+'\n}\n'
 }).join('\n')
}
// Pure DOI preview. Native code independently validates the template before opening it.
const source46=(()=>{
"use strict";

function hasDotSeg(s) {
  var p = s.split("/");
  var i;
  for (i = 0; i < p.length; i++) {
    if (p[i] === "." || p[i] === "..") return true;
  }
  return false;
}

function endsWith(s, suf) {
  return s.length >= suf.length && s.slice(s.length - suf.length) === suf;
}

function publicHost(host) {
  var lower, labels, i, tld;
  if (!host || host.length > 253) return false;
  lower = host.toLowerCase();
  if (lower === "local" || lower === "internal" || lower === "localhost") return false;
  if (endsWith(lower, ".local") || endsWith(lower, ".internal") || endsWith(lower, ".localhost")) return false;
  labels = host.split(".");
  if (labels.length < 2) return false;
  tld = labels[labels.length - 1];
  if (!/^[A-Za-z]{2,63}$/.test(tld)) return false;
  for (i = 0; i < labels.length; i++) {
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(labels[i])) return false;
  }
  return true;
}

function source46(template, doi) {
  try {
    var slash, host, count, from, at, ph, tail, q, path, inPath, enc;
    if (typeof template !== "string" || typeof doi !== "string") return "";
    if (template.length < 1 || template.length > 400) return "";
    if (doi.length < 1 || doi.length > 220) return "";
    if (/[#%\\\s@]/.test(template) || /\s/.test(doi)) return "";
    if (template.slice(0, 8) !== "https://") return "";
    slash = template.indexOf("/", 8);
    if (slash < 9) return "";
    host = template.slice(8, slash);
    if (host.indexOf(":") !== -1 || host.indexOf("?") !== -1) return "";
    if (!publicHost(host)) return "";
    count = 0;
    from = 0;
    ph = -1;
    while ((at = template.indexOf("{doi}", from)) !== -1) {
      count++;
      ph = at;
      from = at + 5;
      if (count > 1) return "";
    }
    if (count !== 1 || ph <= slash) return "";
    tail = template.slice(slash, ph) + template.slice(ph + 5);
    if (!/^[/A-Za-z0-9_.~\-?=&]*$/.test(tail)) return "";
    q = template.indexOf("?");
    path = q === -1 ? template.slice(slash) : template.slice(slash, q);
    if (q !== -1 && q < slash) return "";
    if (hasDotSeg(path)) return "";
    if (!/^10[.][0-9]{4,9}\/[-._;+()\/:A-Z0-9]+$/i.test(doi)) return "";
    if (hasDotSeg(doi)) return "";
    inPath = q === -1 || ph < q;
    enc = encodeURIComponent(doi).replace(/[()]/g,c=>c==='('?'%28':'%29');
    if (inPath) enc = enc.split("%2F").join("/");
    return template.slice(0, ph) + enc + template.slice(ph + 5);
  } catch (e) {
    return "";
  }
}

return source46;
})();
const desk={
 state:{},all:[],duplicates:0,running:false,stop:false,starred:false,reading:false,serial:Promise.resolve(),recent:[],
 async patch(update){
   const write=this.serial.then(async()=>{
     const patch=typeof update==='function'?update(this.state):update;
     const data={patch};
     if(patch.reviews)data.expectedReviews=this.state.reviews||[];
     if(patch.displayNames84)data.expectedNames84=this.state.displayNames84||{};
     await nativeRequest('deskPatch',data);
     Object.assign(this.state,patch)
   });
   this.serial=write.catch(()=>{});return write
 },
 note(d,v){return this.patch(s=>({[d.id]:{...s[d.id],...v}}))},
 async load(next,refresh=false){
   if(working||this.running){msg('请先暂停翻译，等待当前操作结束。');return}
   if(docs.size&&!refresh){this.dialog('保留工作区','切换范围会关闭临时摘录，请先导出。', [['继续切换',()=>{docs.clear();this.load(next)}]]);return}
   if(docs.size)return msg('当前保留精读工作区，导出后再刷新。');
   await run('正在读取本机目录…',async()=>{
     config=await nativeRequest('modes');scopeTagLabel();
     await this.serial;this.state=await nativeRequest('deskLoad');
     if(next==='initial')graphLayout='library';
     const locals=await nativeRequest('deskFiles');
     mode='local';catalog=null;localRows=locals;revision++;checked.clear();active=null;
     $('filter').value='';fullHits.clear();clearTimeout(searchTimer);
     this.index();
     msg('');
   });
   if(!this.running&&!remoteTask57(config,'translation')&&config.choice!=='off'&&this.state.translationJob?.pending?.length){
     const ids=new Set(this.state.translationJob.pending);
     const rows=this.all.filter(d=>ids.has(d.id));
     if(rows.length){this.translate(rows,'resume');return}
   }
   if(!this.running&&!remoteTask57(config,'translation')){const todo=this.all.filter(d=>!this.state[d.id]?.zhAbs&&(d.key?this.state.auto:(this.state.localAuto===true||this.state.localAuto==null&&!d.paperType)&&this.isPaper(d))&&(config.choice==='off'?!d.abstract&&!this.state[d.id]?.checked:this.needs(d)));if(todo.length)this.translate(todo)}
 },
 index(){
   const sets=new Map((catalog?.sets||[]).map(x=>[x.key,x.data]));paths.clear();
   for(const [id,item] of sets){
     let path=item.name,p=item.parentCollection;
     for(let n=0;sets.has(p)&&n<14;n++){const a=sets.get(p);path=a.name+' / '+path;p=a.parentCollection}
     paths.set(id,path)
   }
   const input=[...localRows,...catalog?.entries.values()||[]];
   this.all=visibleLiterature(input);
   oneDesk.suggest();
   oneDesk.restoreWidth();
   $('rememberDesk').textContent='扫描文件夹';
   list=this.starred?this.all.filter(d=>d.star):this.all;
   tab='overview';limit=80;resetExploration();onlyChecked=false;
   $('deskName').textContent='文献库';
   $('stars').classList.toggle('on',this.starred);
   for(const id of ['local','both','zot'])$(id).classList.toggle('on',mode===id);
   rebuildGroups();render();this.progress()
 },
 progress(){
   const need=this.all.filter(d=>this.needs(d)).length;
   $('translateAll').textContent=this.running?(this.stop?'暂停中':'暂停翻译'+(this.meter?' · '+this.meter:'')):'翻译'+(need?' · '+need:'');
   $('translateAll').title='需要翻译或补查摘要的文献数';
   $('organize').textContent=this.state.sorted?'分类复核':'去重与分类';
 },
 layout(){
   document.body.classList.toggle('readingDesk',this.reading||tab!=='overview');
   document.body.classList.toggle('readFull67',(tab==='read'&&!this.reading)||tab==='writing'||tab==='search');
   document.body.classList.toggle('proPage80',tab==='writing'||tab==='search');
   document.body.classList.toggle('deskStudy',tab!=='overview');
   $('homeGraph').classList.toggle('on',!this.reading&&tab==='overview');
   $('homeRead').classList.toggle('on',this.reading||tab!=='overview');
   $('paperTabs').hidden=tab==='overview';
   $('filter').hidden=false;$('paperCount').hidden=false;
   const census=summary43(visible.length,this.all.length,oneDesk.hiddenRows);
   const badge=document.createElement('small');badge.textContent=census.scope;
   $('deskName').replaceChildren('文献库',badge);
   $('hidden41').textContent=census.review;
   $('other55').textContent='其他文档 '+oneDesk.hiddenRows.filter(x=>x.kind==='非文献').length;
   $('hidden41').title='筛选记录 · '+census.detail;
   $('hidden41').setAttribute('aria-label',$('hidden41').title);
   const sorted=this.recent.map(id=>visible.find(x=>x.id===id)).filter(Boolean);
   $('latest').textContent=$('filter').value?'匹配文献':sorted.length?'最近阅读':'库内文献';
   const picks=($('filter').value?visible:sorted.length?sorted:visible).filter(d=>!d.graphSkip50);
   $('quick').replaceChildren(...picks.slice(0,3).map(d=>{
     const b=document.createElement('button');b.className='brief';
     b.innerHTML='<span class="format">'+esc(d.star?'★':d.title.match(/\.(pdf|docx?|pptx?|xlsx?|md|txt)$/i)?.[1].toUpperCase()||'文献')+'</span><b>'+esc(d.displayName84||d.zh||d.title)+'</b><small>'+esc(lab47.metric(d))+'</small> ›';
     bilingual48.label(b.querySelector('b'),d);
     this.bindRow(b,d);return b
   }));
   $('shelf').hidden=!visible.length||!!trail.length;
   $('deskSummary').textContent=this.all.length+' 篇资料 · 已合并 '+this.duplicates+' 条重复记录';
   $('inspire').hidden=tab!=='overview'||this.reading;
 },
 bindRow(b,d){
   b.onclick=()=>{
     clearTimeout(this.clickTimer);
     const pick=()=>{if(!b.isConnected)return;if(tab!=='overview'||this.reading){openPaper(d);return}overviewSession?.focus(d.id);this.recent=unique([d.id,...this.recent]).slice(0,10);$('shelf').hidden=true};
     if(b.classList.contains('brief')||tab!=='overview')this.clickTimer=setTimeout(pick,450);else pick()
   };
   b.ondblclick=()=>{clearTimeout(this.clickTimer);this.canPDF(d)?this.pdf(d):this.original(d)};
   b.oncontextmenu=e=>{e.preventDefault();this.menu(d,e.clientX,e.clientY)}
 },
 canPDF(d){
   return !!window.webkit?.messageHandlers?.study && !!(d.key||d.aliasKey||d.paperType==='pdf'||/\.pdf$/i.test(d.title))
 },
 async pdf(d){
   if(this.running)return msg('请先暂停批量翻译，再打开 PDF。');
   await run('正在打开本机 PDF…',async()=>{
     await this.serial;
     const key=d.key||d.aliasKey;
     let attachments=[];
     if(key){
       if(d.type==='attachment')attachments=[key];
       else try{
         const rows=await pages(zget,'items/'+key+'/children');
         attachments=rows.filter(r=>r.data.parentItem===key&&r.data.itemType==='attachment'&&r.data.contentType==='application/pdf').map(r=>r.key)
       }catch(e){if(d.key&&!d.ids?.some(id=>!id.startsWith('z:')))throw e}
     }
     const ids=d.ids||[d.id];
     const changed=await nativeRequest('pdfReader',{ids,attachments,title:d.displayName84||d.zh||d.aliasTitle||d.title});
     if(changed){
       this.state=await nativeRequest('deskLoad');
       for(const row of [d,...this.all.filter(r=>r.id===d.id),...list.filter(r=>r.id===d.id)]){
         row.star=ids.some(id=>this.state[id]?.star);
         row.rate=Math.max(...ids.map(id=>this.state[id]?.rate||0))
       }
       if(this.starred&&!d.star){list=list.filter(a=>a.star);rebuildGroups();resetExploration()}
       results()
     }
     msg('阅读进度和批注已保存在本机。')
   })
 },
 async original(d,reveal=false){
   await run('正在定位原件…',async()=>{
     let key=d.id;
     if(d.key){
       key=d.key;
       if(d.type!=='attachment'){
         const children=await pages(zget,'items/'+d.key+'/children');
         const pdf=children.find(r=>r.data.parentItem===d.key&&r.data.itemType==='attachment'&&r.data.contentType==='application/pdf');
         if(pdf)key=pdf.key;
       }
     }
     const ok=await nativeRequest('original',{key,reveal});msg(ok?'':'无法打开本机原件')
   })
 },
 async study(d,figure=false){
   await run('正在提取本机证据…',async()=>{
     active=await read(d);
     if(figure){active.figure='abstract';tab='map'}else tab='read';
     this.recent=unique([d.id,...this.recent]).slice(0,10);render();
     msg(active.parts.length?'请核对原文后用于汇报。':'缺少正文与摘要，请检查附件或索引。')
   })
 },
 menu(d,x,y){
   const m=$('deskMenu');
   const choices=[['精读原文',()=>openPaper(d)],['重命名与编辑题录…',()=>this.renamePaper70(d)],['下载全文 · 核对可用性',()=>lab47.single(d)],['查看摘要与标签',()=>this.info(d)],['打开原件',()=>this.original(d)],['在访达中显示',()=>this.original(d,true)],
   ['生成概要图',()=>this.study(d,true)],['查找参考文献',()=>this.references(d)],[d.star?'取消收藏':'收藏',()=>this.rate(d,{star:!d.star})],['评分与分类…',()=>this.info(d)],['导出题录…',()=>this.export([d])]];
   const chosen=list.filter(row=>checked.has(row.id));
   choices.push(['标为非文献（移出列表）',()=>oneDesk.other55([d])]);
   if(chosen.length)choices.push(['将勾选项标为非文献（移出列表）',()=>oneDesk.other55(chosen)]);
   choices.push(['排除此篇',()=>oneDesk.exclude([d])]);
   if(chosen.length>=2)choices.unshift(['合并去重（保留 1 篇，折叠其余 '+(chosen.length-1)+' 篇）…',()=>this.mergeDuplicates71(chosen)]);
   if(chosen.length)choices.unshift(['排除勾选的 '+chosen.length+' 篇',()=>oneDesk.exclude(chosen)],['清空勾选',()=>$('clear').click()]);
   if(this.canPDF(d))choices.unshift(["PDF 阅读",()=>this.pdf(d)]);
   m.replaceChildren(...choices.map(([label,fn])=>this.button(label,()=>{m.hidden=true;return fn()})));
   m.hidden=false;m.style.left=Math.max(0,Math.min(x,innerWidth-m.offsetWidth-5))+'px';m.style.top=Math.max(0,Math.min(y,innerHeight-m.offsetHeight-5))+'px'
 },
 button(name,fn){
   const b=document.createElement('button');b.textContent=name;
   b.onclick=async()=>{try{await fn()}catch(e){msg(e.message);if($('deskDialog').open)$('deskErr').textContent=e.message}};return b
 },
 dialog(title,html,actions=[]){
   const m=$('deskDialog');
   $('deskHeading').textContent=title;$('deskBody').innerHTML=html;$('deskErr').textContent='';
   $('deskButtons').replaceChildren(...actions.map(([l,f])=>this.button(l,async()=>{m.close();await f()})));
   if(!m.open)m.showModal();
 },
 async rate(d,fields){
   await this.note(d,fields);Object.assign(d,fields);
   if(this.starred&&!d.star){list=list.filter(a=>a.star);rebuildGroups();resetExploration()}
   results();overviewSession?.refresh()
 },
 mergeDuplicates71(chosen){
   if(!Array.isArray(chosen)||chosen.length<2)return;
   const ranked=[...chosen].sort((a,b)=>(Number(!!b.key)-Number(!!a.key))||(Number(!!b.star)-Number(!!a.star))||((b.rate||0)-(a.rate||0))||((b.abstract||'').length-(a.abstract||'').length));
   const defKeeper=ranked[0].id;
   this.dialog('合并去重（选定 '+chosen.length+' 篇）',`
     <p class="muted" style="margin:0 0 8px">请选择要<strong>保留为主记录</strong>的一篇，其余 ${chosen.length-1} 篇将在文献库中折叠合并（不会删除磁盘原文件，随时可恢复）。</p>
     <div style="display:flex;flex-direction:column;gap:6px;max-height:42vh;overflow:auto">
       ${ranked.map(x=>`<label class="scanDiscRow68"><input type="radio" name="keepDup71" value="${esc(x.id)}"${x.id===defKeeper?' checked':''}><span class="grow"><b>${esc(x.zh||x.aliasTitle||x.title)}</b><br><small class="muted">${esc([x.authors,x.year,x.journal,x.key?'Zotero':'本机 PDF'].filter(Boolean).join(' · '))}</small></span></label>`).join('')}
     </div>
   `,[['确认合并去重',async()=>{
     const keepId=document.querySelector('input[name="keepDup71"]:checked')?.value||defKeeper;
     const copies=chosen.filter(x=>x.id!==keepId);
     if(!copies.length)return;
     // Clear read-only cache so native fold never blocks
     if(docs.size&&![...docs.values()].some(x=>x.cells?.some(c=>c.edited)||x.reviewed)){docs.clear();active=null}
     let folded=0;
     if(typeof local48!=='undefined'){
       try{folded=await local48.request('fold',{ids:copies.map(c=>c.id),keep:copies.map(()=>keepId)})||0}catch{folded=0}
     }
     if(!folded){
       // Fallback for mixed/Zotero records: fold in desk state as excluded copies
       await this.patch(s=>{
         const next={};
         for(const c of copies){for(const id of (c.ids||[c.id]))next[id]={...(s[id]||{}),paper41:'exclude'}}
         return next;
       });
     }
     checked.clear();
     localRows=await nativeRequest('deskFiles');
     this.index();
     msg('已合并去重：保留主记录，折叠 '+copies.length+' 篇重复条目（原件未删除）');
   }],['取消',()=>{}]]);
 },
 renamePaper70(d){
   const m=typeof lab47!=='undefined'?lab47.meta(d):d;
   const rawT=String(d.aliasTitle||d.title||'').replace(/\.pdf$/i,'').trim();
   const cleanBase=d.aliasTitle||rawT.replace(/^.{2,42}?\s*[-–—－]\s*(?:(?:19[5-9]\d|20[0-2]\d)\s*[-–—－]\s*)?/,'').trim()||rawT;
   const curYear=String(d.year||m.year||paperYear(d)||'').match(/(?:19|20)\d\d/)?.[0]||'';
   const curAuth=String(d.authors||m.authors||'').trim();
   const curJour=String(d.journal||m.journal||'').trim();
   const curDoi=String(d.doi||m.doi||'').trim();
   const buildFileName=(yr,auth,title)=>{
     const a=String(auth||'').split(/[,;，；、&]| and /i)[0].trim();
     const parts=[yr,a,String(title||'').replace(/[\/:\\*?<>|"\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim()].filter(Boolean);
     return Array.from(parts.join(' - ')).slice(0,54).join('').trim();
   };
   const isLocalPdf=!d.key&&/\.pdf$/i.test(String(d.fileLabel||d.title||''));
   const isProtectedPdf=!!d.aliasKey||!!d.protected||/\/zotero\/storage\//i.test(String(d.path||d.file||''));
   const canRenameDisk=isLocalPdf&&!isProtectedPdf;
   this.dialog('重命名与编辑题录',`
     <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap">
       <button type="button" class="tiny" id="rnAutoRule70">自动从正文提取</button>
       <button type="button" class="tiny primary" id="rnAutoAI70">✦ AI 智能识别题录</button>
       <small class="muted grow" id="rnStat70">可自动提取文章信息，也可直接手动修改下方任意字段</small>
     </div>
     <label>文献标题<input id="rnTitle70" maxlength="320" value="${esc(cleanBase)}"></label>
     <div class="row" style="gap:8px;margin-top:6px">
       <label class="grow">作者<input id="rnAuth70" maxlength="160" placeholder="如 Zhang 等 / Smith et al." value="${esc(curAuth)}"></label>
       <label style="width:96px">发表年份<input id="rnYear70" maxlength="10" placeholder="2025" value="${esc(curYear)}"></label>
     </div>
     <div class="row" style="gap:8px;margin-top:6px">
       <label class="grow">期刊名称<input id="rnJour70" maxlength="160" placeholder="如 Spine / 中华物理医学与康复杂志" value="${esc(curJour)}"></label>
       <label class="grow">DOI<input id="rnDoi70" maxlength="140" placeholder="10.xxxx/..." value="${esc(curDoi)}"></label>
     </div>
     <div style="margin-top:10px;padding:9px 10px;border-radius:9px;background:var(--wash);border:1px solid var(--stroke)">
       <label>新 PDF 文件名（不含 .pdf，最多 54 字，可手动修改）<input id="rnFile70" maxlength="54" value="${esc(buildFileName(curYear,curAuth,cleanBase))}"></label>
       <label class="row" style="margin-top:6px;gap:6px;font-size:12.5px"><input type="checkbox" id="rnDisk70"${canRenameDisk?'':' disabled'}>同时重命名磁盘上的原 PDF 文件${canRenameDisk?'':isProtectedPdf?'（位于 Zotero 附件目录或受保护路径，为防断链仅更新库内显示题名，不改磁盘原文件）':'（仅本机 PDF 支持改名，Zotero 条目仅更新库内题录）'}</label>
     </div>
   `,[['保存修改',async()=>{
     const title=$('rnTitle70').value.trim();
     const authors=$('rnAuth70').value.trim();
     const year=$('rnYear70').value.trim();
     const journal=$('rnJour70').value.trim();
     const doi=$('rnDoi70').value.trim();
     const fileName=$('rnFile70').value.trim().replace(/\.pdf$/i,'');
     const doDisk=$('rnDisk70').checked&&canRenameDisk&&!!fileName;
     if(!title)throw Error('请填写文献标题。');
     await this.patch(s=>{
       const patch={[d.id]:{...s[d.id],manualTitle70:title,manualAuthors70:authors,manualYear70:year,manualJournal70:journal,manualDoi70:doi}};
       if(s.displayNames84?.[d.id]&&title!==rawT){
         patch.displayNames84={...s.displayNames84};delete patch.displayNames84[d.id]
       }
       return patch
     });
     const sync70=x=>{if(x){x.displayName84=this.state.displayNames84?.[d.id]||'';x.aliasTitle=title;x.authors=authors;x.year=year;x.journal=journal;x.doi=doi}};
     sync70(d);sync70(list.find(x=>x.id===d.id));sync70((this.all||[]).find(x=>x.id===d.id));
     if(doDisk&&typeof local48!=='undefined'){
       if(Array.from(fileName).length>54)throw Error('文件名超过 54 个字符，请缩短后再保存。');
       try{
         const done=await local48.request('rename',{ids:[d.id],names:[fileName]});
         if(done)msg('已保存题录并重命名 PDF 为「'+fileName+'.pdf」');
         else msg('已保存「'+title+'」的题录信息');
       }catch(_){
         msg('已保存「'+title+'」的库内题录（磁盘原文件受保护未改名）');
       }
     }else{
       msg('已保存「'+title+'」的题录信息');
     }
     results();overviewSession?.refresh();
   }],['取消',()=>{}]]);
   let manualFileEdited=false;
   const syncFile=()=>{if(!manualFileEdited)$('rnFile70').value=buildFileName($('rnYear70').value.trim(),$('rnAuth70').value.trim(),$('rnTitle70').value.trim())};
   $('rnFile70').oninput=()=>{manualFileEdited=true};
   for(const id of ['rnTitle70','rnAuth70','rnYear70'])$(id).oninput=syncFile;
   const loadSnippet=async()=>{
     const doc=await read(d);
     return (doc?.parts||[]).filter(p=>p.kind!=='note').slice(0,4).map(p=>p.text).join('\n').slice(0,3200)||String(d.abstract||d.sample||'');
   };
   $('rnAutoRule70').onclick=async()=>{
     $('rnStat70').textContent='正在读取正文前几页提取题录…';
     try{
       const rawTxt=await loadSnippet();
       const txt=rawTxt.replace(/[\u2010-\u2015\u2043\u2212]/g,'-');
       const rawLines=txt.split(/\r?\n+/).map(s=>s.trim()).filter(Boolean);
       const maxY=new Date().getFullYear();
       const ym=txt.match(/(?:published|accepted|©|copyright|出版|发表|收稿)\D{0,18}((?:19[5-9]\d|20[0-2]\d))\b/i)||txt.match(/((?:19[6-9]\d|20[0-2]\d))\s*年\s*\d{1,2}\s*月/)||txt.match(/\b((?:19[6-9]\d|20[0-2]\d))\b/);
       const dm=txt.match(/(?:doi\s*[:：]\s*)?(10\.\d{4,9}\/[^\s,;)\]。，；]+)/i);
       const jm=txt.match(/\b(Journal of [A-Za-z& ]{4,55}|(?:New England Journal of Medicine|The Lancet|Lancet|Nature Medicine|Nature|Science|BMJ|JAMA|JOSPT|The Spine Journal|European Spine Journal|Spine|Stroke|Neurology|Pain|Archives of Physical Medicine and Rehabilitation|Physical Therapy|Clinical Rehabilitation|British Journal of Sports Medicine|Osteoarthritis and Cartilage|PLoS ONE|Scientific Reports|PM&R|Spinal Cord))\b/i)||txt.match(/(中华[\u4e00-\u9fa5]{2,16}杂志|中国[\u4e00-\u9fa5]{2,16}杂志|[\u4e00-\u9fa5]{2,14}医学杂志|[\u4e00-\u9fa5]{2,14}杂志|[\u4e00-\u9fa5]{2,12}学报)/);
       const isMetaLine=s=>s.length<=3||/^[·•\-—\d\s]+$/.test(s)||/^·[^·]{2,36}·$/.test(s)||/^(?:http|doi|copyright|received|accepted|vol\.|pp\.|issn|文章编号|中图分类号|文献标志码|基金项目|作者单位|通信作者)/i.test(s)||/(?:杂志|学报)\s*(?:19|20)\d\d\s*年/.test(s)||/\bVol\.\s*\d+/i.test(s);
       let extractedTitle='',extractedAuth='';
       const absIdx=rawLines.findIndex(s=>/^(?:【\s*摘\s*要\s*】|摘\s*要\s*[:：]?|Abstract\b)/i.test(s));
       if(absIdx>0){
         const before=rawLines.slice(0,absIdx).filter(s=>!isMetaLine(s));
         if(before.length>=2){
           const last=before[before.length-1];
           if(/^[\u4e00-\u9fa5]{2,4}(?:[\s,，、；;]+[\u4e00-\u9fa5]{2,4}){0,8}[\d*]*$/.test(last.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰\d*]+/g,''))){
             const names=last.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰\d*]+/g,'').trim().split(/[\s,，、；;]+/).filter(Boolean);
             extractedAuth=names.length>1?(names[0]+' 等'):names[0];
             extractedTitle=before.slice(0,-1).join('').replace(/\s+/g,' ').trim()
           }else{
             extractedTitle=before.join(' ').replace(/\s+/g,' ').trim()
           }
         }else if(before.length===1){
           extractedTitle=before[0]
         }
       }
       if(!extractedTitle){
         const cand=rawLines.filter(s=>s.length>6&&s.length<220&&!isMetaLine(s));
         if(cand[0])extractedTitle=cand[0]
       }
       const curT=$('rnTitle70').value.trim();
       if(extractedTitle&&(curT.length<=6||/^[\d_-]+$/.test(curT)||curT===d.title||curT.toLowerCase().endsWith('.pdf')))$('rnTitle70').value=extractedTitle;
       if(extractedAuth&&!$('rnAuth70').value.trim())$('rnAuth70').value=extractedAuth;
       if(ym&&Number(ym[1])<=maxY&&!$('rnYear70').value.trim())$('rnYear70').value=ym[1];
       if(dm&&(!$('rnDoi70').value.trim()||dm[1].length>$('rnDoi70').value.trim().length))$('rnDoi70').value=dm[1].replace(/[.\s]+$/,'');
       if(jm&&!$('rnJour70').value.trim())$('rnJour70').value=jm[1].trim();
       manualFileEdited=false;syncFile();
       $('rnStat70').textContent='已完成规则提取，请核对或手动修改。';
     }catch(e){$('rnStat70').textContent='读取失败：'+(e.message||'请手动填写')}
   };
   $('rnAutoAI70').onclick=async()=>{
     const btn=$('rnAutoAI70');btn.disabled=true;$('rnStat70').textContent='正在调用 AI 识别文章标题、作者、年份、期刊与 DOI…';
     try{
       const txt=await loadSnippet();
       const prompt='请从下方学术论文开头节选中准确提取题录信息，只返回一个纯 JSON 对象（不要任何解释或代码块），字段为：{"title":"完整文章标题","authors":"第一作者等(如 Smith et al. 或 张三 等)","year":"四位发表年份","journal":"期刊全称","doi":"DOI号"}，未知字段留空字符串。\n\n'+txt;
       const raw=await nativeRequest('analyze',{text:prompt});
       const m=String(raw).match(/\{[\s\S]*\}/);
       if(!m)throw Error('模型未返回有效 JSON');
       const obj=JSON.parse(m[0]);
       if(obj.title)$('rnTitle70').value=String(obj.title).trim();
       if(obj.authors)$('rnAuth70').value=String(obj.authors).trim();
       if(obj.year)$('rnYear70').value=String(obj.year).match(/(?:19|20)\d\d/)?.[0]||'';
       if(obj.journal)$('rnJour70').value=String(obj.journal).trim();
       if(obj.doi)$('rnDoi70').value=String(obj.doi).trim();
       manualFileEdited=false;syncFile();
       $('rnStat70').textContent='AI 识别完成，请核对后点「保存修改」。';
     }catch(e){$('rnStat70').textContent='AI 识别失败：'+(e.message||'请检查模型配置或手动填写')}
     finally{btn.disabled=false}
   };
 },
 info(d){
   const tags=unique(d.tags.split(' · '));
   const choices=unique([d.category,d.suggest,...[...deskTopics,...deskNew,...specialty50,...design50].map(x=>x[0]),...this.all.map(v=>v.category),'待核对']);
   this.dialog('文献详情','<h2>'+esc(d.displayName84||d.zh||d.title)+'</h2><p>'+esc(d.zh?d.title:'')+'</p><small>'+esc([d.authors,d.year,d.journal,d.doi].filter(Boolean).join(' · '))+'</small><div id="rateRow" class="row"></div><div class="row"><label>当前分类 <select id="pickCat">'+choices.map(n=>'<option>'+esc(n)+'</option>').join('')+'</select></label><input id="newCat" placeholder="或输入新分类" maxlength="45"><button id="assign">保存分类</button></div><div id="keyList" class="row"></div><h3>摘要</h3><p>'+esc(d.abstract||'暂未找到明确的摘要段。')+'</p>'+(d.zhAbs?'<h3>中文译文 · 本地生成，需核对</h3><p>'+esc(d.zhAbs)+'</p>':''),
     [['打开原件',()=>this.original(d)],['本地翻译',()=>this.translate([d])],['精读',()=>this.study(d)],['生成概要图',()=>this.study(d,true)],['参考文献',()=>this.references(d)]]);
   const marks=$('rateRow');
   marks.append(this.button(d.star?'★ 已收藏':'☆ 收藏',async()=>{await this.rate(d,{star:!d.star});this.info(d)}));
   for(let r=0;r<=5;r++){const b=this.button(r?r+' 分':'不评分',async()=>{await this.rate(d,{rate:r});this.info(d)});b.classList.toggle('on',r===d.rate);marks.append(b)}
   $('assign').onclick=async()=>{
     const name=$('newCat').value.trim()||$('pickCat').value;
     try{await this.note(d,{manual:name});$('deskDialog').close();this.index();msg('已归入「'+name+'」，未写入原文献库。')}catch(e){$('deskErr').textContent=e.message}
   };
   for(const t of tags)$('keyList').append(this.button('# '+t,()=>{$('deskDialog').close();this.switch(true);$('collection').value='all';lastCollection='all';$('filter').value=t;filterLibrary()}))
 },
 switch(reading){oneDesk.dismiss();this.reading=reading;tab=reading&&active&&visible.some(d=>d.id===active.id)?'read':'overview';render()},
 export(rows){
   if(!rows.length)return msg('没有可导出的题录。');
   this.dialog('导出 '+rows.length+' 条题录','<p>含摘要、DOI 与标签，缺失字段留空。仅保存到所选位置。没有完整题录的本地文件按期刊文章格式导出，请核对类型。</p>',[['RIS','ris'],['BibTeX','bib'],['CSL JSON','json']].map(([label,ext])=>[label,()=>save(ext,new Blob([deskExport(rows,ext)],{type:'text/plain;charset=utf-8'}))]))
 },
 organize(){
   const rows=this.all;
   if(!rows.length)return msg('请先添加文献目录。');
   const todo=rows.filter(d=>d.proposed==='待核对'&&!d.ids.some(id=>this.state[id]?.manual));
   this.dialog('全库去重与分类','<p>当前范围共 '+(rows.length+this.duplicates)+' 条，折叠重复 '+this.duplicates+' 条，保留 '+rows.length+' 篇。按题名和摘要重分，手动指定优先。搜索只筛选预览。保留原标签和原分类标签，不改 Zotero 或原件。</p><div class="row"><input type="search" id="planSearch" placeholder="搜索题名或分类"><select id="planFilter"><option>全部</option><option>待核对 · '+todo.length+'</option><option>建议新增</option><option>重复记录</option></select><button id="pagePrev">上一页</button><small id="planCount"></small><button id="pageNext">下一页</button></div><div id="plans"></div>',
     [[this.state.sorted?'重新应用预设分类':'一键去重并分类',async()=>{await this.patch(()=>({sorted:true}));this.index();msg('整理完成 · '+todo.length+' 篇待核对 · 原分类仍可搜索。')}]]);
   let p=0;
   $('deskButtons').firstChild.title='应用于当前范围的全部 '+rows.length+' 篇，搜索只影响预览。';
   const show=()=>{
     const f=$('planFilter').selectedIndex,q=$('planSearch').value.toLowerCase();
     const filtered=rows.filter(d=>(!f||(f===1?d.proposed==='待核对'&&!d.ids.some(id=>this.state[id]?.manual):f===2?d.suggest&&d.suggest!==d.category&&!d.ids.some(id=>this.state[id]?.manual):d.ids.length>1))&&[d.title,d.proposed,d.suggest,d.tags].join(' ').toLowerCase().includes(q));
     $('plans').replaceChildren();$('planCount').textContent=filtered.length? (p+1)+' / '+Math.ceil(filtered.length/25):'0 条';
     $('pagePrev').disabled=p===0;$('pageNext').disabled=(p+1)*25>=filtered.length;
     for(const d of filtered.slice(p*25,(p+1)*25)){
       const row=document.createElement('div');row.className='plan';
       const target=d.ids.map(id=>this.state[id]?.manual).find(Boolean)||d.proposed;
       row.innerHTML='<strong>'+esc(d.title)+'</strong><div>'+esc(d.original.join('、')||'未分类')+' <b>→ '+esc(target)+'</b>'+(d.ids.length>1?' · 合并 '+d.ids.length+' 条':'')+'</div>';
       if(d.suggest&&d.suggest!==d.category&&!d.ids.some(id=>this.state[id]?.manual))row.append(this.button('新建并归入「'+d.suggest+'」',async()=>{await this.note(d,{manual:d.suggest});this.index();this.organize()}));
       const reason=document.createElement('small');
       reason.textContent=(d.ids.some(id=>this.state[id]?.manual)?'手动指定':d.basis50)+(d.graphSkip50?' · 题录不足，暂不入图':'');
       row.append(reason);
       row.append(this.button('调整',()=>this.info(d)));$('plans').append(row)
     }
   };
   $('pagePrev').onclick=()=>{p--;show()};$('pageNext').onclick=()=>{p++;show()};
   $('planSearch').oninput=$('planFilter').onchange=()=>{p=0;show()};show()
 },
 sources46(field){
   const area=document.createElement('section');
   area.className='provider46';
   area.innerHTML='<div class="row"><strong class="grow">自定义全文入口</strong><button id="saveSites46">保存地址</button></div><small>仅保存此库。填 HTTPS 域名，或用 {doi} 指定编号位置。请勿填写账号或密钥。</small><div id="siteRows46"></div><small id="preview46"></small><small>每次访问前确认。直连只接受 PDF，登录或跳转请在浏览器完成。仅访问有权使用的资源。</small>';
   $('deskBody').append(area);
   const saved=this.state.sources46||{institution:'https://pubmed.ncbi.nlm.nih.gov/?term={doi}',other:this.state.site||'https://doi.org/{doi}'},entries=[];
   const norm=text=>{
     const s=text.trim();return /^https:\/\/[a-zA-Z0-9.-]+\/?$/.test(s)?s.replace(/\/?$/,'/{doi}'):s
   };
   const preview=$('preview46');
   const show=(input)=>{
     const id=paperID44(field.value),t=norm(input.value);
     const link=id&&source46(t,id);
     preview.textContent=!t?'':!source46(t,'10.1234/example')?'请检查 HTTPS 地址及唯一的 {doi} 占位符。':link?'预览 · '+link:'填写 DOI 后可预览网址。'
   };
   const go=async(kind,input)=>{
     const key=paperID44(field.value),site=norm(input.value);
     if(!key||key.startsWith('PMC'))throw Error('自定义入口需要 DOI。');
     if(!source46(site,key))throw Error('请检查 HTTPS 地址与 DOI。');
     const ok=await nativeRequest('reference',{kind,key,site});
     $('deskErr').textContent=ok?(kind==='direct'?'已保存 PDF。':'已打开浏览器。'):'已取消。'
   };
   let current;
   for(const [key,label] of [['institution','机构 / 图书馆'],['hub','SCI-HUB'],['other','其他站点']]){
     const row=document.createElement('div');row.className='row';
     const input=document.createElement('input');input.id='site46'+key;input.className='grow';input.maxLength=400;
     input.autocomplete='off';input.spellcheck=false;input.placeholder='https://…/{doi}';input.value=saved[key]||'';
     const title=document.createElement('label');title.textContent=label;title.htmlFor=input.id;
     const open=this.button('打开',()=>go('custom',input)),direct=this.button('直连 PDF',()=>go('direct',input));
     input.oninput=input.onfocus=()=>{current=input;show(input);$('deskErr').textContent=''};
     if(input.value&&!current)current=input;
     row.append(title,input,open,direct);$('siteRows46').append(row);entries.push([key,input])
   }
   field.addEventListener('input',()=>{if(current)show(current)});
   if(current)show(current);
   $('saveSites46').onclick=async()=>{
     const obj={};
     for(const [key,input] of entries){
       const t=norm(input.value);
       if(t&&!source46(t,'10.1234/example')){input.focus();$('deskErr').textContent='地址无效，未保存。';return}
       if(t)obj[key]=t
     }
     try{await this.patch(()=>({sources46:obj,site:null}));$('deskErr').textContent='地址已保存在本机。清空输入再保存可移除。'}
     catch(e){$('deskErr').textContent=e.message}
   }
 },
 download(d){
   const key=deskDOI(d?.doi)||d?.pmc||'';
   this.dialog('全文入口 · 编号核对','<p id="dlTitle44"></p><label>DOI 或 PMCID<input id="identifier44" autocomplete="off" maxlength="230" placeholder="粘贴 DOI、doi.org 链接或 PMC 编号"></label><div id="formats44" class="row"></div><small>中英文开放文献均可查询，语种以出版方提供的原文为准。仅在本次确认后发送编号，不改变自动补充设置。</small>');
   $('dlTitle44').textContent=d?.title||'从 Europe PMC 和 PMC 开放仓库获取原文';
   const field=$('identifier44'),bar=$('formats44'),note=$('deskErr');
   field.value=key;
   const run=async kind=>{
     const id=paperID44(field.value);
     if(!id||kind==='doi'&&id.startsWith('PMC')){note.textContent='请核对编号。期刊官网入口需要 DOI。';return}
     field.disabled=true;for(const b of bar.children)b.disabled=true;
     note.textContent='等待确认或下载中…';
     try{
       const ok=await nativeRequest('reference',{kind,key:id});
       note.textContent=!ok?'已取消。':kind==='doi'?'已打开期刊官网。':'已保存全文副本。'
     }catch(e){note.textContent=e.message}
     finally{field.disabled=false;for(const b of bar.children)b.disabled=false}
   };
   for(const [label,kind] of [['下载 PDF','oa'],['下载 XML 正文','xml'],['期刊官网','doi']])bar.append(this.button(label,()=>run(kind)));
   this.sources46(field);bar.firstChild.className='primary';field.focus()
 },
 async references(d){
   await run('提取参考文献 DOI…',async()=>{
     const doc=await read(d),refs=[...profile(doc).references.keys()].filter(x=>x!==d.doi);
     this.dialog('获取全文','<div class="row"><select id="refSel" class="grow">'+[...(d.doi?[d.doi]:[]),...refs].map(v=>'<option value="'+esc(v)+'">'+(v===d.doi?'本文':'参考文献')+' · '+esc(v)+'</option>').join('')+'<option value="">手动输入 DOI</option></select></div><input id="refDoi" placeholder="10.…" maxlength="200"><small>识别到 '+refs.length+' 条带 DOI 的参考文献。仅在确认后向所选站点发起查询。</small><div id="refBtns" class="row"></div>');
     const field=$('refDoi'),sel=$('refSel');
     sel.onchange=()=>{field.value=sel.value;field.dispatchEvent(new Event('input'))};sel.onchange();
     const go=async kind=>{
       const key=paperID44(field.value);
       if(!key||key.startsWith('PMC'))throw Error('请先核对 DOI。');
       const ok=await nativeRequest('reference',{kind,key});
       $('deskErr').textContent=!ok?'已取消或无法打开。':kind==='oa'?'已保存 PDF，未自动导入。':'已打开浏览器。'
     };
     for(const [name,kind] of [['下载开放 PDF','oa'],['期刊官网','doi'],['PubMed','pubmed']])$('refBtns').append(this.button(name,()=>go(kind)));
     this.sources46(field);msg('')
   })
 },
 english(t){return /[a-z]{3,}/i.test(t||'')&&((t||'').match(/[a-z]/ig)||[]).length>2*((t||'').match(/[\u3400-\u9fff]/g)||[]).length},
 isPaper(d){return !!(d.key||d.doi||d.abstract||/\.pdf$/i.test(d.title))},
 needs(d){return (this.english(d.title)&&!d.zh)||(this.english(d.abstract)&&!d.zhAbs)||(!d.abstract&&!this.state[d.id]?.checked)},
 async extract(d){
   if(d.abstract)return;
   let text='';
   if(d.key){
     const files=d.type==='attachment'?[{key:d.key}]: (await pages(zget,'items/'+d.key+'/children')).filter(v=>v.data.parentItem===d.key&&v.data.itemType==='attachment'&&v.data.contentType==='application/pdf');
     for(const file of files.slice(0,3)){
       let full;try{full=await zget('items/'+file.key+'/fulltext')}catch{if(file===files.slice(0,3).at(-1))throw Error('全文索引不可用');continue}
       text=deskAbstract(full?.content?.slice(0,16000));if(text)break
     }
   }else text=deskAbstract((await nativeRequest('read',{key:d.id})).slice(0,12).map(p=>p.text).join('\n'));
   await this.note(d,{source:d.title,extract:text,checked:true});d.abstract=text
 },
 async translate(items,jobMode){
   if(this.running)return msg('已有队列正在运行。');
   const rows=items||this.all.filter(d=>this.needs(d));
   const prev=this.state.translationJob;
   const keep=!!jobMode,ids=new Set(jobMode==='resume'?prev.pending:rows.map(d=>d.id));
   const total=jobMode==='resume'?prev.total:ids.size;
   const checkpoint=async(active)=>{if(keep)await this.patch(()=>({translationJob:{total,pending:active?[...ids]:[],left:ids.size}}))};
   this.running=true;this.stop=false;this.meter='';this.progress();
   let done=0,missing=0,issues=0;
   const tr=async text=>{
     const segments=text.match(/[\s\S]{1,1700}(?:[.!?]\s+|$)|[\s\S]{1,1700}/g)||[];
     const out=[];
     for(const part of segments){
       if(this.stop)return '';
       const value=await readingLocal.bulk(part);
       if(!/[\u3400-\u9fff]/.test(value)||value.length<Math.min(8,part.length/8))throw Error('译文不完整，请核对模型。');
       out.push(value.trim())
     }
     return out.join('\n')
   };
   try{
     await checkpoint(true);
     let consecutive=0;
     for(const d of rows){
       if(this.stop)break;
       this.meter=(done+1)+'/'+rows.length;
       this.progress();
       msg('本机处理 '+(done+1)+' / '+rows.length+' · 缺摘要 '+missing+' · 待重试 '+issues);
       if(!d.abstract&&(!this.state[d.id]?.checked||(items&&!keep))){try{await this.extract(d)}catch{issues++}}
       if(!d.abstract)missing++;
       try{
       if(config.choice!=='off'||remoteTask57(config,'translation')){
         if(!d.zh&&this.english(d.title)){
           const zh=await tr(d.title);if(!zh)break;
           await this.note(d,{source:d.title,zh});d.zh=zh
         }
         if(!d.zhAbs&&this.english(d.abstract)){
           const zhAbs=await tr(d.abstract);if(!zhAbs)break;
           await this.note(d,{source:d.title,originalAbstract:d.abstract,zhAbs});d.zhAbs=zhAbs
         }
       }
       consecutive=0;
       }catch(error){
         issues++;
         if(remoteTask57(config,'translation')||++consecutive>=4)throw error
       }
       if(!this.needs(d))ids.delete(d.id);
       done++;
       if(done%15===0)await checkpoint(true)
     }
     await checkpoint(false);
     msg((this.stop?'已暂停':'本次处理 '+done+' 篇')+' · 缺摘要 '+missing+' · 待重试 '+issues+(config.choice==='off'&&!remoteTask57(config,'translation')?' · 无模型模式不翻译':''))
   }catch(e){msg('已保留进度 · '+e.message)}
   finally{
     this.running=false;this.progress();
     if(tab==='overview'&&!checked.size&&!$('filter').value&&!trail.length&&!docs.size)this.index();
     else results()
   }
 },
 translateMenu(){
   if(this.running){this.stop=true;this.progress();return}
   const chosen=list.filter(d=>checked.has(d.id));
   const en=this.all.filter(d=>this.needs(d)).length;
   this.dialog('摘要与翻译',remoteTask57(config,'translation')?'<p>仅手动启动，标题和摘要按授权发往 API，可能多次计费。取消或出错时停止。</p>':'<p>当前范围 '+this.all.length+' 篇 · 待处理 '+en+' 篇。优先读取原摘要，缺失时查找本机全文摘要段。英文译成中文，原文保留。全部待办会在重新打开本库首页时续做，手动暂停后需再次启动。</p><p>'+(config.choice==='off'?'本库为无模型模式，只提取原摘要。':'仅使用已安装的本机模型。译文须核对原文。')+'</p><small>本地入库后自动翻译 · '+(this.state.localAuto===false?'关':this.state.localAuto?'开':'仅手动入库')+'</small>',
    [...(chosen.length?[['处理勾选 '+chosen.length+' 篇',()=>this.translate(chosen)]]:[]),['处理全部待办',()=>this.translate(undefined,'start')],
    ...(remoteTask57(config,'translation')?[]:[[this.state.localAuto?'关闭入库翻译':'开启全部入库翻译',async()=>{await this.patch(s=>({localAuto:!s.localAuto}));if(this.state.localAuto)this.translate(this.all.filter(d=>!d.key&&this.isPaper(d)&&this.needs(d)))}]])])
 },
 async start(){
   document.body.classList.add('glDesk');
   const bar=document.createElement('div');bar.id='deskTop';
   bar.innerHTML='<div class="row"><strong id="deskName" class="grow"></strong><div class="netModes"><button id="homeGraph">研究首页</button><button id="homeRead" hidden>全文库</button></div><button id="rememberDesk">扫描文件夹</button><button id="models45">模型与隐私</button><button id="download44">下载全文</button><button id="gear47">设置</button><button id="deskImport">＋ 添加</button></div><div class="row" id="deskFind"></div><div class="row" id="deskTools"><button id="srLaunch">系统综述</button><button id="srMatrix">证据矩阵</button><button id="stars">☆ 收藏</button><button id="organize">去重与分类</button><button id="translateAll">翻译</button><button id="citeExport">批量导出</button><button id="hidden41">筛选记录</button><button id="reloadDesk">刷新</button></div>';
   document.body.prepend(bar);srDesk.init();
   $('deskFind').append($('sources'),$('filter'),$('collection'),$('stars'),$('hidden41'),$('reloadDesk'));
   const shelf=document.createElement('section');shelf.id='shelf';shelf.innerHTML='<div class="row split"><strong id="latest"></strong><button id="seeAll">查看全部 ›</button></div><div id="quick"></div>';
   $('status').before(shelf);
   const foot=document.createElement('small');foot.id='deskSummary';$('status').after(foot);
   document.body.insertAdjacentHTML('beforeend','<div id="deskMenu" hidden></div><dialog id="deskDialog"><div class="row split"><h2 id="deskHeading"></h2><button id="deskClose">完成</button></div><div id="deskBody"></div><small id="deskErr" role="status"></small><div id="deskButtons" class="row"></div></dialog>');
   $('deskClose').onclick=()=>$('deskDialog').close();
   document.addEventListener('pointerdown',e=>{if(!e.target.closest('#deskMenu'))$('deskMenu').hidden=true});
   document.addEventListener('keydown',e=>{if(e.key==='Escape')$('deskMenu').hidden=true;if(e.metaKey&&e.key==='k'){$('filter').focus();e.preventDefault()}});
   for(const k of ['local','both','zot'])$(k).onclick=()=>this.load(k);
   $('local').textContent='本库';$('both').textContent='合并';$('filter').placeholder='搜题名、作者、标签、DOI 或摘要';
   $('filter').oninput=()=>{clearTimeout(this.search);this.search=setTimeout(filterLibrary,180)};
   $('models45').onclick=()=>{
     if(working||this.running||oneDesk.sending){msg('请等待当前任务结束或暂停翻译。');return}
     if(tab==='modes')return;
     clearTimeout(this.clickTimer);clearTimeout(this.search);
     oneDesk.dismiss();openSettings59()
   };
   $('homeGraph').onclick=()=>window.route47('home');
   $('homeRead').onclick=$('seeAll').onclick=()=>window.route47('read');
   $('download44').onclick=()=>this.download(tab==='read' ? active : null);
   $('hidden41').onclick=()=>oneDesk.reviewHidden();
   $('deskImport').onclick=()=>this.dialog('添加文献','<p>自动扫描 PDF 和 RIS、BibTeX、NBIB 题录。可添加未被 Spotlight 收录的文件夹，也可排除整个目录。</p>',[['添加文件夹',()=>oneDesk.manage('add')],['排除文件夹',()=>oneDesk.manage('exclude')],['选择文档',()=>nativeRequest('pickPapers')],['本地资料',()=>nativeRequest('deskAction',{key:'manage'})]]);
   $('stars').onclick=()=>{this.starred=!this.starred;this.switch(true);this.index()};
   $('organize').onclick=()=>this.organize();
   $('translateAll').onclick=()=>this.translateMenu();
   $('citeExport').onclick=()=>this.export(checked.size?list.filter(d=>checked.has(d.id)):visible);
   oneDesk.init();library55.init();oneDesk.split();mapHome53.init();help56.init();
   const remove=this.button('排除所选',()=>oneDesk.exclude(list.filter(d=>checked.has(d.id))));
   remove.id='remove41';$('paperActions').append(remove);
   $('reloadDesk').onclick=()=>this.load(mode);
   window.refreshDesk=()=>this.load(mode==='zot'?'both':mode,true);
   await this.load('initial');oneDesk.seen=(await nativeRequest('discovery')).revision-1;await oneDesk.pulse();
   window.addEventListener('focus',()=>{oneDesk.pulse()});
   let pulseTick69=0;
   setInterval(()=>{
     if(document.hidden||(!document.hasFocus()&&!oneDesk.settings?.scanning))return;
     pulseTick69++;
     if(oneDesk.settings?.scanning||pulseTick69%6===0)oneDesk.pulse()
   },5000)
 }
};

// The home and reader share the same search, selection and action controls.
const mapHome53={
 icon(path){
   return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>'
 },
 init(){
   const bar=$('deskTop'),icon=this.icon;
   const mark=icon('<path d="m7 7 10 5-10 5M5 8v8"/><circle cx="5" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="12" r="3"/>');
   const expand=icon('<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>');
   const ai=icon('<path d="M10 4c0 5-3 8-8 8 5 0 8 3 8 8 0-5 3-8 8-8-5 0-8-3-8-8ZM19 2v6m-3-3h6"/>');
   const more=icon('<path stroke-width="3.4" d="M5 12h.1m6.9 0h.1m6.9 0h.1"/>');
   const lens=icon('<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>');
   bar.insertAdjacentHTML('beforeend',
     '<div class="only53" id="brand53">'+mark+'<b>文献库</b></div>'+
     '<div class="only53" id="actions53"><button id="refs53">引用网络</button>'+
     '<button id="ask53" class="primary" aria-controls="inspire" aria-expanded="false">'+ai+'AI 提问</button>'+
     '<button id="tools53" title="更多工具" aria-label="更多工具" aria-controls="menu53" aria-expanded="false">'+more+'</button></div>'+
     '<div id="menu53" class="pop53" hidden><div id="library53"></div><div id="jobs53"></div><div id="options53"></div></div>');
   $('deskFind').insertAdjacentHTML('afterbegin','<span id="magnify53" class="only53">'+lens+'</span>');
   this.expand=expand;
   $('filter').setAttribute('aria-label','搜索文献');
   $('filter').addEventListener('focus',()=>{if(this.active){this.close();document.body.classList.add('matches53')}});
   $('filter').addEventListener('input',()=>{if(this.active)document.body.classList.add('matches53')});
   $('shelf').addEventListener('click',()=>document.body.classList.remove('matches53'));
   $('seeAll').onclick=()=>{if(!working)desk.switch(true)};
   $('collection').setAttribute('aria-label','按分类筛选文献');
   $('refs53').hidden=!window.webkit;
   $('refs53').onclick=()=>{this.close();if($('citeOpen52'))$('citeOpen52').click();else citationDesk52([])};
   $('ask53').onclick=()=>this.toggle('ask53');
   $('tools53').onclick=()=>this.toggle('tools53');
   $('menu53').addEventListener('click',e=>{if(e.target.closest('button'))this.close()});
   $('inspire').addEventListener('click',e=>{if(e.target.closest('#ideaBack'))this.close()});
   const original=new Map();
   for(const id of ['homeRead','deskImport','reloadDesk','deskTools','hidden41','gear47','scanLine']){
     const element=$(id),marker=document.createComment(id);
     element.before(marker);original.set(element,marker)
   }
   this.original=original;
   document.addEventListener('pointerdown',e=>{
     if(!e.target.closest('#filter,#shelf'))document.body.classList.remove('matches53');
     if(!e.target.closest('#menu53,#tools53,#panel53,#layers53,#inspire,#ask53,dialog'))this.close()
   });
   document.addEventListener('keydown',e=>{
     if(document.querySelector('dialog[open]')||e.isComposing)return;
     if(e.key==='Escape'){
       if(document.body.classList.contains('matches53')){document.body.classList.remove('matches53');$('filter').blur()}
       else if(this.open){const target=$(this.open);this.close();target?.focus()}
       else if(document.body.classList.contains('focus53'))this.focus(false)
       else if(this.active&&!$('netAll')?.hidden)$('netAll')?.click()
     }
     if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&this.active){
       this.close();this.focus(false);$('filter').focus()
     }
   });
   new MutationObserver(()=>this.sync()).observe(document.body,{attributes:true,attributeFilter:['class']});
   this.sync()
 },
 sync(){
   const active=!document.body.matches('.readingDesk,.asking');
   if(active===this.active)return;
   this.close();this.focus(false);this.active=active;
   document.body.classList.remove('matches53');
   document.body.classList.toggle('home53',active);
   if(active){
     $('library53').append($('deskImport'),$('reloadDesk'));
     $('jobs53').append($('deskTools'),$('hidden41'));
     $('options53').append($('gear47'),$('scanLine'));
   }else for(const [element,marker] of this.original)marker.after(element)
 },
 close(){
   if(!this.open)return;
   $(this.open)?.setAttribute('aria-expanded','false');
   if($('panel53'))$('panel53').hidden=true;
   $('menu53').hidden=true;document.body.classList.remove('ask53');
   this.open=''
 },
 toggle(id){
   const again=this.open===id;
   this.close();if(again)return;
   this.open=id;$(id).setAttribute('aria-expanded','true');
   if(id==='ask53'){document.body.classList.add('ask53');$('idea').focus()}
   else $(id==='tools53'?'menu53':'panel53').hidden=false
 },
 focus(on){
   document.body.classList.toggle('focus53',on);
   const b=$('expand53');
   if(b){
     b.setAttribute('aria-pressed',String(on));b.title=on?'退出专注（Esc）':'专注看图';
     b.setAttribute('aria-label',b.title);b.innerHTML=on?'退出专注':this.expand
   }
 },
 attach(root){
   const top=root.querySelector('.netBar'),tools=root.querySelector('.mapTools51');
   const controls=root.querySelector('.netControls'),note=root.querySelector('.netNote');
   const sliders=this.icon('<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>');
   top.insertAdjacentHTML('beforeend','<button id="layers53" aria-label="图谱筛选与图例" aria-controls="panel53" aria-expanded="false">'+sliders+'筛选</button><div id="panel53" class="pop53" hidden><b>关联依据</b><div id="view53"></div><b>图例</b></div><button id="expand53"></button>');
   const panel=$('panel53');
   $('view53').before($('lens43'));$('view53').append($('size51'),$('strong51'));
   for(const i of [...note.querySelectorAll('i')]){
     const label=document.createElement('span');
     i.before(label);label.append(i,i.nextSibling)
   }
   panel.append(note);
   top.prepend(tools);top.append(controls,$('expand53'));
   $('layers53').onclick=()=>this.toggle('layers53');
   $('expand53').onclick=()=>{this.close();this.focus(!document.body.classList.contains('focus53'))};
   this.focus(document.body.classList.contains('focus53'));
   $('legend').onwheel=e=>{
     const el=e.currentTarget;
     if(el.scrollWidth>el.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();el.scrollLeft+=e.deltaY}
   };
   if(this.open==='layers53')this.close()
 }
};

// A direction is a live view of one topic. No record is copied or reclassified.
function hit56(d,rule){
 const ids=d.ids||[d.id];
 if(rule.omit?.some(id=>ids.includes(id)))return false;
 if(rule.keep?.some(id=>ids.includes(id)))return true;
 return (rule.rules||[rule.terms]).some(t=>match56([d.title,d.zh,d.abstract,d.zhAbs,d.tags].join(' '),t))
}
function combine56(a,b){
 const join=k=>[...new Set([...(a[k]||[]),...(b[k]||[])])];
 const keep=join('keep');
 return {...a,rules:[...new Set([...(a.rules||[a.terms]),...(b.rules||[b.terms])])],keep,omit:join('omit').filter(id=>!keep.includes(id))}
}
const focus56={
 selected:[],both:false,key:'all',
 rules(){
   const map=desk.state.directions56||{};
   const seen=new Map();
   for(const arr of [map.all||[],...Object.entries(map).filter(([k])=>k!=='all').map(([,v])=>v||[])]){
     for(const r of arr)if(r?.id&&!seen.has(r.id))seen.set(r.id,r);
   }
   return [...seen.values()];
 },
 clear(){
   this.selected=[];this.both=false;filterLibrary();
 },
 scope(){
   this.key='all';
   const rules=this.rules().filter(x=>this.selected.includes(x.id));
   const b=$('open56'),cls=$('close56');
   if(b){
     b.textContent=rules.length===1?'方向 · '+rules[0].name:rules.length?'研究方向 × '+rules.length:'研究方向';
     b.classList.toggle('on',!!rules.length);b.title=(rules.map(r=>r.name).join(this.both?' ∩ ':' ∪ ')||'研究方向')+' · 跨分类抓取文献并形成网络'
   }
   if(cls)cls.hidden=!rules.length;
   return d=>!rules.length||rules[this.both?'every':'some'](r=>hit56(d,r))
 },
 open(){
   if(working)return;
   const key='all',label='全库跨分类';
   const pool=list;
   const chosen=pool.filter(d=>checked.has(d.id));
   const rules=this.rules();
   const names=new Set(rules.map(x=>x.name));
   const seeds=[['神经病理性疼痛','神经病理性疼痛,neuropathic pain'],['步态与平衡','步态,步行,平衡,gait,walking,balance'],['神经调控','经颅磁,神经调控,TMS,neuromodulation,tDCS'],['机器人训练','机器人,外骨骼,robotic,exoskeleton'],['运动干预','运动训练,exercise,training'],['随机对照试验','随机对照,randomized,randomised'],['随访研究','随访,follow-up'],['系统综述','系统综述,系统评价,systematic review,meta-analysis']];
   const counts=new Map();
   for(const d of pool)for(const t of new Set((d.tags||'').split(' · ')))if(t.length>1&&t.length<=22&&t!==label&&!t.includes('/')&&!seeds.some(([n])=>n===t))counts.set(t,(counts.get(t)||0)+1);
   seeds.push(...[...counts].filter(([,n])=>n>=2&&n<pool.length).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([t])=>[t,t]));
   const suggestions=seeds.filter(([n])=>!names.has(n)).map(([name,terms])=>({name,terms,count:pool.filter(d=>hit56(d,{terms})).length})).filter(r=>r.count).sort((a,b)=>b.count-a.count).slice(0,5);
   desk.dialog('全库跨分类 · 研究方向','<p class="muted" style="margin:0 0 8px;font-size:12px">研究方向独立于左侧分类文件夹，可多选方向从全库不同分类抓取文献并生成关联网络；随时可一键关闭。</p><div class="row"><strong class="grow">我的方向（可多选）</strong><button id="more56" hidden>更多方向</button><button id="new56">＋ 新方向</button></div><div class="row wrap56" id="mine56"></div><div id="editor56"></div><div id="suggest56"></div><div class="row note56"><strong id="total56" class="grow"></strong><button id="join56"></button><button id="reset56">关闭方向</button></div><div id="preview56"></div>');
   let ids=this.selected.slice(),both=this.both,expanded=false,subset=[];
   const rerender=()=>{this.selected=ids;this.both=both;if(ids.length&&lastCollection!=='all')selectGroup('all');else filterLibrary()};
   const apply=()=>{$('filter').value='';rerender();$('deskDialog').close()};
   const openNet=()=>{
     $('filter').value='';this.selected=ids;this.both=both;
     if(ids.length&&lastCollection!=='all')lastCollection='all';
     graphLayout='network';$('deskDialog').close();filterLibrary();
   };
   const draw=()=>{
     const chosenRules=rules.filter(r=>ids.includes(r.id));
     subset=pool.filter(d=>!chosenRules.length||chosenRules[both?'every':'some'](r=>hit56(d,r)));
     $('total56').textContent=chosenRules.length?'跨分类匹配 '+subset.length+' / '+pool.length+' 篇':'未启用方向筛选（全库 '+pool.length+' 篇）';
     $('join56').hidden=ids.length<2;$('join56').textContent=both?'同时符合 ⇄':'符合任一 ⇄';
     $('more56').hidden=rules.length<=6;$('more56').textContent=expanded?'收起':'更多方向 · '+rules.length;
     $('mine56').replaceChildren();
     rules.forEach((r,i)=>{
       const on=ids.includes(r.id);if(!expanded&&i>=6&&!on)return;
       const group=document.createElement('span');group.className='pair56';
       const btn=desk.button((on?'✓ ':'')+r.name+' · '+pool.filter(d=>hit56(d,r)).length,()=>{ids=on?ids.filter(i=>i!==r.id):[...ids,r.id];draw()});
       btn.setAttribute('aria-pressed',String(on));btn.classList.toggle('on',on);
       const pencil=desk.button('编辑',()=>edit(r));pencil.setAttribute('aria-label','编辑方向 '+r.name);
       group.append(btn,pencil);$('mine56').append(group)
     });
     if(!rules.length)$('mine56').innerHTML='<small>从下方建议创建，或输入自己的匹配词。可同时勾选多个方向跨分类抓取文献。</small>';
     $('preview56').innerHTML=subset.slice(0,4).map(d=>'<p class="line">'+esc(d.zh||d.title)+'</p>').join('');
     const netBtn=desk.button('生成方向网络',openNet);netBtn.className='primary';netBtn.disabled=!ids.length||!subset.length;
     const start=desk.button('以此范围开始综述',()=>{apply();lab47.review(subset,'研究方向 · '+chosenRules.map(r=>r.name).join(both?' ∩ ':' ∪ '))});
     start.disabled=!subset.length;
     $('deskButtons').replaceChildren(desk.button('应用到列表',apply),start,netBtn,desk.button('关闭',()=>$('deskDialog').close()))
   };
   let writing=false;
   const save=async(next,selected)=>{
     if(writing)return;
     writing=true;
     try{await desk.patch(s=>({directions56:{all:next}}))}
     finally{writing=false}
     if(!$('deskDialog').open||!$('mine56'))return;
     ids=selected;$('filter').value='';rerender();this.open()
   };
   const edit=r=>{
     const root=$('editor56'),existing=!!r.id;
     root.innerHTML='<section class="note56"><label>方向名称<input id="name56" maxlength="36"></label><label>匹配任一关键词，多个词用逗号分隔<textarea id="terms56" rows="2"></textarea></label><small id="count56"></small><div class="row wrap56" id="actions56"></div><div id="confirm56" class="row"></div></section>';
     $('name56').value=r.name||'';$('terms56').value=(r.rules||[r.terms||'']).join('，');
     const idsHere=[...new Set(chosen.flatMap(d=>d.ids||[d.id]))];
     const build=how=>{
       const rule={id:r.id||'d'+Date.now(),name:$('name56').value.trim(),terms:$('terms56').value.trim(),keep:r.keep||[],omit:r.omit||[]};
       if(how)for(const k of ['keep','omit'])rule[k]=how===k?[...new Set([...rule[k],...idsHere])]:rule[k].filter(i=>!idsHere.includes(i));
       return rule
     };
     const count=()=>$('count56').textContent='跨分类预览 '+pool.filter(d=>hit56(d,build())).length+' 篇 · 根据题名、摘要和标签自动抓取，手工指定优先。';
     $('terms56').oninput=count;count();
     const put=async how=>{
       const x=build(how);
       if(!x.name||rules.some(a=>a.name===x.name&&a.id!==x.id))throw Error('请填写不重复的方向名称。');
       if(!x.terms.replace(/[,，、;；\s]/g,'')&&!x.keep.length)throw Error('请输入匹配词，或加入勾选的文献。');
       await save(existing?rules.map(a=>a.id===x.id?x:a):[...rules,x],[x.id])
     };
     const bar=$('actions56');
     bar.append(desk.button('保存方向',()=>put()));
     if(chosen.length){
       bar.append(desk.button('加入已勾选 '+chosen.length+' 篇',()=>put('keep')));
       if(existing)bar.append(desk.button('排除已勾选 '+chosen.length+' 篇',()=>put('omit')))
     }
     if(existing){
       const others=rules.filter(x=>x.id!==r.id);
       if(others.length)bar.append(desk.button('合并到…',()=>{
         const sel=document.createElement('select');sel.setAttribute('aria-label','目标方向');for(const x of others)sel.add(new Option(x.name,x.id));
         $('confirm56').replaceChildren('合并已保存的规则和指定文献，保留目标名。',sel,desk.button('确认合并',async()=>{
           const target=others.find(a=>a.id===sel.value);
           await save(others.map(x=>x===target?combine56(x,r):x),[target.id])
         }))
       }));
       bar.append(desk.button('删除方向',()=>$('confirm56').replaceChildren('仅删除此方向，文献、标签及项目不变。',desk.button('确认删除',()=>save(others,ids.filter(i=>i!==r.id))))))
     }
     bar.append(desk.button('取消编辑',()=>root.replaceChildren()));
     $('name56').focus()
   };
   $('new56').onclick=()=>edit({});
   if(suggestions.length){
     $('suggest56').innerHTML='<small>本地推荐 · 点击预览匹配词</small><div class="row wrap56"></div>';
     for(const x of suggestions)$('suggest56').lastChild.append(desk.button('＋ '+x.name+' · '+x.count,()=>edit(x)))
   }
   $('more56').onclick=()=>{expanded=!expanded;draw()};
   $('join56').onclick=()=>{both=!both;draw()};$('reset56').onclick=()=>{ids=[];both=false;apply()};draw()
 }
};
const help56={
 pages:{
 '研究首页':'首页即「文献库」，默认展示三栏「全文库」（左：彩色自定义分类文件夹｜中：多列文献表｜右：中英对照预览窗）。顶部可切换主题图、关联图与时间轴，并显示本机模型与 API 红绿灯状态（调用时黄灯闪动）。右键单篇可重命名/编辑题录，勾选多篇可拖动归类或右键合并去重；本地搜不到时自动提供中英文在线检索与开放 PDF 下载。',
 'PDF 自动改名预览':'默认只改卷中灯显示名，勾选多篇后点「一键应用」即可。优先用已有题名，纯编号会尝试从本机已索引的首页识别。可批量恢复默认显示。PDF 原件、Zotero 及引用题名不变。另选磁盘改名会改变文件路径，Zotero 链接附件请勿使用。',
 '重命名与编辑题录':'用于手动或自动修正单篇文献的标题、作者、发表年份、期刊与 DOI。点「自动从正文提取」可离线解析中英文论文首页（含中文期刊抬头、多行标题与全角 DOI）；点「AI 智能识别题录」可调用已配置模型识别。本机非受保护 PDF 还可勾选同步重命名磁盘原文件。',
 '扫描文件夹与监控':'列出全盘扫描发现的含文献目录（自动隐藏 0 篇空目录）。勾选后即时纳入文献库并开启 macOS 实时监控，取消勾选即从库中隐藏但不删原件。后台或锁屏时自动休眠省电。',
 '期刊影响因子与分区':'查看与维护内置 JCR 影响因子（IF）与中科院/JCR 分区表。支持搜索期刊、单条补充或修改 IF/分区，也支持批量粘贴 CSV/TSV 导入自定义期刊指标。',
 '合并去重':'将勾选的多篇相同文献合并为一条记录：保留你选定的主记录题录，将其余重复项在库内折叠隐藏，不删除磁盘原件。',
 '自定义参考文献格式':'为「学术写作」新建或修改自定义参考文献排版模板，支持使用 {authors}、{title}、{journal}、{year}、{doi} 占位符，保存后可在写作页格式下拉框中一键切换。',
 '文献精读':'全宽双栏精读：左侧为内嵌 PDF 原文阅读器（支持拖动调宽，顶部点「🖍 批注 / 摘录」直接在左侧记彩色批注并一键收入语料库，无需弹窗）；右侧提供核心要点与图解、AI 深度精读、绘制全文示意图、重要图表线索、AI 选读与证据提取及原文阅读（在原文中划选任意文字也可一键加入语料库或记批注）。',
 '文献检索':'整合多引擎的学术浏览器检索台：支持中英文双语聚合直查（自动匹配显示期刊影响因子 IF、JCR 分区 Q1–Q4 与被引数，支持按 IF/年份/被引排序与筛选），并提供 PubMed、Google Scholar、Europe PMC、中国知网 CNKI、万方、维普、百度学术、Semantic Scholar、Cochrane 一键直达，以及开放 PDF 直下入库、XML、期刊官网与机构/自定义全文入口多渠道下载。',
 '学术写作':'类 Word 空白文档纸张，支持 Word 排版工具栏与 Markdown 源码双模式切换，内置 8 种 AI 写作方向（含 Meta 分析、原创论著、系统综述、SCI 英文润色等）。左侧「语料库」一键插入语料并在文末附参考文献，「文献列表」可插角标或点 {@} 复制 WPS 占位符；支持导出 .md 与带正式上标角标的 Word/WPS (.docx)，并可通过「🔗 WPS 联动」重排外部 .docx 角标或安装 WPS 原生插件。',
 'WPS / Word 文献引用联动':'提供两种方式在 WPS 中插入与调整角标和参考文献：① .docx 双向联动（免装插件，适用所有版本 WPS/Word）：在 WPS 正文粘贴 {@占位符}，写完或调整段落后选 .docx 一键转正式上标并按所选期刊格式重排参考文献；② WPS 原生 JS 插件：开启本机回路桥接（127.0.0.1:17821）后安装插件，在 WPS 官网版顶部出现「卷中灯」选项卡直接插上标与刷新编号。',
 '研究方向':'点推荐词预览匹配规则，保存后随本库动态更新。多个方向可取交集或并集，勾选文献后也可手动加入或排除；删除方向保留文献及已有项目。',
 'AI 提问':'输入研究问题后点查依据，先核对本库文献，默认联动当前分类范围。追踪前沿需要开放检索权限；生成内容请核对原文出处。',
 '引用网络':'先匹配本库引文，再按需查询 Europe PMC。公开查询仅发送选定 DOI 或检索词，不上传本地 PDF 文件。',
 '医学证据表':'批量提取后可逐项核实人群、干预、对照和结局（PICO），支持导出 Excel。未手工修改的临时提取不会阻塞查重去重。',
 '科研绘图':'在精读中进入绘图工作室，核实节点与箭头依据后可导出 SVG 或 PNG。',
 '私密沙盒':'私密资料保护期间，所有外部模型共享与在线检索均自动隔离，文件原位置与第三方同步不受影响。',
 '综述引导':'从筛选结果建立系统综述项目，记录检索式、纳排标准、初筛、质评与证据矩阵。',
 '模型与隐私':'仅整理文献无需下载模型。本地模型支持自选存放文件夹与快速校验缓存；多 API（DeepSeek、通义千问、智谱 GLM 等）可分别保存到登录钥匙串。旧版密钥在对应配置点「授权读取」后迁移。验证仅测试连接，自动发送需单独确认服务和任务。本页底部还提供「🔌 MCP 外部助手接入」卡片，可一键复制 Claude Desktop / Cursor / Codex 配置。',
 '查重与整理':'扫描本机重复 PDF 与同名副本，支持按保留规则或手动选择保留项并清理重复文件；所有文件操作先确认再执行，并在操作记录中保留恢复入口。',
 '分类与收藏':'管理星标收藏、5 级大拇指评分、自定义彩色分类文件夹与疑似非文献屏蔽；所有分类修改仅保存在本库索引，不改 Zotero 原数据。',
 '语料库与历史':'查看在精读中摘录保存的语料片段与近期阅读历史；语料可直接用于「学术写作」一键插入正文并自动生成参考文献。',
 '设置与导入':'配置扫描目录、导入 RIS/BibTeX/PDF 文献、管理模型与 API 密钥以及隐私隔离选项。',
 '提取结果关系网':'以节点与连线展示批量提取出的研究要素关联，点击节点可定位对应文献与原文证据。'
 },
 current(){
   if($('srBox').open)return '综述引导';
   if($('prefs47')?.open)return '设置与导入';
   if($('deskDialog').open){
     const t=$('deskHeading').textContent||'';
     if(t.endsWith('· 研究方向'))return '研究方向';
     if(/PDF 自动改名/.test(t))return 'PDF 自动改名预览';
     if(/重命名与编辑题录/.test(t))return '重命名与编辑题录';
     if(/扫描文件夹/.test(t))return '扫描文件夹与监控';
     if(/影响因子|分区/.test(t))return '期刊影响因子与分区';
     if(/合并去重/.test(t))return '合并去重';
     if(/自定义参考文献/.test(t))return '自定义参考文献格式';
     if(/WPS|Word 文献引用/.test(t))return 'WPS / Word 文献引用联动';
     if(/语料|历史/.test(t))return '语料库与历史';
     if(/筛选|分类|文献详情|其他文档/.test(t))return '分类与收藏';
     if(/文件|副本|整理|去重/.test(t))return '查重与整理';
     if(/引用/.test(t))return '引用网络';
     if(/综述/.test(t))return '综述引导';
     if(/模型|API|隐私/.test(t))return '模型与隐私'
   }
   if(document.body.classList.contains('ask53'))return 'AI 提问';
   return ({read:'文献精读',writing:'学术写作',search:'文献检索',map:'科研绘图',table:'医学证据表',network:'提取结果关系网',modes:'模型与隐私'})[tab]||(desk.starred?'分类与收藏':'研究首页')
 },
 open(){
   const current=this.current();
   const body=this.pages[current]||this.pages['研究首页'];
   const heading=$('help56')?.querySelector('h2');
   if(heading)heading.textContent='功能说明 · '+current;
   const others=Object.keys(this.pages).filter(k=>k!==current).map(k=>'<details class="helpOther73" hidden><summary>'+esc(k)+'</summary><p>'+esc(this.pages[k])+'</p></details>').join('');
   $('pages56').innerHTML='<div style="padding:10px 12px;border-radius:10px;background:var(--wash);border:1px solid var(--stroke);margin-bottom:8px"><strong style="display:block;margin-bottom:6px;font-size:14px">'+esc(current)+'</strong><p style="margin:0;line-height:1.65">'+esc(body)+'</p></div>'+others+'<div style="margin-top:8px"><button type="button" class="tiny" id="helpAll73">展开全部功能说明</button></div>';
   $('helpAll73').onclick=()=>{
     const btn=$('helpAll73'),els=[...$('pages56').querySelectorAll('.helpOther73')];
     const show=els.some(e=>e.hidden);
     for(const e of els)e.hidden=!show;
     btn.textContent=show?'收起其他功能说明':'展开全部功能说明';
   };
   $('help56').showModal();$('pages56').scrollTop=0
 },
 init(){
   document.body.insertAdjacentHTML('beforeend','<dialog class="studyPopup" id="help56" aria-label="功能引导"><div class="row split"><h2>使用引导</h2><button id="end56">完成</button></div><div id="pages56"></div></dialog>');
   $('end56').onclick=()=>$('help56').close();
   for(const k of ['tools53','deskImport','deskClose','srExit','done47']){
     const b=desk.button('?',()=>this.open());b.className='tip56';b.title='功能说明';b.setAttribute('aria-label','使用引导');if(k==='deskImport')$('deskTop').firstChild.append(b);else $(k)?.before(b)
   }
   const b=desk.button('研究方向',()=>focus56.open());b.id='open56';b.hidden=true;
   const cls=desk.button('×',()=>focus56.clear());cls.id='close56';cls.className='tiny';cls.hidden=true;cls.title='关闭当前研究方向筛选';cls.setAttribute('aria-label','关闭研究方向');
   $('collection').after(b,cls)
 }
};
function match56(text, terms) {
  if (typeof text !== "string" || typeof terms !== "string") return false;
  var hay = text.normalize("NFKC").toLowerCase();
  var raw = terms.normalize("NFKC").toLowerCase();
  var tokens = [];
  var buf = "";
  var i;
  var ch;
  var needle;
  for (i = 0; i < raw.length; i++) {
    ch = raw.charAt(i);
    if (ch === "," || ch === ";" || ch === "\u3001") {
      tokens.push(buf);
      buf = "";
    } else {
      buf += ch;
    }
  }
  tokens.push(buf);
  for (i = 0; i < tokens.length; i++) {
    needle = tokens[i].trim();
    if (needle.length !== 0 && hay.indexOf(needle) !== -1) return true;
  }
  return false;
}
