import {launch} from './runner.mjs'
import fs from 'node:fs'
import {serve,url} from './local.mjs'
const server=await serve(),b=await launch()
const results=[]
try{
for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:width===390?844:900}})
 await p.goto(url)
 await p.waitForSelector('.moving',{timeout:4000})
 await p.evaluate(()=>document.fonts.ready)
 const bytes=await p.evaluate(()=>performance.getEntriesByType('resource').reduce((s,e)=>s+e.encodedBodySize,performance.getEntriesByType('navigation')[0].encodedBodySize))
 for(let pass=0;pass<3;pass++){
  const run=await p.evaluate(async()=>{
   const start=performance.now(),gaps=[],tasks=[]
   const observer=new PerformanceObserver(l=>tasks.push(...l.getEntries().map(e=>e.duration)))
   observer.observe({type:'longtask'})
   let last=start
   do{
    const t=await new Promise(requestAnimationFrame)
    gaps.push(+(t-last).toFixed(2));last=t
    scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*(.5-.5*Math.cos((t-start)/20000*2*Math.PI)),behavior:'instant'})
   }while(last-start<20000)
   scrollTo({top:0,behavior:'instant'});observer.disconnect()
   const sorted=[...gaps].sort((a,b)=>a-b)
   return {motion:!!document.querySelector('#world'),p50:sorted[Math.floor(.5*gaps.length)],p95:sorted[Math.floor(.95*gaps.length)],slow:gaps.filter(t=>t>33.34).length,tasks,gaps}
  })
  results.push({width,bytes,pass,...run})
  console.log(width,pass,bytes,run.motion,run.p50,run.p95,run.slow,run.tasks)
  fs.writeFileSync('evidence/trace.json',JSON.stringify(results))
 }
 await p.close()
}
}finally{await b.close();server.kill()}
