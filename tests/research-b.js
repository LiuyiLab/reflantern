// Synthetic fixture adapter. Read the supplied expectations only after exercising the product.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const source=['core','research','trace','review','synthesis'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n')
const {A,B,srMove,srSheets,workbook}=vm.runInNewContext(source+'\n;({A:traceA,B:reviewB,srMove,srSheets,workbook})',{crypto,TextEncoder,Blob,TextDecoder,console})
let nativeMove
const dir=process.argv[2]||'out/research-spec/Research-B',out=process.argv[3]||'out'
const d=JSON.parse(fs.readFileSync(dir+'/demo.json')),actual={}
const row=id=>({id,ids:[id],title:'='+id,stage:d.reports[id]?.[1]==='include'?'include':'todo',study:d.reports[id]?.[0]||'',note:'',reason:''})
const clone=x=>JSON.parse(JSON.stringify(x))
function fixture(before=false){
 const p={id:d.project,name:'demo',protocol:'question',rows:(before?d.batch.before:Object.keys(d.reports)).map(row),events:[],outline56:d.word.order.map(id=>d.claims[id]).join('\n')}
 const t=p.trace=A.read(p)
 t.results=Object.entries(d.results).map(([id,arr])=>({id,version:1,source:'PDF',digest:'old',located:true,...Object.fromEntries(d.resultFields.map((f,i)=>[f,arr[i]]))}))
 t.hypotheses=Object.entries(d.hypotheses).map(([id,text])=>({id,text,version:1}))
 t.judgments=Object.entries(d.depends).filter(([k])=>k.startsWith('J')).map(([id,[hypothesis,result]])=>({id,hypothesis,result,hv:1,ev:1,version:1,reason:'依据',role:id==='J2'?'间接或背景':'支持'}))
 t.quality=Object.entries(d.quality).map(([id,text])=>({id,text,version:1}))
 t.syntheses=[{id:'SYN',refs:d.depends.SYN,version:1,groups:['S1','S2']}]
 const leaves=id=>t.results.some(e=>e.id===id)?[id]:(d.depends[id]||[]).flatMap(leaves)
 t.claims=d.word.order.map(id=>({id,version:1,text:d.claims[id],start:p.outline56.indexOf(d.claims[id]),results:leaves(id),refs:d.depends[id],confirmed:true}))
 return p
}
const pending=p=>Array.from(p.trace.claims.filter(x=>!x.confirmed),x=>x.id).sort()
const state=p=>({review:pending(p),preserved:p.trace.claims.filter(x=>x.confirmed).map(x=>x.id).sort()})
function test(id,run){const p=fixture(id==='B01'),s=JSON.stringify(p);const result=run(p);assert.equal(JSON.stringify(p),s);if(result)actual[id]=clone(result);console.log(id,'PASS',JSON.stringify(result||{}))}
test('B01',p=>{
 const x=B.preview(p,d.batch.incoming.map(row),'rule','query');assert.equal(p.trace.revision,0)
 const q=B.merge(p,x);assert.equal(B.merge(q,x),q);assert.equal(q.trace.revision,1)
 const {included,studies,results}=B.count(q)
 return {added:q.trace.batches[0].added,reports:q.rows.length,included,studies,results}
})
test('B02',p=>{
 const q=B.group(p,['R1','R2'],'S1','注册号一致')
 assert.equal(B.count(q).studies,2);assert.deepEqual(clone(q.trace.results.slice(0,2).map(e=>e.n)),[80,73])
 q.trace.results.push({...q.trace.results[0],id:'copy'})
 const r=B.primary(q,'E1',['copy'],'优先原报');assert.equal(B.count(r).results,3);assert.equal(r.trace.results.length,4)
})
test('B03',p=>{
 const q=B.group(p,['R2'],'','拆分');assert(q.trace.syntheses[0].reasons.length)
 assert.equal(B.group(q,['R2'],'S1','恢复').rows[1].study,'S1')
 return B.count(q)
})
test('B04',p=>{const q=clone(B.overlap(p,'S2','S1','队列相近'));q.rows.reverse();assert.equal(B.count(q).studies,2);assert.equal(q.trace.overlaps[0].reason,'队列相近');assert(!('n' in B.count(q)))})

