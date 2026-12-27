'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const api=vm.runInNewContext(fs.readFileSync('study/reading.js','utf8')+'\n;({readingClean,readingDesign,readingBrief,readingVerify,readingTranslatePart})');
const article={title:'Treatment comparisons: a Network Meta-Analysis',parts:[
 {text:'Academic Editors: Example. Published: 2019. Received: xxx',kind:'body'},
 {text:'Correspondence: journal. Abstract\nBackground/Objectives: Compare outcomes. Methods: We reviewed eight randomized',kind:'body'},
 {text:'controlled trials. Results: MD −0.32, 95% CI −0.56 to −0.08. Conclusions: Interpret with',kind:'body'},
 {text:'caution.\nKeywords: walking, pain\n1. Introduction\nDo not show.',kind:'body'}]};
let b=api.readingBrief(article);
assert.equal(b.design,'网状 Meta 分析');
assert.equal(b.rows.length,4);
assert.equal(b.rows.find(r=>r.label==='作者结论').text,'Interpret with caution.');
assert.equal(b.rows.find(r=>r.label==='主要结果').text,'MD −0.32, 95% CI −0.56 to −0.08.');
assert.equal(b.rows.find(r=>r.label==='研究方法').refs.join(','),'1,2');
assert(!/Academic|Editors|Introduction|Keywords/.test(JSON.stringify(b)));
assert.equal(api.readingBrief({parts:[{text:'Abstract: my note',kind:'note'}]}).rows.length,0);
assert.equal(api.readingClean('improve-\nment in non-\nspecific pain'),'improvement in non-specific pain');
assert(api.readingVerify('MD −0.32, 95% CI','MD −0.32，95% 置信区间'));
assert(!api.readingVerify('MD −0.32, 95% CI','MD 0.32，95% 置信区间'));
console.log('PASS review type, structured source ranges, exclusion of metadata and notes, signed numeric checks');
assert(api.readingVerify('Forty-five trials on 12–13 March 2020','45 项试验，2020年3月12日至13日'));
assert(!api.readingVerify('Forty-five trials on 12–13 March 2020','46 项试验，2020年3月12日至13日'));
assert(api.readingVerify('Aged 18–70 on 11 March 2020','截至 2020 年 3 月 11 日，年龄 18–70 岁'));
assert(!api.readingVerify('Aged 18–70 on 11 March 2020','截至 2020 年 3 月 12 日，年龄 18–70 岁'));
assert(!api.readingVerify('group 2 vs 9','组 9 对 2'));
assert.equal(api.readingBrief({title:'Review',parts:[],abstract:'Methods: Data. Results: Abstract only.'}).rows[0].refs.length,0);
assert.equal(api.readingBrief({parts:[{text:'Abstract: \nSample. Keywords: A.'}]}).rows[0].text,'Sample.');
assert.equal(api.readingBrief({parts:[{text:'Previous papers. Correspondence: none.'}]}).rows.length,0);
(async()=>{
 const fixed=await api.readingTranslatePart('Rate 50%', async x=>x.includes('⟦')?'比率 ⟦N1⟧':'比率 55%');
 assert.equal(fixed,'比率 50%');
 await assert.rejects(api.readingTranslatePart('Trial 10%',async()=> '试验 19%'));
 console.log('PASS retry and fail closed on numeric mismatch')
})().catch(e=>{console.error(e);process.exitCode=1});

// The Mac bridge receives record IDs, never paths supplied by a PDF or web page.
(async()=>{
 const ops=[];
 const d={id:'z:ABCDEFGH',key:'ABCDEFGH',type:'journalArticle',ids:['z:ABCDEFGH','local'],title:'Study'};
 const data={window:{webkit:{messageHandlers:{study:{}}}},list:[d],results(){},msg(){},
   run:(_,fn)=>fn(),zget(){},pages:async()=>['ABCDEFGH','OTHER123'].map((parentItem,i)=>({
     key:i?'IGNORE01':'ATTACH12',data:{itemType:'attachment',contentType:'application/pdf',parentItem}})),
   nativeRequest:async(op,arg)=>{
     ops.push([op,arg]);
     return op==='deskLoad'?{local:{star:true,rate:4}}:true
   }};
 const desk=vm.runInNewContext(fs.readFileSync('study/desk.js','utf8')+'\n;desk',data);
 assert(desk.canPDF(d));
 assert(desk.canPDF({title:'A.PDF'}));
 assert(!desk.canPDF({title:'file.docx'}));
 await desk.pdf(d);
 assert.equal(ops.length,2);
 assert.equal(ops[0][0],'pdfReader');
 assert.deepEqual(JSON.parse(JSON.stringify(ops[0][1])),{ids:d.ids,attachments:['ATTACH12'],title:d.title});
 assert.equal(ops[1][0],'deskLoad');
 assert(d.star&&d.rate===4);
 data.window.webkit=null;
 assert(!desk.canPDF(d));
 console.log('PASS Mac PDF availability, attachment scope, merged rating and favorites')
})().catch(e=>{console.error(e);process.exitCode=1});
