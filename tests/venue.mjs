import {serve,url} from './local.mjs'
import {launch} from './runner.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server=await serve(),b=await launch()
try{
for(const [width,height] of [[1280,820],[390,844]]){
 const p=await b.newPage({viewport:{width,height}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 p.setDefaultTimeout(6000)
 await p.goto(url)
 await p.waitForSelector('.moving')
 await p.evaluate(()=>document.fonts.ready)
 const assets=await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>[e.name.split('/').pop(),e.encodedBodySize]))
 console.log(width,assets,assets.reduce((s,e)=>s+e[1],0))
 async function move(id,f=0){
  await p.evaluate(async([id,f])=>{
   const e=document.getElementById(id)
   scrollTo({top:e.getBoundingClientRect().top+scrollY+f*(e.offsetHeight-innerHeight),behavior:'instant'})
   for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)
  },[id,f])
 }
 for(const [id,f] of [['arrival'],['story'],['kitchen',.5],['cafe',1],['menu'],['order'],['gallery'],['visit'],['kitchen',0]]){
  await move(id,f)
  if(id==='kitchen'||id==='cafe')await p.waitForSelector('#'+id+'[data-ready=yes]')
  await p.screenshot({path:'evidence/'+width+'-'+id+(f||'')+'.jpg'})
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
 }
 assert.ok(await p.locator('#kitchen[data-active=malabar-chicken-biriyani]').count())
 assert.equal(await p.locator('#world').count(),1)
 await p.click('#motion')
 await p.waitForSelector('.still')
 assert.equal(await p.locator('#world').count(),0)
 await p.click('#kitchen [data-i="2"]')
 await p.click('#kitchen .add')
 assert.equal(await p.innerText('.openbag b'),'1')
 await p.click('#motion')
 await p.waitForSelector('.moving')
 assert.deepEqual(errors,[])
 console.log(width,'all chapters, return and still bag passed')
 await p.close()
}
}finally{await b.close();server.kill()}
