const {project43,section43}=(()=>{
'use strict';

var SCI_RE = /(?:Abstract|Summary|Conclusions?|Discussion|Introduction|Background|Objectives?|Methods|Results|Aims?)\s*[:：]|(?:研究目的|研究方法|主要结果|作者结论|研究局限|摘要|引言|背景|讨论|结论|结果|方法|目的)\s*[:：]|【\s*(?:摘要|引言|背景|讨论|结论|结果|方法|目的)\s*】/gi;

var TIPS = {
  '主要结果': '论文报告的结果，点段号核对数据',
  '作者结论': '作者观点，是对结果作出的判断',
  '研究局限': '作者观点，说明本研究的不足',
  '研究目的': '原文摘录，陈述该项研究的目的',
  '研究方法': '原文摘录，陈述该项研究的方法',
  '正文开头': '原文摘录，取自正文开头段落',
  '摘要': '原文摘录，取自论文摘要'
};

function sciAt(s) {
  SCI_RE.lastIndex = 0;
  var m, prev;
  while ((m = SCI_RE.exec(s))) {
    if (m.index === 0 || m[0].charAt(0) === '【') return m.index;
    prev = s.charAt(m.index - 1);
    if (/[^A-Za-z0-9\u4e00-\u9fff]/.test(prev)) return m.index;
  }
  return -1;
}

function hasSci(s) {
  return sciAt(s) >= 0;
}

function isAuthorList(line) {
  if (!line || hasSci(line) || line.length > 320) return false;
  if (/\b(?:the|and|with|were|was|patients|enrolled|study|results|between|among|using|received|funding|methods|hospital|university|trial|after|before|during|from|this|that|were)\b/i.test(line)) return false;
  if (/(?:我们|患者|研究|结果|方法|采用|进行|纳入|显示|治疗|的|了)/.test(line)) return false;
  if (/\b[A-Z]{2,}\d+\b|[。!?=%<>±]/.test(line)) return false;
  var supers = line.match(/[A-Z\u4e00-\u9fff][A-Za-z\u4e00-\u9fff'’.\-]{0,12}[0-9⁰¹²³⁴⁵⁶⁷⁸⁹]{1,3}/g);
  if (!supers || supers.length < 2) return false;
  return /[,，、]/.test(line);
}

function isAffiliation(line) {
  if (!line || hasSci(line)) return false;
  if (/\b(?:we|our|patients|enrolled|results|between|among|using|received|funding|showed|found|performed|conducted)\b/i.test(line)) return false;
  if (/(?:我们|患者|纳入|显示|治疗|研究)/.test(line)) return false;
  if (!/(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]|\d(?=[A-Za-z])|(?:^|\s)\d+\s+(?=Department|Dept\.?|School|Faculty|Institute|University|Hospital|Center|Centre|Division|Laboratory))/i.test(line)) return false;
  var t = line.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹*†‡]/g, '').replace(/^\s+|\s+$/g, '');
  return /^(?:\d+[\s,，]*){0,6}(?:Department|Dept\.?|School|Faculty|Institute|University|Hospital|Center|Centre|Division|Laboratory)\b/i.test(t);
}

function prefixIsMeta(p) {
  var t = p.replace(/^\s+|\s+$/g, '');
  if (!t) return false;
  if (/(?:orcid\.org|@|©|\bCopyright\b|通信作者|通讯作者|基金项目|\bdoi\b|Funding:|作者单位|收稿日期|Academic Editor|Associate Editor|Handling Editor|Guest Editor|Section Editor|Correspondence\s*[:：])/i.test(t)) return true;
  if (/(?:Received|Revised|Accepted|Published|Submitted)\s*[:：]/.test(t)) return true;
  return isAuthorList(t) || isAffiliation(t);
}

function cutTail(s) {
  var re = /(?:^|[ \t.。;；])(?:Funding|Conflicts? of Interest|Author Contributions)\s*[:：]|参考文献\s*[:：]|基金项目\s*[:：]/i;
  var m = re.exec(s);
  if (!m) return s;
  var i = m.index;
  var c = s.charAt(i);
  if (c === ' ' || c === '\t' || c === '.' || c === '。' || c === ';' || c === '；') i += 1;
  return s.slice(0, i).replace(/[ \t;；]+$/g, '');
}

function isFront(s) {
  return /^(?:Received|Revised|Accepted|Published|Submitted)\s*[:：]/.test(s)
    || /^(?:Available online|Article history:|Copyright\b|All rights reserved|Academic Editor|Associate Editor|Handling Editor|Guest Editor|Section Editor|Edited by:|Open access article:|Creative Commons license)/i.test(s)
    || /^(?:通信作者|通讯作者|基金项目|收稿日期|修回日期)/.test(s)
    || /^©/.test(s);
}

function cleanPdfText62(s) {
  if (!s) return '';
  const keepCompound = /^(?:meta|non|sub|pre|post|co|re|self|cross|short|long|multi|double|single|random|low|high|mid|full|half|follow|case|well|time|dose|age|sex|two|three|four|five|six|ten|anti|inter|intra|over|under|out|in|up|down|off|on|bio|neuro|cardio|musculo|electro|osteo|physio|psycho|socio|patho|immuno|pharmaco)$/i;
  s = s.replace(/\b([A-Za-z]{2,})-\s*([a-z]{2,})\b/g, (m, a, b) => keepCompound.test(a) ? a + '-' + b : a + b);
  s = s.replace(/(?:^|\s)U\s+(?=[A-Z]{3,}\b)/g, '\n• ').replace(/\s+U\s*$/g, '');
  return s;
}

function cleanLine(raw) {
  var s = cleanPdfText62(String(raw).replace(/\u00a0/g, ' ').replace(/^\s+|\s+$/g, ''));
  if (!s) return '';
  const front = s.search(/(?:^|[\s。；【\[])(?:abstract(?=\s|[:：])|摘\s*要)/i);
  if (front>0 && prefixIsMeta(s.slice(0,front)) && !hasSci(s.slice(0,front))) s=s.slice(front).replace(/^[。；\s]+/,'');
  s = s.replace(/(?:https?:\/\/)?(?:www\.)?orcid\.org\/[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9Xx]/gi, '');
  s = s.replace(/\bORCID\s*[:：]?\s*[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9Xx]/gi, '');
  s = s.replace(/[A-Za-z0-9._%+-]{1,100}@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '');
  s = s.replace(/\bdoi\s*[:：]\s*(?:https?:\/\/doi\.org\/)?10\.\d{4,9}\/\S+/gi, '');

  // A correspondence address may have been appended to the last sentence.
  // Keep ordinary uses such as "correspondence analysis" in study passages.
  s=s.replace(/(?:^|(?<=[.。;；])\s*|\s+[⁎*†‡]\s*)(?:address (?:for )?correspondence|correspondence (?:to|should be addressed to)|corresponding authors?)(?=\s*[:：,]|\s+(?:Dr|Prof)\.?\s)[^\n]*$/i,tail=>{
    const i=sciAt(tail);
    return i>=0?' '+tail.slice(i):'';
  });
  var at = sciAt(s);
  if (at > 0 && prefixIsMeta(s.slice(0, at))) s = s.slice(at);
  s = cutTail(s);
  s = s.replace(/\b(?:(?:Academic|Associate|Handling|Guest|Section)\s+Editors?\s*[:：]|Edited by\s*[:：]?)\s*(?:[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})(?:\s*[,、]\s*(?:[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})){0,4}/g, '');
  s = s.replace(/(?:Copyright\s*)?©\s*[0-9]{4}[^。.\n]{0,120}/g, '');
  s = s.replace(/\bAll rights reserved\b\.?/gi, '');
  s = s.replace(/^(?:Creative Commons license|This is an open[- ]access article)\b[^。.\n]{0,100}/gi, '');
  s = s.replace(/(?:^|[;；]\s*)(?:Received|Revised|Accepted|Published|Submitted|Available online)\s*[:：]\s*[^;；\n]{0,40}?[0-9]{4}[^;；\n]{0,30}/g, '');

  s = s.replace(/基金项目\s*[:：][^。\n]{0,60}/g, '');
  s = s.replace(/[ \t]{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
  if (/^(?:contact|email|e-mail|correspondence|corresponding author)\s*[:：]?$/i.test(s)) return '';
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return '';
  if (isAuthorList(s) || isAffiliation(s) || isFront(s)) return '';
  return s;
}

function project43(value) {
  if (value == null) return '';
  var lines = String(value).split(/\r\n?|\n/);
  var out = [];
  var i, line;
  for (i = 0; i < lines.length; i++) {
    line = cleanLine(lines[i]);
    if (line) out.push(line);
  }
  return out.join('\n');
}

function section43(label) {
  var k = String(label == null ? '' : label).replace(/[\s:：。.【】]/g, '');
  return TIPS[k] || '原文摘录，请结合论文上下文阅读';
}

return {project43,section43};
})();
// Keep the PDF and its passage numbering intact. Only project text for analysis.
function readingBody(value){
 let raw=project43(value);
 const start=/(?:^|[\s【[])(?:abstract\b(?=\s*[:：\n]|[ \t]+(?:background|objectives?|aims?|methods?|purpose|we\b|the\b|this\b))|摘\s*要|background(?:\s*\/\s*objectives?)?\s*[:：]|目的\s*[:：])/i.exec(raw);
 if(start && start.index<6500){
   const prefix=raw.slice(0,start.index);
   const marked=/abstract|摘\s*要/i.test(start[0]);
   if((marked||/\n|@|单位|作者|University|Department/i.test(prefix))&&!/[。！？]|\.\s+[A-Z][a-z]+ (?:were|was|included|reported)\b/.test(prefix))raw=raw.slice(start.index);
 }
 const meta=/(?:^|\s|(?<=[。；]))(?:author (?:affiliations?|contributions?|information)|corresponding author|academic editors?|correspondence(?: to)?|funding statement|received|accepted|published online|作者单位|作者简介|通讯作者|通信作者|收稿日期|基金项目|作者贡献)\s*[:：,，]/i;
 return raw.split('\n').map(line=>{
   const cut=line.search(meta);
   if(cut>=0){
     const tail=line.slice(cut+1);
     const next=tail.search(/(?:abstract\b|摘\s*要|(?:目的|方法|结果|结论|methods?|results?|conclusions?)\s*[:：])/i);
     line=line.slice(0,cut)+(next>=0?' '+tail.slice(next):'')
   }
   const s=line.trim();
   if(!s||/^(?:\d{0,2}[,.*† ]*)?(?:department of|division of|school of|faculty of|institute of|affiliations?\b|orcid\b|e-?mail\s*[:：]|copyright\b|©|doi\s*:|al[ l] rights reserved)/i.test(s))return '';
   if(/^[\s\d*.†,]*[A-ZÀ-Ý][\p{L}.'-]+(?:\s+[A-ZÀ-Ý][\p{L}.'-]*){1,4}[\d*†, ]+(?:MD|PhD|[A-ZÀ-Ý][\p{L}.'-]+ [A-ZÀ-Ý])/u.test(s)&&!/[。:：]|\b(?:was|were|included|patients|results)\b/i.test(s))return '';
   if(/^(?:[\u3400-\u9fff]{2,4}[\d*† ]*[,，、 ]+){1,9}[\u3400-\u9fff]{2,4}[\d*† ]*$/.test(s))return '';
   if(/^(?:\(?\d{0,2}[.、 ）)]*)?[\u3400-\u9fff]{2,24}(?:大学|医院|医学院|研究所|研究中心)/.test(s)&&!/[。；]|患者|纳入|研究对象/.test(s))return '';
   return line
 }).join('\n').trim()
}
function bodyParts(parts){
 // Look for a real abstract only in front matter, per attachment. Keep
 // empty placeholders so highlights still point at the original paragraph.
 const first=new Map(),seen=new Map();
 for(let i=0;i<parts.length;i++){
   const p=parts[i];if(p.kind!=='body')continue;
   const k=p.key||'',n=seen.get(k)||0;
   seen.set(k,n+1);
   if(n>=9||first.has(k))continue;
   const text=p.text.slice(0,3400);
   if(/(?:^|[\s【\[])(?:abstract\b(?=\s*[:：\n]|[ \t]+(?:background|objectives?|aims?|methods?|purpose|we\b|the\b|this\b))|摘\s*要|background\s*[:：]|目的\s*[:：])/i.test(text))first.set(k,i);
   else if(/(?:^|\n)\s*(?:methods?|results?|conclusions?|introduction|方法|结果|结论|引言)\s*[:：\n]/i.test(text))first.set(k,0)
 }
 return parts.map((p,i)=>{
   if(p.kind==='note')return p;
   const text=p.kind==='body'&&i<(first.get(p.key||'')??0)?'':readingBody(p.text);
   return {...p,text}
 })
}
function readingClean(text) {
  var s = String(text == null ? "" : text).replace(/\r\n?/g, "\n").replace(/\u00AD\n?/g, "");
  var keep = /^(non|anti|pre|post|co|multi|cross|self|sub|inter|intra|over|under|semi|quasi|meta|bi|tri|mid|neo|pan|pro|pseudo|super|ultra|micro|macro|extra|contra|re|ex|uni|well|follow|long|short|high|low|open|double|single|all|half|full|real|case|dose|per|time|up|end|cost|risk|based|free|wide|placebo|intention|to|of|p|n)$/i;
  var suf = /^(ment|ments|tion|tions|sion|sions|ing|ed|er|ers|ly|ally|ness|able|ible|ity|ities|ies|es|ous|ive|ize|ise|ised|ized|or|ors|ance|ence|ship|less|ful|ary|ory|ism|ist|ists|ology|ological|phy|gies|gy|ure|ures)$/i;
  s = s.replace(/[ \t]+\n/g, "\n");
  s = s.replace(/(\d)\s*-\s*\n\s*(\d)/g, "$1-$2");
  s = s.replace(/([A-Za-z]+)-\n(\d)/g, "$1-$2");
  s = s.replace(/([-−])\n\s*(?=\d)/g, "$1");
  s = s.replace(/([A-Za-z]+)-\n([A-Za-z]+)/g, function (m, a, b) {
    if (keep.test(a)) return a + "-" + b;
    if (suf.test(b) && b.charAt(0) === b.charAt(0).toLowerCase()) return a + b;
    return a + "-" + b;
  });
  s = s.replace(/([\u3400-\u9FFF\u3000-\u303F\uFF00-\uFFEF])\n(?=[\u3400-\u9FFF\u3000-\u303F\uFF00-\uFFEF])/g, "$1");
  s = s.replace(/([^\n])\n[ \t]*(?!\n)/g, function (m, a) { return a + " "; });
  return s;
}
function readingDesign(title, abstract) {
  function hit(s, re) { return re.test(String(s || "")); }
  function from(s, loose) {
    if (hit(s, /network\s*meta[-\s]?analys[ie]s|网状\s*(meta|荟萃)|网络\s*(meta|荟萃)|网状Meta/i)) return "网状 Meta 分析";
    if (hit(s, /meta[-\s]?analys[ie]s|荟萃分析|元分析/i)) return "Meta 分析";
    if (hit(s, /systematic\s+review|系统综述|系统评价/i)) return "系统综述";
    if (hit(s, /narrative\s+review|literature\s+review|叙述性综述|文献综述/i)) return "叙述性综述";
    if (loose && hit(s, /\breview\b|综述/i)) return "综述";
    if (hit(s, /case[- ]control|病例对照/i)) return "病例对照研究";
    if (hit(s, /cross[- ]sectional|横断面/i)) return "横断面研究";
    if (hit(s, /\bcohort\b|队列研究/i)) return "队列研究";
    if (hit(s, /randomi[sz]ed\s+controlled|\brcts?\b|随机对照试验|随机对照研究/i)) return "随机对照试验";
    return "";
  }
  var t = from(title, true);
  if (t) return t;
  var a = String(abstract || "").replace(/[^.。;\n]*(included|including|纳入|检索到|were included|have shown|previous|prior|已有研究|文献报道)[^.。;\n]*/gi, " ");
  return from(a, false);
}

// Work on a projection. Offsets always refer to unmodified doc.parts indices.
function readingBrief(doc){
 const chunks=[];
 let merged='';
 const seenChunk74=[];
 for(const [i,p] of bodyParts(doc.parts||[]).entries()){
   if(p.kind==='note'||!p.text?.trim())continue;
   if(merged.length>18000)break;
   // Keep standalone headings on their own lines until fields are located.
   const text=p.text.trim();
   const normC=text.replace(/[\s\p{P}]+/gu,'').toLowerCase();
   if(normC.length>=40&&seenChunk74.some(prev=>prev===normC||(prev.length>=60&&normC.length>=60&&(prev.includes(normC.slice(0,80))||normC.includes(prev.slice(0,80))))))continue;
   if(normC.length>=40)seenChunk74.push(normC);
   chunks.push({i,start:merged.length,end:merged.length+text.length,abstract:p.kind==='abstract'&&!p.label?.startsWith('目录片段')});
   merged+=text+'\n';
 }
 const rows=[];
 const title=doc.aliasTitle||doc.title||'';
 const heading=/(?:^|\s|【|\[)(?:abstract\b(?=\s*[:：】\]\n]|[ \t]+(?:background|objectives?|aims?|methods?|purpose|we\b|the\b|this\b|results?\b))|摘\s*要)[ \t:：】\]]*(?:\n\s*)?/i.exec(merged);
 const explicit=chunks.filter(c=>c.abstract);
 let from=0,body='',indexed=false;
 if(explicit.length&&chunks[0].abstract){
   const end=chunks.find(c=>!c.abstract)?.start||merged.length;
   body=merged.slice(0,end);
   if(heading && heading.index<8){from=heading.index+heading[0].length;body=body.slice(from)}
   indexed=true;
 }else if(heading&&heading.index<7000){
   from=heading.index+heading[0].length;
   body=merged.slice(from);indexed=true;
 }else if(doc.abstract?.trim()){body=readingBody(doc.abstract)}
 else{
   const structured=/(?:^|\s)(?:Background(?:\s*\/\s*Objectives?)?|Objectives?|Aims?|目的)\s*[:：]/i.exec(merged);
   if(structured&&structured.index<5000){from=structured.index;body=merged.slice(from);indexed=true}
 }
 const boundary=/(?:^|\s|【|\[|(?<=[。；！？]))(?:key\s*words?\b|index terms\b|关\s*键\s*[词字]|(?:1\s*[.、]?\s*)?(?:introduction\b|前言|引言)|参考文献|references\b|copyright\b|©|https?:\/\/doi\.org\/)/i;
 const cut=body.search(boundary);
 if(cut>=0)body=body.slice(0,cut);
 if(body.length>6200)body=doc.abstract?.trim()&&doc.abstract.length<=6200?(indexed=false,readingBody(doc.abstract)):'';
 const fields=/(?:^|[\s【\[]|(?<=[。；！？]))(Background(?:\s*\/\s*Objectives?)?|Objectives?|Purpose|Aims?|Methods?(?:\s+and\s+(?:analysis|materials))?|Materials\s+and\s+methods|Design|Setting|Participants?|Interventions?|Main outcome measures?|Findings|Results?|Conclusions?(?:\s+and\s+relevance)?|Interpretation|Limitations?|背景|目的|方法|结果|结论|局限性)(?:\s*[:：】\]]\s*|[ \t]*\n\s*)/gi;
 const labels=k=>/^(?:findings|results?|结果)$/i.test(k)?'主要结果':
   /^(?:conclusion|interpretation|结论)/i.test(k)?'作者结论':
   /^(?:limitation|局限)/i.test(k)?'研究局限':
   /^(?:background|objective|purpose|aim|背景|目的)/i.test(k)?'研究目的':'研究方法';
 function append(label,start,end){
   const raw=body.slice(start,end),text=readingClean(raw).trim();
   if(!text)return;
   const normT=text.replace(/[\s\p{P}]+/gu,'').toLowerCase();
   if(normT.length>=24&&rows.some(r=>{
     const rn=r.text.replace(/[\s\p{P}]+/gu,'').toLowerCase();
     return rn===normT||(rn.length>=40&&normT.length>=40&&(rn.includes(normT.slice(0,60))||normT.includes(rn.slice(0,60))))
   }))return;
   const a=from+start+raw.search(/\S/),b=from+start+raw.trimEnd().length;
   const ids=indexed?chunks.filter(c=>c.start<b&&c.end>a).map(c=>c.i):[];
   const last=rows.at(-1);
   if(last&&last.label===label){
     const lastN=last.text.replace(/[\s\p{P}]+/gu,'').toLowerCase();
     if(normT.length>=24&&lastN.includes(normT.slice(0,60)))return;
     last.text+='\n'+text;last.refs=[...new Set([...last.refs,...ids])]
   }else rows.push({label,text,refs:ids});
 }
 const hits=[...body.matchAll(fields)];
 if(hits.length>=2){
   append('摘要',0,hits[0].index);
   hits.forEach((h,i)=>append(labels(h[1]),h.index+h[0].length,hits[i+1]?.index??body.length));
 }else if(body.trim())append('摘要',0,body.length);
 if(!rows.length){
   // When the paper has no usable abstract, quote only labelled body sections.
   const section=/^(?:\d+(?:\.\d+)*[.、)]?\s*)?(?:【|\[)?(研究方法|资料与方法|材料与方法|方法|研究结果|结果|结论|研究结论|methods?|materials and methods|results?|findings|conclusions?|limitations?|局限性)(?:[】\]:：]\s*|\s*$)/i;
   const stop=/^(?:\d+(?:\.\d+)*[.、)]?\s*)?(?:references?|bibliography|参考文献|致谢|作者贡献|acknowledg[e]?ments?|funding|supplementary materials?)\s*[:：]?(?:$|\s)/i;
   const seen=new Set();
   let pending='',key='',used=0;
   for(const [i,p] of (doc.parts||[]).entries()){
     if(p.kind!=='body')continue;
     if((p.key||'')!==key){key=p.key||'';pending=''}
     used+=p.text?.length||0;if(used>200000)break;
     for(const line of String(p.text||'').split(/\n/)){
       let text=line.trim();
       if(!text)continue;
       if(stop.test(text)){pending='';used=200001;break}
       const h=section.exec(text);
       if(h){
         pending=labels(h[1].replace(/^研究/,''));
         text=text.slice(h[0].length).trim();
         if(!text)continue
       }
       if(!pending)continue;
       const label=pending;pending='';
       if(seen.has(label)||/[@]|\.{3,}|…{2,}|^(?:图|表|figure|table|department|大学|通讯作者|作者单位)/i.test(text))continue;
       const excerpt=readingClean(readingBody(text)).trim();
       const end=excerpt.search(/[。！？]|[.!?](?=\s|$)/);
       if(end<10||end>700)continue;
       rows.push({label,text:excerpt.slice(0,end+1),refs:[i],body55:true});seen.add(label)
     }
   }
 }
 if(!rows.length){
   const first=chunks.find(c=>/^(?:\d+[.、]?\s*)?(?:introduction\b|背景|引言|前言)/i.test(merged.slice(c.start,c.end)));
   if(first)rows.push({label:'正文开头',text:merged.slice(first.start,first.end).trim(),refs:[first.i]})
 }
 return {design:readingDesign(title,body.slice(0,1800)),rows}
}
// Keep signs, comparison operators and percentages paired with their numbers.
const readingNumber=/[<>≤≥=]{0,2}\s*[−–+-]?\s*\d+(?:\.\d+)?[ \t]*%?/g;
function readingNumbers(text){
 // Translate written counts and dates to a common form *only* for validation.
 const units='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
 const tens='twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
 const months='january february march april may june july august september october november december'.split(' ');
 const dates=[];
 const value=text.normalize('NFKC').toLowerCase()
   .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](one|two|three|four|five|six|seven|eight|nine))?\b/g,(_,t,u)=>String((tens.indexOf(t)+2)*10+(u?units.indexOf(u):0)))
   .replace(/\b([a-z]+)\s+(?=patients?\b|studies\b|participants?\b|trials?\b|adults?\b|groups?\b)/g,(raw,n)=>units.includes(n)?units.indexOf(n)+' ':raw)
   .replace(/\b(\d{1,2}(?:\s*[-–]\s*\d{1,2})?)\s+([a-z]+)\s+(\d{4})\b/g,(raw,day,month,year)=>months.includes(month)?year+'年'+(months.indexOf(month)+1)+'月'+day+'日':raw)
   .replace(/(\d)日?\s*[至到~～]\s*(?=\d{1,2}日)/g,'$1–')
   .replace(/(\d)日?[-–](?=\d{1,2}日)/g,'$1–')
   .replace(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2}(?:\s*[-–]\s*\d{1,2})?)\s*[日号]/g,(_,y,m,d)=>{
     dates.push([y,+m,d.replace(/\s/g,'').replace(/–/g,'-')].join('/'));return ' '
   });
 return dates.join(',')+';'+(value.match(readingNumber)||[]).map(v=>v.replace(/\s/g,'').replace(/[−–]/g,'-')).join('|')
}
function readingVerify(en,zh){
 return typeof zh==='string'&&/[\u3400-\u9fff]/.test(zh)&&readingNumbers(en)===readingNumbers(zh)
}
async function readingTranslatePart(part,request){
 const basic=(await request(part)).trim();
 if(readingVerify(part,basic))return basic;
 const values=[];
 if(part.includes('⟦'))throw Error('原文含占位符，请核对原文');
 const safe=part.replace(readingNumber,token=>{
   values.push(token.trim());
   return token.replace(token.trim(),'⟦N'+values.length+'⟧')
 });
 if(!values.length||safe.length>3400)throw Error('译文不完整');
 if(typeof config!=='undefined'&&remoteTask57(config,'translation'))throw Error('数字需核对，未额外调用 API');
 const raw=(await request(safe)).trim();
 let i=0;
 const restored=raw.replace(/⟦\s*N\s*(\d+)\s*⟧/gi,(marker,n)=>+n===++i?values[i-1]:marker);
 if(i!==values.length||/[⟦⟧]/.test(restored)||!readingVerify(part,restored))throw Error('数字或符号未能核对，保留原文');
 return restored
}
// Share identical local requests within this window. Never store a paper or a
// translated sentence under a different DOI, and never auto-start API translation.
const readingLocal={
 cache:new Map(),tail:Promise.resolve(),
 enabled(){return !!window.webkit?.messageHandlers?.study&&(remoteTask57(config,'translation')||config.choice!=='off')},
 async bulk(text){
   const work=this.tail.then(()=>nativeRequest('translate',{text}));
   this.tail=work.catch(()=>{});return work
 },
 async translate(text,current){
   if(!desk.english(text))return text;
   if(this.cache.has(text))return this.cache.get(text);
   const work=this.tail.then(async()=>{
     if(!current())return '';
     if(this.cache.has(text))return this.cache.get(text);
     if(!this.enabled())throw Error('请在「模型与隐私」启用模型');

     const out=[];
     for(const part of text.match(/[\s\S]{1,1450}(?:[.!?]\s+|$)|[\s\S]{1,1450}/g)||[]){
       if(!current())return '';
       const value=await readingTranslatePart(part,segment=>nativeRequest('translate',{text:segment}));
       if(!/[\u3400-\u9fff]/.test(value)||value.length<Math.min(8,part.length/8))throw Error('译文不完整');
       out.push(value)
     }
     const result=out.join('\n');
     if(this.cache.size>=180)this.cache.delete(this.cache.keys().next().value);
     this.cache.set(text,result);return result
   });
   this.tail=work.catch(()=>{});return work
 }
};
function readingHit(d,q,name,sample,snippet){
 const title=d.aliasTitle||d.title;
 const cached=d.zh&&readingVerify(title,d.zh);
 name.textContent=cached?d.zh:title;
 const tags=ideaKeys(q).filter(k=>ideaTerms[k].test([title,d.zh,d.abstract,d.sample].join('\n')));
 const clean=readingClean(readingBody(snippet)).trim();
 const summary=(d.zhAbs&&readingVerify(d.abstract||"",d.zhAbs)?d.zhAbs:"")||(!desk.english(clean)&&clean&&!/editors?|copyright|received|published|correspondence/i.test(clean)?clean:'');
 const row=name.parentElement;
 const info=[readingDesign(title,d.abstract),String(d.year||'').match(/\d{4}/)?.[0],tags.length?'命中 '+tags.join('、'):''].filter(Boolean);
 sample.textContent=info.join(' · ')||'题录匹配';
 if(summary){
   const line=document.createElement('span');line.textContent=Array.from(summary).slice(0,92).join('')+(summary.length>92?'…':'');row.append(line)
 }
 const current=()=>row.isConnected&&tab==='overview'&&!$('clues').hidden;
 if(!cached&&!remoteTask57(config,'translation')&&readingLocal.enabled()&&desk.english(title)){
   const source=document.createElement('span');source.textContent='本机翻译中…';row.append(source);
   setTimeout(async()=>{
     try{
       const zh=await readingLocal.translate(title,current);
       if(!zh||!current()){source.textContent='';return}
       if(!readingVerify(title,zh)){source.textContent='译文数字待核对，保留原题';return}
       d.zh=zh;name.textContent=zh;source.textContent=title
     }catch{source.textContent='暂用原题 · 打开后可重试'}
   },500)
 }
}
function readingPanel(d){
 const {design,rows}=readingBrief(d);
 const card=$('work').firstElementChild,heading=card.querySelector('h2');
 card.classList.add('readHero63');
 const notice=card.querySelector('.warn');
 const title=d.aliasTitle||d.title;
 const details=document.createElement('details');
 details.className='heroMeta63';
 details.innerHTML='<summary>完整题录</summary>';
 const orig=document.createElement('p');orig.textContent=title;
 const metadata=card.querySelector('small');
 const metaLine=[d.authors,d.journal,d.year,d.doi].filter(Boolean).join(' · ');
 metadata.textContent=metaLine;
 const quickMeta=document.createElement('div');quickMeta.className='heroSub63';
 quickMeta.textContent=[d.authors,d.journal,d.year].filter(Boolean).join(' · ')||'本地文献';
 details.append(metadata);heading.after(orig,quickMeta,details);
 orig.className='original55';orig.hidden=!desk.english(title);
 if(notice&&!notice.textContent)notice.remove();
 card.querySelector('.tag').textContent=[design,d.category,d.parts.length+' 段'].filter(Boolean).join(' · ');
 const heroActions=document.createElement('div');heroActions.className='row heroAct63';
 if(typeof desk!=='undefined'&&desk.canPDF(d)){
   const pdf=desk.button('独立窗口批注',()=>desk.pdf(d));pdf.className='tiny primary';
   heroActions.append(pdf);
 }
 if(typeof desk!=='undefined'){
   const openOrig=desk.button('系统打开原件',()=>desk.original(d));openOrig.className='tiny';
   heroActions.append(openOrig);
 }
 card.querySelector('.row.split').append(heroActions);
 // Helper: save passage directly to corpus47 (for Research Writing with auto-citation)
 const addToCorpus74=async(quote,noteLabel='精读摘录')=>{
   const q=String(quote||'').trim();
   if(!q||typeof desk==='undefined')return;
   const cur=Array.isArray(desk.state[d.id]?.corpus47)?desk.state[d.id].corpus47:[];
   if(cur.some(x=>x.text===q)){msg('该段已在语料库中');return}
   await desk.note(d,{corpus47:[{text:q,label:noteLabel,time:Date.now()},...cur]});
   msg('已加入语料库（可在「学术写作」中一键插入正文并自动生成参考文献）');
 };
 let openInlineAnnot74=null;
 // Integrated side-by-side PDF viewer when a local PDF is available
 if(typeof desk!=='undefined'&&desk.canPDF(d)&&window.webkit?.messageHandlers?.study){
   const work=$('work');
   const split=document.createElement('div');split.className='readSplit67';split.id='readSplit67';
   const pdfPane=document.createElement('section');pdfPane.className='readPdfPane67';
   const savedNotes74=()=>Array.isArray(desk.state[d.id]?.pdfNotes74)?desk.state[d.id].pdfNotes74:[];
   pdfPane.innerHTML=`<div class="row split readPdfBar67">
     <strong>📄 PDF 阅读与批注</strong>
     <div class="row" style="gap:5px">
       <button type="button" class="tiny primary" id="pdfAnnotBtn74">🖍 批注 / 语料 (${savedNotes74().length})</button>
       <button type="button" class="tiny" id="pdfPopout67" title="如需在 PDF 原文件上画高亮，可打开原生窗口">原件划词</button>
       <button type="button" class="tiny" id="pdfToggle67">收起</button>
     </div>
   </div>
   <div id="pdfNoteDrawer74" hidden style="padding:10px 12px;border-bottom:1px solid var(--stroke);background:var(--wash);max-height:46%;overflow:auto">
     <div class="row split" style="margin-bottom:6px">
       <small class="muted">在下方 PDF 选中文字按 ⌘C 后粘贴，或在右侧原文划选文字自动带入：</small>
       <div class="row" style="gap:4px" id="pdfColors74">
         <button type="button" class="zotSw65 on" data-nc="#f59e0b" style="background:#f59e0b" title="黄色重点"></button>
         <button type="button" class="zotSw65" data-nc="#10b981" style="background:#10b981" title="绿色方法"></button>
         <button type="button" class="zotSw65" data-nc="#3b82f6" style="background:#3b82f6" title="蓝色结论"></button>
         <button type="button" class="zotSw65" data-nc="#ec4899" style="background:#ec4899" title="粉色疑问"></button>
       </div>
     </div>
     <textarea id="pdfQuoteInp74" rows="3" placeholder="粘贴或输入要批注/摘录的段落…" style="width:100%;box-sizing:border-box;font-size:12.5px;padding:7px 9px;border-radius:8px;border:1px solid var(--stroke);background:var(--card)"></textarea>
     <div class="row" style="gap:6px;margin-top:6px">
       <input id="pdfMemoInp74" class="grow" placeholder="我的批注/想法（可选）" style="font-size:12.5px">
       <button type="button" class="tiny" id="pdfSaveNote74">保存批注</button>
       <button type="button" class="tiny primary" id="pdfSaveCorpus74">＋ 加入语料库</button>
     </div>
     <div id="pdfNoteList74" style="margin-top:8px;display:flex;flex-direction:column;gap:6px"></div>
   </div>
   <div class="readPdfBody67" id="readPdfBody67"><div class="zotEmpty60">正在加载 PDF 原文…</div></div>`;
   const splitter=document.createElement('div');splitter.className='zotSplitHandle62';splitter.id='readSplitter67';splitter.title='拖动调整 PDF 与精读区宽度';splitter.innerHTML='<span>⋮</span>';
   const notesPane=document.createElement('div');notesPane.className='readNotesPane67';
   notesPane.append(card,$('content'));
   split.append(pdfPane,splitter,notesPane);
   work.replaceChildren(split);
   let noteColor74='#f59e0b';
   pdfPane.querySelectorAll('#pdfColors74 [data-nc]').forEach(b=>b.onclick=()=>{
     noteColor74=b.dataset.nc;
     pdfPane.querySelectorAll('#pdfColors74 [data-nc]').forEach(x=>x.classList.toggle('on',x===b));
   });
   const renderNotes74=()=>{
     const items=savedNotes74();
     if($('pdfAnnotBtn74'))$('pdfAnnotBtn74').textContent='🖍 批注 / 语料 ('+items.length+')';
     const listEl=$('pdfNoteList74');if(!listEl)return;
     if(!items.length){listEl.innerHTML='<small class="muted">暂无本篇批注，粘贴段落或从右侧原文选取即可保存。</small>';return}
     listEl.innerHTML=items.map((n,idx)=>`<div style="padding:7px 9px;border-radius:8px;background:var(--card);border:1px solid var(--stroke);border-left:4px solid ${esc(n.color||'#f59e0b')};font-size:12.5px">
       <div style="white-space:pre-wrap;line-height:1.5">${esc(n.quote)}</div>
       ${n.memo?'<div class="muted" style="margin-top:4px">💬 '+esc(n.memo)+'</div>':''}
       <div class="row" style="gap:6px;margin-top:5px;justify-content:flex-end">
         <button type="button" class="tiny" data-ncorp="${idx}">＋ 进语料库</button>
         <button type="button" class="tiny" data-ndel="${idx}">删除</button>
       </div>
     </div>`).join('');
     listEl.querySelectorAll('[data-ncorp]').forEach(b=>b.onclick=()=>{
       const it=items[Number(b.dataset.ncorp)];if(it)addToCorpus74(it.quote,it.memo||'PDF 批注');
     });
     listEl.querySelectorAll('[data-ndel]').forEach(b=>b.onclick=async()=>{
       const next=items.filter((_,k)=>k!==Number(b.dataset.ndel));
       await desk.note(d,{pdfNotes74:next});
       renderNotes74();
     });
   };
   renderNotes74();
   openInlineAnnot74=(quote='')=>{
     const dr=$('pdfNoteDrawer74');if(!dr)return;
     dr.hidden=false;
     if(quote&&$('pdfQuoteInp74'))$('pdfQuoteInp74').value=quote;
     $('pdfQuoteInp74')?.focus();
   };
   $('pdfAnnotBtn74').onclick=()=>{
     const dr=$('pdfNoteDrawer74');dr.hidden=!dr.hidden;
     if(!dr.hidden)$('pdfQuoteInp74')?.focus();
   };
   $('pdfSaveNote74').onclick=async()=>{
     const quote=$('pdfQuoteInp74').value.trim(),memo=$('pdfMemoInp74').value.trim();
     if(!quote)return msg('请先粘贴或输入段落文字');
     const next=[{quote,memo,color:noteColor74,time:Date.now()},...savedNotes74()];
     await desk.note(d,{pdfNotes74:next});
     $('pdfQuoteInp74').value='';$('pdfMemoInp74').value='';
     renderNotes74();msg('已保存批注到左侧栏');
   };
   $('pdfSaveCorpus74').onclick=async()=>{
     const quote=$('pdfQuoteInp74').value.trim(),memo=$('pdfMemoInp74').value.trim();
     if(!quote)return msg('请先粘贴或输入段落文字');
     await addToCorpus74(quote,memo||'PDF 精读摘录');
     const next=[{quote,memo:memo||'已入语料库',color:noteColor74,time:Date.now()},...savedNotes74()];
     await desk.note(d,{pdfNotes74:next});
     $('pdfQuoteInp74').value='';$('pdfMemoInp74').value='';
     renderNotes74();
   };
   $('pdfPopout67').onclick=()=>desk.pdf(d);
   $('pdfToggle67').onclick=()=>{
     const hidden=split.classList.toggle('pdfCollapsed67');
     $('pdfToggle67').textContent=hidden?'展开 PDF':'收起';
   };
   splitter.onpointerdown=e=>{
     e.preventDefault();
     const startX=e.clientX,startW=pdfPane.getBoundingClientRect().width;
     const move=ev=>{
       const next=Math.max(280,Math.min(window.innerWidth-360,Math.round(startW+ev.clientX-startX)));
       split.style.setProperty('--pdf-w67',next+'px');
     };
     const up=()=>{document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up)};
     document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);
   };
   const ids=unique([...(d.ids||[d.id])]);
   const attachments=unique([d.attachment,d.aliasAttachment,...(d.attachments||[])]);
   nativeRequest('pdfData67',{ids,attachments}).then(res=>{
     if(!pdfPane.isConnected||active!==d||tab!=='read'||!res?.data)return;
     const bin=atob(res.data);const bytes=new Uint8Array(bin.length);
     for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
     const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
     const emb=document.createElement('embed');emb.type='application/pdf';emb.src=url;emb.className='readPdfEmbed67';
     $('readPdfBody67').replaceChildren(emb);
     const mo=new MutationObserver(()=>{if(!pdfPane.isConnected){URL.revokeObjectURL(url);mo.disconnect()}});
     mo.observe($('work'),{childList:true});
   }).catch(e=>{
     if($('readPdfBody67'))$('readPdfBody67').innerHTML='<div class="zotEmpty60"><p class="muted">'+esc(e.message||'当前文献暂无内嵌 PDF，可查看右侧精读与原文。')+'</p></div>';
   });
 }
 const nav=document.createElement('nav');nav.className='readNav63';nav.setAttribute('aria-label','精读分区导航');
 nav.innerHTML='<button type="button" class="on" data-rnav="brief">① 智能精读</button><button type="button" data-rnav="evidence">② AI 选读与证据提取</button><button type="button" data-rnav="full">③ 原文阅读</button>';
 const panel=document.createElement('section');
 panel.id='brief39';panel.className='card';panel.dataset.state='busy';
 panel.innerHTML='<div class="row split readTools63"><div class="row"><h3>核心要点与图解</h3></div><div class="row readBtns63"><button class="tiny primary" id="aiDeep62">✦ AI 深度精读</button><button class="tiny" id="aiDiagram62">✦ 绘制全文示意图</button><button class="tiny" id="compare39">中英对照</button></div></div><small role="status" id="progress39"></small><div id="aiDeepBox62" class="aiBox62" hidden></div><div id="diagramBox62" class="aiBox62" hidden></div><div id="points39"></div><div id="figuresBox62" hidden></div>';
 const content=$('content'),reader=$('fullReader');
 const advanced=document.createElement('details');
 advanced.className='card evidence39';advanced.innerHTML='<summary>② AI 选读与证据提取（点击展开 · 从原文选句并核对结局与人群）</summary>';
 advanced.append(content.children[0],content.children[1]);
 // Keep the original reader and all of its filtering and jump handlers.
 content.prepend(nav,panel,advanced);
 // Floating selection bar in fullReader: highlight any text -> 1-click add to corpus or left inline annotation
 if(reader){
   let floatBar74=$('selFloat74');
   if(!floatBar74){
     floatBar74=document.createElement('div');floatBar74.id='selFloat74';floatBar74.className='pop53';
     floatBar74.style.cssText='position:fixed;z-index:80;padding:4px 6px;display:flex;gap:5px';
     floatBar74.hidden=true;document.body.append(floatBar74);
   }
   reader.addEventListener('mouseup',()=>{
     const sel=window.getSelection();
     const txt=sel?sel.toString().trim():'';
     if(txt.length<6||!sel.rangeCount){floatBar74.hidden=true;return}
     const rect=sel.getRangeAt(0).getBoundingClientRect();
     floatBar74.innerHTML='<button type="button" class="tiny primary" id="sfCorp74">＋ 加入语料库</button>'+(openInlineAnnot74?'<button type="button" class="tiny" id="sfNote74">🖍 记批注</button>':'');
     floatBar74.style.left=Math.max(8,Math.min(innerWidth-210,rect.left))+'px';
     floatBar74.style.top=Math.max(8,rect.top-40)+'px';
     floatBar74.hidden=false;
     $('sfCorp74').onmousedown=e=>{e.preventDefault();floatBar74.hidden=true;addToCorpus74(txt,'原文划选摘录')};
     if($('sfNote74'))$('sfNote74').onmousedown=e=>{e.preventDefault();floatBar74.hidden=true;openInlineAnnot74(txt)};
   });
   document.addEventListener('mousedown',e=>{if(!e.target.closest('#selFloat74'))floatBar74.hidden=true});
 }
 const setNav=k=>nav.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.rnav===k));
 nav.querySelector('[data-rnav="brief"]').onclick=()=>{setNav('brief');panel.scrollIntoView({behavior:'smooth',block:'start'})};
 nav.querySelector('[data-rnav="evidence"]').onclick=()=>{setNav('evidence');advanced.open=true;advanced.scrollIntoView({behavior:'smooth',block:'start'})};
 nav.querySelector('[data-rnav="full"]').onclick=()=>{setNav('full');reader.scrollIntoView({behavior:'smooth',block:'start'})};
 const status=$('progress39'),toggle=$('compare39');
 let bilingual=false;
 const tasks=[];
 if(d.zh&&readingVerify(title,d.zh))heading.textContent=d.zh;
 else if(desk.english(title))tasks.push({el:heading,text:title});
 else heading.textContent=title;
 const syncOriginal=()=>{orig.hidden=heading.textContent===title};
 syncOriginal();new MutationObserver(syncOriginal).observe(heading,{childList:true,characterData:true,subtree:true});
 const connected=()=>panel.isConnected&&active===d&&tab==='read';
 const rowData=[];
 const boxes=new Map();
 const order=document.createElement('select');order.id='order43';
 order.setAttribute('aria-label','研究要点排序');
 order.add(new Option('结果优先','findings'));order.add(new Option('原文顺序','source'));
 order.hidden=rows.length<2;
 panel.querySelector('h3').after(order);
 order.onchange=()=>{for(const row of readingOrder43(rows,order.value))$('points39').append(boxes.get(row))};
 panel.querySelector('.row').classList.add('briefBar43');
 for(const r of rows){
   const box=document.createElement('div');box.className='evidenceRow';box.dataset.label=r.label;
   box.innerHTML='<div class="pointName"><b></b></div><div><div class="translation39"></div><div class="source39" hidden></div><small class="flag39"></small></div>';
   const col=box.firstChild;col.querySelector('b').textContent=r.label+(r.body55?' · 正文':'');
   for(const i of r.refs){
     const a=document.createElement('button');a.className='tiny ref39';a.textContent='['+(i+1)+']';a.title=d.parts[i].label;
     a.onclick=()=>focusPart(i);col.append(a)
   }
   if(!r.refs.length){const origin=document.createElement('small');origin.textContent='题录';col.append(origin)}
   const el=box.querySelector('.translation39'),source=box.querySelector('.source39'),flag=box.querySelector('.flag39');
   source.textContent=el.textContent=r.text;
   if(typeof uiB!=='undefined')col.append(desk.button('作为证据',()=>uiB.from(d,r.text,r.body55?'精读线索':'仅摘要',el.textContent===r.text?'':el.textContent)));
   col.append(desk.button('＋ 语料',()=>addToCorpus74(el.textContent||r.text,r.label)));
   if(desk.english(r.text)){
     if(d.zhAbs&&readingClean(d.abstract)===r.text&&readingVerify(r.text,d.zhAbs))el.textContent=d.zhAbs;
     else tasks.push({el,text:r.text,flag,source,label:r.label})
   }
   rowData.push({source,el});
   boxes.set(r,box);col.querySelector('b').title=section43(r.label);
 }
 order.onchange();
 // Extract important Figures / Tables mentions across the full text
 const figRows=[];
 const figSeen=new Set();
 for(let i=0;i<d.parts.length;i++){
   const p=d.parts[i];if(p.kind==='note')continue;
   const txt=project43(p.text);
   const matches=txt.match(/(?:^|\n)[^\n]{0,20}(?:Figure|Fig\.?|Table|图|表)\s*[0-9A-Za-z]+[^\n]{4,180}/gi)||[];
   for(const m of matches){
     const clean=m.trim();
     const key=clean.match(/(?:Figure|Fig\.?|Table|图|表)\s*[0-9A-Za-z]+/i)?.[0].toLowerCase()||clean.slice(0,24);
     if(figSeen.has(key))continue;figSeen.add(key);
     figRows.push({key:clean.match(/(?:Figure|Fig\.?|Table|图|表)\s*[0-9A-Za-z]+/i)?.[0]||'图表',text:clean,idx:i});
     if(figRows.length>=10)break;
   }
   if(figRows.length>=10)break;
 }
 if(figRows.length){
   const fbox=$('figuresBox62');fbox.hidden=false;
   fbox.innerHTML='<div class="figHead62"><strong>重要图表线索（'+figRows.length+'）</strong><small>点击段号定位原文图表处</small></div>';
   for(const f of figRows){
     const item=document.createElement('div');item.className='figRow62';
     const btn=document.createElement('button');btn.className='tiny ref39';btn.textContent='['+(f.idx+1)+']';btn.onclick=()=>focusPart(f.idx);
     const span=document.createElement('span');span.textContent=f.text;
     item.append(btn,span);fbox.append(item);
   }
 }
 function samplePaper62(){
   const body=d.parts.filter(p=>p.kind!=='note'&&p.text.trim().length>30);
   const picks=[...body.slice(0,4),...body.slice(Math.floor(body.length/2),Math.floor(body.length/2)+3),...body.slice(-3)];
   const uniq=[...new Map(picks.map(p=>[p.label+p.text.slice(0,30),p])).values()];
   return '题名：'+title+'\n'+uniq.map((p,i)=>'[段'+(d.parts.indexOf(p)+1)+'] '+project43(p.text).slice(0,650)).join('\n\n').slice(0,6500);
 }
 function renderSchematic62(spec){
   const nodes=(Array.isArray(spec.nodes)?spec.nodes:[]).slice(0,8);
   if(!nodes.length)return '';
   const edges=(Array.isArray(spec.edges)?spec.edges:[]).filter(e=>nodes.some(n=>n.id===e.from)&&nodes.some(n=>n.id===e.to)).slice(0,12);
   const colors={background:'#eef2ff',method:'#e6f6ef',result:'#fef4e5',conclusion:'#f3eefe'};
   const strokes={background:'#4d5fd1',method:'#14805c',result:'#c27616',conclusion:'#7647c9'};
   const W=760,boxW=164,boxH=58,cols=Math.min(4,nodes.length),rowsN=Math.ceil(nodes.length/cols),H=Math.max(190,rowsN*120+70);
   const pos=new Map();
   nodes.forEach((n,i)=>{
     const r=Math.floor(i/cols),c=i%cols,gapX=(W-cols*boxW)/(cols+1);
     pos.set(n.id,{x:Math.round(gapX+c*(boxW+gapX)),y:Math.round(52+r*115),n});
   });
   const escXml=s=>String(s||'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
   const wrap=(s,len=11)=>{const arr=Array.from(String(s||''));const out=[];for(let i=0;i<arr.length&&out.length<3;i+=len)out.push(arr.slice(i,i+len).join(''));return out};
   const defs='<defs><marker id="arr62" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#526585"/></marker></defs>';
   const edgeSvg=edges.map(e=>{
     const a=pos.get(e.from),b=pos.get(e.to);if(!a||!b)return '';
     const x1=a.x+boxW/2,y1=a.y+boxH/2,x2=b.x+boxW/2,y2=b.y+boxH/2;
     const mx=(x1+x2)/2,my=(y1+y2)/2-6;
     return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#6b7fa3" stroke-width="1.8" marker-end="url(#arr62)"/>'+
       (e.label?'<text x="'+mx+'" y="'+my+'" text-anchor="middle" font-size="11" fill="#465978">'+escXml(clip(e.label,12))+'</text>':'');
   }).join('');
   const nodeSvg=nodes.map(n=>{
     const p=pos.get(n.id),st=colors[n.stage]?n.stage:'method';
     const lines=wrap(n.label,12);
     return '<g><rect x="'+p.x+'" y="'+p.y+'" width="'+boxW+'" height="'+boxH+'" rx="10" fill="'+colors[st]+'" stroke="'+strokes[st]+'" stroke-width="1.6"/>'+
       lines.map((ln,k)=>'<text x="'+(p.x+boxW/2)+'" y="'+(p.y+22+k*15)+'" text-anchor="middle" font-size="12" font-weight="600" fill="#182a45">'+escXml(ln)+'</text>').join('')+'</g>';
   }).join('');
   return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;background:#fff;border-radius:10px;border:1px solid #dce3ef">'+defs+
     '<text x="16" y="28" font-size="14" font-weight="700" fill="#182a45">'+escXml(clip(spec.title||d.zh||title,42))+'</text>'+edgeSvg+nodeSvg+'</svg>';
 }
 $('aiDeep62').onclick=async()=>{
   const btn=$('aiDeep62'),box=$('aiDeepBox62');
   if(!readingLocal.enabled()){box.hidden=false;box.innerHTML='<p class="warn">请先在「模型与隐私」启用本机模型或已验证的 API。</p>';return}
   btn.disabled=true;box.hidden=false;box.innerHTML='<p class="muted">正在调用 AI 抓取全文重要段落、核心观点与重要图表…</p>';
   try{
     const prompt='请作为医学科研精读助手，严格依据下方论文节选（不编造数据，关键数据后标注原段号），用简体中文分五点精炼总结：\n1. 核心研究问题\n2. 研究设计与方法\n3. 关键发现与重要数据\n4. 重要图表/指标要点\n5. 研究局限与实践启发\n\n'+samplePaper62();
     const res=await nativeRequest('analyze',{text:prompt});
     if(!connected())return;
     box.innerHTML='<div class="row split"><strong>✦ AI 全文深度精读</strong><button class="tiny" id="closeDeep62">收起</button></div><p style="margin-top:6px">'+esc(res)+'</p>';
     $('closeDeep62').onclick=()=>{box.hidden=true};
   }catch(e){box.innerHTML='<p class="warn">AI 深度精读失败：'+esc(e.message)+'</p>'}
   finally{btn.disabled=false}
 };
 $('aiDiagram62').onclick=async()=>{
   const btn=$('aiDiagram62'),box=$('diagramBox62');
   if(!readingLocal.enabled()){box.hidden=false;box.innerHTML='<p class="warn">请先在「模型与隐私」启用本机模型或已验证的 API。</p>';return}
   btn.disabled=true;box.hidden=false;box.innerHTML='<p class="muted">正在调用 AI 分析全文脉络并绘制示意图…</p>';
   try{
     const prompt='请严格依据下方论文节选，输出一个纯 JSON 对象（不要输出任何解释或代码块标记）用于绘制论文全文逻辑示意图，格式为：{"title":"示意图标题","nodes":[{"id":"n1","label":"简洁中文节点(<=16字)","stage":"background|method|result|conclusion"}],"edges":[{"from":"n1","to":"n2","label":"关系(<=8字)"}]}，节点 4-6 个，连线 3-6 条。\n\n'+samplePaper62();
     const raw=await nativeRequest('analyze',{text:prompt});
     if(!connected())return;
     let spec=null;
     const m=String(raw).match(/\{[\s\S]*\}/);
     if(m){try{spec=JSON.parse(m[0])}catch{}}
     if(!spec||!Array.isArray(spec.nodes)||!spec.nodes.length){
       spec={title:d.zh||title,nodes:rows.slice(0,4).map((r,i)=>({id:'n'+i,label:r.label+'：'+clip(r.text,18),stage:['background','method','result','conclusion'][i%4]})),
         edges:rows.slice(0,3).map((_,i)=>({from:'n'+i,to:'n'+(i+1),label:'推进'}))};
     }
     const svg=renderSchematic62(spec);
     box.innerHTML='<div class="row split"><strong>✦ AI 全文示意图</strong><div class="row"><button class="tiny" id="saveDiag62">导出 SVG</button><button class="tiny" id="closeDiag62">收起</button></div></div><div style="margin-top:8px">'+svg+'</div>';
     $('closeDiag62').onclick=()=>{box.hidden=true};
     $('saveDiag62').onclick=()=>{
       const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
       const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(d.zh||d.title||'paper').slice(0,30)+'-示意图.svg';a.click();
       setTimeout(()=>URL.revokeObjectURL(a.href),1500);
     };
   }catch(e){box.innerHTML='<p class="warn">AI 绘制示意图失败：'+esc(e.message)+'</p>'}
   finally{btn.disabled=false}
 };
 if(!rows.length){
   const words=d.parts.filter(p=>p.kind==='body').map(p=>p.text).join('').trim();
   $('points39').textContent=!words?'只有题录或片段，未读到正文。请先检查全文附件及读取权限。':
     words.length<100?'可读文字很少，可能是扫描件或文字层不完整。请打开 PDF 核对。':
     '未定位到可靠的摘要或带标题的研究段落。请在原文中核对结果和结论，或展开下方的 AI 选读。'
 }
 toggle.hidden=!rows.some(r=>desk.english(r.text));
 toggle.onclick=()=>{
   bilingual=!bilingual;toggle.textContent=bilingual?'只看译文':'中英对照';
   rowData.forEach(({source,el})=>source.hidden=!bilingual||source.textContent===el.textContent)
 };
 async function fill(){
   let failed=0,flagged=0,error='';
   panel.dataset.state='busy';
   const ai=$('ai');ai.disabled=true;
   for(const [i,t] of tasks.entries()){
     if(!connected())return;
     status.textContent='正在翻译 '+(i+1)+' / '+tasks.length+' · 可先看原文';
     try{
       const value=await readingLocal.translate(t.text,connected);
       if(!connected()||!value)return;
       if(!readingVerify(t.text,value)){flagged++;continue}else{
         if(t.flag)t.flag.textContent='';
         if(t.source)t.source.hidden=!bilingual;
         if(!t.label){d.zh=value;const row=desk.all.find(r=>r.id===d.id);if(row)row.zh=value}
       }
       t.el.textContent=value
     }catch(e){failed++;error=e.message;if(t.flag)t.flag.textContent=e.message;if(remoteTask57(config,'translation')||!readingLocal.enabled())break}
   }
   if(!connected())return;
   ai.disabled=!d.parts.some(p=>p.kind!=='note');
   panel.dataset.state=failed?'error':flagged?'review':'ready';
   status.textContent=failed?'部分内容保留原文 · '+error:flagged?'译文需核对 · 请以原文数字为准':rows.length?(tasks.length?'译文 · ':'')+'按原文摘录，点段号核对':'';
   if(failed)status.append(desk.button('重试翻译',fill))
 }
 if(remoteTask57(config,'translation')&&tasks.length){panel.dataset.state='ready';status.replaceChildren(desk.button('翻译要点 · API',fill))}else fill()
}
function readingParagraph(line,p){
 const source=active;
 const add=desk.button('加入语料',async()=>{await lab47.clip(source,p.text,p.label);add.textContent='已加入';add.disabled=true});
 add.className='tiny';line.querySelector('p').before(add);
 if(!desk.english(p.text))return;
 const trans=desk.button('翻译本段',async()=>{
   if(result.textContent&&!result.dataset.fail){
     result.hidden=!result.hidden;trans.textContent=result.hidden?'显示译文':'收起译文';return
   }
   result.hidden=false;trans.disabled=true;trans.textContent='翻译中…';
   try{
     const text=readingClean(p.text);
     const value=await readingLocal.translate(text,()=>line.isConnected);
     if(!line.isConnected)return;
     result.textContent=(readingVerify(text,value)?'':'数字或符号有差异，请核对原文。\n')+value;
     delete result.dataset.fail;trans.textContent='收起译文'
   }catch(e){result.dataset.fail='1';result.textContent=e.message;trans.textContent='重新翻译'}
   finally{trans.disabled=false}
 });
 trans.className='tiny';const result=document.createElement('p');result.className='source39';result.hidden=true;
 line.querySelector('p').before(trans);line.append(result);
 if(typeof bilingual48!=='undefined')bilingual48.watch(line,()=>{if(!result.textContent&&!trans.disabled)trans.click()})
}
