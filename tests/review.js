const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=['core','research','review'].map(k=>fs.readFileSync('study/'+k+'.js','utf8')).join('\n');
const {srCounts,srMove,srFlow,srSheets,srCells,workbook}=vm.runInNewContext(src+'\n;({srCounts,srMove,srFlow,srSheets,srCells,workbook})',{TextEncoder,Blob});
const initial={name:'A&B <x>',scope:'本库',protocol:'test',created:'today',events:[],rows:Array.from({length:7},(_,i)=>({id:'r'+i,ids:i?['r'+i]:['r0','copy'],stage:'todo',title:'=SUM(3,4)'}))};
let p=initial;
const move=(ids,to,reason='')=>p=srMove(p,ids.map(i=>'r'+i),to,reason);
assert.throws(()=>move([0],'include'));
assert.throws(()=>move([1],'reject','  '));
move([1],'reject','范围不符');move([0,2,3,4,5],'seek');move([4],'lost','缺全文');move([0,2,3],'full');move([0],'include');move([2],'exclude','<wrong>');
const n=srCounts(p);
assert.equal(n.raw,8);assert.equal(n.duplicates,1);assert.equal(n.total,7);
assert.equal(n.screened,6);assert.equal(n.requested,5);assert.equal(n.obtained,3);assert.equal(n.include,1);
assert.equal(initial.events.length,0);assert.equal(initial.rows[0].stage,'todo');assert.equal(n.reasons.get('<wrong>'),1);
assert(srFlow(p).includes('&lt;wrong&gt;'));assert(!srFlow(p).includes('<x>'));
const abs='A randomized controlled trial. We enrolled 100 patients. The intervention group received 30 minutes of training. The control group received placebo. Results: Pain improved significantly (P=0.001).';
const rows=srCells([{kind:'note',text:abs,label:'private'}]);assert(rows.every(x=>!x));
const sheets=srSheets(p,new Map([['r0',{abstract:abs}]]));
assert.equal(sheets[1][1].length,8);assert.equal(sheets[2][1].length,2);assert.equal(sheets[3][1].length,9);
assert(sheets[3][1].some(a=>a[2].includes('摘要')&&a[3].includes('100 patients')));
move([0],'full');assert.equal(srCounts(p).include,0);
workbook(sheets).arrayBuffer().then(buf=>{
 if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(buf));
 console.log('PASS review stages, reasons, dedup, undo, notes, provenance, PRISMA counts and included-only workbook')
})
const extra56=vm.runInNewContext(src+'\n;({srQuery56,srLandscape56,srNext56})',{TextEncoder,Blob});
assert.equal(extra56.srQuery56(['pain，疼痛','exercise','ignored']),'("pain" OR "疼痛") AND ("exercise")');
assert.equal(extra56.srNext56(initial)[1],'todo');
assert(extra56.srLandscape56([{title:'Systematic review'}]).includes('1 篇'));
assert(srSheets({...initial,search56:'demo',outline56:'test'},new Map())[0][1].some(r=>r[1]==='demo'));
