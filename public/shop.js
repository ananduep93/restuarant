import {themes,theme,mobile} from './feature.js'
import {$,api,esc,openPanel,panel,sheet,notify,demo,services,people,phones,addresses,slots} from './shared.js'
import {photo,money} from './products.js'

export function shop(menu,connected){
 const products=menu.products,lookup=id=>products.find(p=>p.id===id)
 const extra=lookup('raita'),params=new URLSearchParams(location.search)
 let bag=[],service=sessionStorage.table?'Dine-in':'Takeaway'
 try{
  for(const l of JSON.parse(sessionStorage.basket||'[]')){
   const p=lookup(l.id)
   if(p&&p!==extra&&Number.isInteger(l.qty)&&l.qty>0&&l.qty<=10)bag.push({id:p.id,qty:l.qty,raita:!!l.raita&&p.group==='Biriyani',note:''})
  }
 }catch{}
 const count=()=>bag.reduce((s,l)=>s+l.qty,0)
 const lineValue=l=>l.qty*(lookup(l.id).price+(l.raita?extra.price:0))
 const subtotal=()=>bag.reduce((s,l)=>s+lineValue(l),0)
 const available=l=>lookup(l.id).available&&(!l.raita||extra.available)
 const fee=()=>service==='Delivery'?4000:0
 const stepper=(qty,key='')=>`<div class="stepper" data-key="${key}"><button type="button" aria-label="Decrease quantity" data-delta="-1" ${qty<=1?'disabled':''}>−</button><span>${qty}</span><button type="button" aria-label="Increase quantity" data-delta="1" ${qty>=10?'disabled':''}>+</button></div>`
 const lineMarkup=()=>bag.map((l,i)=>{
  const p=lookup(l.id)
  return `<div class="bagline"><img src="${photo(p)}" alt=""><div><b>${p.name}</b> ${available(l)?'':'<strong>Sold out</strong>'}
  ${l.raita?'<small> + Raita · '+money(extra.price)+'</small>':''}<small>${esc(l.note)}</small>
  <div class="edit">${stepper(l.qty,i)}<button type="button" data-edit="${i}">Edit</button><button type="button" data-remove="${i}">Remove</button></div></div><b>${money(lineValue(l))}</b></div>`
 }).join('')
 function sync(){
  sessionStorage.basket=JSON.stringify(bag.map(({id,qty,raita})=>({id,qty,raita})))
  $('.openbag b').textContent=count()
  if($('#tray'))$('#tray').innerHTML=bag.length?`<div class="board">${bag.slice(0,5).map(l=>`<img src="${photo(lookup(l.id))}" alt="${lookup(l.id).name}">`).join('')}</div><div class="tray-bar"><p>${count()} ${count()===1?'item':'items'} · ${money(subtotal())}</p><button class="primary">Review bag ↗</button></div>`:'<p>Your tray is empty.</p><a href="#menu" class="line">Explore the menu ↑</a>'
  if($('#tray button'))$('#tray button').onclick=showBag
 }
 let confirmation=0
 function flyToBag(p,qty,side,source){
  const key=++confirmation
  const badge=$('.openbag b')
  const arrived=()=>{
   if(key!==confirmation||sheet.open)return
   badge.classList.add('pulse')
   badge.onanimationend=()=>badge.classList.remove('pulse')
   notify('✓ Added '+qty+' × '+p.name+(side?' + raita':'')+' · '+money(subtotal())+' total',showBag)
  }
  if(!source||document.body.classList.contains('still')||localStorage.demoStill==='yes'||matchMedia('(prefers-reduced-motion:reduce)').matches||!Element.prototype.animate){
   arrived();return
  }
  const to=badge.getBoundingClientRect()
  const x=source.left+source.width/2-40,y=source.top+source.height/2-40
  const tx=to.left+to.width/2-40,ty=to.top+to.height/2-40
  const mini=document.createElement('div')
  mini.className='foodFlight'
  mini.setAttribute('aria-hidden','true')
  mini.innerHTML='<img alt="" src="/picks/'+p.id+'.webp"><b>×'+qty+'</b>'
  document.body.append(mini)
  const frame=(x,y,s)=>({transform:'translate3d('+x+'px,'+y+'px,0) scale('+s+')'})
  const flight=mini.animate([frame(x,y,.78),{...frame(Math.max(0,x+(tx-x)*.35-34),Math.max(20,y+(ty-y)*.43-42),1.1),offset:.43},frame(tx,ty,.26)],{duration:560,easing:'cubic-bezier(.24,.6,.4,1)'})
  flight.onfinish=()=>{mini.remove();arrived()}
  flight.oncancel=()=>mini.remove()
 }
 function add(p,qty=1,raita=false,note='',edit=-1,source=null){
  if(!p.available||raita&&!extra.available)return
  const same=bag.find((l,i)=>i!==edit&&l.id===p.id&&l.raita===raita&&l.note===note)
  const issue=qty+(same?.qty||0)>10?'Maximum 10 per line.':count()+qty-(bag[edit]?.qty||0)>30?'Maximum 30 items per order.':''
  if(issue){if(sheet.open&&$('#detailError'))$('#detailError').textContent=issue;else notify(issue);return}
  if(edit>=0)bag.splice(edit,1)
  if(same)same.qty+=qty
  else bag.splice(edit>=0?edit:bag.length,0,{id:p.id,qty,raita,note})
  const origin=source?.getBoundingClientRect()
  sync();sheet.close()
  if(edit>=0){if($('#checkout'))checkout();else showBag()}
  else flyToBag(p,qty,raita,origin)
 }
 function detail(p,edit=-1){
  const l=bag[edit];let qty=l?.qty||1
  openPanel(`<img class="large" src="${innerWidth<=820?mobile(p):photo(p,'web')}" alt=""><div class="eyebrow">${p.group} · ${p.veg?'Veg':'Non-veg'}</div><h2 id="sheet-title">${p.name}</h2>
  <p>${p.description}</p><p class="fine">${demo}</p>
  ${p.group==='Biriyani'?`<label class="extra"><input type="checkbox" id="extra" ${l?.raita&&extra.available?'checked':''} ${extra.available?'':'disabled'}> Extra raita · ${extra.available?'+'+money(extra.price):'Sold out'} per serving</label>`:''}
  <label>Kitchen note (test only, no personal details)<input id="note" maxlength="120" placeholder="e.g. Less spicy" value="${esc(l?.note||'')}"></label>
  <div class="buy"><div id="quantity"></div><button id="commit" class="primary"></button></div><p role="alert" id="detailError"></p>`)
  $('.large').onerror=()=>{$('.large').onerror=null;$('.large').src=photo(p)}
  const raita=()=>!!$('#extra')?.checked
  function update(){
   $('#quantity').innerHTML=stepper(qty)
   $('#commit').textContent=p.available?(edit<0?'Add to bag':'Save')+' · '+money(qty*(p.price+(raita()?extra.price:0))):'Sold out'
   $('#commit').disabled=!p.available
  }
  $('#quantity').onclick=e=>{if(e.target.dataset.delta){qty+=Number(e.target.dataset.delta);update()}}
  if($('#extra'))$('#extra').onchange=update
  $('#commit').onclick=()=>add(p,qty,raita(),$('#note').value.trim(),edit,$('#commit'))
  update()
 }
 function bindLines(root,render){
  root.onclick=e=>{
   const {edit,remove,delta}=e.target.dataset
   if(edit!=null)return detail(lookup(bag[edit].id),+edit)
   if(remove!=null)bag.splice(+remove,1)
   else if(delta){
    if(count()>=30&&+delta>0)return
    bag[e.target.parentElement.dataset.key].qty+=+delta
   }else return
   sync();render()
  }
 }
 function showBag(){
  confirmation++
  if($('#checkout')){$('#checkout').scrollIntoView();return}
  sheet.classList.add('bag-sheet')
  openPanel(`<div class="sheet-grip" aria-hidden="true"></div><h2 id="sheet-title">Your bag</h2><p class="fine">${demo}</p>`+(bag.length?`
  <div class="lines">${lineMarkup()}</div><div class="total">Subtotal <strong>${money(subtotal())}</strong></div>
  ${document.documentElement.hasAttribute('data-preview')?'<p>Preview only. Your bag stays in this tab. Ordering is unavailable.</p>':bag.every(available)?'<button class="primary full" id="proceed">Checkout →</button>':'<p>Remove unavailable items to continue.</p>'}`:'<p>Your bag is empty.</p><a class="primary" href="/menu">Browse menu</a>'))
  if($('.lines'))bindLines($('.lines'),showBag)
  if($('#proceed'))$('#proceed').onclick=()=>{sheet.close();$('#toast').textContent='';panel.innerHTML='';window.dispatchEvent(new Event('leavehome'));history.pushState({},'','/checkout');$('#main').innerHTML='<section id="checkout" class="wrap"></section>';document.body.className='';for(const a of document.querySelectorAll('#mast a[href="#menu"]'))a.href='/menu';$('#mast').classList.remove('over');scrollTo({top:0,behavior:'instant'});checkout()}
 }
 function checkout(){
  const root=$('#checkout')
  if(!bag.length){root.innerHTML='<h1>Your bag is empty</h1><a class="primary" href="/menu">Find a dish</a>';return}
  const select=(label,name,list,val)=>`<label>${label}<select name="${name}">${list.map(v=>`<option ${String(val)===String(v)?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`
  const old=root.querySelector('form'),prev=old?Object.fromEntries(new FormData(old)):{}
  root.innerHTML=`<div class="eyebrow">Private demo</div><h1>Checkout</h1>
  <p>Only fictional details and test orders. No payment or delivery. Service clock fixed at noon.</p>
  <div class="checkout-grid"><div><div class="lines">${lineMarkup()}</div><a class="line" href="/menu">Add another dish</a></div>
  <form id="place">${select('How would you like your order?','service',services,service)}
  ${service==='Takeaway'?select('Pickup slot · demo clock','choice',slots,prev.choice):service==='Dine-in'?select('Confirm test table','choice',menu.tables,prev.choice||sessionStorage.table):select('Sample delivery address','choice',addresses,prev.choice)}
  ${select('Sample guest','name',people,prev.name)}${select('Test phone','phone',phones,prev.phone)}
  <p>${service==='Delivery'?'Cash on delivery':'Pay at counter'} · simulation</p>
  <div class="total">Subtotal <b>${money(subtotal())}</b></div>
  ${fee()?'<div class="total">Delivery <b>₹40</b></div>':''}
  <div class="total">Total <strong id="grand">${money(subtotal()+fee())}</strong></div>
  <div id="error" role="alert"></div><button class="primary full" type="submit">Place test order →</button></form></div>`
  bindLines($('.lines'),checkout)
  $('#place').elements.service.onchange=e=>{service=e.target.value;checkout()}
  const issue=!connected?'Order service offline.':menu.paused?'Ordering paused.':!menu.open?'Closed. Next opening at 11 AM.':!bag.every(available)?'Remove unavailable items.':''
  $('#error').textContent=issue;$('#place button').disabled=!!issue
  $('#place').onsubmit=submit
  if(sessionStorage.attempt){
   $('#error').textContent='Checking the last unconfirmed attempt. Keep this page open.'
   $('#place button').disabled=true
   api('recover',{key:sessionStorage.attempt}).then(r=>{
    if(r.token)return complete(r.token)
    $('#error').textContent=issue||'No receipt found. Review before retrying.'
    $('#place button').disabled=!!issue
   }).catch(()=>{$('#error').textContent='Could not confirm your order. Reconnect and reload to check.'})
  }
 }
 let sending=false
 async function submit(e){
  e.preventDefault();if(sending)return
  const form=e.currentTarget, button=form.querySelector('button')
  const payload={...Object.fromEntries(new FormData(form)),items:bag,revision:menu.revision}
  sending=true;button.disabled=true;$('#checkout .lines').inert=true
  const key=sessionStorage.attempt||crypto.randomUUID()
  form.inert=true
  let recovering=!!sessionStorage.attempt
  try{
   if(recovering){
    const old=await api('recover',{key})
    if(old.token){complete(old.token);return}
    recovering=false
   }
   sessionStorage.attempt=key
   const {token}=await api('orders',{...payload,key})
   complete(token)
  }catch(err){
   sending=false;$('#checkout .lines').inert=false;button.disabled=false;form.inert=false
   if(!recovering&&err.status&&err.status<500&&err.status!==429){
    delete sessionStorage.attempt
    if(err.status===409){
     try{Object.assign(menu,await api('menu'));menu.products.forEach((p,i)=>Object.assign(products[i],p));checkout()}catch{}
    }
    $('#error').textContent=err.message
   }else $('#error').textContent='Order unconfirmed. Retry with the same details to check your receipt.'
  }
 }
 function complete(token){
  bag=[];sync();delete sessionStorage.attempt;delete sessionStorage.table
  location.replace('/order#'+token)
 }
 function catalog(){
  const root=$('#catalog')
  root.innerHTML=`<p class="fine">${demo}</p><div class="filter"><input id="search" aria-label="Search menu" placeholder="Search dishes and drinks" type="search"><select aria-label="Diet" id="diet"><option>All diets</option><option>Veg</option><option>Non-veg</option></select></div>
  <div class="groups">${['All','Biriyani','Small plates','Café','Desserts'].map(g=>'<button>'+g+'</button>').join('')}</div><div id="grid"></div><div class="deck-status" aria-hidden="true"><div class="deck-bars"></div><span class="deck-count"></span></div>`
  let group=params.get('category')||'All'
  if(![...root.querySelectorAll('.groups button')].some(b=>b.textContent===group))group='All'
  $('#search').value=params.get('q')||''
  $('#diet').value=['Veg','Non-veg'].includes(params.get('diet'))?params.get('diet'):'All diets'
  function draw(){
   for(const b of root.querySelectorAll('.groups button'))b.setAttribute('aria-pressed',b.textContent===group)
   const text=$('#search').value.toLowerCase().trim(),diet=$('#diet').value
   const url=new URL(location.href)
   for(const [k,v] of [['category',group==='All'?'':group],['q',text],['diet',diet==='All diets'?'':diet]]){
    if(v)url.searchParams.set(k,v);else url.searchParams.delete(k)
   }
   if(url.href!==location.href)history.replaceState({},'',url)
   const list=products.filter(p=>p!==extra&&(group==='All'||group===p.group)&&(diet==='All diets'||p.veg===(diet==='Veg'))&&(p.name+' '+p.description).toLowerCase().includes(text))
   $('#grid').innerHTML=list.map((p,idx)=>`<article class="entering" style="${theme(products.indexOf(p))};--idx:${idx}">
    <button class="dish" data-item="${p.id}"><i aria-hidden="true">${themes[products.indexOf(p)][0]}</i><img loading="lazy" src="${mobile(p)}" alt="">
    <small>${p.veg?'Veg':'Non-veg'} · ${p.group}</small><span>${p.name}</span></button>
    <div><b>${money(p.price)}</b><button class="quick" aria-label="Add ${p.name}" data-add="${p.id}" ${p.available?'':'disabled'}>${p.available?'＋':'Sold out'}</button></div></article>`).join('')||'<p>No matches. Try another dish or clear the filters.</p>'
   for(const img of $('#grid').querySelectorAll('img'))img.onerror=()=>{img.onerror=null;img.src=img.src.replace('/mobile/','/food/thumbnails/')}
   const grid=$('#grid'),bars=$('.deck-bars'),cnt=$('.deck-count')
   grid.scrollLeft=0
   if(bars&&cnt){
    bars.innerHTML=list.map((_,i)=>`<button type="button" data-card="${i}" aria-label="Dish ${i+1}"></button>`).join('')
    const syncDeck=()=>{
     const cards=[...grid.querySelectorAll('article')]
     if(!cards.length){cnt.textContent='';return}
     const mobileDeck=matchMedia('(max-width: 820px)').matches
     const mid=grid.scrollLeft+grid.clientWidth/2
     let best=0,dist=Infinity
     cards.forEach((c,i)=>{
      const raw=c.offsetLeft+c.offsetWidth/2-mid
      const d=Math.abs(raw)
      if(d<dist){dist=d;best=i}
      if(mobileDeck){
       const n=Math.max(-1.4,Math.min(1.4,raw/Math.max(1,c.offsetWidth)))
       const ad=Math.min(1,Math.abs(n))
       const scale=1-ad*.14
       const ty=ad*26
       const rot=n*4.5
       const op=1-ad*.32
       c.style.transform=`translate3d(0,${ty.toFixed(1)}px,0) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`
       c.style.opacity=op.toFixed(3)
      }else{
       c.style.transform=''
       c.style.opacity=''
      }
     })
     bars.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',i===best))
     cnt.textContent=`${best+1} / ${cards.length}`
    }
    syncDeck()
    let draf=0
    grid.onscroll=()=>{if(!draf)draf=requestAnimationFrame(()=>{draf=0;syncDeck()})}
    bars.onclick=e=>{
     const b=e.target.closest('button[data-card]');if(!b)return
     const c=grid.querySelectorAll('article')[+b.dataset.card]
     if(c)grid.scrollTo({left:c.offsetLeft-(grid.clientWidth-c.offsetWidth)/2,behavior:'smooth'})
    }
   }
  }
  $('.groups').onclick=e=>{if(e.target.tagName==='BUTTON'){group=e.target.textContent;draw()}}
  $('#search').oninput=draw;$('#diet').onchange=draw
  $('#grid').onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   if(b.dataset.item)detail(lookup(b.dataset.item))
   else add(lookup(b.dataset.add),1,false,'',-1,b)
  }
  draw()
  const p=lookup(location.pathname.split('/')[2])
  if(p&&p!==extra)detail(p)
  return draw
 }
 $('.openbag').onclick=showBag
 sync();if($('#checkout'))checkout()
 const redraw=$('#catalog')?catalog():()=>{}
 return {add,redraw}
}

