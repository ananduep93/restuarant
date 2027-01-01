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
export function feature(root,products,add){
 const picks=[5,4,3,0,6,8]
 const $=s=>root.querySelector(s)
 root.innerHTML=`<div class="gate">
 <div class="intro" aria-live="polite"><small></small><h1></h1><h3></h3><p></p><div class="tags"></div><strong></strong></div>
 <div class="visual"><div class="heroWord" aria-hidden="true"></div>
 <button class="heroArt" aria-label="Next featured item"><img draggable="false" src="/picks/iced-latte.webp" alt=""></button></div>
 <div class="picker"><button aria-label="Previous feature">‹</button>${picks.map((id,i)=>'<button data-pick="'+i+'" aria-label="Show '+products[id].name+'"><img alt="" src="'+('/picks/'+products[id].id+'.webp')+'"></button>').join('')}<button aria-label="Next feature">›</button></div>
 <small class="hint">Swipe or scroll to explore ↓</small>
 <div class="custom" id="custom"><h2>Make it yours</h2><div class="options"></div>
 <div class="purchase"><div class="count"><button aria-label="Decrease servings">−</button><b></b><button aria-label="Increase servings">+</button></div><button class="get"></button></div></div>
 <a href="#menu" class="explore">Explore menu　↓</a></div>
 <div class="track" aria-hidden="true"></div><div class="dock"><button class="customLink"><b></b><small>Customise ↑</small></button><button class="get"></button></div>`
 let index=0,qty=1,side=false,choices={},request=0
 const item=()=>products[picks[index]],extra=products.at(-1)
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
 let timer,frame
 function stopSettle(){
  clearTimeout(timer)
  cancelAnimationFrame(frame)
 }
 // Let the two layers resolve to a single dish when the user lifts a finger.
 function settle(){
  if(!root.isConnected||!scene)return
  const start=performance.now(),from=step,to=Math.round(step)
  function tick(time){
   const t=Math.min(1,Math.max(0,(time-start)/210))
   step=from+(to-from)*(1-(1-t)**3)
   scrub(step)
   if(t<1)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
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
  const u=Math.max(0,Math.min(1,(value-n-.12)/.76))
  const t=u*u*(3-2*u)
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
   img.style.transform='translate3d(0,'+(d*34)+'%,0) scale('+(1-Math.abs(d)*.14)+')'
   img.style.opacity=1-Math.abs(d)
  })
  const d=active===a?-t:1-t
  $('.intro').style.transform='translateY('+(d*32)+'px)'
  $('.intro').style.opacity=1-Math.abs(d)*1.4
  $('.heroWord').style.transform='translateX('+(d*24)+'%) scaleX(.78)'
  if(t===0||t===1)clearScene()
 }
 function scroll(still){
  dock.classList.toggle('past',scrollY+innerHeight>=root.offsetHeight)
  const span=track.offsetHeight
  if(still||!span){
   stopSettle()
   if(scene){request++;clearScene();target=index}
   step=0;last=-1;offset=index
   return
  }
  const y=Math.max(0,Math.min(span,scrollY))
  if(customising){
   if(y===span)return
   if(y>last){last=y;return}
   if(y!==0&&y===last)return
   customising=false
  }
  if(y===last)return
  last=y
  stopSettle()
  step=y/span*(picks.length-1)
  if(step===0&&offset===0&&index===0&&!scene)return
  scrub(step)
  if(y>0&&y<span)timer=setTimeout(settle,180)
 }
 function swap(img,dir){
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
  const timing={duration:360,easing:'cubic-bezier(.25,.7,.3,1)',fill:'both'}
  const fade=layer.animate([{opacity:1},{opacity:0}],timing)
  const exit=previous.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+(-dir*6)+'%)'}],timing)
  const enter=img.animate([{opacity:0,transform:'translateX('+(dir*6)+'%)'},{opacity:1,transform:'none'}],timing)
  fade.onfinish=()=>{
   layer.remove()
   if(art.firstElementChild===img&&art.lastElementChild===previous){
    previous.remove()
    exit.cancel();enter.cancel()
   }
  }
 }
 async function select(next){
  stopSettle()
  const i=wrap(next),token=++request
  clearScene()
  offset=wrap(i-Math.round(step))
  target=i
  const img=await prepare(i,'high')
  if(token!==request||!root.isConnected)return
  if(!img){target=index;return}
  img.alt=products[picks[i]].name
  if(i===index)art.replaceChildren(img)
  else{
   const delta=wrap(i-index)
   swap(img,delta<=picks.length/2?1:-1)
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
 art.onpointerdown=e=>{drag=[e.clientX,e.clientY];swiped=false;art.setPointerCapture(e.pointerId)}
 art.onpointerup=e=>{
  if(!drag)return
  const dx=e.clientX-drag[0]
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.clientY-drag[1])){swiped=true;select(target-Math.sign(dx))}
  drag=null
 }
 art.onpointercancel=()=>{drag=null}
 art.onclick=e=>{if(!swiped||e.detail===0)select(target+1);swiped=false}
 render()
 select(0)
 warm(0)
 return {scroll,refresh(){if(picks[index]===0)options();totals()}}
}
