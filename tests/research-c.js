const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const dir=process.argv[2]||'out/research-spec/Research-C',out=process.argv[3]||'out/c-files'
const d=JSON.parse(fs.readFileSync(dir+'/demo.json')),actual={}
const src=['core','research','review','trace','synthesis','process'].map(x=>fs.readFileSync('study/'+x+'.js','utf8')).join('\n')
const {A,B,C,workbook}=vm.runInNewContext(src+'\n;({A:traceA,B:reviewB,C:originalC,workbook})',{crypto,TextEncoder,TextDecoder,Blob,console})
const copy=x=>JSON.parse(JSON.stringify(x))
const bare=()=>({id:d.project,name:'独立项目',rows:[],events:[],certainty56:'不变',outline56:Object.values(d.claims).join('\n')})
const test=(id,fn)=>{const result=fn();if(result)actual[id]=copy(result);console.log(id,'PASS',JSON.stringify(result||{}))}
const protocol=()=>C.add(C.enable(bare(),'观察性'),{id:'P1',kind:'protocol',label:d.protocols.P1,outcome:'步速',hypothesis:'H2 v1',covariates:'年龄',frozen:true})
test('C01',()=>{
 for(const old of [bare(),B.edit(bare(),'旧综述')]){
   const initial=JSON.stringify(old);assert.equal(C.read(old),undefined);const q=C.enable(old,'观察性')
   assert.equal(JSON.stringify(old),initial);assert.equal(q.outline56,old.outline56);assert.equal(q.certainty56,old.certainty56);assert.equal(B.count(q).included,0)
 }
})
test('C02',()=>{
 const p=protocol(),q=C.add(p,{kind:'protocol',id:'P2',parent:'P1',label:d.protocols.P2,outcome:'随访',reason:'新增随访',frozen:true})
 assert(C.get(q,'P1').frozenAt);assert.equal(C.get(q,'P2').version,2);assert(!C.get(q,'P2').preset)
 assert.throws(()=>C.add(p,{kind:'protocol',label:'未知时间',preset:true}))
 assert(C.diff(q,'P2').includes('outcome'))
})
test('C03',()=>{
 const p=protocol()
 assert(C.deviation(C.get(p,'P1'),{outcome:'其他',covariates:'性别'}).length===2)
 assert.equal(C.read(C.enable(bare(),'理论')).design,'理论')
 assert.throws(()=>C.add(p,{kind:'protocol',label:'事后',preset:true,proof:'时间依据',retrospective:true}))
})

const data=(p,id)=>C.add(p,{kind:'data',id,label:id,unit:d.unit,...d.datasets[id],parent:d.datasets[id].supersedes,reason:'新批次'})
function inputs(){
 let p=data(data(protocol(),'D1'),'D2')
 for(const [id,label] of Object.entries(d.scripts))p=C.add(p,{kind:'script',id,label,environment:'test',language:'R'})
 return p
}
test('C04',()=>Object.fromEntries(Object.entries(d.datasets).map(([k,v])=>{const n=C.flow(v);return [k,[n.enrolled,n.analyzed]]})))
test('C05',()=>{
 const v={...d.datasets.D2,overlap:true}
 assert(!C.flow(v).valid);assert.equal(C.flow({...v,unique:7}).enrolled,113)
 assert.equal(C.flow({...v,missing:null,unique:8}).analyzed,null)
 assert.equal(C.flow({...v,unique:10,mode:'插补',actual:110}).analyzed,110)
 assert(!C.flow({...v,unique:10,actual:150}).valid)
 assert(!C.flow({total:2,excluded:[3],missing:0}).valid)
 const q=C.add(inputs(),{kind:'data',unit:'肢体',id:'bad',total:3,excluded:[-1],missing:0})
 assert.equal(C.get(q,'bad').status,'问题草稿')
})
test('C06',()=>{
 const p=inputs(),token={identity:'a',digest:'b'}
 const q=C.attach(p,'D2',token);assert.equal(C.get(q,'D2').connection,'已连接')
 const lost=C.attach(q,'D2',null)
 assert.equal(C.get(lost,'D2').connection,'待重连')
 assert.equal(C.get(C.attach(lost,'D2',token),'D2').connection,'已连接')
 assert.throws(()=>C.attach(q,'D2',{...token,digest:'different'}));assert.throws(()=>C.attach(q,'D2',{...token,identity:'other'}))
})
test('C07',()=>{const q=C.add(inputs(),{id:'manual',kind:'script',label:'软件菜单',language:'无脚本',environment:'demo',parameters:'手工分析'});assert.equal(C.get(q,'manual').connection,'仅登记元数据')})

