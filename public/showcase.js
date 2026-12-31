import {money,photo} from './products.js'
const clamp=x=>Math.max(0,Math.min(1,x))
export function position(value){
 const index=Math.round(value)
 const d=clamp((Math.abs(index-value)-.26)/.2)
 return {index,lift:1-d*d*(3-2*d)}
}
export function showcase(el,items,onAdd,trial=false,side=null){
 const kitchen=items.length===3, title=kitchen?'The kitchen':'The café'
 el.innerHTML=`<div class="pin"><div class="showinner">
  <div class="backword" aria-hidden="true"></div><div class="copy"><div class="eyebrow">${title}</div><h2 aria-live="polite"></h2><p></p>
   ${side?'<button class="side" role="switch" aria-checked="false"></button>':''}
   <div class="buy"><strong></strong><button class="primary add">Add to bag ＋</button></div>
  </div>
  <div class="art"><div class="orbit"></div><div class="floaters" aria-hidden="true">${(kitchen?['mint','nut','pepper','nut','mint','nut']:Array(6).fill('bean')).map((type,i)=>'<i class="'+type+' f'+i+'"></i>').join('')}</div><div class="model">${items.map((p,i)=>`<img class="product" alt="${p.name}" ${trial?'':'loading="lazy"'} ${trial?'src':'data-src'}="${photo(p,'web')}" ${i?'hidden':''}>`).join('')}<canvas hidden aria-hidden="true"></canvas><img class="frame" hidden alt=""><canvas class="volume" hidden aria-hidden="true"></canvas></div>
  ${side?'<img class="raita" alt="" loading="lazy" src="'+photo(side)+'">':''}
  <button class="inspect" aria-label="Zoom food" aria-expanded="false"><span>＋</span></button></div>
  <div class="choices">${items.map((p,i)=>`<button aria-label="Show ${p.name}" data-i="${i}"><img alt="" ${trial?'':'loading="lazy"'} ${trial?'src':'data-src'}="${photo(p)}"></button>`).join('')}</div>
  <div class="steps"><button aria-label="Previous dish">←</button><span></span><button aria-label="Next dish">→</button></div>
 </div></div>`
 const $=s=>el.querySelector(s), pin=$('.pin'),canvas=$('canvas'), frame=$('.frame'), pics=[...el.querySelectorAll('.product')],buttons=[...el.querySelectorAll('.choices button')]
 const art=$('.art'),volume=$('.volume'),inspect=$('.inspect')
 let releaseTimer,mesh,withSide=false,drag,x=0,y=0
 function price(){
  const p=items[current]
  if(!side?.available)withSide=false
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
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))choose(current-Math.sign(dx))
  else if(Math.hypot(dx,dy)<9)zoom()
  reset()
 }
 let current=-1,mode='',lid,frames=[],seq=0,busy=false,ready=false,visible=trial
 function select(i){
  current=i
  const p=items[i]; el.dataset.active=p.id
  $('h2').innerHTML=p.title+(kitchen?'<br><em>Biriyani</em>':'')
  $('.copy p').textContent=p.description
  price()
  $('.backword').textContent=['Malabar','Dum','Prawn','Latte','Mocha'][kitchen?i:i+3]
  if(mode==='live'&&visible&&ready) $('.copy h2').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:350})
  $('.steps span').textContent='0'+(i+1)+' / 0'+items.length
  pics.forEach((img,j)=>{img.hidden=j!==i;buttons[j].setAttribute('aria-pressed',j===i)})
  $('.add').setAttribute('aria-label',p.available?'Add '+p.name+' to bag':p.name+' sold out')
  $('.add').textContent=p.available?'Add to bag ＋':'Sold out'
 }
 function paint(){
  if(!visible)return
  const box=el.getBoundingClientRect(), range=box.height-pin.offsetHeight
  const v=mode==='still'||range<=1?Math.max(0,current):clamp(-box.top/Math.max(1,range))*(items.length-1)
  const {index,lift}=position(v)
  if(index!==current)select(index)
  const moving=mode==='live', shift=moving?v-index:0
  const entry=moving?clamp(box.top/innerHeight):0
  const exit=moving?clamp(1-box.bottom/innerHeight):0
  const progress=moving?v/(items.length-1):0
  el.style.setProperty('--progress',progress)
  el.style.setProperty('--toss',moving?1-lift:0)
  el.style.setProperty('--offset',entry-exit)
  el.style.setProperty('--mx',moving?x:0)
  el.style.setProperty('--my',moving?y:0)
  el.style.setProperty('--spin',moving?v*42+x*8:0)
  el.style.setProperty('--shade',moving?Math.sin(v*Math.PI/2):current%2)
  volume.hidden=!(moving&&ready&&mesh&&lift===1)
  if(!volume.hidden)mesh.draw(pics[current],x*.25+shift*.25,-y*.155)
  const closed=lift<.85&&ready&&mode!=='still'
  canvas.hidden=!(kitchen&&mode==='live'&&lid&&lift<1&&ready)
  if(!canvas.hidden)lid.draw(lift)
  frame.hidden=!(mode==='frames'&&ready&&lift<1)
  if(!frame.hidden){
   const id=Math.floor(v)*21+Math.round((v%1-.25)*40)
   const src=frames[id].src
   if(frame.src!==src)frame.src=src
  }
  pics[current].style.visibility=frame.hidden&&volume.hidden?'visible':'hidden'
  if(!kitchen){
   pics[current].style.opacity='1'
   el.style.setProperty('--cover',ready&&mode!=='still'?1-lift:0)
  }
  $('.add').disabled=closed||!items[current].available
  el.dataset.lift=lift.toFixed(3)
 }
 const schedule=()=>{if(!busy&&visible){busy=true;requestAnimationFrame(()=>{busy=false;paint()})}}
 function choose(i){
  i=(i+items.length)%items.length
  if(mode==='still'||el.offsetHeight<=pin.offsetHeight+1){select(i);paint();return}
  const y=el.getBoundingClientRect().top+scrollY+(el.offsetHeight-pin.offsetHeight)*i/(items.length-1)
  window.scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i))
 $('.steps button').onclick=()=>choose(current-1)
 $('.steps button:last-child').onclick=()=>choose(current+1)
 $('.add').onclick=()=>{paint();if($('.add').disabled)return
  onAdd(items[current],1,withSide)
  if(mode==='still')return
  const target=document.querySelector(trial?'#bag':'.openbag').getBoundingClientRect(),src=art.getBoundingClientRect()
  const fly=new Image();fly.src=photo(items[current]);fly.className='flying'
  document.body.append(fly)
  const a=src.left+src.width/2-45,b=src.top+src.height/2-45
  fly.animate([{transform:'translate('+a+'px,'+b+'px) scale(1.5)'},{transform:'translate('+(target.left)+'px,'+(target.top-20)+'px) scale(.18) rotate(24deg)'}],{duration:600,easing:'cubic-bezier(.42,0,.58,1)'}).onfinish=()=>fly.remove()}
 async function setup(){
  const id=++seq
  if(!visible||mode==='still')return
  try{
   await Promise.all(pics.map(img=>{img.loading='eager';return img.decode()}))
   if(id!==seq)return
   if(mode==='frames'){
    frames=Array.from({length:42},(_,i)=>{const img=new Image();img.src='/frames/'+i+'.webp';return img})
    await Promise.all(frames.map(i=>i.decode()))
   }else if(kitchen&&!lid){
    const {createLid}=await import('./lid.js')
    if(id!==seq)return
    canvas.width=canvas.height=Math.min(1080,Math.round($('.art').offsetWidth*Math.min(devicePixelRatio,1.5)))
    lid=createLid(canvas)
   }
   if(mode==='live'&&!mesh){
    const {relief}=await import('./food.js')
    if(id!==seq)return
    volume.width=volume.height=Math.min(960,Math.max(420,Math.round(art.offsetWidth)))
    mesh=relief(volume,kitchen)
    volume.onwebglcontextlost=()=>{mesh=null;paint()}
   }
   if(id===seq){ready=true;el.dataset.ready='yes';paint()}
  }catch{if(id===seq)setMode('still')}
 }
 function setMode(next){
  seq++;ready=false;el.dataset.ready='no'
  mesh?.dispose();mesh=null
  if(lid){lid.dispose();lid=null}
  frames=[]
  mode=next==='live'||(trial&&next==='frames')?next:'still'
  el.dataset.mode=mode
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
    img.src=img.dataset.src;delete img.dataset.src
    if(img.classList.contains('product'))img.onerror=()=>{
     img.onerror=null;img.src=photo(items[pics.indexOf(img)])
    }
   })
   paint();if(!ready)setup()
  }
  // Reuse shaders and textures when a scroll immediately reverses.
  else releaseTimer=setTimeout(()=>{
   if(visible||mode==='still')return
   mesh?.dispose();mesh=null;lid?.dispose();lid=null;ready=false;seq++
  },8000)
 },{rootMargin:'40% 0px'});observer.observe(el)
  window.addEventListener('leavehome',()=>{clearTimeout(releaseTimer);seq++;visible=false;observer.disconnect();mesh?.dispose();lid?.dispose();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)},{once:true})
 }
 return {setMode,refresh(){select(current);paint()}}
}

