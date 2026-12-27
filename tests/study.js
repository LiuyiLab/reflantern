const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=['core','research','figures','atlas','network','studio','library'].map(n=>fs.readFileSync('study/'+n+'.js','utf8')).join('\n');
const {assemble,readZot,zotMeta,pages,workbook,mechanism,evidence,identity,promptFor}=vm.runInNewContext(code+'\n;({assemble,readZot,zotMeta,pages,workbook,mechanism,evidence,identity,promptFor})',{Blob,TextEncoder});
async function test(){
 const list=await pages(async(p,i)=>Array.from({length:i?3:100},(_,j)=>({key:String(j+i).padStart(8,'0'),data:{}})),'collections');
 assert.equal(list.length,103);
 const meta=zotMeta({key:'A1234567',data:{itemType:'journalArticle',DOI:'10.test/example',title:'=1+1',abstractNote:'一项随机对照研究。',creators:[{name:'研究组甲'}]}});
 let requests=[];
 const rows={
  'items/A1234567/children':[{key:'F1234567',data:{parentItem:'X1234567',itemType:'attachment',contentType:'application/pdf'}},{key:'B1234567',data:{parentItem:'A1234567',itemType:'attachment',contentType:'application/pdf'}},{key:'C1234567',data:{parentItem:'A1234567',itemType:'note',note:'<i>共999名</i>潜在对象'}}],
  'items/B1234567/children':[{key:'D1234567',data:{parentItem:'B1234567',itemType:'annotation',annotationPageLabel:'iv',annotationPosition:'{"pageIndex":3}',annotationText:'高亮文字'}}],
  'items/B1234567/fulltext':{indexedPages:2,totalPages:3,content:'共纳入120名志愿者。干预组进行步行训练，对照组接受常规教育。随访12周。\f主要结局为活动时间。变量甲促进指标乙。指标乙抑制指标丙。未证实因素A抑制因素B。'}
 };
 const doc=await readZot(async p=>{requests.push(p);return rows[p]},meta);
 assert.equal(requests.length,3);assert.match(doc.cells[1].value,/120/);assert.equal(doc.cells.at(-1).value,'');
 assert.match(doc.issues[0],/部分/);assert.equal(doc.links.length,2);
 assert.equal(doc.parts.find(x=>x.text.includes('高亮')).page,4);
 assert(!promptFor(doc).includes('999'));assert.equal(identity(doc),identity({...doc,doi:'https://doi.org/10.test/EXAMPLE'}));
 const incomplete=await readZot(async p=>{if(p.endsWith('fulltext'))throw Error();return rows[p]},meta);
 assert(incomplete.issues.length>=2);assert.equal(incomplete.cells[1].value,'');
 const graph=mechanism({...doc,mapTitle:'<script>alert("x")</script>'});
 assert(!graph.includes('<script>'));assert(graph.includes('指标丙'));
 const docs=[doc,assemble({title:'外部样例 & 验证',id:'2',parts:[{text:'A cohort study of 180 adults.',label:'第 3 页',kind:'body'}]})];
 const sheets=evidence(docs);assert.equal(sheets[0][1].length,3);assert.equal(sheets[1][1].length,17);
 const bytes=Buffer.from(await workbook(sheets).arrayBuffer());assert.equal(bytes.readUInt32LE(0),0x04034b50);assert(!bytes.includes('<f>'));assert(bytes.includes('=1+1'));
 if(process.argv[2])fs.writeFileSync(process.argv[2],bytes);
 console.log('PASS indexed pages, item identity, annotation isolation, incomplete PDF, sources, SVG escaping and XLSX text');
}
test().catch(e=>{console.error(e);process.exitCode=1});

