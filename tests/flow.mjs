import {launch,origin} from './runner.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const b=await launch()
try{
 for(const [width,height] of [[390,844],[1366,800],[360,640]]){
  const p=await b.newPage({viewport:{width,height},isMobile:width<800,hasTouch:width<800})
  p.setDefaultTimeout(10000)
  if(process.env.BUILD_PREVIEW)await p.route(origin+'/**',async route=>{
   const name=new URL(route.request().url()).pathname.slice(1)||'index.html'
   if(!/^[a-z0-9./-]+$/.test(name)||name.includes('..'))return route.abort()
   await route.fulfill({path:resolve('dist',name)})
  })
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const snap=part=>p.screenshot({path:'evidence/flow-'+width+'-'+part+'.png'})
  await p.goto(origin,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('.moving')
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForFunction(()=>document.querySelector('.heroArt img').naturalWidth>100)
  await p.waitForTimeout(1050)
  await snap('arrival')
  await p.waitForSelector('#grid article')
  const sample=async(id,f)=>{
   await p.evaluate(([id,f])=>{
    const el=document.getElementById('kitchen')
    if(id==='cafe')f=(3+f)/4
    else if(f>0)f/=2
    const h=el.querySelector('.pin').offsetHeight
    const delta=f<0?f*h:f*(el.offsetHeight-h)
    scrollTo({top:el.getBoundingClientRect().top+scrollY+delta,behavior:'instant'})
   },[id,f])
   await p.waitForSelector('#kitchen[data-ready=yes]',{state:'attached'})
   await p.evaluate(async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)})
   return p.evaluate(()=>{
    const boxes=[...document.querySelectorAll('.show .product,.show canvas.volume')].filter(img=>!img.hidden&&img.style.visibility!=='hidden').map(img=>{
     const r=img.getBoundingClientRect()
     return [img.closest('section').id,Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]
    }).filter(([,x,y])=>x>=0&&x<=innerWidth&&y>0&&y<innerHeight)
    const active=[...document.querySelectorAll('.show .pin')].filter(pin=>!pin.inert&&pin.getBoundingClientRect().top<3&&pin.getBoundingClientRect().bottom>innerHeight-3)
    return {boxes,active:active.map(pin=>pin.parentNode.dataset.active),width:document.documentElement.scrollWidth,nav:getComputedStyle(document.querySelector('#mast')).backgroundColor}
   })
  }
  const stops=[['kitchen',-.42],['kitchen',0],['kitchen',.20],['kitchen',.25],['kitchen',.30],['kitchen',.5],['kitchen',.75],['kitchen',1],['cafe',-.6],['cafe',-.5],['cafe',-.4],['cafe',0],['cafe',.4],['cafe',.5],['cafe',.6],['cafe',1]]
  const rows=[]
  for(const [id,f] of stops){
   const r=await sample(id,f)
   if([-.42,.25,-.5,0,.5,1].includes(f))await snap(id+f)
   assert.equal(r.nav,'rgba(0, 0, 0, 0)')
   assert.equal(r.width,width)
   if(!(id==='kitchen'&&f<0))assert.equal(r.active.length,1,JSON.stringify({id,f,r}))
   if(id==='cafe'&&f===-.5||id==='kitchen'&&f===.25||id==='cafe'&&f===.5)assert.equal(r.boxes.length,2,JSON.stringify({id,f,r}))
   rows.push(r)
  }
  for(const [id,f] of stops.reverse()){
   const r=await sample(id,f)
   const expected=rows.pop()
   assert.deepEqual(r.active,expected.active)
   assert.deepEqual(r.boxes,expected.boxes,id+' '+f+' '+JSON.stringify([r.boxes,expected.boxes]))
  }
  const touch=width<800
  const client=await p.context().newCDPSession(p)
  for(const id of ['kitchen','cafe','gallery','menu']){
   if(touch)await p.tap('#more')
   const selector=(touch?'#panel':'#mast')+' nav a[href$="#'+id+'"]'
   if(touch)await p.tap(selector)
   else await p.click(selector)
   await p.waitForFunction(id=>Math.abs(document.getElementById(id).getBoundingClientRect().top)<3,id)
   if(id!=='kitchen')continue
   await p.waitForTimeout(250)
   if(!touch)await p.mouse.move(width/2,height/2)
   const y=await p.evaluate(()=>scrollY)
   for(const dir of [1,-1]){
    if(touch){
     const fire=(type,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:width/2,y}]:[]})
     const start=height*.43+dir*80
     await fire('touchStart',start)
     for(let i=1;i<=8;i++){
      await fire('touchMove',start-dir*i*20)
      await p.waitForTimeout(25)
     }
     await p.waitForTimeout(200)
     await fire('touchEnd')
    }else await p.mouse.wheel(0,dir*140)
    await p.waitForFunction(([y,dir])=>dir===1?scrollY>y+80:scrollY<y+50,[y,dir])
   }
  }
  console.log(width,'navigation and vertical',touch?'touch':'wheel','passed')
  assert.deepEqual(errors,[])
  console.log(width,'forward and reverse positions, visible dishes, header and boundary controls passed')
  await p.close()
 }
}finally{await b.close()}
