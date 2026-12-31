import {launch,origin} from './runner.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await launch(), results=[]
try{
for(const [width,height] of [[390,844],[1440,900]])for(const mode of ['live','frames','still']){
 const p=await b.newPage({viewport:{width,height},hasTouch:width<500})
 p.setDefaultTimeout(10000)
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(origin+'/trial?mode='+mode)
 await p.waitForSelector('[data-ready=yes][data-mode='+mode+']')
 await p.evaluate(()=>document.fonts.ready)
 const data=await p.evaluate(async mode=>{
 const $=s=>document.querySelector(s), el=$('#kitchen'), max=document.documentElement.scrollHeight-innerHeight
 const names=['Malabar Chicken','Mutton Dum','Prawn'],prices=[229,319,289]
 const tick=()=>new Promise(requestAnimationFrame)
 let last=await tick(),frames=[],bad=[]
 if(mode!=='still')for(let i=0;i<=120;i++){
  const v=(60-Math.abs(i-60))/30
  scrollTo(0,max*v/2)
  const t=await tick()
  frames.push(t-last);last=t
  const k=+el.querySelector('[aria-pressed=true]').dataset.i
  if(!$('h2').textContent.includes(names[k])||!$('strong').textContent.includes(prices[k])||!$('.add').ariaLabel.includes(names[k])||!$('.product:not([hidden])').alt.includes(names[k]))bad.push(i)
 }
 const bytes=performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0)
 return {frames,bad,bytes,max}
 },mode)
 assert.deepEqual(data.bad,[])
 for(const [i,k] of [0,1,2,1,0].entries()){
  if(mode==='still')await p.locator('[data-i="'+k+'"]').click()
  else await p.evaluate(y=>scrollTo(0,y),data.max*k/2)
  await p.waitForSelector('[data-i="'+k+'"][aria-pressed=true]')
  await p.locator('.add').click()
  if(i===3||i===0)await p.screenshot({path:'evidence/'+width+'-'+mode+'-'+(i?'reverse':'start')+'.jpg'})
 }
 await p.locator('#bag').click()
 assert.deepEqual(await p.locator('#rows p').allTextContents(),['Malabar Chicken Biriyani · ₹229','Mutton Dum Biriyani · ₹319','Prawn Biriyani · ₹289','Mutton Dum Biriyani · ₹319','Malabar Chicken Biriyani · ₹229'])
 if(mode!=='still'){
  await p.locator('#close').click()
  await p.evaluate(y=>scrollTo(0,y),data.max*.25)
  await p.waitForSelector('.add:disabled')
  await p.screenshot({path:'evidence/'+width+'-'+mode+'-covered.jpg'})
 }
 assert.deepEqual(errors,[])
 const sorted=[...data.frames].sort((a,b)=>a-b)
 const result={width,height,mode,bytes:data.bytes,p50:sorted[60],p95:sorted[114],bad:data.bad,frames:data.frames}
 console.log(width,mode,result.bytes,result.p50,result.p95)
 results.push(result);fs.writeFileSync('evidence/trial.json',JSON.stringify(results,null,2))
 await p.close()
}
const p=await b.newPage()
await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null})
await p.goto(origin+'/trial')
await p.waitForSelector('[data-mode=still][data-ready=yes]',{timeout:5000})
console.log('WebGL unavailable fallback passed')
}finally{await b.close()}
