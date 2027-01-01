import {mobile} from './feature.js'
import {money,photo} from './products.js'
const clamp=x=>Math.max(0,Math.min(1,x))
export function position(value){
 const index=Math.round(value)
 const d=clamp((Math.abs(index-value)-.26)/.2)
 return {index,lift:1-d*d*(3-2*d)}
}
export function showcase(el,items,onAdd,trial=false,side=null){
 const kitchen=items.length>=3, title=kitchen?'The kitchen':'The café'
 el.innerHTML=`<div class="pin">${kitchen&&!trial?'<div class="threshold" aria-hidden="true"><span>Step into the kitchen</span></div>':''}<div class="showinner">
  <div class="backword" aria-hidden="true"></div><div class="copy"><div class="eyebrow">${title}</div><h2 aria-live="polite"></h2><p></p>
   <div class="buy"><strong></strong><button class="primary add">Add to bag ＋</button></div>
   ${side?'<button class="side" role="switch" aria-checked="false"></button>':''}
  </div>
  <div class="art"><div class="orbit"></div><div class="floaters" aria-hidden="true">${(kitchen?['mint','nut','pepper','nut','mint','nut']:Array(6).fill('bean')).map((type,i)=>'<i class="'+type+' f'+i+'"></i>').join('')}</div><div class="model">${items.map((p,i)=>`<img class="product" alt="${p.name}" ${trial?'':'loading="lazy"'} ${trial?'src':'data-src'}="${innerWidth<=820?mobile(p):p.id==='iced-latte'?'/venue/latte.webp':photo(p,'web')}" ${i?'hidden':''}>`).join('')}<canvas hidden aria-hidden="true"></canvas><img class="frame" hidden alt=""><canvas class="volume" hidden aria-hidden="true"></canvas></div>
  ${side?'<img class="raita" alt="" loading="lazy" src="'+photo(side)+'">':''}
  <button class="inspect" aria-label="Zoom food" aria-expanded="false"><span>＋</span></button></div>
  <div class="choices">${items.map((p,i)=>`<button aria-label="Show ${p.name}" data-i="${i}"><img alt="" ${trial?'':'loading="lazy"'} ${trial?'src':'data-src'}="${photo(p)}"></button>`).join('')}</div>
  <div class="steps"><button aria-label="Previous dish">←</button><span></span><button aria-label="Next dish">→</button></div>
  <div class="swipe-pill" aria-hidden="true"><span>↔</span> Swipe dishes</div>
 </div></div>`
 const $=s=>el.querySelector(s), pin=$('.pin'),canvas=$('canvas'), frame=$('.frame'), pics=[...el.querySelectorAll('.product')],buttons=[...el.querySelectorAll('.choices button')]
 const art=$('.art'),volume=$('.volume'),inspect=$('.inspect')
 const desktopQuery=matchMedia('(min-width:821px)')
 const reducedQuery=matchMedia('(prefers-reduced-motion: reduce)')
 const isSwipeOnly=()=>!trial&&!desktopQuery.matches
 const varCache=new WeakMap()
 function setVar(node,name,val){
  const s=String(val)
  let map=varCache.get(node)
  if(!map){map=Object.create(null);varCache.set(node,map)}
  if(map[name]===s)return
  map[name]=s
  node.style.setProperty(name,s)
 }
 let pinHeight=pin.offsetHeight||innerHeight
 const sizeObserver=new ResizeObserver(()=>{pinHeight=pin.offsetHeight||innerHeight})
 sizeObserver.observe(pin)
 let releaseTimer,mesh,withSide=false,drag,x=0,y=0,lastLidLift=-1,lastLiftStr=''
 function price(){
  const p=items[current]
  if(!side?.available||current>=3)withSide=false
  if(side){
   const drinkSide=current>=3
   const btn=$('.side')
   btn.hidden=false
   btn.setAttribute('aria-hidden',String(drinkSide))
   btn.style.visibility=drinkSide?'hidden':'visible'
   btn.style.pointerEvents=drinkSide?'none':'auto'
   btn.tabIndex=drinkSide?-1:0
  }
  $('strong').textContent=money(p.price+(withSide?side.price:0))
  if(side){
   $('.side').disabled=!side.available
   $('.side').setAttribute('aria-checked',withSide)
   $('.side').textContent=side.available?(withSide?'✓ Raita added':'＋ Add raita')+' · '+money(side.price):'Raita sold out'
   art.classList.toggle('served',withSide)
  }
 }
 if(side)$('.side').onclick=()=>{withSide=!withSide;price()}
 function zoom(){
  art.classList.toggle('zoom')
  inspect.setAttribute('aria-expanded',art.classList.contains('zoom'))
  inspect.firstChild.textContent=art.classList.contains('zoom')?'−':'＋'
 }
 inspect.onclick=zoom
 art.onpointerdown=e=>{
  if(e.target.closest('button'))return
  drag={x:e.clientX,y:e.clientY};art.setPointerCapture(e.pointerId)
 }
 art.onpointermove=e=>{
  if(mode==='still')return
  const box=art.getBoundingClientRect()
  x=drag?(e.clientX-drag.x)/90:(e.clientX-box.left)/box.width*2-1
  y=drag?(e.clientY-drag.y)/90:(e.clientY-box.top)/box.height*2-1
  x=Math.min(1,Math.max(-1,x));y=Math.min(1,Math.max(-1,y))
  schedule()
 }
 function reset(){x=y=0;drag=null;schedule()}
 art.onpointercancel=reset
 art.onpointerleave=()=>{if(!drag)reset()}
 art.onpointerup=e=>{
  if(!drag)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy))choose(current-Math.sign(dx))
  else if(Math.hypot(dx,dy)<9)zoom()
  reset()
 }
 let current=-1,mode='',lid,frames=[],seq=0,busy=false,ready=false,visible=trial
 function select(i){
  current=i
  const p=items[i]; el.dataset.active=p.id
  const drink=i>=3||!kitchen
  el.classList.toggle('drink',drink)
  $('.eyebrow').textContent=drink?'The café':'The kitchen'
  $('h2').innerHTML=p.title+(!drink?'<br><em>Biriyani</em>':'')
  $('.copy p').textContent=p.description
  price()
  $('.backword').textContent=['Malabar','Dum','Prawn','Latte','Mocha'][kitchen?i:i+3]
  if(trial&&mode==='live'&&visible&&ready) $('.copy h2').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:350})
  $('.steps span').textContent='0'+(i+1)+' / 0'+items.length
  const liveImages=!trial&&mode==='live'&&ready
  pics.forEach((img,j)=>{
   if(liveImages){
    if(img.hidden)img.hidden=false
    img.style.visibility=j===i?'visible':'hidden'
   }else{
    img.hidden=j!==i
   }
   buttons[j].setAttribute('aria-pressed',j===i)
  })
  $('.add').setAttribute('aria-label',p.available?'Add '+p.name+' to bag':p.name+' sold out')
  $('.add').textContent=p.available?'Add to bag ＋':'Sold out'
 }
 function travel(moving,v,index,entry,exit){
  const active=moving?index-v+(entry-exit)*.85:0
  const desktop=desktopQuery.matches
  const pose=(node,d,drink=false)=>{
   const bend=drink ? .65 : .52
   // Beyond the midpoint, roll the whole serving away within the stage.
   const u=desktop?clamp((Math.abs(d)-.5)*2):0
   const away=u*u*(3-2*u)
   const lane=d*(1-bend*(1-d*d))
   const limit=.5*(1-bend*.75)
   const travel=u?Math.sign(d)*(limit+(.45-limit)*(1-(1-u)**3)):lane
   setVar(node,'--lane',travel.toFixed(4))
   setVar(node,'--remaining',(1-away).toFixed(4))
   setVar(node,'--passing',(Math.sin(Math.PI*d)**2).toFixed(4))
  }
  setVar(el,'--pan',active.toFixed(4))
  setVar(el,'--sweep',Math.abs(active).toFixed(4))
  setVar(el,'--mid',(Math.sin(Math.PI*active)**2).toFixed(4))
  setVar(el,'--travelZoom',(1-.2*clamp(Math.abs(active)*3)).toFixed(4))
  const keepMounted=!trial&&moving&&ready
  for(let j=0;j<pics.length;j++){
   const img=pics[j],d=j-index+active
   const hide=j!==index&&(!moving||Math.abs(d)>=.995)
   if(keepMounted){
    if(img.hidden)img.hidden=false
    const vis=hide?'hidden':'visible'
    if(img.style.visibility!==vis)img.style.visibility=vis
   }else if(img.hidden!==hide){
    img.hidden=hide
   }
   if(hide)continue
   if(!keepMounted&&j!==index)img.style.visibility='visible'
   const aria=String(j!==index)
   if(img.getAttribute('aria-hidden')!==aria)img.setAttribute('aria-hidden',aria)
   pose(img,d,j>=3)
  }
  pose(volume,active)
  // Bind the brass lid to Malabar (0) on entry or Prawn (2) on close so it rides off with the biriyani and never moves onto drinks.
  const lidOwner=v<1.5?0:2
  pose(canvas,lidOwner-index+active)
  const p=pics[index]
  const aspect=p.naturalHeight?p.naturalWidth/p.naturalHeight:1
  setVar(volume,'--aspect',Math.min(1,aspect).toFixed(4))

 }
 function paint(){
  if(!visible)return
  const swipeOnly=isSwipeOnly()
  if(swipeOnly!==(el.dataset.swipe==='yes'))el.dataset.swipe=swipeOnly?'yes':'no'
  const box=el.getBoundingClientRect(), height=pinHeight||pin.offsetHeight, range=box.height-height
  // On mobile phones, keep scrolling purely vertical; horizontal dish switching is swipe/button driven.
  const v=(mode==='still'||swipeOnly||range<=1)?Math.max(0,current):clamp(-box.top/Math.max(1,range))*(items.length-1)
  const {index,lift:trialLift}=position(v)
  if(!swipeOnly&&index!==current)select(index)
  const moving=mode==='live'&&!swipeOnly, shift=moving?v-index:0
  const entry=moving?clamp(box.top/height):0
  const exit=moving?clamp(1-box.bottom/height):0
  const travelling=moving&&!trial
  const openLift=clamp((.25-entry)/.25*.45+clamp(v/.28)*.55)
 const closeLid=clamp((v-1.95)/.42)
 const lift=trial?trialLift:swipeOnly?1:kitchen?clamp(openLift-closeLid):1
  if(!trial)travel(travelling,v,index,entry,exit)
  const progress=moving?v/(items.length-1):0
  setVar(el,'--progress',progress.toFixed(4))
  setVar(el,'--toss',(moving?1-lift:0).toFixed(4))
  setVar(el,'--offset',(entry-exit).toFixed(4))
  setVar(el,'--mx',moving?x.toFixed(3):0)
  setVar(el,'--my',moving?y.toFixed(3):0)
  setVar(el,'--spin',(moving?v*14+x*4:0).toFixed(2))
  setVar(el,'--shade',(moving?Math.abs(Math.sin(v*Math.PI/2)):current%2).toFixed(4))
  // Keep café cutouts in one image layer even during touch and hover.
  volume.hidden=!(trial&&kitchen&&moving&&ready&&mesh&&lift===1)
  if(!volume.hidden)mesh.draw(pics[current],x*.25+(trial?shift*.25:0),-y*.155)
  const closed=trial&&lift<.85&&ready&&mode!=='still'
  const showLid=kitchen&&mode==='live'&&lid&&lift<1&&ready&&v<2.95
  if(!trial&&kitchen&&mode==='live'&&lid&&ready){
   // Keep WebGL surface mounted so toggling display doesn't stall scroll frames.
   if(canvas.hidden)canvas.hidden=false
   const vis=showLid?'visible':'hidden'
   if(canvas.style.visibility!==vis)canvas.style.visibility=vis
  }else if(canvas.hidden===showLid){
   canvas.hidden=!showLid
  }
  if(showLid){
   const lidLift=trial?lift:lift*.15
   if(!trial){
    canvas.style.translate=(12*lift).toFixed(2)+'% '+(-64*lift).toFixed(2)+'%'
    canvas.style.opacity=clamp((.93-lift)*3).toFixed(3)
   }
   if(Math.abs(lidLift-lastLidLift)>.0005){
    lastLidLift=lidLift
    lid.draw(lidLift)
   }
  }
  frame.hidden=!(mode==='frames'&&ready&&lift<1)
  if(!frame.hidden){
   const id=Math.floor(v)*21+Math.round((v%1-.25)*40)
   const src=frames[id].src
   if(frame.src!==src)frame.src=src
  }
  const prodVis=frame.hidden&&volume.hidden?'visible':'hidden'
  if(pics[current].style.visibility!==prodVis)pics[current].style.visibility=prodVis
  if(!kitchen){
   pics[current].style.opacity='1'
   setVar(el,'--cover',(ready&&mode!=='still'?1-lift:0).toFixed(4))
  }
  $('.add').disabled=closed||!items[current].available
  const liftStr=lift.toFixed(3)
  if(liftStr!==lastLiftStr){lastLiftStr=liftStr;el.dataset.lift=liftStr}
 }
 const schedule=()=>{if(!busy&&visible){busy=true;requestAnimationFrame(()=>{busy=false;paint()})}}
 function choose(i){
  const prev=current
  i=(i+items.length)%items.length
  if(isSwipeOnly()||mode==='still'||el.offsetHeight<=pinHeight+1){
   const dir=prev<0?0:(i-prev+items.length)%items.length<=items.length/2?1:-1
   select(i)
   if(isSwipeOnly()&&mode==='live'&&dir&&!reducedQuery.matches&&Element.prototype.animate){
    const img=pics[i]
    img.animate([{opacity:.2,transform:`translate3d(${dir*38}%,0,0) scale(.92)`},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})
    $('.copy h2')?.animate([{opacity:0,transform:`translate3d(${dir*14}px,0,0)`},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)'})
   }
   paint();return
  }
  const y=el.getBoundingClientRect().top+scrollY+(el.offsetHeight-pinHeight)*i/(items.length-1)
  window.scrollTo({top:y,behavior:reducedQuery.matches?'instant':'smooth'})
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i))
 $('.steps button').onclick=()=>choose(current-1)
 $('.steps button:last-child').onclick=()=>choose(current+1)
 $('.add').onclick=()=>{paint();if($('.add').disabled)return
  onAdd(items[current],1,withSide,'',-1,$('.add'))
 }
 async function setup(){
  const id=++seq
  if(!visible||mode==='still')return
  try{
   await Promise.all(pics.map(img=>{img.loading='eager';return img.decode()}))
   if(id!==seq)return
   if(mode==='frames'){
    frames=Array.from({length:42},(_,i)=>{const img=new Image();img.src='/frames/'+i+'.webp';return img})
    await Promise.all(frames.map(i=>i.decode()))
   }else if(kitchen&&!lid&&desktopQuery.matches){
    const {createLid}=await import('./lid.js')
    if(id!==seq)return
    canvas.width=canvas.height=Math.min(1080,Math.round($('.art').offsetWidth*Math.min(devicePixelRatio,1.5)))
    lid=createLid(canvas)
    // Pre-warm the shader and surface before the user scrolls into the reveal.
    lastLidLift=0
    lid.draw(0)
    if(!trial){canvas.hidden=false;canvas.style.visibility='hidden'}
   }
   if(trial&&kitchen&&mode==='live'&&!mesh){
    const {relief}=await import('./food.js')
    if(id!==seq)return
    volume.width=volume.height=Math.min(1024,Math.max(480,Math.round(art.offsetWidth*Math.min(1.5,devicePixelRatio))))
    mesh=relief(volume,kitchen)
    volume.onwebglcontextlost=()=>{mesh=null;paint()}
   }
   if(id===seq){ready=true;el.dataset.ready='yes';paint()}
  }catch{if(id===seq)setMode('still')}
 }
 function setMode(next){
  seq++;ready=false;el.dataset.ready='no';lastLidLift=-1;lastLiftStr=''
  mesh?.dispose();mesh=null
  if(lid){lid.dispose();lid=null}
  canvas.hidden=true;canvas.style.visibility=''
  frames=[]
  mode=next==='live'||(trial&&next==='frames')?next:'still'
  el.dataset.mode=mode
  el.dataset.swipe=isSwipeOnly()?'yes':'no'
  if(trial)document.querySelectorAll('[data-mode]:is(button)').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  if(mode==='still'){el.dataset.ready='yes';ready=true}
  paint();setup()
 }
 canvas.onwebglcontextlost=e=>{e.preventDefault();setMode('still')}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule)
 select(0)
 if(!trial){const observer=new IntersectionObserver(([e])=>{
  clearTimeout(releaseTimer)
  visible=e.isIntersecting
  if(visible){
   el.querySelectorAll('[data-src]').forEach(img=>{
    if(img.classList.contains('product'))img.onerror=()=>{
     img.onerror=null;img.src=photo(items[pics.indexOf(img)])
    }
    img.src=img.dataset.src;delete img.dataset.src
   })
   paint();if(!ready)setup()
  }
  // Reuse shaders and textures when a scroll immediately reverses.
  else releaseTimer=setTimeout(()=>{
   if(visible||mode==='still')return
   mesh?.dispose();mesh=null;lid?.dispose();lid=null;ready=false;seq++
  },8000)
 },{rootMargin:'85% 0px'});observer.observe(el)
  window.addEventListener('leavehome',()=>{clearTimeout(releaseTimer);sizeObserver.disconnect();seq++;visible=false;observer.disconnect();mesh?.dispose();lid?.dispose();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)},{once:true})
 }
 return {setMode,choose,refresh(){select(current);paint()}}
}

