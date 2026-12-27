'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const rows=[{title:'Gait after stroke',abstract:'Gait after stroke. Example A.'},
 {title:'卒中步态变化',sample:'方法与结果：步态。'}, {title:'Diabetes study',sample:'Private entry 012345'}];
let online=false,calls=0;
const elements={idea:{value:'脑卒中与步态'},askIdea:{},clues:{},ideaNote:{append(){}}};
const context={
 $:id=>elements[id],document:{body:{classList:{add(){}}}},working:false,
 desk:{all:rows,button(){}},
 nativeRequest:async(op)=>{
   if(op==='discovery')return {online};
   assert.equal(op,'supplement');calls++;return {topics:['stroke','gait'],added:[]}
 }
};
const {oneDesk,ideaHints,ideaRank}=vm.runInNewContext(['ideas','unified'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n;')+'\n;({oneDesk,ideaHints,ideaRank})',context);
oneDesk.display=()=>{};
(async()=>{
 const suggestions=ideaHints(rows);
 assert.match(suggestions[0],/脑卒中与步态/);
 assert(!suggestions.join('').includes('012345'));
 assert.equal(ideaRank(rows,suggestions[0]).length,2);
 assert.equal(ideaRank(rows,'diabetes')[0].row,rows[2]);
 assert.equal(ideaRank(rows,'').length,0);
 await oneDesk.send();assert.equal(calls,0);
 online=true;await oneDesk.send();assert.equal(calls,1);
 rows.push({title:'Stroke and gait',sample:'Study of gait after stroke'});
 await oneDesk.send();assert.equal(calls,1);
 console.log('PASS bilingual hints, extract matching, local only, opt-in supplement and sufficient evidence');
})().catch(e=>{console.error(e);process.exitCode=1});

{
 const {question44,paperID44}=vm.runInNewContext(['ideas','desk'].map(k=>fs.readFileSync('study/'+k+'.js','utf8').split('const desk={')[0]).join('\n')+'\n;({question44,paperID44})')
 const rows=Array.from({length:10},(_,i)=>({row:{id:'hidden'+i,doi:'10.1234/hidden'+i,title:'题名 '+i},snippet:'阅读片段\n[1] '+i}))
 rows[1].row.doi=' 10.1234/HIDDEN0 '
 rows[2].row.title=' 题名   0 '
 const old=JSON.stringify(rows),got=question44('本机问题',rows)
 assert.equal(got.sources.length,5)
 assert.equal(got.sources[1],rows[3])
 assert.ok(got.prompt.includes('[5]')&&!got.prompt.includes('hidden')&&!got.prompt.includes('片段\n[1]'))
 assert.equal(JSON.stringify(rows),old)
 assert.equal(question44('问题',[{row:{title:'无正文'},snippet:''}]).prompt,'')
 assert.equal(question44('a'.repeat(1501),rows).prompt,'')
 assert.ok(Array.from(question44('问'.repeat(1500),rows.map(h=>({...h,snippet:'"'.repeat(500)}))).prompt).length<4900)
 assert.equal(paperID44(' https://doi.org/10.5555/Test+4 '),'10.5555/Test+4')
 assert.equal(paperID44('pmc1234'),'PMC1234')
 for(const s of ['PMC01','10.1234/../a','file:///tmp/test','note 10.5555/title','PMC123?file=1','10.1000/my file',''])assert.equal(paperID44(s),'')
 console.log('PASS question source bounds, deduplication, identifier validation')
}
{
 const {interests47,lab47}=vm.runInNewContext(['ideas','unified'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n;')+'\n;({interests47,lab47})',{desk:context.desk})
 const scored=interests47([{id:'a',topics:['运动','运动','未分类','x@abc'],seconds:9999,star:true,rate:5},{id:'a',topics:['步态']},{id:'b',topics:['步态']}])
 assert.equal(scored.length,2);assert.equal(scored[0].score,16);assert.equal(scored[1].score,1)
 context.desk.state={metrics47:lab47.parse('1234-567x,2024,7.4,Q2\n1234-567X,2022,3')}
 assert.equal(lab47.metric({issn:'1234567X'}),'IF 7.4 (2024) · Q2')
 assert.equal(lab47.metric({cited:'222'}),'IF —')
 for(const s of ['J,2021,abc','__proto__,2022,4','J,2021,1,Q5'])assert.throws(()=>lab47.parse(s))
 console.log('PASS reading preference deduplication and IF source, year and missing values')
}
{
 const {groups48,evidence48}=vm.runInNewContext(fs.readFileSync('study/unified.js','utf8')+'\n;({groups48,evidence48})',{readingBody:x=>x,deskAbstract:()=>''})
 const mk=(id,x={})=>Object.freeze({id,digest:'bc'.repeat(32),bytes:480,protected:false,doi:'same',...x})
 const docs=Object.freeze([mk('A'),mk('Z',{protected:true}),mk('U',{notes:2,star:true}),mk('C',{bytes:481}),mk('T',{digest:'00'.repeat(32)})])
 assert.equal(JSON.stringify(groups48(docs)),JSON.stringify([{keep:'Z',copies:['A','U'],retained:[],bytes:480}]))
 assert.equal(groups48([mk('m',{star:true}),mk('a',{notes:1})])[0].keep,'a')
 assert.equal(groups48([mk('v'),mk('v')]).length,0)
 assert.equal(groups48([mk('f',{protected:true}),mk('d',{protected:true})])[0].copies.length,0)
 const d={title:'Long term effects of guided exercise on the recovery of movement in older study participants',authors:'Alex Example'}
 assert.equal(evidence48(d,'cise on the recovery of movement in older study participants\nAlex Example',true),'')
 assert.equal(evidence48(d,'University of Study\nAlex Example',true),'')
 assert.ok(evidence48(d,'Results: The exercise group increased activity by 14 percent.',true).includes('14'))
 console.log('PASS private-safe duplicate plan, version mismatch, clipped title and author suppression')
}
{
 const {versions49}=vm.runInNewContext(fs.readFileSync('study/unified.js','utf8')+'\n;({versions49})',{})
 const v=(id,doi,stage='',n=0)=>Object.freeze({id,doi,stage,notes:n,title:'A new synthetic library document',bytes:92,digest:'a'.repeat(64)})
 const s=[v('a','doi:10.1234/xy','',5),{...v('c','https://doi.org/10.1234/XY','published'),digest:'b'.repeat(64)},v('z','10.1234/another')]
 assert.equal(JSON.stringify(versions49(s)),JSON.stringify([{best:'c',others:['a'],reason:'doi'}]))
 assert.equal(versions49([v('a',''),v('b','')]).length,0)
 assert.equal(versions49([{...v('a',''),bytes:43},v('b','','',4)])[0].best,'b')
 assert.equal(versions49([v('a','10.9999/a'),{...v('b','10.9999/b'),digest:''}]).length,0)
 console.log('PASS version review, different DOIs, exact copies and preference')
}
