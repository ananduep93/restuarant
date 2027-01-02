// Lightweight GPU-safe interactive animations & micro-interactions for home page.
const seatPhotos={
 Window:['/venue/table.webp','Sunlit window table'],
 Garden:['/venue/arrival.webp','Evening garden corner'],
 'Dining room':['/venue/coffee.webp','Warm dining hall']
}
const chapters=[
 ['story','Story'],
 ['kitchen','Kitchen'],
 ['cafe','Café'],
 ['gallery','Gallery'],
 ['visit','Visit']
]

export function initPolish(){
 const cleanups=[]
 const reduced=()=>document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
 const finePointer=matchMedia('(hover:hover) and (pointer:fine)').matches

 // 1. Staggered reveal observer for headings, copy & cards
 const revealTargets=[
  ...document.querySelectorAll('#menu .eyebrow,#menu h2,#story .story > div,#story figure,#order .eyebrow,#order h2,#gallery .eyebrow,#gallery h2,#gallery figure,#visit > div,#visit #plan')
 ]
 revealTargets.forEach((el,i)=>{
  el.setAttribute('data-reveal','')
  el.style.setProperty('--rv-delay',((i%3)*70)+'ms')
 })
 const revealObs=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(e.isIntersecting){
    e.target.classList.add('in')
    revealObs.unobserve(e.target)
   }
  }
 },{threshold:.14,rootMargin:'0px 0px -40px 0px'})
 revealTargets.forEach(el=>revealObs.observe(el))
 cleanups.push(()=>revealObs.disconnect())

 // 2. Steam wisps inside #kitchen .art (pure CSS transform/opacity)
 const kitchenArt=document.querySelector('#kitchen .art')
 if(kitchenArt&&!kitchenArt.querySelector('.steam')){
  const steam=document.createElement('div')
  steam.className='steam'
  steam.setAttribute('aria-hidden','true')
  steam.innerHTML='<span></span><span></span><span></span>'
  kitchenArt.append(steam)
  cleanups.push(()=>steam.remove())
 }

 // 3. Menu 3D tilt cards (desktop fine pointer only, rAF-throttled)
 const grid=document.getElementById('grid')
 if(grid&&finePointer){
  let activeCard=null,tiltRaf=0,lastE=null
  const resetCard=card=>{
   if(!card)return
   card.classList.remove('tilting')
   card.style.transform=''
   card.style.removeProperty('--tx')
   card.style.removeProperty('--ty')
  }
  const applyTilt=()=>{
   tiltRaf=0
   if(!lastE||!activeCard||reduced())return
   const r=activeCard.getBoundingClientRect()
   const px=(lastE.clientX-r.left)/r.width-.5
   const py=(lastE.clientY-r.top)/r.height-.5
   activeCard.style.transform=`perspective(800px) rotateX(${(-py*9).toFixed(2)}deg) rotateY(${(px*11).toFixed(2)}deg) translate3d(0,-4px,0)`
   activeCard.style.setProperty('--tx',(px*10).toFixed(1)+'px')
   activeCard.style.setProperty('--ty',(py*8).toFixed(1)+'px')
  }
  const onMove=e=>{
   const card=e.target.closest('article')
   if(!card||!grid.contains(card)||reduced()){
    if(activeCard){resetCard(activeCard);activeCard=null}
    return
   }
   if(card!==activeCard){
    resetCard(activeCard)
    activeCard=card
    card.classList.add('tilting')
   }
   lastE=e
   if(!tiltRaf)tiltRaf=requestAnimationFrame(applyTilt)
  }
  const onLeave=()=>{resetCard(activeCard);activeCard=null;lastE=null}
  grid.addEventListener('pointermove',onMove,{passive:true})
  grid.addEventListener('pointerleave',onLeave)
  cleanups.push(()=>{
   cancelAnimationFrame(tiltRaf)
   grid.removeEventListener('pointermove',onMove)
   grid.removeEventListener('pointerleave',onLeave)
   resetCard(activeCard)
  })
 }

 // 4. Side chapter progress dots (desktop)
 const dots=document.createElement('nav')
 dots.className='chapter-dots'
 dots.setAttribute('aria-label','Page sections')
 dots.innerHTML=chapters.map(([id,label])=>`<a href="#${id}" data-label="${label}" data-dot="${id}" aria-label="Jump to ${label}"></a>`).join('')
 document.body.append(dots)
 cleanups.push(()=>dots.remove())
 const setDot=id=>{
  const show=id&&id!=='story'
  dots.classList.toggle('visible',!!show)
  dots.querySelectorAll('a').forEach(a=>{
   if(a.dataset.dot===id)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  })
 }

 // 5. Gallery Lightbox with keyboard & swipe
 const figures=[...document.querySelectorAll('#gallery figure')]
 if(figures.length){
  const items=figures.map(f=>({
   src:f.querySelector('img').getAttribute('src'),
   alt:f.querySelector('img').alt,
   caption:f.querySelector('figcaption')?.textContent||''
  }))
  const dlg=document.createElement('dialog')
  dlg.className='lightbox'
  dlg.setAttribute('aria-label','Gallery photo viewer')
  dlg.innerHTML=`<figure class="lb-frame"><button type="button" class="lb-close" aria-label="Close">×</button><button type="button" class="lb-prev" aria-label="Previous photo">‹</button><img alt=""><button type="button" class="lb-next" aria-label="Next photo">›</button><figcaption></figcaption></figure>`
  document.body.append(dlg)
  const lbImg=dlg.querySelector('img'),lbCap=dlg.querySelector('figcaption')
  let idx=0,startX=0
  const show=i=>{
   idx=(i+items.length)%items.length
   const it=items[idx]
   lbImg.src=it.src;lbImg.alt=it.alt;lbCap.textContent=it.caption
  }
  const open=i=>{show(i);if(!dlg.open)dlg.showModal()}
  figures.forEach((f,i)=>{
   f.setAttribute('tabindex','0')
   f.setAttribute('role','button')
   f.setAttribute('aria-label','View '+items[i].caption)
   const click=()=>open(i)
   const key=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(i)}}
   f.addEventListener('click',click)
   f.addEventListener('keydown',key)
   cleanups.push(()=>{f.removeEventListener('click',click);f.removeEventListener('keydown',key)})
  })
  dlg.querySelector('.lb-close').onclick=()=>dlg.close()
  dlg.querySelector('.lb-prev').onclick=()=>show(idx-1)
  dlg.querySelector('.lb-next').onclick=()=>show(idx+1)
  dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
  dlg.onkeydown=e=>{
   if(e.key==='ArrowLeft')show(idx-1)
   else if(e.key==='ArrowRight')show(idx+1)
  }
  lbImg.addEventListener('pointerdown',e=>{startX=e.clientX})
  lbImg.addEventListener('pointerup',e=>{
   const dx=e.clientX-startX
   if(Math.abs(dx)>45)show(idx-(dx>0?1:-1))
  })
  cleanups.push(()=>dlg.remove())
 }

 // 6. Interactive Seat Preview, Guests Stepper & Time/Seat Pills inside #plan
 const plan=document.getElementById('plan')
 if(plan){
  const seatInput=plan.querySelector('input[name="seat"]')
  const timeInput=plan.querySelector('input[name="time"]')
  const guestsInput=plan.querySelector('input[name="guests"]')
  const guestsLabel=plan.querySelector('.plan-stepper b')
  const out=plan.querySelector('output')
  const preview=document.createElement('div')
  preview.className='seat-preview'
  preview.innerHTML='<img alt="" loading="lazy"><span></span>'
  const img=preview.querySelector('img'),label=preview.querySelector('span')
  plan.querySelector('.primary').before(preview)
  const updateSeat=()=>{
   const [src,caption]=seatPhotos[seatInput?.value||'Window']||seatPhotos.Window
   if(img.getAttribute('src')===src)return
   img.classList.add('swap')
   setTimeout(()=>{
    img.src=src;img.alt=caption;label.textContent=caption
    img.classList.remove('swap')
   },img.getAttribute('src')?120:0)
  }
  updateSeat()
  const onPlanClick=e=>{
   const gb=e.target.closest('[data-g]')
   if(gb&&guestsInput&&guestsLabel){
    const n=Math.max(1,Math.min(6,Number(guestsInput.value)+Number(gb.dataset.g)))
    guestsInput.value=String(n);guestsLabel.textContent=String(n)
    out.classList.remove('confirmed');out.innerHTML='';return
   }
   const tb=e.target.closest('[data-time]')
   if(tb&&timeInput){
    timeInput.value=tb.dataset.time
    plan.querySelectorAll('[data-time]').forEach(b=>b.setAttribute('aria-pressed',b===tb))
    out.classList.remove('confirmed');out.innerHTML='';return
   }
   const sb=e.target.closest('[data-seat]')
   if(sb&&seatInput){
    seatInput.value=sb.dataset.seat
    plan.querySelectorAll('[data-seat]').forEach(b=>b.setAttribute('aria-pressed',b===sb))
    updateSeat()
    out.classList.remove('confirmed');out.innerHTML=''
   }
  }
  plan.addEventListener('click',onPlanClick)
  cleanups.push(()=>{
   plan.removeEventListener('click',onPlanClick)
   preview.remove()
  })
 }

 // 6b. Gallery horizontal filmstrip indicator dots (mobile)
 const galTrack=document.querySelector('#gallery .gallery')
 const galDots=document.querySelector('#gallery .gal-dots')
 if(galTrack&&galDots&&figures.length){
  galDots.innerHTML=figures.map((_,i)=>`<button type="button" data-gd="${i}" aria-label="Photo ${i+1}"></button>`).join('')
  const syncGal=()=>{
   const mid=galTrack.scrollLeft+galTrack.clientWidth/2
   let best=0,dist=Infinity
   figures.forEach((f,i)=>{
    const d=Math.abs(f.offsetLeft+f.offsetWidth/2-mid)
    if(d<dist){dist=d;best=i}
   })
   galDots.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',i===best))
  }
  syncGal()
  let graf=0
  const onGalScroll=()=>{if(!graf)graf=requestAnimationFrame(()=>{graf=0;syncGal()})}
  const onDotClick=e=>{
   const b=e.target.closest('[data-gd]');if(!b)return
   const f=figures[+b.dataset.gd]
   if(f)galTrack.scrollTo({left:f.offsetLeft-(galTrack.clientWidth-f.offsetWidth)/2,behavior:'smooth'})
  }
  galTrack.addEventListener('scroll',onGalScroll,{passive:true})
  galDots.addEventListener('click',onDotClick)
  cleanups.push(()=>{cancelAnimationFrame(graf);galTrack.removeEventListener('scroll',onGalScroll);galDots.removeEventListener('click',onDotClick)})
 }

 // 7. Custom cursor pill (desktop fine pointer only)
 if(finePointer){
  const pill=document.createElement('div')
  pill.className='cursor-pill'
  pill.setAttribute('aria-hidden','true')
  document.body.append(pill)
  let cx=-100,cy=-100,tx=-100,ty=-100,raf=0,active=false
  const tick=()=>{
   raf=0
   if(!active)return
   cx+=(tx-cx)*.22
   cy+=(ty-cy)*.22
   pill.style.transform=`translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) translate(-50%,-50%) scale(1)`
   if(Math.abs(tx-cx)>.4||Math.abs(ty-cy)>.4)raf=requestAnimationFrame(tick)
  }
  const onMove=e=>{
   if(reduced()){pill.classList.remove('active');active=false;return}
   const zone=e.target.closest('#kitchen .art,#gallery figure')
   if(!zone||e.target.closest('button')){
    active=false;pill.classList.remove('active');return
   }
   const label=zone.matches('#gallery figure')?'View':'Swipe'
   if(pill.textContent!==label)pill.textContent=label
   tx=e.clientX;ty=e.clientY
   if(!active){cx=tx;cy=ty;active=true;pill.classList.add('active')}
   if(!raf)raf=requestAnimationFrame(tick)
  }
  const onDocLeave=()=>{active=false;pill.classList.remove('active')}
  document.addEventListener('pointermove',onMove,{passive:true})
  document.addEventListener('pointerleave',onDocLeave)
  cleanups.push(()=>{
   cancelAnimationFrame(raf)
   document.removeEventListener('pointermove',onMove)
   document.removeEventListener('pointerleave',onDocLeave)
   pill.remove()
  })
 }

 // 8. Bag button subtle bump when count pulses
 const openBag=document.querySelector('.openbag')
 const badge=openBag?.querySelector('b')
 if(badge){
  const mut=new MutationObserver(()=>{
   if(reduced())return
   openBag.classList.remove('bump')
   void openBag.offsetWidth
   openBag.classList.add('bump')
  })
  mut.observe(badge,{childList:true})
  cleanups.push(()=>mut.disconnect())
 }

 // 9. Smooth asymmetric scroll drift on #story (slow leaving, fast return)
 const storyFig=document.querySelector('#story figure')
 const storyText=document.querySelector('#story .story > div')
 if(storyFig&&storyText){
  let sx=0,sy=0,tx=0,ty=0,sraf=0
  const applyDrift=()=>{
   sraf=0
   if(reduced()){
    storyFig.style.transform='';storyText.style.transform='';return
   }
   const k=(Math.abs(tx)>Math.abs(sx))?.10:.24
   sx+=(tx-sx)*k
   sy+=(ty-sy)*k
   storyFig.style.transform=`translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`
   storyText.style.transform=`translate3d(${(-sx*.6).toFixed(1)}px,${(sy*.5).toFixed(1)}px,0)`
   if(Math.abs(tx-sx)>.25||Math.abs(ty-sy)>.25)sraf=requestAnimationFrame(applyDrift)
  }
  const onStoryScroll=()=>{
   if(reduced())return
   const p=Math.min(1,Math.max(0,scrollY/Math.max(1,innerHeight)))
   tx=p*(innerWidth<=820?24:36)
   ty=p*-18
   if(!sraf)sraf=requestAnimationFrame(applyDrift)
  }
  window.addEventListener('scroll',onStoryScroll,{passive:true})
  cleanups.push(()=>{cancelAnimationFrame(sraf);window.removeEventListener('scroll',onStoryScroll)})
 }

 return {setDot,destroy(){cleanups.forEach(fn=>fn())}}
}