function run(p,id){
 const r=d.runs[id]
 return C.add(p,{id,kind:'run',label:id,refs:[r.data,r.script,'P1'],n:r.n,outcome:'步速',covariates:id==='A01'?'无':'年龄',deviation:'未调整作为对照',state:'成功',model:d.scripts[r.script],environment:'synthetic',time:'基线'})
}
function result(p,id){
 const y=d.outputs[id]
 return C.add(p,{id,kind:'result',label:y.measure+' '+y.value,refs:[y.run],measure:y.measure,value:String(y.value),unit:'标准化',direction:'正向',pValue:'<0.05',reviewer:'测试',precision:2,position:'行 2'})
}
function initial(){
 let p=inputs()
 for(const id of ['A01','A02'])p=run(p,id)
 for(const id of ['Y1','Y2'])p=result(p,id)
 for(const id of ['T1','T2','F1','F3'])p=C.add(p,{id,kind:id.startsWith('T')?'table':'figure',label:d.labels[id],refs:d.depends[id],position:d.labels[id]})
 p.rows.push({id:'report',ids:['report'],stage:'include',title:'文献',note:''})
 p.trace.results.push({id:'L1',report:'report',source:'PDF',quote:d.labels.L1,version:1})
 for(const [id,text] of Object.entries(d.claims))p=C.bind(p,{id,start:p.outline56.indexOf(text),text,refs:d.depends[id],role:id==='C4'?'外部背景':id==='CAP3'?'图注':'本项目结果'})
 return p
}
test('C08',()=>{
 let p=inputs()
 for(const state of ['失败','取消']){
   const q=C.add(p,{id:state,kind:'run',state,refs:['P1','K3','D2'],outcome:'步速',covariates:'年龄',reason:'中断'})
   assert.throws(()=>C.add(q,{kind:'result',refs:[state],value:1}))
 }
 p=run(p,'A02')
 const x={kind:'result',refs:['A02'],measure:'β',value:'0.1900',unit:'cm',pValue:'<0.001'}
 assert.throws(()=>C.add(p,{...x,lower:1,upper:0}))
 const q=C.add(p,x),y=C.read(q).nodes.at(-1)
 assert.equal(y.value,'0.1900');assert.equal(y.pValue,'<0.001')
 assert.throws(()=>C.add(p,{...x,value:''}))
 assert.throws(()=>C.add(p,{kind:'run',refs:['D1','P1','K2'],n:500,state:'成功'}))
})
test('C09',()=>{
 const p=initial(),nodes=C.walk(p,'F3')
 assert.equal(C.get(p,'Y2').value,'0.19');assert.equal(C.get(p,'D2').flow.analyzed,104)
 fs.writeFileSync(out+'/figure.txt',C.walk(p,'CAP3').map(x=>C.describe(x)).join('\n'))
 return {ancestors:nodes.slice(1).map(x=>x.id).sort()}
})
test('C10',()=>{
 const p=C.add(initial(),{id:'panels',kind:'figure',label:'图 4',refs:['Y1','Y2'],position:'a,b'})
 assert.equal(C.walk(p,'panels').filter(x=>x.kind==='run').length,2)
 const q=C.renumber(p,'F3','图 3','图 9')
 assert(q.outline56.includes('图 9'));assert.deepEqual(copy(C.get(q,'F3').refs),['T2'])
 assert.throws(()=>C.add(p,{kind:'illustration',refs:['Y1']}))
})
test('C11',()=>{
 const mixed=initial(),text='实测与背景',at=mixed.outline56.length
 mixed.outline56+=text
 const clauses=C.bind(C.bind(mixed,{id:'internal',start:at,text:'实测',role:'本项目结果',refs:['Y2']}),{id:'context',start:at+3,text:'背景',role:'外部背景',refs:['L1']})
 const impacted=C.change(clauses,'L1','更正','外部更正')
 assert.deepEqual(copy(C.pending(impacted)),['C4','context'])
 const p=initial(),q=C.change(p,'L1','更正','外部来源更正')
 assert.throws(()=>C.bind(p,{start:0,text:d.claims.C1,refs:['L1'],role:'本项目结果'}))
 return {review:C.pending(q)}
})
test('C12',()=>{
 const p=initial()
 assert.throws(()=>C.add(p,{kind:'figure',project:'other',refs:['T2']}))
 assert.throws(()=>C.add(p,{kind:'figure',refs:['unknown']}))
 assert.throws(()=>C.add(p,{id:'loop',kind:'figure',refs:['loop']}))
 const q=C.add(p,{id:'test',kind:'figure',refs:['T2','T2']})
 assert.equal(C.get(q,'test').refs.length,1)
 C.get(q,'test').refs.push('test','missing');assert(C.walk(q,'test').length<30)
})