test('B05',p=>{
 let q=B.capture(p,'E1',{report:'R1',source:'PDF',digest:'old',quote:'原句',page:5,note:'n1',translation:'translation'},'结果表')
 for(const via of ['精读','语料','PDF','矩阵'])assert.equal(B.candidates(q,'R1','原句',via)[0].id,'E1')
 assert.equal(B.capture(q,'E1',{report:'R1',source:'PDF',digest:'old',quote:'原句',page:5,note:'n1'},'结果表'),q)
 q=B.capture(q,'E1',{report:'R1',quote:'方法',source:'精读'},'方法段')
 assert.equal(A.get(q,'results','E1').locations.length,2)
 const next=A.put(q,'results',{report:'R1',outcome:'另一结局',quote:'原句'});assert.equal(B.candidates(next,'R1','原句').length,2)
})
test('B06',p=>{
 assert.equal(B.source(p,'R1','old','移动'),p)
 const q=B.source(p,'R1','changed','原件替换')
 assert.deepEqual(pending(B.source(p,'R1','','失联')),pending(q))
 const e=A.get(q,'results','E1');assert(!e.located)
 assert.deepEqual(pending(A.put(q,'results',{...e,digest:'changed',problem:''})),pending(q))
 return state(q)
})
test('B07',p=>{
 let q=A.put(p,'results',{source:'仅摘要',report:'R4',located:true})
 const e=q.trace.results.at(-1);assert(!B.valid(q,e))
 q=A.put(q,'results',{...e,source:'PDF',located:false});assert(!B.valid(q,q.trace.results.at(-1)))
 for(const why of ['更正','撤稿'])assert.deepEqual(pending(B.source(p,'R1','old',why)),['C1','C4','CAP'])
})

test('B08',p=>{
 const q=A.put(p,'hypotheses',{id:'H1.1',text:'调整年龄',reason:'预设修订'})
 assert.equal(A.get(q,'hypotheses','H1.1').version,2);assert(A.get(q,'judgments','J1').stale)
 assert.equal(B.versions(q,'hypotheses','H1.1').length,2)
 assert.equal(B.restore(q,'H1.1',1).trace.hypotheses.at(-1).version,3)
 assert.deepEqual(pending(q),['C4'])
 return state(B.revoke(p,'J1'))
})
test('B09',p=>{
 const q=B.save(p,'quality',{id:'Q1',scope:'研究',text:'新风险'})
 const r=B.save(q,'quality',{id:'Q2',scope:'结局',text:'新评价'})
 const c=A.get(r,'claims','C4');assert.equal(c.reasons.length,2)
 const s=B.resolve(r,c.id,c.reasons[0],'复查');assert.equal(A.get(s,'claims','C4').reasons.length,1);assert.deepEqual(pending(s),['C4'])
 return state(q)
})
test('B10',p=>{
 const q=A.sync(p,srMove(srMove(p,['R2'],'full',''),['R2'],'exclude','标准'))
 const back=A.sync(q,srMove(srMove(q,['R2'],'full',''),['R2'],'include',''))
 assert.deepEqual(pending(back),['C2'])
 const z=A.put(back,'judgments',{result:'E2',hypothesis:'H1.1',role:'反向',reason:'可比反例'})
 assert.equal(B.filter(z,'冲突').length,1)
 const {included,studies,results}=B.count(q)
 return {review:pending(q),included,studies,results}
})
test('B11',p=>{
 assert.equal(B.filter(p,'全部','步速','基线').length,2)
 assert.equal(B.filter(p,'未评').length,0)
 assert.equal(B.filter(B.source(p,'R1','','失联'),'失效').length,1)
 assert.equal(B.filter(A.put(p,'results',{report:'R4',source:'仅摘要'}),'摘要').length,1)
 assert.equal(B.filter(p,'全部','其他').length,0)
})


