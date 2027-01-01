import {money,photo} from './products.js'
export const themes=[
 ['Malabar','#904330','#d88047','Saffron, spice & slow fire'],
 ['Dum','#5b2956','#9e5879','Slow cooked. Deeply spiced.'],
 ['Prawn','#a14133','#e37b5d','A taste of the coast'],
 ['Crispy','#963f1a','#e99430','Curry leaves & chilli'],
 ['Paneer','#365423','#80a546','Pepper with a crunch'],
 ['Latte','#903843','#d87d89','Bold. Silky. Ice cold.'],
 ['Mocha','#49241e','#a76344','Cocoa meets coffee'],
 ['Filter','#5c3a1f','#c78735','Rich, hot & frothy'],
 ['Caramel','#67315b','#bc6792','A little sweetness'],
 ['Cocoa','#352736','#805759','Dark & fudgy']
]
export function theme(i){
 const [,base,glow]=themes[i]
 return '--base:'+base+';--glow:'+glow
}
export const mobile=p=>'/mobile/'+p.id+'.webp'
const picks=[5,4,3,0,6,8]
export function heroMarkup(products,preview='/picks/iced-latte.webp'){
 return `<div class="gate">
 <div class="intro" aria-live="polite"><small></small><h1></h1><h3></h3><p></p><div class="tags"></div><strong></strong></div>
 <div class="visual"><div class="heroWord" aria-hidden="true"></div>
 <button class="heroArt" aria-label="Next featured item"><img draggable="false" src="${preview}" alt="Iced Latte"></button></div>
 <div class="picker"><button aria-label="Previous feature">‹</button>${picks.map((id,i)=>'<button data-pick="'+i+'" aria-label="Show '+products[id].name+'"><img alt="" src="'+('/picks/'+products[id].id+'.webp')+'"></button>').join('')}<button aria-label="Next feature">›</button></div>
 <small class="hint">Swipe or scroll to explore ↓</small>
 <div class="custom" id="custom"><h2>Make it yours</h2><div class="options"></div>
 <div class="purchase"><div class="count"><button aria-label="Decrease servings">−</button><b></b><button aria-label="Increase servings">+</button></div><button class="get"></button></div></div>
 <a href="#menu" class="explore">Explore menu　↓</a></div>
 <div class="track" aria-hidden="true"></div><div class="dock"><button class="customLink"><b></b><small>Customise ↑</small></button><button class="get"></button></div>`
}

