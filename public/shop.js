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
  const tray=$('#tray')
  if(!tray)return
  if(bag.length){
   tray.innerHTML=`<div class="board">${bag.slice(0,5).map(l=>`<img src="${photo(lookup(l.id))}" alt="${lookup(l.id).name}">`).join('')}</div>
   <div class="tray-items">${bag.map((l,i)=>{
    const p=lookup(l.id)
    return `<div class="tray-row"><img src="${photo(p)}" alt=""><div><b>${p.name}</b><small>${l.raita?'+ Raita':''}${l.raita&&l.note?' · ':''}${esc(l.note||'')}</small></div>${stepper(l.qty,i)}<strong>${money(lineValue(l))}</strong></div>`
   }).join('')}</div>
   <div class="tray-bar"><p>${count()} ${count()===1?'item':'items'} · ${money(subtotal())}</p><button type="button" class="primary tray-review">Review bag ↗</button></div>`
   tray.querySelector('.tray-items').onclick=e=>{
    if(!e.target.dataset.delta)return
    const idx=+e.target.parentElement.dataset.key
    const d=+e.target.dataset.delta
    if(d>0&&count()>=30)return
    const next=bag[idx].qty+d
    if(next<1)bag.splice(idx,1);else bag[idx].qty=Math.min(10,next)
    sync()
   }
   tray.querySelector('.tray-review').onclick=showBag
  }else{
   const picks=['malabar-chicken-biriyani','iced-latte','cold-mocha'].map(lookup).filter(p=>p?.available)
   tray.innerHTML=`<div class="tray-empty"><p>Your tray is empty. Start with a favourite:</p><div class="tray-picks">${picks.map(p=>`<button type="button" data-pick-add="${p.id}"><img src="/picks/${p.id}.webp" alt=""><span>${p.title}</span><b>+${money(p.price)}</b></button>`).join('')}</div><a href="#menu" class="line">Explore the full menu ↑</a></div>`
   tray.querySelector('.tray-picks').onclick=e=>{
    const b=e.target.closest('[data-pick-add]');if(!b)return
    add(lookup(b.dataset.pickAdd),1,false,'',-1,b)
   }
  }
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
 const addonCatalog=[
  {id:'pappadam',tab:'Sides',name:'Pappadam',price:2000,img:'/addons/pappadam.jpg',orbit:true},
  {id:'masala-egg',tab:'Sides',name:'Masala Egg',price:2500,img:'/addons/masala-egg.jpg',orbit:true},
  {id:'pickle',tab:'Sides',name:'Date Pickle',price:1500,img:'/addons/pickle.jpg',orbit:true},
  {id:'raita',tab:'Sides',name:'Raita',price:extra.price,img:photo(extra),isRaita:true},
  {id:'salna',tab:'Sauces',name:'Salna Gravy',price:3000,img:'/addons/salna.jpg',orbit:true},
  {id:'mint-lime',tab:'Drinks',name:'Mint Lime Cooler',price:8900,img:'/addons/mint-lime.jpg'},
  {id:'iced-latte',tab:'Drinks',name:'Iced Latte',price:lookup('iced-latte').price,img:photo(lookup('iced-latte'))},
  {id:'cold-mocha',tab:'Drinks',name:'Cold Mocha',price:lookup('cold-mocha').price,img:photo(lookup('cold-mocha'))}
 ]
 const portions=[
  {id:'half',label:'Half',serves:'Serves 1 (light)',mult:.75},
  {id:'regular',label:'Regular',serves:'Serves 1–2',mult:1},
  {id:'family',label:'Family Pot',serves:'Serves 3–4',mult:1.8}
 ]
 function detail(p,edit=-1){
  const l=bag[edit];let qty=l?.qty||1
  if(p.group==='Biriyani'){
   let step=1
   let portion=portions[1]
   let tab='Sides'
   const picked=new Set(l?.raita&&extra.available?['raita']:[])
   const orbitItems=addonCatalog.filter(a=>a.orbit)
   const dishSrc=innerWidth<=820?mobile(p):photo(p,'web')
   sheet.classList.add('builder-sheet')
   openPanel(`
   <div class="pb-top">
    <button type="button" class="pb-icon pb-back" aria-label="Back">‹</button>
    <div class="pb-title-wrap"><strong id="sheet-title">Pick your plate</strong><small>Demo · Kozhikode</small></div>
    <button type="button" class="pb-icon pb-bag" aria-label="View bag">🛍<b>${count()}</b></button>
   </div>
   <div class="pb-stage">
    ${orbitItems.map((a,i)=>`<img class="pb-orbit o${i}" src="${a.img}" alt="">`).join('')}
    <div class="pb-plate">
     <img class="pb-main sz-regular" src="${dishSrc}" alt="${p.name}">
     <div class="pb-added-layer" aria-hidden="true"></div>
    </div>
   </div>
   <div class="pb-card">
    <div class="pb-step"></div>
   </div>`)
   const plate=$('.pb-plate'),mainImg=$('.pb-main'),stage=$('.pb-stage'),stepHost=$('.pb-step'),addedLayer=$('.pb-added-layer')
   mainImg.onerror=()=>{mainImg.onerror=null;mainImg.src=photo(p)}
   const calcUnit=()=>Math.round(p.price*portion.mult/100)*100+[...picked].reduce((s,id)=>s+(addonCatalog.find(a=>a.id===id)?.price||0),0)
   const syncPlate=(triggerSwap=false)=>{
    mainImg.className='pb-main sz-'+portion.id
    plate.classList.toggle('has-sides',picked.size>0)
    stage.classList.toggle('step-2',step===2)
    $('.pb-title-wrap strong').textContent=step===1?'Pick your plate':p.name
    if(triggerSwap){
     plate.classList.remove('swapping');void plate.offsetWidth;plate.classList.add('swapping')
    }
    const items=[...picked].map(id=>addonCatalog.find(a=>a.id===id)).filter(Boolean)
    addedLayer.innerHTML=items.slice(0,5).map((a,i)=>`<img class="pb-on-plate p${i}" src="${a.img}" alt="">`).join('')
   }
   const animatePrice=el=>{
    if(!el)return
    el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')
   }
   const flyToPlate=(srcEl,imgUrl,slotIdx)=>{
    if(!srcEl||document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches||!Element.prototype.animate)return
    const from=srcEl.getBoundingClientRect()
    const pr=plate.getBoundingClientRect()
    const flyer=document.createElement('img')
    flyer.className='pb-flyer'
    flyer.src=imgUrl
    document.body.append(flyer)
    const sx=from.left+from.width/2-31,sy=from.top+from.height/2-31
    const offsets=[[.08,.22],[.10,.48],[.22,.08],[.24,.62],[.64,.08]]
    const [ox,oy]=offsets[slotIdx%offsets.length]
    const tx=pr.left+pr.width*(ox+.16)-31,ty=pr.top+pr.height*(oy+.16)-31
    const midX=(sx+tx)/2-18,midY=Math.min(sy,ty)-46
    const anim=flyer.animate([
     {transform:`translate3d(${sx}px,${sy}px,0) scale(.9)`,opacity:1},
     {transform:`translate3d(${midX}px,${midY}px,0) scale(1.12) rotate(-10deg)`,opacity:1,offset:.52},
     {transform:`translate3d(${tx}px,${ty}px,0) scale(1.18) rotate(-6deg)`,opacity:.95}
    ],{duration:440,easing:'cubic-bezier(.22,1,.36,1)'})
    anim.onfinish=()=>flyer.remove()
    anim.oncancel=()=>flyer.remove()
   }
   const renderStep=(animateSwap=false)=>{
    const unit=calcUnit()
    if(step===1){
     stepHost.innerHTML=`
      <h2 class="pb-dish-name">${portion.id==='regular'?p.name:portion.label+' '+p.title}</h2>
      <p class="pb-serves">${portion.serves}</p>
      <div class="pb-price">${money(unit)}</div>
      <div class="pb-portions">${portions.map(pt=>`<button type="button" class="pb-portion" data-p="${pt.id}" data-portion="${pt.id}" aria-pressed="${pt.id===portion.id}"><img src="${photo(p)}" alt=""><span>${pt.label}</span><small>${money(Math.round(p.price*pt.mult/100)*100)}</small></button>`).join('')}</div>
      <div class="pb-cta-row"><button type="button" class="pb-cta" data-next="2">Continue · ${money(unit)} →</button></div>`
    }else{
     const list=addonCatalog.filter(a=>a.tab===tab)
     stepHost.innerHTML=`
      <div class="pb-price">${money(unit*qty)}</div>
      <p class="pb-serves">${portion.label} · ${portion.serves}</p>
      <div class="pb-tabs">${['Sides','Drinks','Sauces'].map(t=>`<button type="button" data-tab="${t}" aria-pressed="${t===tab}">${t}</button>`).join('')}<span class="pb-added-count">${picked.size?picked.size+' added':'Tap to add'}</span></div>
      <div class="pb-addons">${list.map(a=>`<button type="button" class="pb-addon" data-addon="${a.id}" aria-pressed="${picked.has(a.id)}" ${a.isRaita&&!extra.available?'disabled':''}><img src="${a.img}" alt=""><b>${a.name}</b><small>+${money(a.price)}</small></button>`).join('')}</div>
      <div class="pb-cta-row"><div id="quantity">${stepper(qty)}</div><button type="button" id="commit" class="pb-cta" ${p.available?'':'disabled'}>${p.available?(edit<0?'Add to bag':'Save')+' · '+money(unit*qty):'Sold out'}</button></div>`
    }
    syncPlate(animateSwap)
   }
   panel.onclick=e=>{
    if(e.target.closest('.pb-back')){
     if(step===2){step=1;renderStep(true)}
     else{sheet.classList.add('menu-closing');setTimeout(()=>{sheet.classList.remove('menu-closing','builder-sheet');sheet.close()},220)}
     return
    }
    if(e.target.closest('.pb-bag')){showBag();return}
    if(e.target.closest('[data-next]')){step=2;renderStep(false);return}
    const pb=e.target.closest('[data-portion]')
    if(pb){
     const next=portions.find(x=>x.id===pb.dataset.portion)||portions[1]
     if(next.id!==portion.id){
      portion=next;renderStep(true);animatePrice($('.pb-price'))
     }
     return
    }
    const tb=e.target.closest('[data-tab]')
    if(tb){tab=tb.dataset.tab;renderStep(false);return}
    const ab=e.target.closest('[data-addon]')
    if(ab&&!ab.disabled){
     const id=ab.dataset.addon
     const adding=!picked.has(id)
     const imgEl=ab.querySelector('img')
     if(adding){
      picked.add(id)
      flyToPlate(imgEl,addonCatalog.find(a=>a.id===id).img,picked.size-1)
      setTimeout(()=>{
       renderStep(false);animatePrice($('.pb-price'))
       const cta=$('#commit');if(cta){cta.classList.remove('bump');void cta.offsetWidth;cta.classList.add('bump')}
      },190)
     }else{
      picked.delete(id)
      renderStep(false);animatePrice($('.pb-price'))
     }
     return
    }
    if(e.target.dataset.delta){
     qty=Math.max(1,Math.min(10,qty+Number(e.target.dataset.delta)))
     renderStep(false);animatePrice($('.pb-price'));return
    }
    if(e.target.closest('#commit')){
     const hasRaita=picked.has('raita')&&extra.available
     const otherNames=[...picked].filter(id=>id!=='raita').map(id=>addonCatalog.find(a=>a.id===id)?.name).filter(Boolean)
     const parts=[]
     if(portion.id!=='regular')parts.push(portion.label)
     if(otherNames.length)parts.push('+ '+otherNames.join(', '))
     add(p,qty,hasRaita,parts.join(' · ').slice(0,120),edit,$('#commit'))
    }
   }
   renderStep(false)
   return
  }
  panel.onclick=null
  sheet.classList.add('bag-sheet')
  openPanel(`<div class="sheet-grip" aria-hidden="true"></div><img class="large" src="${innerWidth<=820?mobile(p):photo(p,'web')}" alt=""><div class="eyebrow">${p.group} · ${p.veg?'Veg':'Non-veg'}</div><h2 id="sheet-title">${p.name}</h2>
  <p>${p.description}</p><p class="fine">${demo}</p>
  <label>Kitchen note (test only, no personal details)<input id="note" maxlength="120" placeholder="e.g. Less spicy" value="${esc(l?.note||'')}"></label>
  <div class="buy"><div id="quantity"></div><button id="commit" class="primary"></button></div><p role="alert" id="detailError"></p>`)
  $('.large').onerror=()=>{$('.large').onerror=null;$('.large').src=photo(p)}
  function update(){
   $('#quantity').innerHTML=stepper(qty)
   $('#commit').textContent=p.available?(edit<0?'Add to bag':'Save')+' · '+money(qty*p.price):'Sold out'
   $('#commit').disabled=!p.available
  }
  $('#quantity').onclick=e=>{if(e.target.dataset.delta){qty+=Number(e.target.dataset.delta);update()}}
  $('#commit').onclick=()=>add(p,qty,false,$('#note').value.trim(),edit,$('#commit'))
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
  panel.onclick=null
  sheet.classList.remove('builder-sheet')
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