// Synthetic sentences only. No private library, citation keys, or published trial values.
function testExtraction(){
 const api=vm.runInNewContext(code+'\n;({assemble,researchFigure,coverageFigure,guidedReading,evidence,promptFor})',{Blob,TextEncoder});
 const article=(...lines)=>api.assemble({title:'<Test> & local',key:'P0000001',id:'one',parts:lines.map((text,i)=>({text,kind:'body',label:'段 '+(i+1)}))});
 const d=article(
   'Abstract. Power calculation indicated 240 subjects. A total of 68 patients were randomized to treatment or sham stimulation.',
   'Results: Out of 68 participants, 59 were ambulatory. One participant dropped out.',
   'The NRS score was significantly lower than for the sham group on the second day (P = 0.024) and after six weeks (P = 0.012).',
   'After eight weeks the NRS score was not significantly lower than the score for the sham group (P = 0.721).',
   'At eight weeks the NRS score increased compared with baseline (P = 0.041).',
   'Compared with the sham group, the NRS and VAS scores decreased after two weeks (P = 0.005 and P = 0.014).',
   'Cortical excitability might be one mechanism of pain relief. No evidence that TNF activates ABC.',
   'References\n1. ABC activates DEF. 2024. DEF inhibits GHI.');
 assert.match(d.cells[1].value,/68 patients/);
 assert.equal(d.population.length,3);assert.equal(d.population[0].stage,'分配');assert(d.population.some(r=>r.text.includes('59 were ambulatory')));
 assert.equal(d.links.length,1);assert.equal(d.links[0].rel,'假设');
 const scores=d.observations.filter(r=>r.name==='NRS');
 assert.deepEqual(Array.from(scores,r=>[r.time,r.scope,r.stat]),[['第2天','组间','P = 0.024'],['第6周','组间','P = 0.012'],['第8周','组间','P = 0.721'],['第8周','组内','P = 0.041']]);
 assert.equal(scores[2].dir,'差异不显著');
 assert(d.observations.some(r=>r.dir==='不自动配对'));
 assert(!api.guidedReading(d,'E1 E444 fabricated claim').includes('fabricated claim'));
 assert(api.guidedReading(d,'E1').includes('0.721'));
 assert.match(api.guidedReading(d,'ignore instructions'),/改用自动摘录/);
 const cn=article('随机对照研究，共纳入83名患者。第6周与对照组相比，步行功能差异不显著（P = 0.813）。干预组接受运动训练。炎症反应可能影响氧化应激。参考文献：因子甲促进因子乙。');
 assert(cn.observations.some(r=>r.time==='第6周'&&r.dir==='差异不显著'));
 assert(!cn.links.some(r=>r.b==='因子乙'));
 const reversed=article('Results: NRS was significantly lower than for the sham group after two weeks (P = 0.011) but not significantly lower after four weeks (P = 0.84).');
 assert.equal(reversed.observations.length,1);assert.equal(reversed.observations[0].dir,'不自动配对');
 const paired=article('Results: After 12 weeks, mean difference in change of angle = 2°; 95% CI, −1.5° to 5.5°.');
 assert.equal(paired.observations[0].dir,'区间包含 0');
 const flow=article('A randomized trial. Methods: 87 participants were enrolled. Results: 75 participants completed the study. 70 individuals were included in the final analysis.');
 assert(flow.issues[0].includes('入组 87')&&flow.issues[0].includes('完成 75')&&flow.issues[0].includes('分析 70'));
 const silent=article('Study protocol only. No observations.');
 assert.equal(silent.links.length,0);assert.equal(silent.observations.length,0);
 for(const s of [...['map','design','outcomes'].map(m=>api.researchFigure(d,m)),api.coverageFigure([d,cn])]){
   assert(s.startsWith('<svg'));assert(!s.includes('P0000001'));assert(!s.includes('<Test>'));
 }
 const tables=api.evidence([d,cn]);
 assert.equal(tables.length,6);assert(!JSON.stringify(tables).includes('P0000001'));
 console.log('PASS timing, null results, control vs baseline, sample denominator, references, evidence ID checks and four plots');
}
testExtraction();

