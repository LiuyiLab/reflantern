const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const src=['core','research','review','trace','synthesis'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n')
const {A,srSheets,srMove}=vm.runInNewContext(src+'\n;({A:traceA,srSheets,srMove})',{crypto,TextEncoder,Blob})
const demo=JSON.parse(fs.readFileSync(process.argv[2]||'tests/research/a.json'))
function setup(d){
 let p={...d.project,protocol:d.project.question,events:[],outline56:d.claims.map(c=>c.text).join('\n'),rows:d.reports.map(r=>({id:r.id,title:r.title,ids:[r.id],note:'PRIVATE',stage:r.stage}))}
 for(const h of d.hypotheses)p=A.put(p,'hypotheses',h)
 for(const e of d.results){
  const r=d.reports.find(r=>r.id===e.report)
  p=A.put(p,'results',{...e,source:'PDF',page:r.page,quote:r.quote,digest:r.attachment,design:r.design,table:r.table,located:true})
 }
 for(const j of d.judgments)p=A.put(p,'judgments',j)
 for(const c of d.claims)p=A.bind(p,c.id,p.outline56.indexOf(c.text),c.text,c.results)
 for(const c of d.claims)p=A.confirm(p,c.id)
 return JSON.parse(JSON.stringify(p))
}
for(const variant of [false,true]){
 let d=structuredClone(demo)
 if(variant){d.project.id='Other';d.claims.reverse();d.reports.reverse();d.results.reverse();for(const r of d.reports)r.page+=4;for(const c of d.claims)c.text='观察：'+c.text}
 const run=(n,test)=>{const p=setup(d);test(p);console.log('A'+String(n).padStart(2,'0'),d.project.id,'PASS')}
 const pending=p=>Array.from(p.trace.claims.filter(c=>!c.confirmed),c=>c.id).sort()
 run(1,p=>{delete p.trace;let old=JSON.stringify(p);A.read(p);assert.equal(srSheets(p,new Map()).length,5);assert.equal(old,JSON.stringify(p))})
 run(2,p=>{assert.deepEqual(p.trace.judgments.map(j=>j.reason),d.judgments.map(j=>j.reason));const q=A.put(p,'hypotheses',{id:'H1',text:'新含义'});assert.equal(q.trace.judgments.filter(j=>j.stale).length,2);assert.throws(()=>A.put(p,'judgments',{...d.judgments[0],reason:''}))})
 run(3,p=>{assert.equal(A.uses(p,'E02')[0].id,'C2');const line=A.rows(p).find(r=>r.includes('E02')).join(' ');for(const t of ['乙报告','年龄','96','0.28'])assert(line.includes(t))})
 run(4,p=>{assert.equal(A.get(p,'results','E02').page,variant?11:7);assert.deepEqual(pending(A.invalidate(p,['E02'],'失联',true)),['C2'])})
 run(5,p=>{const c=A.get(p,'claims','C1'),s='提高膝伸肌力能够加快步速。';let q=A.sync(p,{...p,outline56:p.outline56.replace(c.text,s)});assert.deepEqual(pending(q),['C1']);assert(A.warning(q,A.get(q,'claims','C1')).includes('干预'));q=A.sync(q,{...q,outline56:p.outline56});assert.deepEqual(pending(q),['C1']);assert.deepEqual(pending(A.confirm(q,'C1')),[])})
 const step=(p,to)=>A.sync(p,srMove(p,['R1'],to,'原因'))
 run(6,p=>{let q=step(step(p,'full'),'exclude');assert.deepEqual(pending(q),['C1']);assert.throws(()=>A.confirm(q,'C1'));q=step(step(q,'full'),'include');assert.deepEqual(pending(q),['C1']);assert.equal(q.outline56,p.outline56);assert(q.trace.history.length)})
 run(7,p=>{p=A.sync(p,{...p,outline56:p.outline56+'\n图注\n复句'});for(const t of ['图注','复句'])p=A.bind(p,t,p.outline56.indexOf(t),t,t==='图注'?['E01']:['E01','E02']);assert.equal(A.uses(p,'E01').length,3);assert.equal(A.uses(p,'E02').length,2);assert.deepEqual(pending(step(p,'full')),['C1','图注','复句'].sort());const c=A.get(p,'claims','C1');assert(A.get(A.sync(p,{...p,outline56:p.outline56+c.text}),'claims','C1').detached)})
 run(8,p=>{assert.throws(()=>A.sync(p,{...p,id:'other'}));assert.throws(()=>A.bind(p,'X',0,'错位',['E01']));assert.throws(()=>A.put(p,'results',{id:'R',report:'missing'}))})
 run(9,p=>{const s=JSON.stringify(A.rows(step(p,'full')));assert(!s.includes('PRIVATE'));assert(s.includes('待复核'));assert(s.includes('表 2'));assert.equal(srSheets(p,new Map()).length,5)})
 run(10,p=>{const q=JSON.parse(JSON.stringify(p));delete q.trace;assert.deepEqual(srSheets(p,new Map()),srSheets(q,new Map()));assert.equal(p.trace.schema,1)})
}
for(const example of demo.independentCases){
 const p=setup(demo),c=A.get(p,'claims','C1')
 const change=example.action.startsWith('将')?A.sync(p,{...p,outline56:p.outline56.replace(c.text,example.action.split('改为')[1])}):
   example.action.includes('附件')?A.invalidate(p,['E02'],'定位需重新核对',true):
   (example.action.includes('恢复')?['full','exclude','full','include']:['full','exclude']).reduce((s,to)=>A.sync(s,srMove(s,['R1'],to,'测试')),p)
 assert.deepEqual(Array.from(change.trace.claims.filter(c=>!c.confirmed),c=>c.id),example.flagged)
 for(const id of example.preserve)assert.deepEqual(JSON.stringify(A.get(change,'claims',id)),JSON.stringify({...A.get(p,'claims',id),start:change.outline56.indexOf(A.get(p,'claims',id).text)}))
}
console.log('PASS four independent cases')