function rerun(){return result(run(data(initial(),'D3'),'A03'),'Y3')}
const types=(p,id,k)=>C.walk(p,id).filter(x=>x.kind===k)
test('C13',()=>{
 const q=data(initial(),'D3')
 const updates=C.updates(q),id=C.read(q).issues.find(x=>x.target==='F3').id
 assert(!C.updates(C.decide(q,id,'保留旧版','锁定初稿')).includes('F3'))
 return {updates,invalid:C.pending(q),input:types(q,'A02','data')[0].id}
})
test('C14',()=>{
 const q=C.change(initial(),'D2','更正','录入错误'),t=C.read(q)
 assert.equal(t.issues.filter(x=>x.target==='C3').length,1);assert.equal(t.issues.find(x=>x.target==='C3').paths.length,2)
 assert.throws(()=>C.decide(q,t.issues[0].id,'保留旧版','不改'))
 const affected=t.events.at(-1).affected.sort()
 return {affected,unaffectedClaims:q.trace.claims.map(c=>c.id).filter(id=>!affected.includes(id)).sort()}
})
test('C15',()=>{
 const q=rerun(),figure=types(q,'F3','result')[0],y=C.get(q,'Y3')
 assert.equal(+y.value,0.16);assert.equal(y.status,'已登记')
 return {figureResult:figure.id,figureN:figure.n,newN:y.n,migrated:C.read(q).events.flatMap(x=>x.migrated||[])}
})
test('C16',()=>{
 const p=rerun(),q=C.replace(p,['C2'],'Y2','Y3','补充样本'),a=C.undo(q)
 assert.equal(types(a,'C2','result')[0].id,'Y2')
 assert(C.updates(a).includes('C2'))
 const both=C.change(C.change(p,'D2','更正','a'),'K3','更正','b')
 assert.equal(C.read(both).issues.filter(x=>x.target==='F3'&&x.type==='更正').length,2)
 const partial=C.replace(both,['F3'],'Y2','Y3','仅更新数据')
 const open=C.read(partial).issues.filter(x=>x.target==='F3'&&x.type==='更正'&&!x.resolved)
 assert.equal(open.length,1);assert.equal(open[0].source,'K3')
 const checked=C.decide(q,C.read(q).issues.find(x=>x.type==='替换').id,'已核对','核查文字')
 assert(!C.pending(checked).includes('C2'))
 return {newResult:types(q,'C2','result')[0].id,review:C.pending(q),figureResult:types(q,'F3','result')[0].id,previous:types(p,'C2','result')[0].id}
})