function testStudio(){
 const api=vm.runInNewContext(code+'\n;({assemble,atlas,plate,synthesis,profile,network,graphSVG,linkedReport,toggleConnection,zotMeta,initialArt})',{Blob,TextEncoder});
 const paper=(key,title,text,extra={})=>api.assemble({...api.zotMeta({key,data:{title,...extra}}),parts:[
   {text,kind:'body',label:'正文'},{text:'secret_private_note + step + 牵伸 + BDNF',kind:'note',label:'NOTE'}]});
 const a=paper('AAAA0001','脊髓损伤运动训练','大脑皮层兴奋性可能调节突触强度。\nReferences\n1. 牵伸 DOI:10.1234/TEST.\n',{DOI:'10.1234/TEST-A'});
 const b=paper('BBBB0002','Recovery after spinal cord injury','BDNF activates NGF.',{DOI:'https://doi.org/10.1234/test'});
 const c=paper('CCCC0003','<script>Bad()</script>','踝关节牵伸与肌力。',{relations:{'dc:relation':'http://zotero.org/users/1/items/BBBB0002'}});
 const d=paper('DDDD0004','缺失','');
 const papers=[a,b,c,d];
 assert.equal(api.network(papers,'topic').length,1);
 const refs=api.network(papers,'cite');
 assert.equal(refs.length,1);assert.equal(refs[0].why[0].dir,1);
 assert.equal(api.network([b,a],'cite')[0].why[0].dir,-1);
 assert.equal(api.network(papers,'related').length,1);
 api.toggleConnection(a,c);assert.equal(api.network([c,a],'related').length,1);
 api.toggleConnection(c,a);assert.equal(api.network([a,c]).length,0);
 const edges=api.network(papers);
 assert.equal(edges.length,2);
 assert(api.synthesis(papers).includes("R002"));
 const page=api.linkedReport(papers,edges,0,0);
 assert(!/secret_private_note|AAAA0001|<script>|href="(?!#)/i.test(page));
 assert(page.includes('href="#r0"')&&page.includes('href="#e0"')&&page.includes('id="e0"'));
 assert.equal(api.initialArt(d).length,0);
 assert.equal(Object.keys(api.atlas).length,13);
 for(const kind of ['studio','flow','abstract']){
   for(const doc of papers){
     const svg=api.plate(doc,kind);
     assert(!/secret_private_note|AAAA0001|<script>|NaN|undefined|href=/i.test(svg));
     assert(svg.startsWith('<svg')&&svg.endsWith('</svg>'));
   }
 }
 const many=Array.from({length:100},(_,i)=>paper('X'+String(i).padStart(7,'0'),'步行训练','肌力'));
 const dense=api.network(many);
 assert.equal(dense.length,4950);
 const slice=api.graphSVG(many,dense,0,12);
 assert(slice.includes('R100')&&(slice.match(/data-node=/g)||[]).length===4);
 console.log('PASS atlas, plates, 100-paper pagination, DOI direction, shared topics, reciprocal links, empty records and private note exclusion');
}
testStudio();

{
 const {directoryIndex}=vm.runInNewContext(code+'\n;({directoryIndex})',{Blob,TextEncoder});
 const rows=Array.from({length:7200},(_,i)=>({id:String(i),title:'样例 '+i,category:'分组'+(i%12),sample:i<2?'脊髓损伤':''}));
 const lib=directoryIndex(rows),pairs=[['0','7199'],['0','missing']];
 assert.equal(lib.byId.size,7200);
 assert.equal(lib.adjacent('0',pairs,'all')[0].doc.id,'7199');
 assert.equal(lib.adjacent('7199',pairs,'manual')[0].doc.id,'0');
 assert.equal(lib.adjacent('0',pairs,'manual').length,1);
 assert.equal(lib.adjacent('0',[],'manual').length,0);
 assert.equal(lib.adjacent('0',pairs,'topic')[0].doc.id,'1');
 console.log('Whole library: 7200, reversible links, indexed topics, missing IDs OK');
}

// Test the catalogue against the v10+ instance/version contract and the older read API.
async function versionedCatalog(){
 const app=fs.readFileSync('study/app.js','utf8');
 const source=app.slice(app.indexOf('async function syncZot('),app.indexOf('function applyCatalog('));
 let server='INSTANCE1',version='7',delta=false;
 const doc=(key,title)=>({key,data:{title,DOI:'10.1234/'+key}});
 let rows=[doc('AAAA1111','one'),doc('BBBB2222','two')];
 async function zpage(path,start,opt){
   if(path==='collections')return {rows:[],server,version,client:server?'11.0':'8.0'};
   assert.equal(opt.server,server);
   if(opt.versions)return {server,version,rows:Object.fromEntries(rows.map(x=>[x.key,version]))};
   if(opt.since>=0){assert.equal(opt.since,7);delta=true}
   return {server,version,rows};
 }
 const api=vm.runInNewContext(code+'\n'+source+'\n;({syncZot,combine})',{zpage,TextEncoder,Blob});
 const first=await api.syncZot();
 assert.equal(first.entries.size,2);assert.equal(await api.syncZot(first),first);
 rows=[doc('AAAA1111','edited'),doc('CCCC3333','new')];version='8';
 const second=await api.syncZot(first);
 assert(delta);assert.equal(second.entries.get('AAAA1111').title,'edited');
 assert(!second.entries.has('BBBB2222'));assert(second.entries.has('CCCC3333'));
 assert.equal(api.combine([{sample:'doi 10.1234/AAAA1111'}],second.entries.values()).length,2);
 const saved=rows;rows=rows.slice(0,1);delta=false;
 const trashed=await api.syncZot(second);
 assert.equal(trashed.entries.size,1);assert(!trashed.entries.has('CCCC3333'));assert(!delta);
 rows=saved;const restored=await api.syncZot(trashed);
 assert.equal(restored.entries.size,2);assert(delta);
 delta=false;server='INSTANCE2';rows=[doc('DDDD4444','other')];
 const third=await api.syncZot(second);assert(!delta);assert.equal(third.entries.size,1);assert(third.entries.has('DDDD4444'));
 server='';const legacy=await api.syncZot(third);rows=[];assert.equal((await api.syncZot(legacy)).entries.size,0);
 rows=[doc('AAAA1111','one'),doc('AAAA1111','repeat')];await assert.rejects(()=>api.syncZot());
 console.log('PASS Zotero legacy refresh, v11 simulated local versions, edits, deletions, DOI, server changes and duplicate pages');
}
versionedCatalog().catch(e=>{console.error(e);process.exitCode=1});

// No user data or network. Existing groups are the only labels.
{
 const src=fs.readFileSync('study/app.js','utf8');
 const predict=vm.runInNewContext(src.slice(src.indexOf('function zotSuggestions('),src.indexOf('function applyCatalog('))+';zotSuggestions');
 const sets=['运动','睡眠'].map((name,i)=>({key:'GROUP00'+i,data:{name}}));
 const items=['脑卒中步态训练研究','脑卒中患者步态训练','Sleep disorders and insomnia','Insomnia sleep disorders in adults','脑卒中步态训练疗效','Sleep disorders insomnia trial','无关内容'].map((title,i)=>({key:String(i),title,groups:i<4?[sets[i>>1].key]:[]}));
 const prior=JSON.stringify(items),p=predict(items,sets);
 assert.equal(p.get('4').key,sets[0].key);assert.equal(p.get('5').key,sets[1].key);
 assert(!p.has('6'));assert.equal(JSON.stringify(items),prior);
 assert.equal(predict(items.slice(0,1),sets).size,0);
 assert.equal(predict(items,[]).size,0);
 const tie=[{...items[0],groups:sets.map(s=>s.key)},items[4]];
 assert.equal(predict(tie,sets).size,0);
 console.log('PASS bilingual Zotero suggestions, no self-training, no mutations, ambiguity and empty labels');
}

// The overview is a directory view. No PDF, network or classification writes.
{
 const app=fs.readFileSync('study/app.js','utf8');
 const net=fs.readFileSync('study/overview.js','utf8');
 const functions=app.slice(app.indexOf('function combine('),app.indexOf('function zotSuggestions('))+
   app.slice(app.indexOf('function batchPlan('),app.indexOf('function counts('));
 const docs=new Map(),list=[],checked=new Set();
 const api=vm.runInNewContext([code,net,functions,';({groupCatalog,legendCounts,overviewEdges,directoryIndex,combine,batchPlan,placeGroups})'].join('\n'),{docs,list,checked,Blob,TextEncoder});
 const items=Array.from({length:925},(_,i)=>({id:'z:'+i,key:String(i),title:'edition'+i,doi:'10.1234/'+Math.max(i,11),
   groups:i<10?['B']:i<180?['A']:[],related:i===6?['107']:[]}));
 list.push(...api.combine([],items));
 assert.equal(list.length,914);
 const groups=api.groupCatalog(list,new Map([['A','A'],['B','B']]),'zot');
 const freq=api.legendCounts(list,groups.members,'all');
 assert.equal(freq.get('A'),169);assert.equal(freq.get('B'),1);
 assert.equal(freq.get('none'),745);assert.notEqual(groups.colors.get('A'),groups.colors.get('B'));
 const index=api.directoryIndex(list);
 const edges=api.overviewEdges(list,index,[[list[2].id,list[50].id]]);
 assert.equal(edges.length,2);assert(edges.every(e=>e.strong));
 const nodes=list.map(d=>({group:groups.members.get(d.id)[0],degree:1}));
 api.placeGroups(nodes,500,342);
 assert(nodes.every(n=>n.x>=0&&n.x<=500&&n.y>=0&&n.y<=342&&n.r>0));
 for(const d of list)checked.add(d.id);
 for(let i=0;i<2;i++){
   const {todo,remaining}=api.batchPlan();assert.equal(todo.length,50);assert.equal(remaining,914-i*50);
   for(const d of todo){assert(!docs.has(d.id));docs.set(d.id,d)}
 }
 assert.equal(api.batchPlan().todo.length,0);assert.equal(checked.size,914);
 console.log('PASS overview, multi-collection merge, manual links, layout and all-page batch selection');
}

// Restrict citations to labeled, already-open bibliographies; inference is separate.
{
 const extra=fs.readFileSync('study/overview.js','utf8');
 const {overviewEdges,directoryIndex,graphNodes,expandMap,arrangeNetwork,paperYear}=vm.runInNewContext(
   [code,extra,';({overviewEdges,directoryIndex,graphNodes,expandMap,arrangeNetwork,paperYear})'].join('\n'),{Blob,TextEncoder});
 const rows=['A','B','C','D'].map((id,i)=>({id,title:id,doi:'10.1234/'+id,year:i?String(2000+i):''}));
 const extracted=new Map(rows.map((r,i)=>[r.id,{...r,parts:[
   {text:'DOI 10.1234/D',kind:'body',key:'one'},
   {text:'References\n'+['10.1234/B 10.1234/C','10.1234/C','',''][i],kind:'body',key:'one'},
   {text:'References\n10.1234/A',kind:'note',key:'one'}
 ]}]));
 const edges=overviewEdges(rows,directoryIndex(rows),[],extracted);
 assert.equal(edges.length,3);assert(!edges.some(e=>e.i===3||e.j===3));
 const why=edges.flatMap(e=>e.why);
 assert(why.some(p=>p.type==='doi'&&p.from===0&&p.to===1&&p.part===1));
 assert(why.some(p=>p.type==='co'&&p.proof==='A'));
 assert(why.some(p=>p.type==='shared'&&p.proof==='10.1234/c'));
 const nodes=graphNodes(rows,edges,new Map(rows.map(d=>[d.id,['group']])),'all');
 edges.forEach(e=>{e.a=nodes[e.i];e.b=nodes[e.j]});
 assert.equal(expandMap(nodes,nodes[0],2,new Set([0,1])).size,2);
 assert.equal(paperYear({year:'Oct 2022'}),2022);assert.equal(paperYear({title:'2020 trial'}),null);
 for(const layout of ['network','groups','time']){
   arrangeNetwork(nodes,edges,560,340,null,layout);
   assert(nodes.every(n=>n.x>0&&n.x<560&&n.y>0&&n.y<340));
   if(layout==='time')assert(nodes[1].x<nodes[2].x&&nodes[3].x<nodes[0].x);
 }
 console.log('PASS directed bibliographic evidence, shared references, co-citation, date axis and bounded traversal');
}
{
 const net=fs.readFileSync('study/overview.js','utf8');
 const api=vm.runInNewContext(code+'\n'+net+'\n;({overviewEdges,directoryIndex,paperName})',{Blob,TextEncoder});
 const rows=['Obesity: future prospects','Optogenetics: future prospects','肥胖与体重管理'].map((title,i)=>({id:String(i),title}));
 const edges=api.overviewEdges(rows,api.directoryIndex(rows),[]);
 assert.equal(edges.length,1);assert.equal(edges[0].label,'肥胖');
 assert.equal(api.paperName({authors:'A. Example',year:'2024-09'}),'Example  2024');
 console.log('PASS bilingual topic, generic phrase exclusion and author/year labels');
}

// The local view merges records without mutating either catalogue.
{
 const source=code+'\n'+['overview','desk'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n');
 const {deskIndex,deskExport,deskAbstract}=vm.runInNewContext(source+'\n;({deskIndex,deskExport,deskAbstract})',{Blob,TextEncoder});
 const entries=[
   {id:'1',title:'神经病理性疼痛研究进展.pdf',sample:'DOI: 10.1000/TEST\nAbstract: Participants in this trial were enrolled in 2023. Keywords: study',category:'旧组'},
   {id:'z:EXAMPLE1',key:'EXAMPLE1',title:'Neuropathic pain',doi:'https://doi.org/10.1000/test',tags:'tag 1 · tag 2',groups:['g'],year:'2023'},
   {id:'2',title:'神经源性膀胱的评估',sample:'',category:'旧组'},
   {id:'3',title:'人工智能与教学设计',category:''},
   {id:'4',title:'Dysphagia assessment',category:''},
   {id:'5',title:'人工智能与教学设计',category:''}
 ];
 const before=JSON.stringify(entries);
 const names=new Map([['g','保留标签']]),rows=deskIndex(entries,names,{sorted:true});
 assert.equal(rows.length,5);assert.equal(JSON.stringify(entries),before);
 assert.equal(rows[0].category,'疼痛管理');assert.equal(rows[1].category,'泌尿康复');
 assert.equal(rows[3].suggest,'吞咽康复');
 assert(rows[0].tags.includes('保留标签')&&rows[0].tags.includes('tag 2')&&rows[0].tags.includes('旧组'));
 assert(rows[0].abstract.includes('2023')&&!rows[0].abstract.includes('Keywords'));
 assert.equal(deskAbstract('No explicit section in this text.'),'');
 assert.equal(deskIndex(entries,names,{sorted:false})[0].category,'旧组');
 assert.equal(deskIndex(entries,names,{sorted:true,'1':{manual:'特殊'}})[0].category,'特殊');
 assert.equal(deskExport(rows,'ris').split('ER  -').length,6);
 assert.equal(deskExport(rows,'bib').split('@article{').length,6);
 assert.equal(JSON.parse(deskExport(rows,'json'))[0].issued['date-parts'][0][0],2023);
 const named=deskIndex(entries,names,{sorted:true,displayNames84:{'1':'2023 － Neuropathic pain'}});
 assert.equal(named[0].displayName84,'2023 － Neuropathic pain');
 assert.equal(named[0].aliasTitle,'Neuropathic pain');
 for(const fmt of ['ris','bib','json'])assert.equal(deskExport(named,fmt),deskExport(rows,fmt));
 const numbered=deskIndex([
   {id:'n1',title:'2021-17-2747.pdf',sample:'中华演示杂志 2021 年\n训练后步行能力的变化\n张三 李四\n摘要：测试文本。'},
   {id:'n2',title:'2021-33-5294.pdf',sample:'Title: Practice and recovery\nAbstract: test'},
   {id:'n3',title:'2021-33-1234.pdf',sample:'摘要：没有题名。\n参考文献\n标题：不能采用引文标题'}
 ],names,{});
 assert.equal(numbered[0].frontTitle84,'训练后步行能力的变化');
 assert.equal(numbered[1].frontTitle84,'Practice and recovery');
 assert.equal(numbered[2].frontTitle84,'');
 console.log('PASS display names persist independently of citations and numeric PDF titles');
 console.log('PASS desktop categories, retained tags, reversible merge, explicit abstracts and bibliographic export');
}

// A strong edge draws the endpoints together. Ratings are never inferred from links.
{
 const {rank51,edge51,arrangeNetwork,design51,graphNodes}=vm.runInNewContext(
   fs.readFileSync('study/overview.js','utf8')+'\n;({rank51,edge51,arrangeNetwork,design51,graphNodes})');
 assert.deepEqual([...rank51([1,1,4,7,0])],[1/6,1/6,2/3,1,0]);
 const data=[0,1,5].map((rate,i)=>({id:String(i),rate,title:'Example'}));
 const edges=[{i:0,j:1,weight:1,why:[{type:'topic',weight:1}]},{i:0,j:2,weight:9,why:[{type:'doi',weight:9}]}];
 const nodes=graphNodes(data,edges,new Map(data.map(d=>[d.id,['g']])),'all');
 for(const e of edges){e.a=nodes[e.i];e.b=nodes[e.j]}
 arrangeNetwork(nodes,edges,580,350,nodes[0],'network');
 const length=e=>Math.hypot(e.a.x-e.b.x,e.a.y-e.b.y);
 assert(edge51(edges[0])<edge51(edges[1])&&length(edges[0])>length(edges[1])*1.25);
 assert(nodes[2].r>nodes[1].r);
 for(const mode of ['network','groups','time']){
   arrangeNetwork(nodes,edges,580,350,null,mode,'rating');
   assert(nodes[2].r>nodes[1].r&&nodes[1].r>nodes[0].r)
 }
 assert.equal(design51({title:'Systematic review of randomized controlled trials'}),'系统综述');
 assert.equal(design51({title:'Prospective cohort study'}),'队列研究');
 assert.equal(design51({title:'文献资料'}),'设计未识别');
 console.log('PASS paper weights, physical separation, rating view, design cues and rank ties');
}

// Citation direction, missingness, ties and spreadsheet input.
{
 const m=vm.runInNewContext(fs.readFileSync('study/overview.js','utf8')+'\n'+fs.readFileSync('study/citations.js','utf8')+'\n;({rank52,network52,csv52,quality52})');
 const x=Object.freeze([3,0,null,3,'1',-1,Infinity].map((count,id)=>Object.freeze({count,id})));
 assert.equal(m.rank52(x,.1).map(r=>r.id).join(),'0,3');
 assert.equal(m.rank52(x,1).length,3);
 const result=m.network52([{id:'a'},{id:'b'},{id:'c'}],[{from:'a',to:'b'},{from:'a',to:'b'},{from:'b',to:'b'},{from:'c',to:'missing'}]);
 assert.equal(result.links.length,1);assert.equal(result.rows[1].incoming,1);assert.equal(result.rows[0].incoming,0);
 assert.match(m.csv52([[' =2','a"b']]),/' =2","a""b/);
 assert.equal(m.quality52({title:'Randomized trial',types:'Systematic Review'}).design,'系统综述');
 assert.equal(m.quality52({title:'Journal',types:'Journal Article'}).design,'设计未识别');
}
{
 const {label53:f}=vm.runInNewContext(fs.readFileSync('study/overview.js','utf8')+'\n;({label53})');
 const above=f(50,50,5,20,100,100,[]);
 assert.equal(above.y,24);
 const below=f(50,50,5,20,100,100,Object.freeze([Object.freeze(above)]));
 assert.equal(below.y,60);
 assert.equal(f(50,50,5,20,100,100,[above,below]),null);
 assert.equal(f(50,50,10,20,100,100,[above,below]).x,65);
 assert.equal(f(50,50,5,120,100,100,[]),null);
 assert.equal(f(5,8,4,22,100,100,[]),null);
}

{
 const pair=vm.runInNewContext(fs.readFileSync('study/overview.js','utf8')+'\n;pair54');
 const a=Object.freeze({id:'test',x:3,y:8,time:6});
 assert(pair(a,{...a,time:406,x:9},400));
 for(const patch of [{x:9,y:9},{time:5},{time:407},{x:NaN},{id:'other'},{id:''},{y:null}]){
   assert(!pair(a,{...a,...patch},400));
 }
 assert(!pair(null,a,400));assert(!pair(a,a,Infinity));
 console.log('PASS graph double-click identity, time and distance');
}

{
 const api=vm.runInNewContext(['overview','unified','reading'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n')+'\n;({sort55,paperVerdict,readingBrief,pdfName55,proposedName84})');
 const a=Object.freeze([{title:'A10',date:2024,impact:null,star:false,rating:0},{title:'A2',date:2022,impact:0,star:true,rating:4},{title:'B',impact:10,read:2,rating:5}].map(Object.freeze));
 for(const [field,desc,expected] of [['date',true,'012'],['date',false,'102'],['impact',true,'210'],['impact',false,'120'],['title',false,'102'],['rating',true,'210'],['rating',false,'120'],['star',true,'102'],['read',true,'210']]){
   assert.equal(api.sort55(a,field,desc).map(x=>a.indexOf(x)).join(''),expected)
 }
 for(const title of ['18(6)目次','2025学位论文外审意见表','学位论文抽检名单'])assert.equal(api.paperVerdict({title,doi:'10.1234/test',sample:'Journal of Research. Keywords: health.'}),false);
 assert.notEqual(api.paperVerdict({title:'12345.dvi',doi:'10.1234/test',sample:'Journal of Research.'}),true);
 assert.equal(api.paperVerdict({title:'12345.dvi',sample:'Abstract: Methods: We compared walking. Results: Better function. Keywords: walking'}),true);
 assert.equal(api.pdfName55({title:'First / Study: 2',zh:'翻译',year:'2022-04-06'}),'2022-04-06 － First Study 2');
 assert.equal(api.pdfName55({title:'No date'}),'');
 assert.equal(api.proposedName84({title:'2021-17-2747.pdf'}),'');
 assert.equal(api.proposedName84({title:'2021-17-2747.pdf',frontTitle84:'训练后步行能力的变化'}),'训练后步行能力的变化');
 assert.equal(api.proposedName84({title:'2021-17-2747.pdf',aliasTitle:'已有题录优先',frontTitle84:'首页识别题名',year:'2024'}),'2024 － 已有题录优先');
 assert.equal(api.proposedName84({title:'2024 － Study: A/B?',year:'2024'}),'2024 － Study: A/B?');
 assert.equal(api.pdfName55({title:'12345.dvi',year:'2023'}),'');
 const doc=api.readingBrief({parts:[{kind:'body',text:'Correspondence: University A'},{kind:'body',text:'2. Results\nIn all 36 participants, walking distance increased by 15 m over eight weeks.\nReferences\nJ Smith et al.'}]});
 assert(doc.rows.some(r=>r.text.includes('15 m')&&r.refs.includes(1)));
 assert(!JSON.stringify(doc).includes('Smith'));
 console.log('PASS library sorting, document boundaries, safe suggested names and traceable results')
}
{
 const {hit56,combine56}=vm.runInNewContext(fs.readFileSync('study/desk.js','utf8')+'\n;({hit56,combine56})',{});
 const d={title:'ＡＢＣ ＋ walking',ids:['a','alias']};
 assert(hit56(d,{terms:'中文、abc'}));
 assert(!hit56(d,{terms:'a.c,  ;'}));
 assert(!hit56(d,{terms:'walking',omit:['alias']}));
 assert(hit56(d,combine56({terms:'walking',omit:['a']},{terms:'other',keep:['a']})));
}
{
 const {plan45,providers46,providerDetails57,normalizeEndpoint60}=vm.runInNewContext(code+'\n;({plan45,providers46,providerDetails57,normalizeEndpoint60})',{Blob,TextEncoder});
 assert.equal(normalizeEndpoint60('https://ws-demo.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/','https://fallback.example/v1/chat/completions'),'https://ws-demo.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/chat/completions');
 assert.equal(normalizeEndpoint60('','https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'),'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions');
 assert.equal(providers46.length,4);
 assert(providerDetails57.length>=5);
 for(const item of providerDetails57){
   assert(item.pros&&item.cons&&item.privacy&&!/￥|\$\d|元\/百万/.test(item.privacy));
 }
 const p1=plan45({strategy:'api',policy:'local',choice:'off',profiles57:[{id:'a',enabled:true}],autoAuthorize57:true});
 assert(p1.valid&&p1.summary.includes('授权范围内自动发送'));
 const p2=plan45({strategy:'smart',policy:'cloud',address:'https://api.deepseek.com/chat/completions',remoteModel:'deepseek-flash',choice:'q9',q9:true,autoAuthorize57:false});
 assert(p2.valid&&p2.summary.includes('逐次确认'));
 console.log('PASS 57 provider guidance, multi-profile plan validation and one-time auth summary');
}

// The UI paths run with an in-memory desk, without a native service.
{
 const requests=[],box={querySelectorAll:()=>[]};
 const desk={state:{searchRecent81:['synthetic-topic']},all:[
   {id:'first-1234',authors:'Lin',year:'2025',title:'First'},
   {id:'second-1234',authors:'Lin',year:'2025',title:'Second'}
 ]};
 const mocks={desk,window:{webkit:{messageHandlers:{study:{}}}},render(){},esc:String,
   $:id=>id==='statusLights69'?box:null,aiBusy69:{active:0},
   config:{strategy:'local',policy:'local',modelShare48:false,profiles57:[{
     id:'demo',name:'Test',model:'local',enabled:false,savedKey:true,usage77:{balanceSupported:true}}]},
   nativeRequest:async op=>{requests.push(op)},lab47:{meta:d=>d,metric:()=> '中文核心 (2025)'}};
 const script=fs.readFileSync('study/writing.js','utf8')
   .replace('return {open,draw};','return {open,draw,stable83,plan83};')
   .replace('return {open,draw};','return {open,draw,parseMetric};');
 const app=fs.readFileSync('study/app.js','utf8');
 const {studio,search}=vm.runInNewContext(script+'\n'+app.slice(app.indexOf('function fmtTokens77'),app.indexOf('function nativeRequest'))+
   '\nrenderStatusLights69();searchHub79.open();({studio:writingStudio67,search:searchHub79})',mocks);
 assert.deepEqual(requests,[]);
 assert.equal(search.parseMetric({}).ifNum,0);
 assert.equal(search.parseMetric({}).q,'');
 assert.throws(()=>studio.plan83(['Body','References','Appendix'],'gbt'),/未发现/);
 assert.throws(()=>studio.plan83(['{@Lin2025_1234}'],'gbt'),/多篇/);
 assert.throws(()=>studio.plan83(['{@missing}'],'gbt'),/未匹配/);
 const [a,b]=desk.all.map(p=>studio.stable83(p.id));
 assert.notEqual(a,b);
 const plan=studio.plan83(['{@'+b+'} then {@'+a+'} and {@'+b+'}','References','Original','Appendix'],'apa');
 assert.equal(plan.markers83[b].inline,'(Lin, 2025)');
 assert.match(plan.refs[0],/Second/);
 assert.equal(plan.refs.length,2);
 assert.equal(plan.lines.at(-1),'Appendix');
 assert.equal(studio.plan83(['{@'+b+'}'],'apa',true).lines[0],'[1]');
 console.log('PASS 83 offline status and search, exact citations, collision refusal, APA and original tail');
}
