import {launch,origin} from './runner.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(10000)
 const files=[]
 p.on('response',r=>{if(r.ok())files.push(new URL(r.url()).pathname)})
 let release
 const delay=new Promise(resolve=>{release=resolve})
 await p.route('**/mobile/chicken-65.webp',async route=>{await delay;await route.continue()})
 await p.goto(origin,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>document.querySelector('.heroArt img')?.naturalWidth===512)
 await p.waitForFunction(()=>['paneer-pepper-fry','caramel-custard'].every(id=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/mobile/'+id+'.webp'))))
 assert.match(await p.innerText('#story'),/Kozhikode/i)
 assert.match(await p.innerText('#visit'),/Kozhikode/)
 const client=await p.context().newCDPSession(p)
 const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:165}]:[]})
 async function swipe(start,end){
  await touch('touchStart',start);await touch('touchMove',end);await touch('touchEnd')
 }
 await swipe(260,95)
 await p.waitForSelector('.heroBackdrop')
 const sync=await p.evaluate(async()=>{
  const old=document.querySelector('.heroBackdrop')
  const fresh=document.querySelector('.heroArt img')
  await Promise.all([old,fresh].map(el=>el.getAnimations()[0].ready))
  return [getComputedStyle(old).backgroundColor,getComputedStyle(old.parentNode).backgroundColor,
   ...[old,fresh].map(el=>el.getAnimations()[0].startTime)]
 })
 assert.notEqual(sync[0],sync[1]);assert.ok(Number.isFinite(sync[2]));assert.equal(sync[2],sync[3])
 console.log('Preload and transition',sync)
 await p.waitForSelector('.heroBackdrop',{state:'detached'})
 const title=()=>p.innerText('.intro h1')
 assert.equal(await title(),'Paneer Pepper Fry')
 await swipe(260,95)
 await p.waitForTimeout(150)
 assert.equal(await title(),'Paneer Pepper Fry')
 await swipe(260,95)
 await p.waitForSelector('[data-pick="3"][aria-pressed=true]')
 release()
 await p.waitForTimeout(500)
 assert.match(await title(),/Malabar/)
 await swipe(95,260)
 await p.waitForSelector('[data-pick="2"][aria-pressed=true]')
 assert.equal(await title(),'Chicken 65')
 assert.equal(files.filter(x=>x==='/mobile/paneer-pepper-fry.webp').length,1)
 console.log('Delayed load, rapid swipe, reverse and location passed')
}finally{await b.close()}