async function office(){
 const p=fixture(),w=B.word(p),q=w.project,base=w.base
 const save=async(name,blob)=>fs.writeFileSync(out+'/'+name,Buffer.from(await blob.arrayBuffer()))
 const old={...p};delete old.trace
 assert.equal(B.sheets(old,new Map()).length,5);assert.equal(B.sheets(p,new Map()).length,9)
 await save('B12.xlsx',workbook(B.sheets(p,new Map())))
 await save('B12-old.xlsx',workbook(B.sheets(old,new Map())))
 await save('W1.docx',w.blob);await save('plain.docx',B.word(p,true).blob)
 fs.writeFileSync(out+'/W1.json',JSON.stringify(q))
 console.log('B12 PASS files emitted')
 const ext=base.lines.map(({tag,text})=>({tag,text}))
 test('B13',()=>{
   const moved=clone(ext);moved.unshift(moved.splice(1,1)[0])
   const r=B.apply(q,B.compare(q,moved),new Set(moved.map(x=>x.tag)))
   if(nativeMove)return nativeMove
   return {review:pending(r),order:r.trace.claims.slice().sort((a,b)=>a.start-b.start).map(x=>x.id)}
 })
 test('B14',()=>{
   const edit=clone(ext);edit[0].text=d.word.externalChange
   const r=B.apply(q,B.compare(q,edit),new Set([edit[0].tag]))
   assert.equal(A.get(r,'results','E1').value,d.results.E1.at(-1));assert.equal(B.apply(r,B.compare(r,edit),new Set([edit[0].tag])),r)
   return {review:pending(r),oldRetained:r.trace.drafts.some(x=>x.text===p.outline56)}
 })
 test('B15',()=>{
   const local=A.sync(q,{...q,outline56:q.outline56.replace(d.claims.C1,d.word.localChange)}),edit=clone(ext);edit[0].text=d.word.externalChange
   const start=local.trace.revision,changes=B.compare(local,edit)
   for(const external of [[...ext,ext[0]],ext.slice(1),[...ext,{tag:'',text:'split'}],ext.map(x=>({...x,revision:true})),ext.map(x=>({...x,tag:''})),ext.map(x=>({...x,text:ext[0].text}))]){
     const preview=B.compare(q,external);assert(preview.issues.length||preview.conflicts.length)
   }
   return {conflicts:changes.conflicts,writes:local.trace.revision-start}
 })
 test('B16',()=>{assert.throws(()=>B.compare({...q,id:'another'},ext));assert(B.compare(q,ext.map(x=>({...x,tag:''}))).issues.length)})
 const cases=JSON.parse(fs.readFileSync(dir+'/cases.json'))
 fs.writeFileSync(out+'/actual.json',JSON.stringify(actual,null,2))
 for(const [id,c] of Object.entries(cases))assert.deepEqual(actual[id],c.expected)
}
office().catch(e=>{console.error(e);process.exitCode=1})


