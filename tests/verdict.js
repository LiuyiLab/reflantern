// Independent negative controls for the UI verifier. No production data.
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { verify, selfTest } = require('./ui-verdict')
selfTest()
const base = {}
for (const [key, accepted] of Object.entries({home:24, folders:24, read:24, menu:24, excluded:0, restored:1})) {
  base[key] = {errors:[], width:1050, scroll:1050, accepted, hidden:26-accepted, checked:key==='menu'?24:0}
}
Object.assign(base.folders, {open:true, add:true, exclude:true})
Object.assign(base.read, {evidence:4, affiliation:false, resized:true})
base.menu.batchExclude=true
assert.deepEqual(verify(base), [])
let count=0
function reject(broken, field) {
  const result=verify(broken)
  assert.ok(Array.isArray(result) && result.length>0, field)
  count++
}
for (const invalid of [null, false, [], 1, {}]) reject(invalid,'root')
for (const [name,row] of Object.entries(base)) {
  const missing=structuredClone(base)
  delete missing[name]
  reject(missing,name)
  for (const [key,value] of Object.entries(row)) {
    const wrong = typeof value==='boolean' ? !value : key==='errors' ? ['exception'] :
      key==='width' ? 0 : key==='scroll' ? 1070 : value+1
    for (const bad of [null, undefined, String(value), wrong]) {
      const item=structuredClone(base)
      if (bad===undefined) delete item[name][key]
      else item[name][key]=bad
      reject(item,name+'.'+key)
    }
  }
}
console.log('PASS',count,'independent negative controls')
if (process.argv[2]) {
  const problems=verify(JSON.parse(fs.readFileSync(process.argv[2],'utf8')))
  assert.deepEqual(problems,[])
  console.log('PASS measured WebKit frames')
}
