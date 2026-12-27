'use strict'
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const api=vm.runInNewContext(['reading','research','unified','overview'].map(n=>fs.readFileSync('study/'+n+'.js','utf8')).join('\n')+'\n;({paperVerdict,screenPapers,readingBrief,readingBody,studySentences})')
let fails=0,n=0
function test(label,fn) {
 n++
 try{fn()}catch{console.error('failed',label);fails++}
}
const forms=['教研室会议纪要（附录）.pdf','会议签到表.pdf','Application Form for Graduate Study','Student Attendance Sheet','2026年论文开题报告表','Minutes of the Meeting','研究生答辩分组表','科研经费报销单','本科毕业论文格式模板','Instructions for Authors']
for(const title of forms)test(title,()=>assert.notEqual(api.paperVerdict({title,sample:'Abstract: Results: 9. Methods: X. Keywords: health',doi:'10.12345/a'}),true))
for(const title of ['A randomized trial of treatment schedules','运动处方对患者睡眠的影响','Self-reported disability: a network meta-analysis','Effects of class schedules on sleep','Effects of CV risk factors on gait','Neuromodulation for stroke rehabilitation']){
 test(title,()=>assert.equal(api.paperVerdict({title,type:'journalArticle',abstract:'Participants completed the application form. Results: no difference.'}),true))
}
test('weak table headings',()=>assert.notEqual(api.paperVerdict({title:'scan.pdf',sample:'Contents\nIntroduction 1\nMethods 8\nResults 10\nConclusion 22'}),true))
test('masked filename',()=>assert.notEqual(api.paperVerdict({title:'试验设计',fileLabel:'科研项目申请书.pdf',type:'journalArticle'}),true))
test('manual overrides',()=>{
 const {accepted,hidden}=api.screenPapers([{id:'a',title:forms[0]},{id:'b',type:'journalArticle'}],{a:{paper41:'include'},b:{paper41:'exclude'}})
 assert.equal(accepted[0].id,'a');assert.equal(hidden[0].kind,'已排除')
})
const items=[
 ['metadata', ['Author A¹, Author B²','¹ Department of Health, Example University','Contact: contributors@project.invalid','Abstract: Objective: Assess function. Methods: We enrolled 34 participants. Results: MD −0.23. Conclusions: Uncertain. Funding: X.'],4,'−0.23','3'],
 ['zh', ['作者单位：示例医院。通信作者：示例 摘要 目的：探讨效果。方法：纳入52例。结果：未见差异。结论：尚需验证。参考文献：示例'],4,'未见差异','0'],
 ['merged', ['Abstract\nMethods\nWe enrolled 24 participants.\nResults\nNo improvement.\nConclusions\nUncertain.\nKeywords: example'],3,'No improvement','0'],
 ['cohort', ['Abstract: Methods: Patients received treatment at the university hospital. Results: 45 patients were included. Conclusion: No difference.'],3,'45 patients','0'],
 ['chunk', ['Title and authors','Abstract: Objective: Assess change. Methods: We enrolled 30 participants.','Results: Changes were −2.0 to','−0.4 units. Conclusion: Unclear.\nConflicts of Interest: example'],4,'−0.4 units','2,3'],
 ['late', ['Paper title','Example Research Group','¹ Department of Rehabilitation','Corresponding author: example','Contact contributors@project.invalid','【摘要】目的：验证。方法：纳入32例。结果：未见改善。结论：需进一步研究。关键词：示例'],4,'未见改善','5']
]
for(const [name,strings,count,value,ref] of items){
 const parts=strings.map(text=>({kind:'body',text})),before=JSON.stringify(parts)
 const {rows}=api.readingBrief({parts})
 test(name+' count',()=>assert.equal(rows.length,count))
 test(name+' refs',()=>{const r=rows.find(x=>x.label==='主要结果');assert(r.text.includes(value));assert.equal(r.refs.join(),ref)})
 test(name+' clean',()=>assert(!/示例|Department of|Research Group|Funding:|@|conflicts of interest|Contact:|通讯作者|作者单位|通信作者|Example/i.test(JSON.stringify(rows)+JSON.stringify(api.studySentences(parts)))))
 test(name+' raw',()=>assert.equal(JSON.stringify(parts),before))
}
test('notes',()=>assert.equal(api.readingBrief({parts:[{kind:'note',text:'Abstract: Results: invalid.'}]}).rows.length,0))
test('unverified',()=>assert.equal(api.readingBrief({parts:[{kind:'body',text:'No headings. Unknown passage.'}]}).rows.length,0))
console.log('independent',n,'failed',fails)
process.exitCode=fails?1:0

const {graphLens43,readingOrder43}=vm.runInNewContext(fs.readFileSync('study/overview.js','utf8')+'\n;({graphLens43,readingOrder43})')
const edges=[{i:1,j:2,why:[{type:'topic',label:'A',weight:2},{type:'doi',label:'B',weight:9,from:2,to:1}]},
 {i:2,j:3,why:[{type:'co',weight:1},{type:'shared',weight:5}]},
 {i:3,j:4,why:[{type:'manual',weight:7},{type:'related',weight:6}]}]
const original=JSON.stringify(edges)
const lens=graphLens43(edges,'doi')
assert.equal(lens.options.map(o=>o.count).join(), '3,3,1,1')
assert.equal(lens.edges.length,1)
assert.equal(lens.edges[0].why.length,1)
assert.equal(lens.edges[0].why[0].from,2)
assert.equal(lens.edges[0].weight,9)
assert.equal(graphLens43(edges,'topic').edges[0].strong,false)
assert.equal(graphLens43(edges,'trace').edges[2].weight,13)
assert.equal(JSON.stringify(edges),original)
const rows=[{label:'研究方法',refs:[1]},{label:'作者结论',refs:[3]},{label:'主要结果',refs:[2]}]
assert.equal(readingOrder43(rows,'findings').map(r=>r.refs[0]).join(),'2,3,1')
assert.equal(readingOrder43(rows,'source').map(r=>r.refs[0]).join(),'1,3,2')
console.log('PASS independent graph relationship isolation and source ordering')
assert.equal(api.paperVerdict({title:'Notes',sample:'We changed methods and discussed the results.'}),null)
assert.equal(api.paperVerdict({title:'课程表对睡眠质量的影响',type:'journalArticle'}),true)
assert.equal(api.readingBrief({parts:[{text:'Some meeting or file information.',kind:'abstract',label:'目录片段'}]}).rows.length,0)
const multi=[{kind:'abstract',text:'Methods: 18 enrolled. Results: stable.'},{kind:'body',text:'Abstract: This copy must not displace the indexed abstract.'}]
assert.equal(api.readingBrief({parts:multi}).rows[0].refs.join(','),'0')

assert.equal(api.readingBody('Results: Patients received funding for transport.'),'Results: Patients received funding for transport.')
assert.equal(api.readingBody('Results: Differences were small. Correspondence to: Editor'),'Results: Differences were small.')
assert.equal(api.readingBody('IL6, IL10 and CD4 were measured.'),'IL6, IL10 and CD4 were measured.')
assert.equal(api.readingBody('Methods: We used correspondence analysis.'),'Methods: We used correspondence analysis.')
assert.equal(api.readingBody('Methods: Observed values were −1.5 and .35.'),'Methods: Observed values were −1.5 and .35.')
