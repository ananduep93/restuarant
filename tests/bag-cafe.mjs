import assert from 'node:assert/strict'
import {launch,origin} from './runner.mjs'
const b=await launch()
try{
 for(const width of [1366,390,320]){
  const phone=width<800
  const p=await b.newPage({viewport:{width,height:phone?800:768},isMobile:phone,hasTouch:phone})
  const press=selector=>phone?p.tap(selector):p.click(selector)
  await p.goto(origin,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('.moving')
  await p.evaluate(()=>document.fonts.ready)
  await press('[data-add="filter-coffee"]')
  await p.waitForSelector('#toast button')
  const r=await p.locator('#toast').boundingBox()
  assert.ok(r.height<=90&&r.x>=0&&r.x+r.width<=width,JSON.stringify(r))
  console.log(width,'toast',r)
  await p.locator('#toast').screenshot({path:'evidence/toast-'+width+'.png'})
  await press('#toast button')
  assert.match(await p.innerText('#panel'),/Filter Coffee/)
  await press('.close')
  for(const progress of [0,1,0]){
   await p.evaluate(t=>{
    const c=document.querySelector('#kitchen')
    scrollTo({top:c.getBoundingClientRect().top+scrollY+(3+t)/4*(c.offsetHeight-c.querySelector('.pin').offsetHeight),behavior:'instant'})
   },progress)
   const drink=progress?'cold-mocha':'iced-latte'
   await p.waitForSelector('#kitchen[data-ready=yes][data-active="'+drink+'"] .product:visible')
   const box=await p.locator('#kitchen .art').boundingBox()
   const x=Math.round(box.x+box.width/2), y=Math.round(box.y+box.height/2)
   const client=await p.context().newCDPSession(p)
   const touch=(type,dx)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:dx==null?[]:[{x:x+dx,y}]})
   if(phone){await touch('touchStart',0);await touch('touchMove',-36)}
   else await p.mouse.move(x-36,y+16)
   await p.waitForTimeout(180)
   await p.screenshot({path:'evidence/'+drink+width+'.png'})
   assert.equal(await p.locator('#kitchen .volume:visible').count(),0)
   assert.ok(await p.locator('#kitchen .product:visible').first().evaluate(img=>img.naturalWidth>100))
   if(phone)await touch('touchEnd')
   else await p.mouse.move(10,10)
   await client.detach()
  }
  console.log(width,'bag, café viewport, latte and mocha passed')
  await p.close()
 }
}finally{await b.close()}