export function feature(root,products,add){
 const $=s=>root.querySelector(s)
 if(!$('.gate')){root.innerHTML=heroMarkup(products);root.classList.add('opening')}
 const reduce=()=>document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches||localStorage.demoStill==='yes'||navigator.connection?.saveData
 const opening=!location.hash&&!scrollY&&!reduce()
 if(opening)root.classList.add('introduce')
 root.removeAttribute('inert')
 const finishOpening=()=>root.classList.remove('introduce','opening')
 if(!opening)finishOpening()
 else{
  root.addEventListener('pointerdown',finishOpening,{once:true,passive:true})
  root.addEventListener('keydown',finishOpening,{once:true})
  setTimeout(finishOpening,1050)
 }
 let index=0,qty=1,side=false,choices={},request=0
 const item=()=>products[picks[index]],extra=products.at(-1)
 root.querySelectorAll('.picker button').forEach((b,i)=>b.style.setProperty('--order',i))
 const picksButtons=[...root.querySelectorAll('[data-pick]')]
 function totals(){
  const p=item()
  if(!extra.available)side=false
  $('.count b').textContent=qty
  $('.count button').disabled=qty===1
  $('.count button:last-child').disabled=qty===10
  for(const btn of root.querySelectorAll('.get')){
   btn.disabled=!p.available
   btn.textContent=p.available?'Add · '+money(qty*(p.price+(side?extra.price:0)))+' ＋':'Sold out'
  }
  $('.intro strong').textContent=money(p.price)
  $('.customLink b').textContent=(qty>1?qty+' × ':'')+p.title
 }
 function options(){
  const id=picks[index]
  const sets=id===5||id===6?{Sweetness:['None','Half','Regular'],Ice:['Light','Regular','Extra'],Milk:['Full cream','Light']}:
   id===8?{Caramel:['Light','Regular','Extra'],Serving:['Chilled','Room temp']}:
   {Spice:['Mild','Medium','Hot'],Garnish:['Regular','None']}
  if(id===0&&extra.available)sets.Side=['None','Raita +'+money(extra.price)]
  choices={}
  $('.options').replaceChildren()
  for(const [name,values] of Object.entries(sets)){
   const row=document.createElement('fieldset')
   row.innerHTML='<legend>'+name+'</legend><div>'+values.map(v=>'<button>'+v+'</button>').join('')+'</div>'
   const buttons=[...row.querySelectorAll('button')]
   function set(btn){
    buttons.forEach(b=>b.setAttribute('aria-pressed',b===btn))
    if(name==='Side')side=btn===buttons[1]
    else choices[name]=btn.textContent
    totals()
   }
   buttons.forEach(b=>b.onclick=()=>set(b))
   $('.options').append(row)
   set(buttons[values.indexOf('Regular')>=0?values.indexOf('Regular'):name==='Spice'?1:0])
  }
 }
 const wrap=n=>(n+picks.length)%picks.length
 const cache=new Map()
 let target=0
 // Store decoded images, including those waiting for their first swipe.
 function prepare(i,priority='low'){
  const id=picks[i],p=products[id]
  const src=innerWidth<=820?mobile(p):id===5?'/venue/latte.webp':photo(p,'web')
  if(!cache.has(src)){
   const img=new Image()
   img.draggable=false
   img.alt=p.name
   img.fetchPriority=priority
   const ready=(async()=>{
    for(const url of [src,photo(p),'/picks/'+p.id+'.webp']){
     img.src=url
     try{await img.decode();return img}catch{}
    }
    cache.delete(src)
    return null
   })()
   cache.set(src,{img,ready})
  }
  const entry=cache.get(src)
  if(priority==='high')entry.img.fetchPriority='high'
  return entry.ready
 }
 function warm(i){
  prepare(wrap(i+1))
  prepare(wrap(i-1))
 }
 const track=$('.track'),dock=$('.dock')
 let step=0,offset=0,last=-1,customising=false,scene=null
 let timer,frame,goal=0,lastFrame=0
 function stopSettle(){
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  frame=0;lastFrame=0
 }
 // Follow native scrolling on one timeline. Never start a second tween on reversal.
 function follow(time){
  frame=0
  if(!root.isConnected)return
  const dt=lastFrame?Math.min(48,time-lastFrame):16
  lastFrame=time
  const distance=goal-step
  step=Math.abs(distance)<.003?goal:step+distance*(1-Math.exp(-dt/44))
  scrub(step)
  if(step!==goal)frame=requestAnimationFrame(follow)
  else lastFrame=0
 }
 function aim(value){
  goal=value
  if(!frame)frame=requestAnimationFrame(follow)
 }
 function clearScene(){
  if(!scene)return
  if(scene.waiting!=null){scene=null;return}
  scene.layer.remove()
  for(const img of scene.images)img.removeAttribute('style')
  $('.intro').removeAttribute('style')
  $('.heroWord').removeAttribute('style')
  art.replaceChildren(scene.images[index===scene.a?0:1])
  scene=null
 }
 function scrub(value){
  const n=Math.min(picks.length-2,Math.floor(value)),a=wrap(n+offset),b=wrap(a+1)
  const t=Math.max(0,Math.min(1,(value-n-.055)/.89))
  const active=t<.5?a:b
  if(!scene||scene.a!==a){
   if(t===0&&index===a&&!scene&&target===a)return
   if(t===1&&index===b&&!scene&&target===b)return
   if(scene?.waiting===a)return
   const token=++request
   target=active
   clearScene()
   scene={waiting:a}
   Promise.all([prepare(a,'high'),prepare(b,'high')]).then(images=>{
    if(token!==request||!root.isConnected)return
    scene=null
    if(images.some(img=>!img)){target=index;return}
    root.querySelector('.heroBackdrop')?.remove()
    for(const img of images)img.getAnimations().forEach(animation=>animation.cancel())
    const layer=document.createElement('div')
    layer.className='heroBackdrop'
    layer.style.cssText=theme(picks[b])
    root.prepend(layer)
    scene={a,b,images,layer}
    scrub(step)
   })
   return
  }
  target=active
  if(index!==active){index=active;render();warm(index)}
  const {images,layer}=scene
  const front=images[active===a?0:1],back=images[active===a?1:0]
  if(art.firstElementChild!==front||art.children.length!==2)art.replaceChildren(front,back)
  if(front.alt!==item().name)front.alt=item().name
  if(back.alt)back.alt=''
  if(layer.dataset.side!==String(active)){
   layer.dataset.side=active
   layer.style.cssText=theme(picks[active===a?b:a])
  }
  layer.style.opacity=active===a?t:1-t
  images.forEach((img,j)=>{
   const d=j-t
   img.style.transform='translate3d('+(d*100)+'%,0,0)'
  })
  const d=active===a?-t:1-t
  $('.intro').style.transform='translateX('+(d*42)+'px)'
  $('.intro').style.opacity=1-Math.abs(d)*.64
  $('.heroWord').style.transform='translateX('+(d*24)+'%) scaleX(.78)'
  if(t===0||t===1)clearScene()
 }
 function scroll(still){
  if(scrollY>1||still)finishOpening()
  dock.classList.toggle('past',scrollY+innerHeight>=root.offsetHeight)
  const span=track.offsetHeight
  if(still||!span){
   $('.visual').style.translate=''
   stopSettle()
   if(scene){request++;clearScene();target=index}
   step=0;last=-1;offset=index
   return
  }
  if(scrollY>root.offsetHeight){
   stopSettle()
   last=-1
   return
  }
  $('.visual').style.translate=(-Math.min(1,Math.max(0,(scrollY-span)/innerHeight))*48)+'% 0'
  const y=Math.max(0,Math.min(span,scrollY))
  if(customising){
   if(y===span)return
   if(y>last){last=y;return}
   if(y!==0&&y===last)return
   customising=false
  }
  if(y===last)return
  last=y
  clearTimeout(timer)
  const value=y/span*(picks.length-1)
  if(value===0&&index===offset&&!scene&&step===0)return
  aim(value)
  if(y>0&&y<span)timer=setTimeout(()=>aim(Math.round(value)),180)
 }
 function swap(img,dir,pull){
  const previous=art.firstElementChild
  root.querySelector('.heroBackdrop')?.remove()
  for(const node of art.children)node.getAnimations().forEach(a=>a.cancel())
  art.replaceChildren(img)
  if(previous===img||document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  const layer=document.createElement('div')
  layer.className='heroBackdrop'
  layer.style.cssText=theme(picks[index])
  root.prepend(layer)
  previous.alt=''
  art.append(previous)
  const timing={duration:480-180*pull,easing:'cubic-bezier(.24,.68,.24,1)',fill:'both'}
  const fade=layer.animate([{opacity:1},{opacity:0}],timing)
  const exit=previous.animate([{transform:'translateX('+(-dir*pull*100)+'%)'},{transform:'translateX('+(-dir*100)+'%)'}],timing)
  const enter=img.animate([{transform:'translateX('+(dir*(1-pull)*100)+'%)'},{transform:'translateX(0)'}],timing)
  $('.heroWord').animate([{translate:(dir*32)+'px 0'},{translate:'0 0'}],{...timing,fill:'none'})
  $('.intro').animate([{translate:(dir*16)+'px 0'},{translate:'0 0'}],{...timing,fill:'none'})
  fade.onfinish=()=>{
   layer.remove()
   if(art.firstElementChild===img&&art.lastElementChild===previous){
    previous.remove()
    exit.cancel();enter.cancel()
   }
  }
 }
 async function select(next,pull=0){
  stopSettle()
  const i=wrap(next),token=++request
  clearScene()
  step=Math.round(step)
  offset=wrap(i-step)
  target=i
  const img=await prepare(i,'high')
  if(token!==request||!root.isConnected)return
  if(!img){target=index;return}
  img.alt=products[picks[i]].name
  if(i===index){
   const preview=art.firstElementChild
   art.replaceChildren(img)
   if(token===1&&opening&&preview!==img){
    preview.alt=''
    art.append(preview)
    const blend=preview.animate([{opacity:1},{opacity:0}],{duration:190,easing:'ease-out'})
    blend.onfinish=()=>preview.remove()
   }
  }
  else{
   const delta=wrap(i-index)
   swap(img,delta<=picks.length/2?1:-1,pull)
   index=i
   render()
  }
  warm(i)
 }
 function render(){
  const id=picks[index],p=item(),[word,base,glow,line]=themes[id]
  qty=1;side=false
  root.style.setProperty('--base',base);root.style.setProperty('--glow',glow)
  $('.intro small').textContent='0'+(index+1)+'　 ───　 '+(id===5||id===6?'Cold coffee':p.group)
  $('.intro h1').textContent=p.name
  $('.intro h3').textContent=line
  $('.intro p').textContent=p.description
  $('.tags').innerHTML=[p.veg?'Vegetarian':'Non-veg',p.group,'Kozhikode'].map(t=>'<span>'+t+'</span>').join('')
  $('.heroWord').textContent=word
  picksButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  options()
 }
 picksButtons.forEach((b,i)=>{
  const choose=()=>{if(i!==target)select(i)}
  b.onclick=choose
  b.onpointerup=e=>{
   if(e.pointerType==='touch'&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))choose()
  }
 })
 $('.picker button').onclick=()=>select(target-1)
 $('.picker button:last-child').onclick=()=>select(target+1)
 $('.count button').onclick=()=>{qty=Math.max(1,qty-1);totals()}
 $('.count button:last-child').onclick=()=>{qty=Math.min(10,qty+1);totals()}
 for(const btn of root.querySelectorAll('.get'))btn.onclick=()=>add(item(),qty,side,Object.entries(choices).map(([k,v])=>k+': '+v).join(', '),-1,btn)
 $('.customLink').onclick=()=>{
  stopSettle()
  customising=true
  request++;target=index
  last=Math.min(track.offsetHeight,scrollY)
  clearScene()
  const top=track.offsetHeight+$('.custom').offsetTop-80
  scrollTo({top,behavior:'instant'})
 }
 const art=$('.heroArt')
 let drag,swiped=false
 art.onpointerdown=e=>{
  if(!e.isPrimary)return
  drag={x:e.clientX,y:e.clientY,width:art.clientWidth,pull:0}
  swiped=false
  art.setPointerCapture(e.pointerId)
 }
 function resetDrag(){
  if(!drag)return
  drag.other?.remove()
  if(drag.current)drag.current.style.translate=''
  drag=null
 }
 art.onpointermove=e=>{
  if(!drag||!e.isPrimary||reduce())return
  const dx=e.clientX-drag.x
  if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(e.clientY-drag.y))return
  const dir=-Math.sign(dx)
  if(!drag.current){
   stopSettle()
   clearScene()
   if(art.childElementCount!==1||target!==index)return
   drag.current=art.firstElementChild
  }
  drag.pull=Math.min(.76,Math.abs(dx)/drag.width)
  drag.current.style.translate=(-dir*drag.pull*100)+'% 0'
  if(drag.dir!==dir){
   drag.dir=dir
   drag.other?.remove()
   const gesture=drag
   prepare(wrap(index+dir),'high').then(img=>{
    if(!img||drag!==gesture||drag.dir!==dir)return
    drag.other=img.cloneNode()
    drag.other.alt=''
    drag.other.style.translate=(dir*(1-drag.pull)*100)+'% 0'
    art.append(drag.other)
   })
  }else if(drag.other)drag.other.style.translate=(dir*(1-drag.pull)*100)+'% 0'
 }
 art.onpointerup=e=>{
  if(!drag)return
  const {x,y,pull,dir}=drag
  const dx=e.clientX-x
  resetDrag()
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.clientY-y)){
   swiped=true
   select(target-Math.sign(dx),dir===-Math.sign(dx)?pull:0)
  }
 }
 art.onpointercancel=resetDrag
 art.onclick=e=>{if(!swiped||e.detail===0)select(target+1);swiped=false}
 render()
 select(0)
 warm(0)
 return {scroll,refresh(){if(picks[index]===0)options();totals()}}
}
