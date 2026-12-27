'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const api=vm.runInNewContext(['reading','research','unified'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n')+'\n;({paperVerdict,screenPapers,readingBrief,studySentences,readingBody})');
const reject=['学位论文抽检名单.pdf','答辩及学位评定工作安排的通知.pdf','关于发表文章规定（新版）.pdf','学位申请表','关于论文送审工作的通知'];
for(const title of reject)assert.equal(api.paperVerdict({title,sample:'硕士学位论文 摘要 关键词',paperType:'pdf'}),false,title);
assert.equal(api.paperVerdict({title:'001.pdf',sample:'序号 培养单位 学号 学生 导师 论文'}),false);
assert.equal(api.paperVerdict({title:'001.pdf',paperType:'pdf',sample:'学位论文'}),null);
const good=[{title:'Manual therapy and test performance',type:'journalArticle',key:'ABC'},{title:'博士学位论文',sample:'摘 要 这里是研究内容。关键 词：手法'},{title:'试验',sample:'Abstract Background: A. Methods: B. Results: C.'}];
for(const d of good)assert.equal(api.paperVerdict(d),true,d.title);
const records=[{...good[0],id:'a'}, {id:'b',title:reject[0]}];
assert.equal(api.screenPapers(records,{}).accepted.length,1);
assert.equal(api.screenPapers(records,{a:{paper41:'exclude'}}).accepted.length,0);
assert.equal(api.screenPapers(records,{b:{paper41:'include'}}).accepted.length,2);
const parts=['A study of patients\nJohn Smith, MD, Jane Doe, PhD\n1 Department of Medicine, Example University','Correspondence: Dr A\nAbstract: Background: Functional recovery. Methods: We recruited 32 participants.','Results: No difference. Conclusion: Larger studies are needed.\nAuthor affiliations: Example University'].map(text=>({text,kind:'body'}));
const brief=api.readingBrief({parts});
assert.equal(brief.rows.length,4);
assert.deepEqual(Array.from(brief.rows[0].refs),[1]);
for(const data of [brief,api.studySentences(parts)]) {
 const s=JSON.stringify(data);
 assert(!/University|Smith|Doe|Correspondence|Dr A/.test(s));
 assert(s.includes('32 participants'));
}
const chinese='张某，刘某\n作者单位：某某医院康复科\n【摘要】目的：比较研究。方法：纳入20例。结果：无差异。结论：待验证。关键词：测试';
const b=api.readingBrief({parts:[{text:chinese,kind:'body'}]});
assert.equal(b.rows.length,4);assert(!JSON.stringify(b).includes('医院'));assert(JSON.stringify(b).includes('20例'));
assert(api.readingBody('Methods: Patients were recruited from the university hospital.').includes('hospital'));
console.log('PASS administrative records, uncertain files, override and restore, bilingual authors, affiliations, linked paragraph offsets');

const fixture={id:'ref',type:'journalArticle',title:'A study',abstract:'Methods: First. Results: Second.\nAuthor affiliations: University'};
const model=vm.runInNewContext(['reading','research','network','desk','unified'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n')+'\n;const paths=new Map();({desk,visibleLiterature,source46})');
model.desk.state={ref:{source:fixture.title,originalAbstract:fixture.abstract,zhAbs:'已有译文'}};
const view=model.visibleLiterature([fixture]);
assert.equal(view[0].abstract,fixture.abstract);
assert.equal(view[0].zhAbs,'已有译文');
console.log('PASS source abstract unchanged for existing translations');

const link46=model.source46, identifier46='10.1234/Ab(C):Q+3';
assert.equal(link46('https://article.example/{doi}',identifier46),'https://article.example/10.1234/Ab%28C%29%3AQ%2B3');
assert.equal(link46('https://library.example/query?id={doi}',identifier46),'https://library.example/query?id=10.1234%2FAb%28C%29%3AQ%2B3');
for(const v of ['https://127.0.0.1/{doi}','https://a.local/{doi}','https://a.example/%20{doi}','https://a.example/{doi}/{doi}','https://a.example/../{doi}','https://a.example:443/{doi}','http://a.example/{doi}',null]){
 assert.equal(link46(v,identifier46),'')
}
for(const v of ['10.1234/../x','10.1234/a?code=secret','10.1234/new\nline',null,{}])assert.equal(link46('https://read.example/{doi}',v),'');
console.log('PASS editable DOI providers, path and query isolation');

{
 const {deskIndex,screenPapers}=vm.runInNewContext(['unified','desk'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n')+'\n;({deskIndex,screenPapers})',{vocabulary:[]});
 const forms=['毕业论文撰写及排版要求','会议报名通知','目录 (2).pdf','01 封面.pdf','Table of Contents','Back cover','补充材料1','项目申报书','Editorial board','图书在版编目','Contents Vol. 21','Front matter (2024)'];
 const seed=forms.map((title,id)=>({title,id:String(id),doi:'10.1234/t'+id,type:'journalArticle'}));
 assert.equal(screenPapers(seed,{}).accepted.length,0);
 assert.equal(screenPapers(seed,{0:{paper41:'include'}}).accepted.length,1);
 const thesis={id:'th',title:'脑损伤与随访',sample:'硕士学位论文 申请学位级别 指导教师 研究方向 '+'本研究对试验组进行随访。'.repeat(20)};
 assert.equal(api.paperVerdict(thesis),true);
 assert.equal(api.paperVerdict({...thesis,title:'学位论文撰写及排版要求'}),false);
 const cases=[['帕金森病的康复','神经康复'],['Dysphagia care','吞咽康复'],['Functional MRI study','神经影像'],['高血压诊疗指南','指南与共识'],['Effects of brain injury','神经康复'],['人工智能在医疗中的应用','人工智能'],['Epidemiology: a systematic review','综述与证据'],['Obscure title','待核对'],['A case report of a rare syndrome','临床研究']];
 const rows=cases.map(([title],i)=>({title,id:'m'+i}));
 rows.push({id:'thin',title:'001.pdf',sample:'Journal of Medicine. doi:10.1234/X',doi:'10.1234/X'}, {id:'thin2',title:'002.pdf',abstract:'Results: Clinical data on spasticity.'});
 const got=deskIndex(rows,new Map,{sorted:true});
 cases.forEach(([,cat],i)=>assert.equal(got[i].category,cat));
 assert(got.at(-2).graphSkip50&&!got.at(-1).graphSkip50);
 assert.equal(got.at(-1).category,'神经康复');
 for(const v of [{manual:'我的分类'},{paper41:'include'},{star:true}])assert(!deskIndex(rows,new Map,{sorted:true,thin:v}).at(-2).graphSkip50);
 console.log('PASS screening supplements, thesis vs forms, topic fallback, graph-only omissions and manual overrides');
}
