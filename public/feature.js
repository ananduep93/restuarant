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
 <div class="custom" id="custom"><h2>Make it yours</h2><div class="options"></div>
 <div class="purchase"><div class="count"><button aria-label="Decrease servings">−</button><b></b><button aria-label="Increase servings">+</button></div><button class="get"></button></div></div>
 <a href="#menu" class="explore">Explore menu　↓</a></div>
 <div class="dock"><button class="customLink"><b></b><small>Customise ↑</small></button><button class="get"></button></div>`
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
 function select(next){
  index=(next+picks.length)%picks.length
  const id=picks[index],p=item(),[word,base,glow,line]=themes[id]
  qty=1;side=false
  root.style.setProperty('--base',base);root.style.setProperty('--glow',glow)
  $('.intro small').textContent='0'+(index+1)+'　 ───　 '+(id===5||id===6?'Cold coffee':p.group)
  $('.intro h1').textContent=p.name
  $('.intro h3').textContent=line
  $('.intro p').textContent=p.description
  $('.tags').innerHTML=[p.veg?'Vegetarian':'Non-veg',p.group,'Kochi'].map(t=>'<span>'+t+'</span>').join('')
  $('.heroWord').textContent=word
  picksButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  const img=$('.heroArt img'),token=++request
  img.src='/picks/'+p.id+'.webp'
  img.alt=p.name
  const large=new Image()
  large.fetchPriority='high'
  large.src=innerWidth<=820?mobile(p):id===5?'/venue/latte.webp':photo(p,'web')
  large.decode().then(()=>{if(token===request)img.src=large.src}).catch(()=>{
   const fallback=new Image()
   fallback.src=photo(p)
   fallback.decode().then(()=>{if(token===request)img.src=fallback.src}).catch(()=>{})
  })
  if(token>1&&!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
   img.animate([{opacity:.55,transform:'translateX(10px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})
  options()
 }
 picksButtons.forEach((b,i)=>{
  const choose=()=>{if(i!==index)select(i)}
  b.onclick=choose
  b.onpointerup=e=>{
   if(e.pointerType==='touch'&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))choose()
  }
 })
 $('.picker button').onclick=()=>select(index-1)
 $('.picker button:last-child').onclick=()=>select(index+1)
 $('.count button').onclick=()=>{qty=Math.max(1,qty-1);totals()}
 $('.count button:last-child').onclick=()=>{qty=Math.min(10,qty+1);totals()}
 for(const btn of root.querySelectorAll('.get'))btn.onclick=()=>add(item(),qty,side,Object.entries(choices).map(([k,v])=>k+': '+v).join(', '))
 $('.customLink').onclick=()=>$('.custom').scrollIntoView({block:'center'})
 const art=$('.heroArt')
 let drag,swiped=false
 art.onpointerdown=e=>{drag=[e.clientX,e.clientY];swiped=false;art.setPointerCapture(e.pointerId)}
 art.onpointerup=e=>{
  if(!drag)return
  const dx=e.clientX-drag[0]
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.clientY-drag[1])){swiped=true;select(index-Math.sign(dx))}
  drag=null
 }
 art.onpointercancel=()=>{drag=null}
 art.onclick=e=>{if(!swiped||e.detail===0)select(index+1);swiped=false}
 select(0)
 return ()=>{if(picks[index]===0)options();totals()}
}
