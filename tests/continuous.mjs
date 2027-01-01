import {launch,origin} from './runner.mjs'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:width===390?844:768},isMobile:width===390,hasTouch:width===390})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(6000)
  await p.goto(origin)
  await p.waitForSelector('.moving')
  const snap=name=>p.screenshot({path:'evidence/scroll'+width+name+'.jpg'})
  const step=async t=>{
   await p.evaluate(t=>scrollTo({top:document.querySelector('.track').offsetHeight*t/5,behavior:'instant'}),t)
   await p.waitForTimeout(150)
  }
  await p.waitForFunction(()=>document.querySelector('.heroArt img').naturalWidth>100)
  await step(.32)
  await p.waitForSelector('.heroBackdrop')
  await snap('blend')
  await p.waitForSelector('.heroBackdrop',{state:'detached'})
  assert.equal(await p.locator('.heroArt img').count(),1)
  for(const t of [1,2,3,4,5,4,3,2,1,0]){
   await step(t)
   await p.waitForSelector('[data-pick="'+t+'"][aria-pressed=true]')
   assert.equal(await p.locator('.heroArt img').count(),1)
   if(t===3||t===5)await snap(t)
  }
  await p.click(width===390?'.dock .get':'.custom .get')
  await p.waitForSelector('.foodFlight')
  await p.waitForTimeout(170)
  await snap('flight')
  await p.waitForSelector('#toast button')
  assert.equal(await p.innerText('.intro h1'),'Iced Latte')
  await snap('added')
  assert.match(await p.innerText('#toast'),/Added 1 × Iced Latte/)
  await p.click('#toast button')
  assert.match(await p.innerText('#panel'),/Iced Latte/)
  await p.click('.close')
  if(width===390){
   await p.click('#more')
   await p.click('#menuMotion')
   await p.waitForSelector('.still')
   assert.equal(await p.locator('.track').evaluate(el=>el.offsetHeight),0)
  }
  assert.deepEqual(errors,[])
  console.log(width,'scroll in both directions, flight, receipt and bag passed')
  await p.close()
 }
}finally{await browser.close()}
