import {Chain,guide} from '../core.ts'
import fs from 'node:fs'
const {records,method}=JSON.parse(fs.readFileSync(process.argv[2],'utf-8'))
const rows=records.filter(r=>r.mode==='test')
if(!rows.length)throw new Error("No Test clips in this file")
const clips=new Map()
for(const r of rows){
 if(!clips.has(r.clip))clips.set(r.clip,[])
 clips.get(r.clip).push(r)
}
const latest=new Map()
function score(a){
 const correct=a.filter(r=>r.target===r.guess)
 const times=a.map(r=>r.ms).sort((a,b)=>a-b)
 const fps=a.map(r=>r.fps).sort((a,b)=>a-b)
 return {frames:a.length,correct:correct.length,accuracy:(100*correct.length/a.length).toFixed(1)+'%',aboveThreshold:correct.filter(r=>r.confidence>=.85).length,lost:method==='landmarks'?a.filter(r=>r.hands===0).length:'n/a',fps:fps[Math.floor(fps.length/2)],p95ms:times[Math.ceil(times.length*.95)-1].toFixed(1)}
}
console.log(method,clips.size,'Test clips. Isolated replay uses saved smoothed scores and starts each clip with empty state.')
let n=0
console.table([...clips.values()].map(a=>{
 const target=a[0].target
 latest.set(target,a)
 const chain=new Chain()
 const locks=[]
 for(const r of a){
 const last=chain.last
 chain.step(r.t,r.confidence>=.85?r.guess:'')
 if(chain.last!==last)locks.push(r.guess+' @ '+Math.round(r.t)+'ms')
 }
 return {clip:++n,target,...score(a),locks:locks.join(', ')}
}))
for(const [scope,a] of [['All tests',rows],['Latest per target',[...latest.values()].flat()]]){
 const labels=[...Object.keys(guide),'none']
 const f1=labels.map(l=>{
 const tp=a.filter(r=>r.target===l&&r.guess===l).length
 return 2*tp/(a.filter(r=>r.target===l).length+a.filter(r=>r.guess===l).length||1)
 })
 console.log(scope,score(a),'macro F1 over seven labels', (f1.reduce((s,v)=>s+v,0)/7).toFixed(3))
}
