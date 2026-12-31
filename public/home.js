import {showcase} from './showcase.js'
export function home(products,add){
 const $=s=>document.querySelector(s)
 document.body.classList.add('home')
 $('#main').innerHTML=`
 <section id="arrival" class="doorway">
  <div class="gate"><div class="room"><img class="poster" src="/venue/arrival.webp" alt="" fetchpriority="high"><span class="leaf left"></span><span class="leaf right"></span></div>
  <div class="concept">Private concept · AI imagery</div>
  <div class="welcome">
   <div class="kicker">Restaurant &amp; Café</div>
   <h1>Demo</h1>
   <p>Malabar on a plate. <i>Kochi in a cup.</i></p>
   <div><a class="primary" href="/menu">Order now <span>↗</span></a><a href="#menu">Skip to menu <span>↓</span></a></div>
  </div>
  <div class="footline"><span>KOCHI, KERALA</span><a href="#story">SCROLL TO EXPLORE <span>↓</span></a><span>11 AM — 10 PM</span></div></div>
 </section>
 <section id="story"><div class="wrap story">
  <figure><img data-src="/venue/chef.webp" alt="A cook opening a handi in the kitchen"></figure>
  <div><div class="eyebrow">Our story</div><h2>It started with<br><em>one handi.</em></h2>
  <p>Our first guests shared a table by the window and a pot of Malabar biriyani.</p><p>We still seal each batch with dough and let the rice take in the spices. When the lid comes off, it’s time to eat.</p>
  <a class="line" href="#kitchen">Lift the lid　↓</a></div></div>
 </section>
 <section id="kitchen" class="show" aria-label="The kitchen"></section>
 <section id="cafe" class="show" aria-label="The café"></section>
 <section id="menu" class="wrap"><div class="eyebrow">From our table</div><h2>Our <em>menu</em></h2><div id="catalog"></div></section>
 <section id="order" class="wrap"><div class="eyebrow">Your order</div><h2>On your <em>tray</em></h2><div id="tray"></div></section>
 <section id="gallery" class="wrap"><div class="eyebrow">Gallery</div><h2>Inside <em>Demo</em></h2>
 <div class="gallery">${[['table','The window table'],['chef','A slow morning in the kitchen'],['coffee','The afternoon pour']].map(([file,title])=>`<figure><img loading="lazy" alt="${title}" src="/venue/${file}.webp"><figcaption>${title}</figcaption></figure>`).join('')}</div></section>
 <section id="visit" class="wrap"><div class="eyebrow">Visit</div><h2>Pull up <em>a chair.</em></h2><p>Open daily · 11 AM – 10 PM<br>Dine in, takeaway &amp; delivery</p><a class="primary" href="/menu">View menu ↗</a>
 <p class="fine">Fictional location · 1 Sample Lane, Kochi<br>Phone, Instagram and map are placeholders.</p></section>
 <footer>Private Demo · Fictional restaurant, AI-generated imagery and test orders only.<a href="/staff">Staff sign in</a></footer>
 <button id="motion" aria-label="Switch to stills">Ⅱ</button>`
 for(const a of document.querySelectorAll('#mast a[href="/menu"]'))a.href='#menu'
 const chef=$('#story img')
 const lazy=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){chef.src=chef.dataset.src;lazy.disconnect()}},{rootMargin:'0px'})
 lazy.observe(chef)
 const kitchens=[showcase($('#kitchen'),products.slice(0,3),add,false,products.at(-1)),showcase($('#cafe'),products.slice(5,7),add)]
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 let still=media.matches||localStorage.demoStill==='yes'||!!navigator.connection?.saveData
 let stop,version=0
 const gate=$('.gate'),arrival=$('#arrival'),story=$('#story')
 let span=0,lastY=-1
 function measure(){
  span=Math.max(1,arrival.offsetHeight-gate.offsetHeight)
  lastY=-1
  stage()
 }
 function stage(){
  if(still)return
  const y=Math.min(scrollY,span)
  if(lastY===y)return
  lastY=y
  const progress=Math.max(0,y/span)
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
  const set=(k,v)=>(k==="rise"||k==="reveal"?story:gate).style.setProperty('--'+k,v)
  set('open',ease(progress*2.1))
  set('push',ease(progress*1.4))
  set('reveal',ease((progress-.37)/.63))
  set('rise',(y-span)+'px')
  if(story.inert!==(progress<.66))story.inert=progress<.66
  if(gate.inert!==(progress>.65))gate.inert=progress>.65
 }
 const sizes=new ResizeObserver(measure)
 sizes.observe(arrival);sizes.observe(gate)
 function setMotion(){
  const v=++version
  stop?.();stop=null
  if(!still)import('./venue.js').then(({venue})=>{
   if(version!==v||!$('#arrival'))return
   stop=venue(()=>{still=true;setMotion()})
  }).catch(()=>{if(v===version){still=true;setMotion()}})
  document.body.classList.toggle('still',still)
  if(still){$('#story').inert=false;$('.gate').inert=false}
  else measure()
  $('#motion').textContent=still?'▷':'Ⅱ'
  $('#motion').title=still?'Enable motion':'Switch to stills'
  $('#motion').setAttribute('aria-label',$('#motion').title)
  kitchens.forEach(k=>k.setMode(still?'still':'live'))
 }
 $('#motion').onclick=()=>{
  const active=[...document.querySelectorAll('main section')].filter(el=>el.getBoundingClientRect().top<=80).at(-1)
  still=!still;localStorage.demoStill=still?'yes':'no';setMotion()
  if(active){
   const i=Number(active.querySelector('[aria-pressed=true]')?.dataset.i)||0
   const n=active.querySelectorAll('[data-i]').length
   const offset=!still&&n>1?Math.max(0,active.offsetHeight-innerHeight)*i/(n-1):0
   window.scrollTo({top:active.getBoundingClientRect().top+scrollY+offset,behavior:'instant'})
  }
 }
 media.onchange=()=>{still=media.matches;setMotion()}
 setMotion()
 const sections=[...document.querySelectorAll('main section')]
 let lastSection
 function update(){
  if(location.pathname!=='/')return
  const section=sections.filter(el=>el.getBoundingClientRect().top<innerHeight*.38).at(-1)
  const over=scrollY<innerHeight*.63
  stage()
  $('#mast').classList.toggle('over',over)
  if(!section||section===lastSection)return
  lastSection=section
  $('#mast').dataset.chapter=section.id
  if(section.id==='order')$('.openbag').setAttribute('aria-current','location')
  else $('.openbag').removeAttribute('aria-current')
  const display={arrival:'More',story:'Story',kitchen:'Kitchen',cafe:'Café',gallery:'Gallery',visit:'Visit'}
  $('#more').textContent='☰　'+(display[section.id]||'More')
  document.querySelectorAll('header a').forEach(a=>{
   if(a.hash==='#'+section?.id)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  })
 }
 window.addEventListener('scroll',update,{passive:true});update()
 window.addEventListener('leavehome',()=>{version++;sizes.disconnect();lazy.disconnect();stop?.();window.removeEventListener('scroll',update);media.onchange=null;document.body.classList.remove('moving')},{once:true})
 return ()=>kitchens.forEach(k=>k.refresh())
}

