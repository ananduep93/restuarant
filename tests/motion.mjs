import {launch,origin} from './runner.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 for(const [width,height] of [[1264,660],[390,844],[360,640]]){
 const p=await b.newPage({viewport:{width,height}})
 p.setDefaultTimeout(5000)
 p.on('pageerror',err=>console.error(err.message))
 await p.goto(origin)
 await p.waitForSelector('.moving')
 await p.evaluate(()=>document.fonts.ready)
 const snap=async name=>p.screenshot({path:'evidence/motion-'+width+'-'+name+'.jpg'})
 const move=async pos=>p.evaluate(async pos=>{
  const top=typeof pos==='number'?pos*innerHeight:document.querySelector(pos).getBoundingClientRect().top+scrollY
  scrollTo({top,behavior:'instant'})
  for(let i=0;i<8;i++)await new Promise(requestAnimationFrame)
 },pos)
 assert.equal((await p.locator('#arrival').boundingBox()).width,width)
 await snap('hero')
 await move(.32);await snap('feature')
 await move(.76);await snap('options')
 await move('#story');await snap('story')
 await move('#kitchen');await p.waitForSelector('#kitchen[data-ready=yes]')
 await snap('kitchen')
 assert.ok(await p.locator('#kitchen .product:visible').isVisible())
 assert.ok(await p.locator('#kitchen .steps button:last-child').evaluate(btn=>{
  const r=btn.getBoundingClientRect()
  return btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
 }))
 await p.click('#kitchen .side')
 await p.click('#kitchen .inspect')
 await p.waitForTimeout(550)
 await snap('zoom')
 assert.equal(await p.innerText('#kitchen strong'),'₹249')
 await p.click('#kitchen .add')
 await p.click('.openbag')
 assert.match(await p.innerText('#panel'),/Raita/)
 await p.keyboard.press('Escape')
 const rect=await p.locator('#kitchen .art').boundingBox()
 await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
 await p.mouse.down()
 await p.mouse.move(rect.x+rect.width/2-82,rect.y+rect.height/2,{steps:8})
 await p.mouse.up()
 await p.waitForSelector('#kitchen[data-active=mutton-dum-biriyani] .add:enabled')
 await move('#cafe');await snap('cafe')
 console.log(width,'OK')
 await p.close()
 }
}finally{await b.close()}