async function final(){
 const p=rerun(),q=C.replace(p,['C2'],'Y2','Y3','新版'),before=JSON.stringify(p)
 const book=C.sheets(q,true)
 assert.equal(book.length,7);assert.equal(B.sheets(q,new Map()).length,9);assert.equal(B.count(q).included,1)
 const save=async(name,blob)=>fs.writeFileSync(out+'/'+name,Buffer.from(await blob.arrayBuffer()))
 await save('current.xlsx',workbook(C.sheets(q,false)))
 await save('history.xlsx',workbook(book))
 const confirmed=copy(p);for(const c of confirmed.trace.claims)c.confirmed=true
 const w=B.word(confirmed)
 await save('C17.docx',w.blob);fs.writeFileSync(out+'/C17.json',JSON.stringify(w.project))
 let lines=w.base.lines.map(({text,tag})=>({tag,text:text.replace('104','107')})),base=w.project
 if(process.env.READ_CAPTION){
   const folder=process.env.READ_CAPTION
   lines=JSON.parse(fs.readFileSync(folder+'/RefLantern-C17-synthetic.docx.json'))
   base=JSON.parse(fs.readFileSync(folder+'/C17.json'))
 }
 for(const c of base.trace.claims)c.confirmed=true
 const preview=B.compare(base,lines);assert.equal(preview.issues.length,0)
 const edited=B.apply(base,preview,new Set(lines.map(x=>x.tag)))
 assert.equal(C.get(edited,'Y2').n,104);assert(C.get(edited,'CAP3').text.includes('107'))
 assert(!C.get(edited,'CAP3').confirmed);assert.deepEqual(copy(edited.trace.claims.filter(c=>!c.confirmed).map(c=>c.id)),['CAP3'])
 assert.equal(C.get(edited,'C2').text,d.claims.C2)
 console.log('C17 PASS workbooks and caption 107, original n=104')
 const connected=C.attach(q,'D2',{digest:'test-digest',identity:'test-file'})
 const backup=await B.backup(connected,'library')
 assert(!/test-digest|test-file|localProof|file:\/\//.test(JSON.stringify(backup)))
 const restored=await B.recover(backup,'library',['report'])
 const caption=restored.trace.claims.find(c=>c.text===d.claims.CAP3)
 const path=C.walk(restored,caption.id)
 assert(path.some(n=>n.kind==='data'&&n.connection==='待重连'))
 assert(path.some(n=>n.kind==='result'&&n.value==='0.19'))
 assert(C.pending(restored).length)
 await assert.rejects(B.recover(backup,'foreign',[]))
 const other=await B.recover(backup,'foreign',[],true);assert(other.rows[0].missing)
 console.log('C18 PASS backup, restored dependencies, disconnected attachment and foreign scope')
 const replacement=C.replace(p,['C2','F3'],'Y2','Y3','合成模拟')
 assert.equal(types(replacement,'F3','result')[0].id,'Y3')
 let stored=copy(p),writes=0
 const commit=async(next,write)=>{B.capacity(next);await write(next);stored=copy(next);writes++}
 await assert.rejects(commit(replacement,async()=>{throw Error('disk full')}))
 assert.equal(JSON.stringify(p),before)
 assert.throws(()=>B.capacity(replacement,10))
 actual.C19={writes,figureResult:types(stored,'F3','result')[0].id,claimResult:types(stored,'C2','result')[0].id}
 console.log('C19 PASS',JSON.stringify(actual.C19))
 const alt=copy(restored);C.read(alt).nodes.reverse()
 assert.deepEqual(copy(C.walk(alt,caption.id).map(n=>n.kind)),copy(path.map(n=>n.kind)))
 assert.throws(()=>C.verify(p,'Y2','author','A02','self','same'))
 assert.equal(C.get(C.verify(p,'Y2','author','A03','sample','changed'),'Y2').status,'已提供独立复跑证据')
 console.log('C20 PASS remapped project, order, independent evidence distinct from registered run')
 const cases=JSON.parse(fs.readFileSync(dir+'/cases.json'))
 fs.writeFileSync(out+'/actual-C.json',JSON.stringify(actual,null,2))
 for(const [id,c] of Object.entries(cases))assert.deepEqual(copy(actual[id]),c.expected)
}
final().catch(e=>{console.error(e);process.exitCode=1})
