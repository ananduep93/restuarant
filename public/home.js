import {feature} from './feature.js'
import {showcase} from './showcase.js'
import {initPolish} from './polish.js'
export function home(products,add){
 const $=s=>document.querySelector(s)
 document.body.classList.add('home')
 if(!$('#arrival'))$('#main').innerHTML='<section id="arrival" aria-label="Featured dishes"></section>'
 $('#main').insertAdjacentHTML('beforeend',`
 <section id="menu" class="wrap"><div class="eyebrow">The menu</div><h2>Ten favourites.<br><em>Pick yours.</em></h2><div id="catalog"></div></section>
 <section id="story"><div class="wrap story">
  <figure><img data-src="/venue/chef.webp" alt="A cook opening a handi in the kitchen"></figure>
  <div><div class="eyebrow">Our story</div><h2>Born in Kozhikode.<br><em>Made to share.</em></h2>
  <p>Our first guests shared a table by the window and a pot of Malabar biriyani.</p><p>We still seal each batch with dough and let the rice take in the spices. When the lid comes off, it’s time to eat.</p>
  <a class="line" href="#kitchen">Lift the lid　↓</a></div></div>
 </section>
 <section id="kitchen" class="show" aria-label="The kitchen"></section>
 <section id="order" class="wrap"><div class="eyebrow">Your order</div><h2>On your <em>tray</em></h2><div id="tray"></div></section>
 <section id="gallery" class="wrap"><div class="eyebrow">Gallery</div><h2>Inside <em>Demo</em></h2>
 <div class="gallery">${[['table','The window table'],['chef','A slow morning in the kitchen'],['coffee','The afternoon pour']].map(([file,title])=>`<figure><img loading="lazy" alt="${title}" src="/venue/${file}.webp"><figcaption>${title}</figcaption></figure>`).join('')}</div></section>
 <section id="visit" class="wrap"><div><div class="eyebrow">Visit</div><h2>Your table<br><em>is waiting.</em></h2><p>Open daily · 11 AM – 10 PM<br>Dine in, takeaway &amp; delivery</p><a class="primary" href="/menu">View menu ↗</a>
 <p class="fine">Fictional location · 1 Sample Lane, Kozhikode</p></div>
 <form id="plan"><h3>Plan a visit</h3><p class="fine">Demo only. No table will be booked.</p>
 <label>Guests<select name="guests">${[1,2,3,4,5,6].map(n=>'<option '+(n===2?'selected':'')+'>'+n+'</option>').join('')}</select></label>
 <label>Time<select name="time">${['12:30 PM','1:00 PM','6:30 PM','7:30 PM','8:00 PM','9:00 PM'].map(t=>'<option>'+t+'</option>').join('')}</select></label>
 <label>Seat preference<select name="seat"><option>Window</option><option>Garden</option><option>Dining room</option></select></label>
 <button class="primary">Preview table →</button><output aria-live="polite"></output></form></section>
 <footer>Private Demo · Fictional restaurant, AI-generated imagery and test orders only.<a href="/staff">Staff sign in</a><button id="motion">Pause animations</button></footer>`)
 for(const a of document.querySelectorAll('#mast a[href="/menu"]'))a.href='#menu'
 const plan=$('#plan')
 plan.onsubmit=e=>{
  e.preventDefault()
  const {guests,time,seat}=Object.fromEntries(new FormData(plan))
  $('output').textContent=seat+' table for '+guests+' at '+time+' · Preview only'
 }
 plan.onchange=()=>{$('output').textContent=''}
 const hero=feature($('#arrival'),products,add)
 const chef=$('#story img')
 const lazy=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   if(target===chef)chef.src=chef.dataset.src
   else target.style.setProperty('--room-image','url(/venue/arrival.webp)')
   lazy.unobserve(target)
  }
 },{rootMargin:'450px'})
 lazy.observe(chef);lazy.observe($('#visit'))
 const stage=showcase($('#kitchen'),[...products.slice(0,3),...products.slice(5,7)],add,false,products.at(-1))
 $('#kitchen').insertAdjacentHTML('beforeend','<section id="cafe" aria-label="Café"></section>')
 const polish=initPolish()
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 let still=media.matches||localStorage.demoStill==='yes'||!!navigator.connection?.saveData
 let stop,version=0
 const arrival=$('#arrival')
 function setMotion(){
  const v=++version
  stop?.();stop=null
  if(!still)import('./venue.js').then(({venue})=>{
   if(version!==v||!$('#arrival'))return
   stop=venue(()=>{still=true;setMotion()})
  }).catch(()=>{if(v===version){still=true;setMotion()}})
  document.body.classList.toggle('still',still)
  updateHero()
  $('#motion').textContent=still?'Enable animations':'Pause animations'
  if($('#menuMotion'))$('#menuMotion').textContent=$('#motion').textContent
  stage.setMode(still?'still':'live')
 }
 $('#motion').onclick=()=>{
  const active=[...document.querySelectorAll('main > section')].filter(el=>el.getBoundingClientRect().top<=80).at(-1)
  still=!still;localStorage.demoStill=still?'yes':'no';setMotion()
  if(active&&active.matches('.show')){
   const i=Number(active.querySelector('[aria-pressed=true]')?.dataset.i)||0
   const n=active.querySelectorAll('[data-i]').length
   const offset=!still&&n>1?Math.max(0,active.offsetHeight-innerHeight)*i/(n-1):0
   window.scrollTo({top:active.getBoundingClientRect().top+scrollY+offset,behavior:'instant'})
  }
 }
 media.onchange=()=>{still=media.matches;setMotion()}
 setMotion()
 function jump(){
  if(still&&['#kitchen','#cafe'].includes(location.hash))stage.choose(location.hash==='#cafe'?3:0)
 }
 jump()
 window.addEventListener('hashchange',jump)
 const sections=[...document.querySelectorAll('main section')]
 let lastSection
 function updateHero(){
  hero.scroll(still)
 }
 function update(){
  if(location.pathname!=='/')return
  const section=sections.filter(el=>el.getBoundingClientRect().top<innerHeight*.38).at(-1)
  const top=sections.findLast(el=>el.getBoundingClientRect().top<=38)
  const over=!['menu','order'].includes(top?.id)
  updateHero()
  $('#mast').classList.toggle('over',over)
  if(!section||section===lastSection)return
  lastSection=section
  $('#mast').dataset.chapter=section.id
  polish.setDot(section.id)
  if(section.id==='order')$('.openbag').setAttribute('aria-current','location')
  else $('.openbag').removeAttribute('aria-current')
  const display={arrival:'More',story:'Story',kitchen:'Kitchen',cafe:'Café',gallery:'Gallery',visit:'Visit'}
  $('#more').textContent='☰　'+(display[section.id]||'More')
  document.querySelectorAll('header a').forEach(a=>{
   if(a.hash==='#'+section?.id)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  })
 }
 let scrollPending=false
 function scheduleUpdate(){
  if(scrollPending)return
  scrollPending=true
  requestAnimationFrame(()=>{scrollPending=false;update()})
 }
 window.addEventListener('scroll',scheduleUpdate,{passive:true});update()
 window.addEventListener('leavehome',()=>{polish.destroy();window.removeEventListener("hashchange",jump);version++;lazy.disconnect();stop?.();window.removeEventListener('scroll',scheduleUpdate);media.onchange=null;document.body.classList.remove('moving')},{once:true})
 return ()=>{hero.refresh();stage.refresh()}
}