// This second pass consumes Swift-decoded files sampled on disk, not mock lines.
if(process.env.READ_WORD){
 const folder=process.env.READ_WORD,project=JSON.parse(fs.readFileSync(folder+'/W1.json'))
 const read=k=>JSON.parse(fs.readFileSync(folder+'/'+k+'.docx.json'))
 const run=file=>{
   const ext=read(file),v=B.compare(project,ext)
   assert.equal(v.issues.length,0)
   return B.apply(project,v,new Set(ext.map(x=>x.tag)))
 }
 for(const file of ['move',...(process.env.WORD_REAL?['RefLantern-B13-synthetic']:[])]){
   const moved=run(file)
   if(read(file).some(x=>x.nested)){
     const edited=read(file);edited[0].text+='changed'
     assert(B.compare(project,edited).issues.length)
   }
   assert.deepEqual(pending(moved),[])
   assert.deepEqual(clone(moved.trace.claims.slice().sort((a,b)=>a.start-b.start).map(x=>x.id)),[d.word.order[1],d.word.order[0],...d.word.order.slice(2)])
   nativeMove={review:pending(moved),order:moved.trace.claims.slice().sort((a,b)=>a.start-b.start).map(x=>x.id)}
   console.log('PASS native DOCX '+file+' order and exact anchors')
 }
 assert.deepEqual(pending(run('edit')),['C1'])
 for(const f of ['plain','revision'])assert(B.compare(project,read(f)).issues.length)
 console.log('PASS native DOCX edited, unmarked and revision')
}

async function recovery(){
 const p=B.merge(fixture(true),B.preview(fixture(true),d.batch.incoming.map(row),'rules','query'))
 p.rows[0].note='PRIVATE';p.rows[0].path='/tmp/synthetic/fixture';p.rows[0].keychain='TEST_SECRET'
 const w=B.word(p),q=w.project,original=JSON.stringify(q)
 const data=await B.backup(q,'demo-scope')
 assert(!/PRIVATE|\/Users\/|TEST_SECRET/.test(JSON.stringify(data)))
 fs.writeFileSync(out+'/project.json',JSON.stringify(data))
 const restored=clone(await B.recover(clone(data),'demo-scope',q.rows.flatMap(r=>r.ids)))
 assert.notEqual(restored.id,q.id);assert.notEqual(restored.trace.results[0].id,q.trace.results[0].id)
 assert.equal(restored.trace.results[0].value,q.trace.results[0].value)
 assert.equal(restored.trace.batches.length,q.trace.batches.length)
 assert.equal(restored.trace.claims.length,q.trace.claims.length)
 assert.throws(()=>B.compare(restored,w.base.lines))
 console.log('B17 PASS independent project and remapped references')
 await assert.rejects(B.recover(data,'other',[]))
 const other=await B.recover(data,'other',[],true)
 assert(other.rows.every(r=>!r.ids.length));assert(other.trace.results.every(e=>e.problem))
 const missing=await B.recover(data,'demo-scope',[]);assert(missing.trace.results.every(e=>e.problem))
 for(const mutate of [v=>v.schema++,v=>v.project.rows.push(v.project.rows[0]),v=>v.project.trace.claims[0].refs=['dangling'],v=>v.project.rows[0].title+='changed']){
   const copy=clone(data);mutate(copy);await assert.rejects(B.recover(copy,'demo-scope',[]))
 }
 assert.equal(JSON.stringify(q),original)
 assert.throws(()=>B.validate({...p,rows:[...p.rows,p.rows[0]]}))
 const dangling=clone(p);dangling.trace.claims[0].refs=['unknown'];assert.throws(()=>B.validate(dangling))
 console.log('B18 PASS other scope, missing, corrupt, duplicate, dangling and cancellation')
 assert.throws(()=>B.capacity({x:'x'.repeat(1024)},1024));assert(B.capacity(p)<100000000)
 console.log('B19 PASS size guard; native CAS tested separately')
 const v=clone(p);v.id='another';v.rows.reverse();v.trace.results.reverse()
 for(const e of v.trace.results)e.value+=.17
 const copy=await B.recover(await B.backup(v,'alias'),'alias',v.rows.flatMap(r=>r.ids))
 assert.equal(copy.trace.results[0].value,v.trace.results[0].value);assert.equal(B.count(copy).studies,2)
 assert.deepEqual(B.count(p),B.count(copy))
 console.log('B20 PASS reordered, distinct identifiers and values, offline round trip')
}
recovery().catch(e=>{console.error(e);process.exitCode=1})
