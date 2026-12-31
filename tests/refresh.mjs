// Run in a visible Chrome window on the display under test. Do not override vsync.
import {chromium,origin} from './runner.mjs'
const browser=await chromium.launch({channel:'chrome',headless:false})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.goto(origin)
 await p.waitForSelector('.moving',{timeout:6000})
 await p.evaluate(()=>document.fonts.ready)
 for(const pass of ['first','repeat'])for(const section of ['idle','arrival','kitchen','cafe','journey']){
 const result=await p.evaluate(async section=>{
  const el=document.querySelector('#'+(section==='idle'||section==='journey'?'arrival':section))
  const y=scrollY+el.getBoundingClientRect().top
  const range=section==='idle'?0:section==='journey'?document.documentElement.scrollHeight-innerHeight:el.offsetHeight-innerHeight
  scrollTo({top:y,behavior:'instant'})
  await new Promise(r=>setTimeout(r,450))
  const frames=[],duration=section==='idle'?1000:section==='journey'?6000:3000
  const start=await new Promise(requestAnimationFrame)
  let last=start
  do{
   const t=await new Promise(requestAnimationFrame)
   if(document.hidden)throw Error('Keep the benchmark visible')
   if(range)scrollTo({top:y+range*(.5-.5*Math.cos(2*Math.PI*(t-start)/duration)),behavior:'instant'})
   frames.push(t-last);last=t
  }while(last-start<duration)
  frames.sort((a,b)=>a-b)
  return {fps:+(1000*frames.length/(last-start)).toFixed(1),p95ms:+frames[Math.floor(.95*frames.length)].toFixed(2),over10ms:frames.filter(x=>x>10).length,motion:document.body.classList.contains('moving')}
 },section)
 console.log(pass,section,result)
 }
}finally{await browser.close()}
