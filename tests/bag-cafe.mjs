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
  // Model a reused WebGL context created at a much larger size.
  await p.evaluate(()=>{
   const canvas=document.querySelector('#cafe .volume')
   canvas.width=canvas.height=1100
   canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false})
  })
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
    const c=document.querySelector('#cafe')
    scrollTo({top:c.getBoundingClientRect().top+scrollY+t*(c.offsetHeight-c.querySelector('.pin').offsetHeight),behavior:'instant'})
   },progress)
   const drink=progress?'cold-mocha':'iced-latte'
   await p.waitForSelector('#cafe[data-ready=yes][data-active="'+drink+'"] .product:visible')
   await p.screenshot({path:'evidence/'+drink+width+'.png'})
   assert.ok(await p.locator('#cafe .volume').evaluate(c=>{
    const gl=c.getContext('webgl2')
    const [,,w,h]=gl.getParameter(gl.VIEWPORT)
    return w===gl.drawingBufferWidth&&h===gl.drawingBufferHeight&&w<1100
   }))
  }
  console.log(width,'bag, café viewport, latte and mocha passed')
  await p.close()
 }
}finally{await b.close()}
